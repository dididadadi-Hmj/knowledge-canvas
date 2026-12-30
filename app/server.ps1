#requires -Version 5.1
param(
    [ValidateRange(1024,65535)][int]$Port = 17836,
    [switch]$NoBrowser
)
$ErrorActionPreference = 'Stop'
$origin = "http://127.0.0.1:$Port"
$utf8 = [Text.UTF8Encoding]::new($false,$true)
$ascii = [Text.Encoding]::ASCII
$crlf = [string][char]13 + [char]10
$indexPath = Join-Path $PSScriptRoot 'index.html'
# Create the private working file once. Keep the tracked example free of personal edits.
if (![IO.File]::Exists($indexPath)) {
    $template = Join-Path $PSScriptRoot 'index.template.html'
    try { [IO.File]::Copy($template,$indexPath,$false) }
    catch [IO.IOException] { if (![IO.File]::Exists($indexPath)) { throw } }
}
$maxBytes = 128MB
$mediaTypes = @{
    '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'
    '.gif'='image/gif'; '.webp'='image/webp'; '.bmp'='image/bmp'
    '.pdf'='application/pdf'
}
$reservedName = '^(?:CON|PRN|AUX|NUL|CLOCK\$|CONIN\$|CONOUT\$|COM[0-9¹²³]|LPT[0-9¹²³]) *(?:\.|$)'
$staticFiles = @{
    '/index.html' = 'text/html'
    '/style.css'  = 'text/css'
    '/app.js'     = 'text/javascript'
    '/editor.js'  = 'text/javascript'
    '/art.js'     = 'text/javascript'
}
Add-Type -AssemblyName System.Web.Extensions
$jsonParser = [System.Web.Script.Serialization.JavaScriptSerializer]::new()
$jsonParser.MaxJsonLength = $maxBytes
$jsonParser.RecursionLimit = 128

function Send-HttpResponse($Stream,[int]$Code,[string]$Mime,[byte[]]$Payload) {
    $status = @{
        200='OK'; 400='Bad Request'; 403='Forbidden'; 404='Not Found'
        405='Method Not Allowed'; 409='Conflict'; 413='Payload Too Large'
        500='Internal Server Error'
    }
    $binary = $Mime -like 'image/*' -or $Mime -eq 'application/pdf'
    $contentType = if ($binary) { $Mime } else { "$Mime; charset=utf-8" }
    $header = @(
        "HTTP/1.1 $Code $($status[$Code])"
        "Content-Type: $contentType"
        "Content-Length: $($Payload.Length)"
        if ($Mime -eq 'application/pdf') { 'Content-Disposition: inline' }
        'Connection: close'
        if ($Mime -like 'image/*') { 'Cache-Control: private, max-age=60' } else { 'Cache-Control: no-store' }
        'X-Content-Type-Options: nosniff'
        'X-Frame-Options: DENY'
        'Content-Security-Policy: frame-ancestors ''none''; base-uri ''none'''
        'Cross-Origin-Resource-Policy: same-origin'
        'Referrer-Policy: same-origin'
        ''
        ''
    ) -join $crlf
    $bytes = $ascii.GetBytes($header)
    $Stream.Write($bytes,0,$bytes.Length)
    $Stream.Write($Payload,0,$Payload.Length)
}

function Send-CanvasJson($Stream,$Data,[int]$Code=200) {
    $body = ConvertTo-Json -InputObject $Data -Compress -Depth 4
    Send-HttpResponse $Stream $Code 'application/json' ($utf8.GetBytes($body))
}

function Send-CanvasError($Stream,[int]$Code,[string]$Message) {
    Send-CanvasJson $Stream @{ok=$false;error=$Message} $Code
}

function Test-CanvasMediaName([string]$Name) {
    return ($Name -and $Name -notmatch '[\\/:*?"<>|\x00-\x1F]|[ .]\z' -and
        $Name -notmatch $reservedName -and $mediaTypes.ContainsKey([IO.Path]::GetExtension($Name)))
}

function Test-CanvasMediaContent([byte[]]$Bytes,[string]$Mime) {
    if ($Bytes.Length -lt 14) { return $false }
    $start = [BitConverter]::ToString($Bytes,0,12)
    switch ($Mime) {
        'image/png'  { return ($Bytes.Length -ge 45 -and $start -eq '89-50-4E-47-0D-0A-1A-0A-00-00-00-0D' -and $ascii.GetString($Bytes,12,4) -ceq 'IHDR') }
        'image/jpeg' { return $start.StartsWith('FF-D8-FF-') }
        'image/gif'  { return $ascii.GetString($Bytes,0,6) -cin @('GIF87a','GIF89a') }
        'image/bmp'  { return ($Bytes.Length -ge 26 -and $start.StartsWith('42-4D-')) }
        'image/webp' { return ($ascii.GetString($Bytes,0,4) -ceq 'RIFF' -and $ascii.GetString($Bytes,8,4) -ceq 'WEBP') }
        'application/pdf' {
            $tail = [Math]::Min($Bytes.Length,4096)
            return ($ascii.GetString($Bytes,0,5) -ceq '%PDF-' -and
                $ascii.GetString($Bytes,$Bytes.Length-$tail,$tail).Contains('%%EOF'))
        }
    }
    return $false
}

function Get-CanvasStem([string]$Title,[string]$Fallback='') {
    $stem = ($Title.Trim() -replace '[\\/:*?"<>|\x00-\x1F]','_').TrimEnd(' ','.')
    if (!$stem) { $stem = $Fallback }
    if ($stem -match $reservedName) { $stem = "_$stem" }
    if ($stem.Length -gt 96) {
        $limit = if ([char]::IsHighSurrogate($stem[95])) { 95 } else { 96 }
        $stem = $stem.Substring(0,$limit).TrimEnd(' ','.')
    }
    return $stem
}

function Get-CanvasFamily([string]$Stem) {
    return '^' + [regex]::Escape($Stem) + '(?: \((?:[2-9]|[1-9][0-9]+)\))?\z'
}

function Test-CanvasRelative([string]$Path) {
    if ($Path -cnotmatch '^(figure|paper)/([^/]+)\z') { return $false }
    $folder = $Matches[1]
    $leaf = $Matches[2]
    return ((Test-CanvasMediaName $leaf) -and
        (($folder -eq 'paper') -eq ([IO.Path]::GetExtension($leaf) -eq '.pdf')))
}

# Only the saved HTML can supply aliases. Never accept redirect destinations from a client.
function Get-CanvasAliases($Saved) {
    $aliases = @{}
    if ($Saved -and $Saved['mediaAliases'] -is [Collections.IDictionary]) {
        foreach ($entry in $Saved['mediaAliases'].GetEnumerator()) {
            if ((Test-CanvasRelative $entry.Key) -and (Test-CanvasRelative $entry.Value) -and
                $entry.Key.Split('/')[0] -eq $entry.Value.Split('/')[0] -and
                [IO.Path]::GetExtension($entry.Key) -eq [IO.Path]::GetExtension($entry.Value)) {
                $aliases[$entry.Key] = $entry.Value
            }
        }
    }
    return $aliases
}

function Read-CanvasAliases {
    if (![IO.File]::Exists($indexPath)) { return @{} }
    $html = [IO.File]::ReadAllText($indexPath,$utf8)
    $marker = '<script id="graph-data" type="application/json">'
    $start = $html.IndexOf($marker,[StringComparison]::Ordinal)
    if ($start -lt 0) { return @{} }
    $start += $marker.Length
    $end = $html.IndexOf('</script>',$start,[StringComparison]::OrdinalIgnoreCase)
    if ($end -lt $start) { return @{} }
    $raw = $html.Substring($start,$end-$start)
    if (!$raw.Contains('"mediaAliases"')) { return @{} }
    return Get-CanvasAliases ($jsonParser.DeserializeObject($raw))
}

function Read-CanvasMedia($Stream,[string]$Folder,[string]$Leaf) {
    if (!(Test-CanvasMediaName $leaf)) { return Send-CanvasError $Stream 400 'Invalid attachment name.' }
    $mime = $mediaTypes[[IO.Path]::GetExtension($leaf)]
    if (($Folder -eq 'paper') -ne ($mime -eq 'application/pdf')) {
        return Send-CanvasError $Stream 400 'The attachment type does not match its folder.'
    }
    $dir = [IO.Path]::Combine($PSScriptRoot,$Folder)
    $path = [IO.Path]::Combine($dir,$leaf)
    if (![IO.File]::Exists($path)) {
        $redirect = (Read-CanvasAliases)["$Folder/$leaf"]
        if ($redirect) { $path = [IO.Path]::Combine($PSScriptRoot,$redirect) }
    }
    if (![IO.Directory]::Exists($dir) -or
        ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint) -or
        ![IO.File]::Exists($path) -or
        ([IO.File]::GetAttributes($path) -band [IO.FileAttributes]::ReparsePoint)) {
        return Send-CanvasError $Stream 404 'Image or paper not found. Check its relative path.'
    }
    if ([IO.FileInfo]::new($path).Length -gt $maxBytes) {
        return Send-CanvasError $Stream 413 'The attachment exceeds 128 MB.'
    }
    $bytes = [IO.File]::ReadAllBytes($path)
    if (!(Test-CanvasMediaContent $bytes $mime)) {
        return Send-CanvasError $Stream 400 'The file contents do not match its extension.'
    }
    return @{Path=$path;Mime=$mime;Bytes=$bytes}
}

function Send-CanvasMedia($Stream,[string]$Folder,[string]$EncodedName) {
    # HTTP paths are encoded. The open API already receives a literal filename.
    $media = Read-CanvasMedia $Stream $Folder ([Uri]::UnescapeDataString($EncodedName))
    if ($media) { Send-HttpResponse $Stream 200 $media.Mime $media.Bytes }
}

function Save-CanvasMedia($Stream,$Data) {
    if ($Data['name'] -isnot [string] -or $Data['data'] -isnot [string] -or
        $Data['data'] -notmatch '^data:(image/(?:png|jpeg|gif|webp|bmp)|application/pdf);base64,') {
        return Send-CanvasError $Stream 400 'Choose a PNG, JPEG, GIF, WebP or BMP image, or a PDF paper.'
    }
    $mime = $Matches[1].ToLowerInvariant()
    $isPdf = $mime -eq 'application/pdf'
    $folder = if ($isPdf) { 'paper' } else { 'figure' }
    try { $bytes = [Convert]::FromBase64String($Data['data'].Substring($Matches[0].Length)) }
    catch { return Send-CanvasError $Stream 400 'The attachment data is incomplete.' }
    if (!$isPdf -and $bytes.Length -gt 24MB) {
        return Send-CanvasError $Stream 413 'Each image must be 24 MB or smaller.'
    }
    if (!(Test-CanvasMediaContent $bytes $mime)) {
        return Send-CanvasError $Stream 400 'The file contents do not match the selected format.'
    }
    $dir = [IO.Path]::Combine($PSScriptRoot,$folder)
    [void][IO.Directory]::CreateDirectory($dir)
    if ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint) {
        return Send-CanvasError $Stream 403 'Attachments must be stored in a real folder inside the project.'
    }
    # A title is plain text, not a path. Keep dots in titles such as "v1.2".
    $clean = ($Data['name'] -split '[/\\]')[-1] -replace '[:*?"<>|\x00-\x1F]','_'
    $stem = Get-CanvasStem $Data['title'] ([IO.Path]::GetFileNameWithoutExtension($clean).Trim(' ','.'))
    if (!$stem) { $stem = $folder }
    $ext = [IO.Path]::GetExtension($clean).ToLowerInvariant()
    if ($mediaTypes[$ext] -ne $mime) {
        $ext = if ($isPdf) { '.pdf' } elseif ($mime -eq 'image/jpeg') { '.jpg' } else { '.' + $mime.Substring(6) }
    }

    # All image formats share a sequence. Only reuse files in this title's sequence.
    $family = Get-CanvasFamily $stem
    $taken = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($path in $script:undoMedia.Keys) {
        if ($path.StartsWith("$folder/")) { [void]$taken.Add([IO.Path]::GetFileNameWithoutExtension($path)) }
    }
    foreach ($alias in (Read-CanvasAliases).Keys) {
        if ($alias.StartsWith("$folder/")) { [void]$taken.Add([IO.Path]::GetFileNameWithoutExtension($alias)) }
    }
    $digest = [Security.Cryptography.SHA256]::Create()
    try {
        $key = $null
        foreach ($file in [IO.DirectoryInfo]::new($dir).EnumerateFileSystemInfos()) {
            $baseName = [IO.Path]::GetFileNameWithoutExtension($file.Name)
            if ($baseName -notmatch $family -or !$mediaTypes.ContainsKey($file.Extension)) { continue }
            [void]$taken.Add($baseName)
            if ($file -isnot [IO.FileInfo] -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
                $file.Length -ne $bytes.Length -or $mediaTypes[$file.Extension] -ne $mime -or
                !(Test-CanvasMediaName $file.Name)) { continue }
            if (!$key) { $key = [BitConverter]::ToString($digest.ComputeHash($bytes)) }
            $reader = $file.OpenRead()
            try { $same = [BitConverter]::ToString($digest.ComputeHash($reader)) -ceq $key }
            finally { $reader.Dispose() }
            if ($same) { return Send-CanvasJson $Stream @{ok=$true;path="$folder/$($file.Name)"} }
        }
    } finally { $digest.Dispose() }
    $candidate = $stem
    for ($i=2; $taken.Contains($candidate); $i++) { $candidate = "$stem ($i)" }
    $leaf = "$candidate$ext"
    if (!(Test-CanvasMediaName $leaf)) { return Send-CanvasError $Stream 400 'Rename the file and try again.' }
    $dest = [IO.Path]::Combine($dir,$leaf)
    $writer = [IO.File]::Open($dest,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try { $writer.Write($bytes,0,$bytes.Length); $writer.Flush($true) }
    finally { $writer.Dispose() }
    $script:pendingUploads["$folder/$leaf"] = $true
    Send-CanvasJson $Stream @{ok=$true;path="$folder/$leaf"}
}

# Deletions are explicit edits. Never infer them from a missing node in an import
# or from files on disk. The undo pool is private to this service instance.
$script:pendingUploads = @{}
$script:undoMedia = @{}
$undoDir = [IO.Path]::Combine($PSScriptRoot,'.canvas-undo')
$script:ownsUndoDir = $false

function Get-CanvasMediaUse($Graph,$Aliases) {
    $use = @{all=@{};owned=@{}}
    if (!$Graph) { return $use }
    foreach ($board in $Graph['boards']) {
        foreach ($node in $board['nodes']) {
            if ($node['ref']) { continue }
            $owner = $node['id']
            foreach ($path in $node['images']) {
                if ($path -isnot [string] -or !$path.StartsWith('figure/',[StringComparison]::OrdinalIgnoreCase)) { continue }
                $path = 'figure/' + $path.Substring(7)
                if (!(Test-CanvasRelative $path)) { continue }
                if ($Aliases[$path]) { $path = $Aliases[$path] }
                $use.all[$path] = $true
                $use.owned["$owner|$path"] = $true
            }
            foreach ($link in $node['links']) {
                $path = $link['path']
                if ($path -isnot [string]) { continue }
                $managed = $false
                if ($link['kind'] -eq 'file') {
                    # Ordinary file links can pin a project file, but cannot authorize removal.
                    if ($path -match '^[a-zA-Z]:[\\/]') {
                        try { $path = [IO.Path]::GetFullPath($path) } catch { continue }
                        if (!$path.StartsWith($PSScriptRoot+'\',[StringComparison]::OrdinalIgnoreCase)) { continue }
                        $path = $path.Substring($PSScriptRoot.Length+1)
                    }
                    $path = $path.Replace('\','/')
                } elseif ($link['kind'] -eq 'paper' -and $path -like 'paper/*') {
                    $managed = !$link['manualPath']
                } else { continue }
                if ($path -match '^(figure|paper)/') {
                    $path = $Matches[1].ToLowerInvariant() + $path.Substring($Matches[1].Length)
                }
                if (!(Test-CanvasRelative $path)) { continue }
                if ($Aliases[$path]) { $path = $Aliases[$path] }
                $use.all[$path] = $true
                if ($managed) { $use.owned["$owner|$path"] = $true }
            }
        }
    }
    return $use
}

function Assert-CanvasFolder([string]$Directory) {
    if (![IO.Directory]::Exists($Directory) -or
        ([IO.File]::GetAttributes($Directory) -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Invalid attachment directory.'
    }
}

function Add-CanvasRemovalPlan($Plan,$Graph,$Saved,$Edits) {
    $Plan.removed = @{}
    $Plan.restored = @{}
    $Plan.kept = 0
    if (!$script:undoMedia.Count -and !$script:pendingUploads.Count -and !$Edits['remove']) { return }
    $current = Get-CanvasMediaUse $Graph $Plan.aliases
    $Plan.inUse = $current.all
    foreach ($path in $script:undoMedia.Keys) {
        # On undo, a rename may also be pending. In that case restore the source first.
        if (!$current.all[$path] -and !($Plan.aliases[$path] -and $current.all[$Plan.aliases[$path]])) { continue }
        $entry = $script:undoMedia[$path]
        Assert-CanvasFolder $undoDir
        Assert-CanvasFolder ([IO.Path]::GetDirectoryName($entry.original))
        if ([IO.File]::Exists($entry.original) -or
            ([IO.File]::GetAttributes($entry.temp) -band [IO.FileAttributes]::ReparsePoint)) {
            throw 'Cannot restore this attachment without a conflict.'
        }
        $Plan.restored[$path] = $entry
    }
    if (!$Edits['remove']) { return }
    $oldAliases = Get-CanvasAliases $Saved
    $before = Get-CanvasMediaUse $Saved $oldAliases
    $seen = @{}
    foreach ($edit in $Edits['remove']) {
        if ($edit -isnot [Collections.IDictionary] -or $edit['key'] -notmatch '^[a-zA-Z0-9_-]{1,100}$') { continue }
        foreach ($item in $edit['entries']) {
            if ($item -isnot [Collections.IDictionary] -or $item['path'] -isnot [string]) { continue }
            $path = $item['path']
            if (!(Test-CanvasRelative $path)) { continue }
            if ($oldAliases[$path]) { $path = $oldAliases[$path] }
            if ($seen[$path]) { continue }
            if (!$before.owned["$($item['id'])|$path"] -and !$script:pendingUploads[$path]) { continue }
            $seen[$path] = $true
            if ($current.all[$path] -or $Plan.aliases[$path]) { $Plan.kept++; continue }
            $source = [IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot,$path))
            if (![IO.File]::Exists($source)) { continue }
            Assert-CanvasFolder ([IO.Path]::GetDirectoryName($source))
            if ([IO.File]::GetAttributes($source) -band [IO.FileAttributes]::ReparsePoint) { throw 'Invalid attachment.' }
            $temp = [IO.Path]::Combine($undoDir,('.canvas-undo-'+[guid]::NewGuid().ToString('N')+'.tmp'))
            $Plan.removed[$path] = @{original=$source;temp=$temp;key=$edit['key']}
        }
    }
}

function Clear-CanvasUndo($History) {
    # Only expire temporary files created by successful removals in this process.
    foreach ($path in @($script:undoMedia.Keys)) {
        $entry = $script:undoMedia[$path]
        if ($History -contains $entry.key) { continue }
        try {
            Assert-CanvasFolder $undoDir
            if ([IO.File]::Exists($entry.temp)) {
                if ([IO.File]::GetAttributes($entry.temp) -band [IO.FileAttributes]::ReparsePoint) { continue }
                [IO.File]::Delete($entry.temp)
            }
            $script:undoMedia.Remove($path)
        } catch { Write-Warning $_.Exception.Message }
    }
    if ($script:ownsUndoDir -and !$script:undoMedia.Count) {
        try {
            Assert-CanvasFolder $undoDir
            [IO.Directory]::Delete($undoDir,$false)
            $script:ownsUndoDir = $false
        } catch { Write-Warning $_.Exception.Message }
    }
}

# Plan changes across all boards before touching a file. References share their source node.
function Get-CanvasMediaPlan($Graph,$Saved) {
    $aliases = Get-CanvasAliases $Saved
    $changes = [Collections.ArrayList]::new()
    $operations = [Collections.ArrayList]::new()
    $plan = @{changes=$changes;operations=$operations;aliases=$aliases}
    $pending = [Collections.ArrayList]::new()
    $keep = @{}
    $pinned = @{}
    foreach ($board in $Graph['boards']) {
        foreach ($node in $board['nodes']) {
            if ($node['ref']) { continue }
            $stem = Get-CanvasStem $node['title']
            $family = Get-CanvasFamily $stem
            $items = [Collections.ArrayList]::new()
            for ($i=0; $i -lt $node['images'].Length; $i++) {
                $path = $node['images'][$i]
                if ($path -is [string] -and $path.StartsWith('figure/')) {
                    [void]$items.Add(@{from=$path;index=$i})
                }
            }
            foreach ($link in $node['links']) {
                if ($link['kind'] -eq 'file') {
                    $pinned[([string]$link['path']).Replace('/','\')] = $true
                } elseif ($link['kind'] -eq 'paper' -and $link['path'] -like 'paper/*') {
                    [void]$items.Add(@{from=$link['path'];link=$link})
                }
            }
            foreach ($item in $items) {
                $from = $item.from
                if (!(Test-CanvasRelative $from)) { continue }
                $src = if ($aliases.ContainsKey($from)) { $aliases[$from] } else { $from }
                $name = [IO.Path]::GetFileNameWithoutExtension($src)
                $fixed = !$stem -or ($item.link -and $item.link['manualPath'])
                if ($fixed -or $name -cmatch $family) {
                    $keep[$src] = $true
                    if ($src -ceq $from -or $fixed) { continue }
                }
                $item.node = $node
                $item.src = $src
                $item.stem = $stem
                $item.order = $pending.Count
                $item.rank = if ($name -match ' \(([0-9]{1,8})\)$') { [int]$Matches[1] } else { 1 }
                [void]$pending.Add($item)
            }
        }
    }
    if (!$pending.Count) { return $plan }

    # A newly linked path may belong to another program. Only move files already
    # managed by this canvas; otherwise give the node a separate link or copy.
    $managed = @{}
    if ($Saved) {
        foreach ($board in $Saved['boards']) {
            foreach ($node in $board['nodes']) {
                foreach ($path in $node['images']) {
                    if ($path -is [string] -and $path.StartsWith('figure/')) { $managed[$path] = $true }
                }
                foreach ($link in $node['links']) {
                    if ($link['kind'] -eq 'paper' -and !$link['manualPath']) { $managed[$link['path']] = $true }
                }
            }
        }
    }
    $files = @{}
    $taken = @{}
    foreach ($folder in @('figure','paper')) {
        $dir = [IO.Path]::Combine($PSScriptRoot,$folder)
        if (![IO.Directory]::Exists($dir) -or ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint)) { continue }
        foreach ($file in [IO.DirectoryInfo]::new($dir).EnumerateFileSystemInfos()) {
            if (!$mediaTypes.ContainsKey($file.Extension)) { continue }
            $path = "$folder/$($file.Name)"
            $taken["$folder/$([IO.Path]::GetFileNameWithoutExtension($file.Name))"] = $path
            if ($file -is [IO.FileInfo] -and !($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                $files[$path] = $file.FullName
                if ($pinned.ContainsKey($file.FullName)) { $keep[$path] = $true }
            }
        }
    }
    # Until an undo expires, keep its original name available for restoration.
    foreach ($path in $script:undoMedia.Keys) {
        $taken[$path.Substring(0,$path.LastIndexOf('.'))] = $path
        $files[$path] = $script:undoMedia[$path].original
        $managed[$path] = $true
    }
    $reserved = @{}
    foreach ($key in $aliases.Keys) { $reserved[$key.Substring(0,$key.LastIndexOf('.'))] = $aliases[$key] }
    $assigned = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    $moved = @{}
    # Newer covers are displayed first. Sort old suffixes so (2) stays (2) on rename.
    foreach ($item in ($pending | Sort-Object { $_.rank },{ $_.order })) {
        $src = $item.src
        if (!$files.ContainsKey($src)) { continue }
        $folder = $src.Split('/')[0]
        $ext = [IO.Path]::GetExtension($src)
        $base = "$folder/$($item.stem)"
        $group = "$src|$base"
        if ($assigned.ContainsKey($group)) {
            $to = $assigned[$group]
        } elseif ([IO.Path]::GetFileNameWithoutExtension($src) -cmatch (Get-CanvasFamily $item.stem)) {
            $to = $src
        } else {
            $move = $managed[$src] -and !$keep[$src] -and !$moved[$src]
            $target = $base
            for ($i=2; ($taken[$target] -and !($move -and $taken[$target] -eq $src -and "$target$ext" -eq $src)) -or
                ($reserved[$target] -and $reserved[$target] -ne $src); $i++) {
                $target = "$base ($i)"
            }
            $to = "$target$ext"
            if (!(Test-CanvasRelative $to)) { throw 'Invalid media destination.' }
            $taken[$target] = $to
            $assigned[$group] = $to
            [void]$operations.Add(@{source=$files[$src];dest=[IO.Path]::GetFullPath([IO.Path]::Combine($PSScriptRoot,$to));move=$move})
            if ($move) { $moved[$src] = $to }
            $aliases.Remove($to)
        }
        if ($to -ceq $item.from) { continue }
        if ($item.link) {
            $label = $item.link['name']
            if (!$label -or $label -ceq [IO.Path]::GetFileName($item.from) -or
                $label -ceq [IO.Path]::GetFileNameWithoutExtension($item.from)) {
                $item.link['name'] = [IO.Path]::GetFileNameWithoutExtension($to)
            }
            $item.link['path'] = $to
        } else {
            $item.node['images'][$item.index] = $to
        }
        [void]$changes.Add(@{id=$item.node['id'];from=$item.from;to=$to})
    }
    # Flatten redirects so a link from an older open tab survives several title changes.
    foreach ($key in @($aliases.Keys)) {
        if ($moved[$aliases[$key]]) { $aliases[$key] = $moved[$aliases[$key]] }
    }
    foreach ($key in $moved.Keys) {
        if ($key -ne $moved[$key]) { $aliases[$key] = $moved[$key] }
    }
    return $plan
}

function Write-CanvasTransaction($Plan,[string]$TempFile) {
    $done = [Collections.ArrayList]::new()
    try {
        if ($Plan.removed.Count) {
            if (![IO.Directory]::Exists($undoDir)) {
                $dir = [IO.Directory]::CreateDirectory($undoDir)
                $script:ownsUndoDir = $true
                $dir.Attributes = $dir.Attributes -bor [IO.FileAttributes]::Hidden
            }
            Assert-CanvasFolder $undoDir
        }
        foreach ($entry in $Plan.restored.Values) {
            [IO.File]::Move($entry.temp,$entry.original)
            [void]$done.Add(@{source=$entry.temp;dest=$entry.original;move=$true})
        }
        # Create shared names first, while all the original files are still in place.
        foreach ($op in $Plan.operations) {
            if ($op.move) { continue }
            $linked = $false
            if ($op.source -notmatch '[\[\]]' -and $op.dest -notmatch '[\[\]]') {
                try {
                    [void](New-Item -ItemType HardLink -Path $op.dest -Target $op.source -ErrorAction Stop)
                    $linked = $true
                } catch { $linked = $false }
            }
            if (!$linked) { [IO.File]::Copy($op.source,$op.dest,$false) }
            [void]$done.Add($op)
        }
        foreach ($op in $Plan.operations) {
            if (!$op.move) { continue }
            [IO.File]::Move($op.source,$op.dest)
            [void]$done.Add($op)
        }
        foreach ($entry in $Plan.removed.Values) {
            [IO.File]::Move($entry.original,$entry.temp)
            [void]$done.Add(@{source=$entry.original;dest=$entry.temp;move=$true})
        }
        [IO.File]::Replace($TempFile,$indexPath,[Management.Automation.Language.NullString]::Value)
    } catch {
        # Undo only completed operations. No existing destination is ever overwritten.
        for ($i=$done.Count-1; $i -ge 0; $i--) {
            $op = $done[$i]
            if ($op.move) { [IO.File]::Move($op.dest,$op.source) }
            else { [IO.File]::Delete($op.dest) }
        }
        throw
    }
}

function Get-CanvasTitleGroups($Graph) {
    $groups = [Collections.Hashtable]::new([StringComparer]::OrdinalIgnoreCase)
    if (!$Graph) { return $groups }
    foreach ($board in $Graph['boards']) {
        foreach ($node in $board['nodes']) {
            if ($node['ref'] -or $node['title'] -isnot [string]) { continue }
            $key = $node['title'].Trim().Normalize()
            if (!$key) { continue }
            if (!$groups.ContainsKey($key)) {
                $groups[$key] = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
            }
            [void]$groups[$key].Add($node['id'])
        }
    }
    return $groups
}

# Keep only pre-existing groups, including for undo after a user resolves one.
$script:legacyTitles = $null
function Test-CanvasTitles($Graph,$Saved) {
    if ($null -eq $script:legacyTitles) {
        $script:legacyTitles = Get-CanvasTitleGroups $Saved
        foreach ($key in @($script:legacyTitles.psbase.Keys)) {
            if ($script:legacyTitles[$key].Count -lt 2) { $script:legacyTitles.Remove($key) }
        }
    }
    $groups = Get-CanvasTitleGroups $Graph
    foreach ($key in $groups.psbase.Keys) {
        if ($groups[$key].Count -lt 2) { continue }
        if (!$script:legacyTitles.ContainsKey($key) -or
            !$groups[$key].IsSubsetOf($script:legacyTitles[$key])) { return $false }
    }
    return $true
}

function Save-CanvasGraph($Stream,$Graph,[string]$RawJson) {
    if ($Graph -isnot [Collections.IDictionary] -or $Graph['version'] -ne 1 -or
        $Graph['revision'] -isnot [int] -or $Graph['revision'] -lt 1 -or
        $Graph['boards'] -isnot [array]) {
        return Send-CanvasError $Stream 400 'Invalid board data. The original file is unchanged.'
    }
    # Keep the page source intact outside the embedded JSON, even if a developer edited the UI.
    $html = [IO.File]::ReadAllText($indexPath,$utf8)
    $marker = '<script id="graph-data" type="application/json">'
    $offset = $html.IndexOf($marker,[StringComparison]::Ordinal)
    $begin = $offset + $marker.Length
    $end = $html.IndexOf('</script>',$begin,[StringComparison]::OrdinalIgnoreCase)
    if ($offset -lt 0 -or $end -lt $begin) {
        return Send-CanvasError $Stream 409 'Save stopped. The board data section is missing.'
    }
    $previous = $html.Substring($begin,$end-$begin).Trim()
    $revision = 0
    $saved = $null
    if ($previous -cne 'null') {
        $saved = $jsonParser.DeserializeObject($previous)
        if ($saved -isnot [Collections.IDictionary] -or $saved['revision'] -isnot [int]) {
            return Send-CanvasError $Stream 409 'Save stopped. The board version on disk is not recognized.'
        }
        $revision = $saved['revision']
    }
    if ($Graph['revision'] -ne ($revision+1)) {
        return Send-CanvasError $Stream 409 'Another tab saved changes. Export your current edits, then reload this page.'
    }
    if (!(Test-CanvasTitles $Graph $saved)) {
        return Send-CanvasError $Stream 409 'Node titles must be unique across boards. Choose a different title.'
    }
    $edits = $Graph['mediaEdits']
    $hasEdits = $Graph.ContainsKey('mediaEdits')
    if ($hasEdits) { [void]$Graph.Remove('mediaEdits') }
    if ($edits -isnot [Collections.IDictionary]) { $edits = @{} }
    $plan = Get-CanvasMediaPlan $Graph $saved
    Add-CanvasRemovalPlan $plan $Graph $saved $edits
    $hadAliases = $Graph.ContainsKey('mediaAliases')
    if ($hadAliases) { [void]$Graph.Remove('mediaAliases') }
    if ($plan.aliases.Count) { $Graph['mediaAliases'] = $plan.aliases }
    if ($hasEdits -or $plan.changes.Count -or $hadAliases -or $plan.aliases.Count) {
        $RawJson = $jsonParser.Serialize($Graph)
    }
    # Escaped literals cannot terminate a script element, even with HTML in a note.
    $safe = $RawJson.Replace('&','\u0026').Replace('<','\u003c').Replace('>','\u003e')
    if ($safe.Length -gt $maxBytes) {
        return Send-CanvasError $Stream 413 'The board exceeds the size limit. Compress images or link to files.'
    }
    $tmp = Join-Path $PSScriptRoot ('.canvas-' + [guid]::NewGuid().ToString('N') + '.tmp')
    $writer = [IO.File]::Open($tmp,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try {
        try {
            foreach ($piece in @($html.Substring(0,$begin), $safe, $html.Substring($end))) {
                $bytes = $utf8.GetBytes($piece)
                $writer.Write($bytes,0,$bytes.Length)
            }
            $writer.Flush($true)
        } finally { $writer.Dispose() }
        try { Write-CanvasTransaction $plan $tmp }
        catch [IO.IOException] {
            Write-Warning $_.Exception.Message
            return Send-CanvasError $Stream 409 'Save failed. Close any file in use, check the project folder, then retry.'
        }
    } finally {
        # Only a failed transaction can leave its own newly-created temporary file here.
        if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) }
    }
    foreach ($path in $plan.restored.Keys) { $script:undoMedia.Remove($path) }
    foreach ($path in $plan.removed.Keys) { $script:undoMedia[$path] = $plan.removed[$path] }
    foreach ($path in @($script:pendingUploads.Keys)) {
        if ($plan.inUse[$path] -or $plan.removed[$path]) { $script:pendingUploads.Remove($path) }
    }
    if ($edits['history'] -is [array]) { Clear-CanvasUndo $edits['history'] }
    Send-CanvasJson $Stream @{ok=$true;revision=$Graph['revision'];mediaChanges=$plan.changes.ToArray()
        mediaRemoved=$plan.removed.Count;mediaKept=$plan.kept;mediaRestored=$plan.restored.Count}
}

function Select-CanvasAttachment($Stream,[string]$Kind) {
    if ($Kind -notin @('file','folder')) { return Send-CanvasError $Stream 400 'Select a file or folder.' }
    Add-Type -AssemblyName System.Windows.Forms
    [Windows.Forms.Application]::EnableVisualStyles()
    $owner = [Windows.Forms.Form]::new()
    $owner.TopMost = $true
    $owner.ShowInTaskbar = $false
    $owner.Opacity = 0
    $path = ''
    if ($Kind -eq 'file') {
        $dialog = [Windows.Forms.OpenFileDialog]::new()
        $dialog.Title = 'Choose a local file to link'
        $dialog.RestoreDirectory = $true
        $dialog.DereferenceLinks = $false
    } else {
        $dialog = [Windows.Forms.FolderBrowserDialog]::new()
        $dialog.Description = 'Choose a local folder to link'
        $dialog.ShowNewFolderButton = $false
    }
    try {
        $owner.Show()
        if ($dialog.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) {
            if ($Kind -eq 'file') { $path = $dialog.FileName } else { $path = $dialog.SelectedPath }
        }
    } finally { $dialog.Dispose(); $owner.Dispose() }
    if ($Kind -eq 'file' -and $path -and [IO.Path]::GetExtension($path) -eq '.pdf' -and
        [IO.Path]::GetDirectoryName($path) -eq [IO.Path]::Combine($PSScriptRoot,'paper')) {
        $path = 'paper/' + [IO.Path]::GetFileName($path)
    }
    Send-CanvasJson $Stream @{ok=$true;path=$path}
}

function Start-CanvasWps([string]$Path) {
    try {
        # Use only the registered executable. Never run a registry command string.
        $key = 'HKEY_CLASSES_ROOT\KWPS.PDF.9\shell\open\command'
        $command = [Microsoft.Win32.Registry]::GetValue($key,'',$null)
        if (!$command -or $command -notmatch '^\s*"([A-Za-z]:\\[^"]+\\wps\.exe)"\s+/prometheus\s+/pdf\s+"%1"\s*$') { return $false }
        $exe = $Matches[1]
        if ([IO.DriveInfo]::new($exe.Substring(0,1)).DriveType -ne 'Fixed' -or ![IO.File]::Exists($exe)) { return $false }
        Start-Process -FilePath $exe -ArgumentList ('/prometheus /pdf "' + $Path + '"') -ErrorAction Stop
        return $true
    } catch { return $false }
}

function Open-CanvasAttachment($Stream,[string]$LocalPath,[bool]$PreferWps) {
    if ($LocalPath.StartsWith('paper/',[StringComparison]::Ordinal) -and (Test-CanvasRelative $LocalPath)) {
        $media = Read-CanvasMedia $Stream 'paper' $LocalPath.Substring(6)
        if (!$media) { return }
        $LocalPath = $media.Path
    }
    # Never pass user input to a shell. Only accept local drive paths, no UNC, devices or ADS.
    if ($LocalPath -notmatch '^[A-Za-z]:[\\/]' -or $LocalPath.Substring(2) -match '[:<>"|?*\x00-\x1F]') {
        return Send-CanvasError $Stream 400 'Enter a full path on a local drive.'
    }
    $path = [IO.Path]::GetFullPath($LocalPath)
    $drive = [IO.DriveInfo]::new($path.Substring(0,1))
    if ($drive.DriveType -notin @('Fixed','Removable','CDRom','Ram')) {
        return Send-CanvasError $Stream 403 'Choose a file or folder on a local drive.'
    }
    $explorer = Join-Path ([Environment]::GetFolderPath('Windows')) 'explorer.exe'
    $reveal = $false
    $fallback = $false
    if ([IO.Directory]::Exists($path)) {
        Start-Process -FilePath $explorer -ArgumentList ('"' + $path + '"')
    } elseif ([IO.File]::Exists($path)) {
        $viewable = @('.txt','.pdf','.docx','.xlsx','.pptx','.jpg','.jpeg','.png','.gif',
                      '.bmp','.tif','.tiff','.webp','.mp3','.wav','.mp4','.mov')
        $extension = [IO.Path]::GetExtension($path)
        if ($extension -in $viewable) {
            $tryWps = $PreferWps -and $extension -eq '.pdf'
            if (!$tryWps -or !(Start-CanvasWps $path)) {
                Start-Process -FilePath $path
                $fallback = $tryWps
            }
        } else {
            Start-Process -FilePath $explorer -ArgumentList ('/select,"' + $path + '"')
            $reveal = $true
        }
    } else { return Send-CanvasError $Stream 404 'File or folder not found. Check the path.' }
    Send-CanvasJson $Stream @{ok=$true;revealed=$reveal;fallback=$fallback}
}

# The listener accepts a single request per connection. A strict whitelist is used for all routes.
function Invoke-CanvasRequest($Client) {
    $Client.ReceiveTimeout = 12000
    $Client.SendTimeout = 15000
    $stream = $Client.GetStream()
    try {
        $buf = [byte[]]::new(16384)
        $used = 0
        do {
            if ($used -eq $buf.Length) { return Send-CanvasError $stream 400 'The request headers are too large.' }
            $n = $stream.Read($buf,$used,($buf.Length-$used))
            if ($n -eq 0) { return }
            $used += $n
            $head = $ascii.GetString($buf,0,$used)
            $split = $head.IndexOf(($crlf+$crlf),[StringComparison]::Ordinal)
        } while ($split -lt 0)
        $lines = $head.Substring(0,$split) -split $crlf
        $request = $lines[0].Split(' ')
        $verb = $request[0]
        $route = $request[1].Split('?')[0]
        $headers = @{}
        for ($i=1; $i -lt $lines.Count; $i++) {
            $pair = $lines[$i] -split ':',2
            if ($pair.Count -ne 2) { return Send-CanvasError $stream 400 'Invalid request header.' }
            $name = $pair[0].Trim()
            if ($name -in @('host','origin','content-length','transfer-encoding') -and $headers.ContainsKey($name)) {
                return Send-CanvasError $stream 400 'Duplicate request header.'
            }
            $headers[$name] = $pair[1].Trim()
        }
        if ($headers['Host'] -ne "127.0.0.1:$Port") { return Send-CanvasError $stream 403 'Only local connections are allowed.' }
        if ($verb -eq 'GET') {
            if ($route -eq '/') { $route='/index.html' }
            if ($route -cmatch '^/(figure|paper)/([^/]+)\z') {
                return Send-CanvasMedia $stream $Matches[1] $Matches[2]
            }
            if (!$staticFiles.ContainsKey($route)) { return Send-CanvasError $stream 404 'Resource not found.' }
            $file = Join-Path $PSScriptRoot $route.Substring(1)
            return Send-HttpResponse $stream 200 $staticFiles[$route] ([IO.File]::ReadAllBytes($file))
        }
        if ($verb -ne 'POST') { return Send-CanvasError $stream 405 'Invalid request method.' }
        if ($headers['Origin'] -ne $origin -or $headers['X-Canvas'] -ne '1' -or
            $headers['Content-Type'] -notmatch '^application/json(?:\s*;|$)' -or
            ($headers.ContainsKey('Sec-Fetch-Site') -and $headers['Sec-Fetch-Site'] -ne 'same-origin')) {
            return Send-CanvasError $stream 403 'Only requests from this page are allowed.'
        }
        if ($headers.ContainsKey('Transfer-Encoding') -or $headers['Content-Length'] -notmatch '^\d{1,10}$') {
            return Send-CanvasError $stream 400 'Invalid request length.'
        }
        if ([long]$headers['Content-Length'] -gt $maxBytes) {
            return Send-CanvasError $stream 413 'The board exceeds 128 MB. Compress images or link to files.'
        }
        if ($headers['Expect'] -eq '100-continue') {
            $go = $ascii.GetBytes("HTTP/1.1 100 Continue$crlf$crlf")
            $stream.Write($go,0,$go.Length)
        }
        $length = [int]$headers['Content-Length']
        $payload = [byte[]]::new($length)
        $offset = $split+4
        $received = [Math]::Min($length,($used-$offset))
        [Buffer]::BlockCopy($buf,$offset,$payload,0,$received)
        while ($received -lt $length) {
            $n = $stream.Read($payload,$received,($length-$received))
            if ($n -eq 0) { return }
            $received += $n
        }
        try {
            $raw = $utf8.GetString($payload)
            $data = $jsonParser.DeserializeObject($raw)
            if ($data -isnot [Collections.IDictionary]) { throw 'Invalid object' }
        } catch { return Send-CanvasError $stream 400 'Could not read the request data.' }
        switch ($route) {
            '/api/save' { Save-CanvasGraph $stream $data $raw }
            '/api/media' { Save-CanvasMedia $stream $data }
            '/api/pick' { Select-CanvasAttachment $stream $data['kind'] }
            '/api/open' { Open-CanvasAttachment $stream $data['path'] ($data['preferWps'] -is [bool] -and $data['preferWps']) }
            default { Send-CanvasError $stream 404 'Endpoint not found.' }
        }
    } catch {
        Write-Warning $_.Exception.Message
        try { Send-CanvasError $stream 500 'Local operation failed. Check the service window for details.' } catch {}
    }
}

# Reopening the launcher targets the same project instead of starting a second writer.
$hash = [Security.Cryptography.SHA256]::Create()
try { $project = [BitConverter]::ToString($hash.ComputeHash($utf8.GetBytes($indexPath.ToUpperInvariant()))) }
finally { $hash.Dispose() }
$mutex = [Threading.Mutex]::new($false,("Local\KnowledgeCanvas-" + $project))
try { $locked = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
if (!$locked) {
    $mutex.Dispose()
    if ($NoBrowser) { throw 'Knowledge Canvas is already running for this project.' }
    Start-Process "$origin/"
    return
}
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$Port)
$waiting = [Collections.ArrayList]::new()
try {
    $listener.ExclusiveAddressUse = $true
    try { $listener.Start() } catch { throw "Port $Port is unavailable. Close the program using it or choose another port with -Port." }
    Write-Host "Knowledge Canvas is running at   $origin/" -ForegroundColor Cyan
    Write-Host 'Keep this window open. When the page shows Saved, press Ctrl+C or close this window to exit.'
    if (!$NoBrowser) { Start-Process "$origin/" }
    while ($true) {
        if ($listener.Pending() -and $waiting.Count -lt 32) {
            [void]$waiting.Add(@{client=$listener.AcceptTcpClient();time=[datetime]::UtcNow})
        }
        # Browsers preconnect idle sockets. Do not block a real request on an idle one.
        for ($i=$waiting.Count-1; $i -ge 0; $i--) {
            $item = $waiting[$i]
            $client = $item.client
            try {
                if ($client.Available -gt 0) { Invoke-CanvasRequest $client }
                elseif (([datetime]::UtcNow-$item.time).TotalSeconds -lt 8) { continue }
            } catch { Write-Warning $_.Exception.Message }
            $client.Close()
            $waiting.RemoveAt($i)
        }
        Start-Sleep -Milliseconds 15
    }
} finally {
    foreach ($item in $waiting) { $item.client.Close() }
    $listener.Stop()
    Clear-CanvasUndo @()
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
