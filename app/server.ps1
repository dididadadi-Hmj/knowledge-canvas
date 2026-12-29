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

function Send-CanvasMedia($Stream,[string]$Folder,[string]$EncodedName) {
    # Decode only the filename, then reject separators, device names and links.
    $leaf = [Uri]::UnescapeDataString($EncodedName)
    if (!(Test-CanvasMediaName $leaf)) { return Send-CanvasError $Stream 400 '资源文件名无效。' }
    $mime = $mediaTypes[[IO.Path]::GetExtension($leaf)]
    if (($Folder -eq 'paper') -ne ($mime -eq 'application/pdf')) {
        return Send-CanvasError $Stream 400 '资源与目录不匹配。'
    }
    $dir = [IO.Path]::Combine($PSScriptRoot,$Folder)
    $path = [IO.Path]::Combine($dir,$leaf)
    if (![IO.Directory]::Exists($dir) -or
        ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint) -or
        ![IO.File]::Exists($path) -or
        ([IO.File]::GetAttributes($path) -band [IO.FileAttributes]::ReparsePoint)) {
        return Send-CanvasError $Stream 404 '找不到图片或论文，请检查相对路径。'
    }
    if ([IO.FileInfo]::new($path).Length -gt $maxBytes) {
        return Send-CanvasError $Stream 413 '资源文件超过 128 MB。'
    }
    $bytes = [IO.File]::ReadAllBytes($path)
    if (!(Test-CanvasMediaContent $bytes $mime)) {
        return Send-CanvasError $Stream 400 '文件内容与扩展名不匹配。'
    }
    Send-HttpResponse $Stream 200 $mime $bytes
}

function Save-CanvasMedia($Stream,$Data) {
    if ($Data['name'] -isnot [string] -or $Data['data'] -isnot [string] -or
        $Data['data'] -notmatch '^data:(image/(?:png|jpeg|gif|webp|bmp)|application/pdf);base64,') {
        return Send-CanvasError $Stream 400 '请提供 PNG、JPEG、GIF、WebP、BMP 图片或 PDF 论文。'
    }
    $mime = $Matches[1].ToLowerInvariant()
    $isPdf = $mime -eq 'application/pdf'
    $folder = if ($isPdf) { 'paper' } else { 'figure' }
    try { $bytes = [Convert]::FromBase64String($Data['data'].Substring($Matches[0].Length)) }
    catch { return Send-CanvasError $Stream 400 '资源数据不完整。' }
    if (!$isPdf -and $bytes.Length -gt 24MB) {
        return Send-CanvasError $Stream 413 '单张图片请控制在 24 MB 以内。'
    }
    if (!(Test-CanvasMediaContent $bytes $mime)) {
        return Send-CanvasError $Stream 400 '文件内容与所选格式不匹配。'
    }
    $dir = [IO.Path]::Combine($PSScriptRoot,$folder)
    [void][IO.Directory]::CreateDirectory($dir)
    if ([IO.File]::GetAttributes($dir) -band [IO.FileAttributes]::ReparsePoint) {
        return Send-CanvasError $Stream 403 '资源目录必须是项目内的实际文件夹。'
    }
    # Reuse byte-identical local files even if the upload has a different name.
    $digest = [Security.Cryptography.SHA256]::Create()
    try {
        $key = [BitConverter]::ToString($digest.ComputeHash($bytes))
        foreach ($file in [IO.DirectoryInfo]::new($dir).EnumerateFiles()) {
            if (($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
                $file.Length -ne $bytes.Length -or $mediaTypes[$file.Extension] -ne $mime -or
                !(Test-CanvasMediaName $file.Name)) { continue }
            $reader = $file.OpenRead()
            try { $same = [BitConverter]::ToString($digest.ComputeHash($reader)) -ceq $key }
            finally { $reader.Dispose() }
            if ($same) { return Send-CanvasJson $Stream @{ok=$true;path="$folder/$($file.Name)"} }
        }
    } finally { $digest.Dispose() }
    $clean = ($Data['name'] -split '[/\\]')[-1] -replace '[:*?"<>|\x00-\x1F]','_'
    $stem = [IO.Path]::GetFileNameWithoutExtension($clean).Trim(' ','.')
    if (!$stem) { $stem = $folder }
    if ($stem -match $reservedName) { $stem = "_$stem" }
    if ($stem.Length -gt 96) { $stem = $stem.Substring(0,96) -replace '\p{Cs}\z','' }
    $ext = [IO.Path]::GetExtension($clean).ToLowerInvariant()
    if ($mediaTypes[$ext] -ne $mime) {
        $ext = if ($isPdf) { '.pdf' } elseif ($mime -eq 'image/jpeg') { '.jpg' } else { '.' + $mime.Substring(6) }
    }
    $leaf = "$stem$ext"
    for ($i=2; [IO.File]::Exists([IO.Path]::Combine($dir,$leaf)) -or [IO.Directory]::Exists([IO.Path]::Combine($dir,$leaf)); $i++) {
        $leaf = "$stem ($i)$ext"
    }
    if (!(Test-CanvasMediaName $leaf)) { return Send-CanvasError $Stream 400 '请更换文件名后重试。' }
    $dest = [IO.Path]::Combine($dir,$leaf)
    $writer = [IO.File]::Open($dest,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try { $writer.Write($bytes,0,$bytes.Length); $writer.Flush($true) }
    finally { $writer.Dispose() }
    Send-CanvasJson $Stream @{ok=$true;path="$folder/$leaf"}
}

function Save-CanvasGraph($Stream,$Graph,[string]$RawJson) {
    if ($Graph -isnot [Collections.IDictionary] -or $Graph['version'] -ne 1 -or
        $Graph['revision'] -isnot [int] -or $Graph['revision'] -lt 1 -or
        $Graph['boards'] -isnot [array]) {
        return Send-CanvasError $Stream 400 '画布数据格式不正确，已保留原文件。'
    }
    # Keep the page source intact outside the embedded JSON, even if a developer edited the UI.
    $html = [IO.File]::ReadAllText($indexPath,$utf8)
    $marker = '<script id="graph-data" type="application/json">'
    $offset = $html.IndexOf($marker,[StringComparison]::Ordinal)
    $begin = $offset + $marker.Length
    $end = $html.IndexOf('</script>',$begin,[StringComparison]::OrdinalIgnoreCase)
    if ($offset -lt 0 -or $end -lt $begin) {
        return Send-CanvasError $Stream 409 '未找到画布数据区，已停止写入。'
    }
    $previous = $html.Substring($begin,$end-$begin).Trim()
    $revision = 0
    if ($previous -cne 'null') {
        $saved = $jsonParser.DeserializeObject($previous)
        if ($saved -isnot [Collections.IDictionary] -or $saved['revision'] -isnot [int]) {
            return Send-CanvasError $Stream 409 '磁盘中的画布版本无法识别，已停止写入。'
        }
        $revision = $saved['revision']
    }
    if ($Graph['revision'] -ne ($revision+1)) {
        return Send-CanvasError $Stream 409 '另一个页面已更新画布，请先导出当前编辑，再刷新页面。'
    }
    # Escaped literals cannot terminate a script element, even with HTML in a note.
    $safe = $RawJson.Replace('&','\u0026').Replace('<','\u003c').Replace('>','\u003e')
    if ($safe.Length -gt $maxBytes) {
        return Send-CanvasError $Stream 413 '画布超过容量上限，请压缩图片或改用文件链接。'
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
        [IO.File]::Replace($tmp,$indexPath,[Management.Automation.Language.NullString]::Value)
    } finally {
        # Only a failed transaction can leave its own newly-created temporary file here.
        if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) }
    }
    Send-CanvasJson $Stream @{ok=$true;revision=$Graph['revision']}
}

function Select-CanvasAttachment($Stream,[string]$Kind) {
    if ($Kind -notin @('file','folder')) { return Send-CanvasError $Stream 400 '请选择文件或文件夹。' }
    Add-Type -AssemblyName System.Windows.Forms
    [Windows.Forms.Application]::EnableVisualStyles()
    $owner = [Windows.Forms.Form]::new()
    $owner.TopMost = $true
    $owner.ShowInTaskbar = $false
    $owner.Opacity = 0
    $path = ''
    if ($Kind -eq 'file') {
        $dialog = [Windows.Forms.OpenFileDialog]::new()
        $dialog.Title = '选择要关联的本地文件'
        $dialog.RestoreDirectory = $true
        $dialog.DereferenceLinks = $false
    } else {
        $dialog = [Windows.Forms.FolderBrowserDialog]::new()
        $dialog.Description = '选择要关联的本地文件夹'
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

function Open-CanvasAttachment($Stream,[string]$LocalPath) {
    # Never pass user input to a shell. Only accept local drive paths, no UNC, devices or ADS.
    if ($LocalPath -notmatch '^[A-Za-z]:[\\/]' -or $LocalPath.Substring(2) -match '[:<>"|?*\x00-\x1F]') {
        return Send-CanvasError $Stream 400 '请使用本机磁盘上的完整路径。'
    }
    $path = [IO.Path]::GetFullPath($LocalPath)
    $drive = [IO.DriveInfo]::new($path.Substring(0,1))
    if ($drive.DriveType -notin @('Fixed','Removable','CDRom','Ram')) {
        return Send-CanvasError $Stream 403 '仅支持本机磁盘上的文件和文件夹。'
    }
    $explorer = Join-Path ([Environment]::GetFolderPath('Windows')) 'explorer.exe'
    $reveal = $false
    if ([IO.Directory]::Exists($path)) {
        Start-Process -FilePath $explorer -ArgumentList ('"' + $path + '"')
    } elseif ([IO.File]::Exists($path)) {
        $viewable = @('.txt','.pdf','.docx','.xlsx','.pptx','.jpg','.jpeg','.png','.gif',
                      '.bmp','.tif','.tiff','.webp','.mp3','.wav','.mp4','.mov')
        if ([IO.Path]::GetExtension($path) -in $viewable) {
            Start-Process -FilePath $path
        } else {
            Start-Process -FilePath $explorer -ArgumentList ('/select,"' + $path + '"')
            $reveal = $true
        }
    } else { return Send-CanvasError $Stream 404 '找不到这个文件或文件夹，请检查路径。' }
    Send-CanvasJson $Stream @{ok=$true;revealed=$reveal}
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
            if ($used -eq $buf.Length) { return Send-CanvasError $stream 400 '请求头过长。' }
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
            if ($pair.Count -ne 2) { return Send-CanvasError $stream 400 '请求头无效。' }
            $name = $pair[0].Trim()
            if ($name -in @('host','origin','content-length','transfer-encoding') -and $headers.ContainsKey($name)) {
                return Send-CanvasError $stream 400 '请求头重复。'
            }
            $headers[$name] = $pair[1].Trim()
        }
        if ($headers['Host'] -ne "127.0.0.1:$Port") { return Send-CanvasError $stream 403 '仅支持本机连接。' }
        if ($verb -eq 'GET') {
            if ($route -eq '/') { $route='/index.html' }
            if ($route -cmatch '^/(figure|paper)/([^/]+)\z') {
                return Send-CanvasMedia $stream $Matches[1] $Matches[2]
            }
            if (!$staticFiles.ContainsKey($route)) { return Send-CanvasError $stream 404 '资源不存在。' }
            $file = Join-Path $PSScriptRoot $route.Substring(1)
            return Send-HttpResponse $stream 200 $staticFiles[$route] ([IO.File]::ReadAllBytes($file))
        }
        if ($verb -ne 'POST') { return Send-CanvasError $stream 405 '请求方法无效。' }
        if ($headers['Origin'] -ne $origin -or $headers['X-Canvas'] -ne '1' -or
            $headers['Content-Type'] -notmatch '^application/json(?:\s*;|$)' -or
            ($headers.ContainsKey('Sec-Fetch-Site') -and $headers['Sec-Fetch-Site'] -ne 'same-origin')) {
            return Send-CanvasError $stream 403 '仅接受本页面的操作。'
        }
        if ($headers.ContainsKey('Transfer-Encoding') -or $headers['Content-Length'] -notmatch '^\d{1,10}$') {
            return Send-CanvasError $stream 400 '请求长度无效。'
        }
        if ([long]$headers['Content-Length'] -gt $maxBytes) {
            return Send-CanvasError $stream 413 '画布超过 128 MB，请压缩图片或改用文件链接。'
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
        } catch { return Send-CanvasError $stream 400 '无法读取请求数据。' }
        switch ($route) {
            '/api/save' { Save-CanvasGraph $stream $data $raw }
            '/api/media' { Save-CanvasMedia $stream $data }
            '/api/pick' { Select-CanvasAttachment $stream $data['kind'] }
            '/api/open' { Open-CanvasAttachment $stream $data['path'] }
            default { Send-CanvasError $stream 404 '接口不存在。' }
        }
    } catch {
        Write-Warning $_.Exception.Message
        try { Send-CanvasError $stream 500 '本机操作未完成，请检查服务窗口中的提示。' } catch {}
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
    if ($NoBrowser) { throw '此知识画布已经启动。' }
    Start-Process "$origin/"
    return
}
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$Port)
$waiting = [Collections.ArrayList]::new()
try {
    $listener.ExclusiveAddressUse = $true
    try { $listener.Start() } catch { throw "无法使用本地端口 $Port，请关闭占用该端口的程序或用 -Port 指定其他端口。" }
    Write-Host "知识画布已启动   $origin/" -ForegroundColor Cyan
    Write-Host '使用期间请保留此窗口。确认页面显示已保存后，按 Ctrl+C 或关闭此窗口即可退出。'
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
    $mutex.ReleaseMutex()
    $mutex.Dispose()
}
