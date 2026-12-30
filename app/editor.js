// Editor and menus. Board content and view state are saved locally with the graph.
function closeEditor(){
  if(motion?.pan)finishMotion();
  selectionInfo=null;pendingTextEdit=null;
  if(typeBar.parentNode===editor)$('main').append(typeBar);
  editor.hidden=true;activePanel=null;lastEdit='';
  if(shiftX||shiftY){shiftX=shiftY=0;transform()}
}
function button(icon,label,act,cls=''){
  return '<button type="button" class="'+cls+'" data-cmd="'+act+'">'+(icon?ico(icon,16):'')+esc(label)+'</button>';
}
function popup(x,y,items){
  menu.innerHTML=items.map((a,i)=>a?button(a[0],a[1],i,a[3]):'<hr>').join('');
  menu.hidden=false;
  menu.style.left=clamp(x,7,innerWidth-menu.offsetWidth-9)+'px';
  menu.style.top=clamp(y,7,innerHeight-menu.offsetHeight-9)+'px';
  menu.onclick=e=>{
    const b=e.target.closest('[data-cmd]');if(!b)return;
    menu.hidden=true;items[+b.dataset.cmd][2]();
  };
}
function at(el,items){const r=el.getBoundingClientRect();popup(r.left,r.bottom+5,items)}
function dialog(title,body,init=()=>{}){
  if(modal.open)modal.close();
  modal.innerHTML='<div class="heading"><strong>'+esc(title)+'</strong><button data-dismiss title="Close">'+ico('x')+'</button></div><div class="dialog-body">'+body+'</div>';
  modal.querySelector('[data-dismiss]').onclick=()=>modal.close();
  modal.showModal();init();
}
function inputDialog(title,initial,accept,ok='OK'){
  dialog(title,'<form id="promptForm"><input required maxlength="100" id="promptValue" value="'+esc(initial)+'"><div class="dialog-actions"><button type="button" id="cancel">Cancel</button><button class="primary">'+ok+'</button></div></form>',()=>{
    $('#cancel').onclick=()=>modal.close();
    $('#promptForm').onsubmit=e=>{e.preventDefault();const value=$('#promptValue').value.trim();if(value){modal.close();accept(value)}};
    $('#promptValue').select();
  });
}
function confirmAction(title,detail,action,ok='OK'){
  dialog(title,'<p>'+esc(detail)+'</p><div class="dialog-actions">'+button('','Cancel','cancel')+button('',ok,'ok','primary')+'</div>',()=>{
    $('#modal [data-cmd=cancel]').onclick=()=>modal.close();
    $('#modal [data-cmd=ok]').onclick=()=>{modal.close();action()};
  });
}
function swatches(obj){
  return '<div class="swatches">'+Object.entries(colors).map(([key,v],i)=>'<button data-color="'+key+'" style="--swatch:'+v+'" title="'+['Purple','Blue','Green','Orange','Red','Gray','Yellow'][i]+'">'+(obj.color===key?ico('check',16):'')+'</button>').join('')+'</div>';
}
function dropdown(label,key,value,choices){
  return '<label class="field">'+label+'<select data-field="'+key+'">'+Object.entries(choices).map(([id,name])=>'<option value="'+id+'" '+(value==id?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}
function field(label,key,value,rows=0,placeholder=''){
  return '<label class="field">'+label+(rows?'<textarea rows="'+rows+'" placeholder="'+esc(placeholder)+'" data-field="'+key+'">'+esc(value)+'</textarea>':'<input placeholder="'+esc(placeholder)+'" data-field="'+key+'" value="'+esc(value)+'">')+'</label>';
}
function heading(text,extra=''){
  return '<div class="heading"><strong>'+text+'</strong>'+extra+'<button data-cmd="close" title="Done editing">'+ico('x')+'</button></div>';
}
function mode(n,value){
  const before=n.mode;
  const levels=['compact','preview','full'];
  if(!n.openedFrom&&levels.indexOf(value)>levels.indexOf(before)){
    n.openedFrom={mode:before,w:n.w,h:n.h};
  }else if(n.openedFrom&&levels.indexOf(value)<=levels.indexOf(n.openedFrom.mode)){
    delete n.openedFrom;
  }
  n[before+'Height']=n.baseH??n.h;delete n.baseH;n.mode=value;
  n.h=n[value+'Height']||(value==='compact'?62:value==='full'?370:pictures(content(n)).length?219:n.child?168:127);
}
const displayModes={compact:'Compact',preview:'Preview',full:'Full'};
function setNodeMode(n,value){
  if(!n||!Object.hasOwn(displayModes,value)||(!n.parts&&value===n.mode))return;
  mark();
  delete n.parts;
  if(n.mode!==value)mode(n,value);
  const editing=activePanel?.type==='node'&&activePanel.id===n.id;
  if(n.id===selected&&!partsFor(n)[typePart])typePart='title';
  redrawNodeMode(n,editing);
  if(n.locked&&n.openedFrom&&current().nodes.some(o=>o!==n&&o.locked&&overlaps(n,o))){
    toast('Two locked nodes overlap. Unlock one to let it move aside.');
  }
}
const textNames={title:'Title',summary:'Summary',note:'Content'};
// Disjoint runs use the same UTF-16 offsets as browser selections. Raw text stays
// plain, including Markdown and formulas. No pasted HTML is persisted.
const inlineKeys=['bold','italic','underline','family','size','ink'];
function cleanRunStyle(f){
  const safe={};
  for(const k of ['bold','italic','underline'])if(typeof f?.[k]==='boolean')safe[k]=f[k];
  if(Number.isFinite(f?.size))safe.size=clamp(f.size,8,120);
  if(typeof f?.family==='string'&&Object.hasOwn(families,f.family))safe.family=f.family;
  if(typeof f?.ink==='string'&&/^#[\da-f]{6}$/i.test(f.ink))safe.ink=f.ink;
  return safe;
}
function appendRun(out,start,end,style){
  if(start>=end||!style)return;
  const f=cleanRunStyle(style);
  if(!Object.keys(f).length)return;
  const previous=out.at(-1);
  if(previous?.end===start&&JSON.stringify(previous.style)===JSON.stringify(f))previous.end=end;
  else out.push({start,end,style:f});
}
function saveRuns(v,part,out){
  if(out.length){v.runs??={};v.runs[part]=out}
  else if(v.runs){delete v.runs[part];if(!Object.keys(v.runs).length)delete v.runs}
}
function setSpan(v,part,start,end,key,value){
  const runs=v.runs?.[part]||[],out=[];
  const cuts=[...new Set([start,end,...runs.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b);
  let j=0;
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i];
    while(j<runs.length&&runs[j].end<=l)j++;
    let f=runs[j]?.start<=l?runs[j].style:null;
    if(l>=start&&r<=end)f=key==='reset'?null:{...f,[key]:value};
    appendRun(out,l,r,f);
  }
  saveRuns(v,part,out);
}
function rebaseRuns(v,part,newText,edit){
  const runs=v.runs?.[part];if(!runs?.length)return;
  const old=v[part]||'';if(old===newText)return;
  let left=0,right=old.length,tail=newText.length;
  // The pre-edit selection disambiguates typing within repeated words.
  if(edit&&newText.length>=old.length-(edit.end-edit.start)&&
     newText.startsWith(old.slice(0,edit.start))&&newText.endsWith(old.slice(edit.end))){
    left=edit.start;right=edit.end;tail=newText.length-(old.length-right);
  }else{
    while(left<right&&left<tail&&old[left]===newText[left])left++;
    while(right>left&&tail>left&&old[right-1]===newText[tail-1]){right--;tail--}
  }
  const out=[],delta=newText.length-old.length;
  for(const r of runs)appendRun(out,r.start,Math.min(left,r.end),r.style);
  const inside=runs.find(r=>r.start<=left&&r.end>=right&&(left!==right||r.start<left&&left<r.end));
  if(inside)appendRun(out,left,tail,inside.style);
  for(const r of runs)appendRun(out,Math.max(right,r.start)+delta,r.end+delta,r.style);
  saveRuns(v,part,out);
}
function spanHTML(text,style,writing=false){
  const f=cleanRunStyle(style),rules=[];
  if(f.bold!=null)rules.push('font-weight:'+(f.bold?700:400));
  if(f.italic!=null)rules.push('font-style:'+(f.italic?'italic':'normal'));
  if(f.underline!=null)rules.push('text-decoration:'+(f.underline?'underline':'none'));
  if(f.ink)rules.push('color:'+f.ink);
  if(f.family)rules.push('font-family:'+families[f.family][1]);
  if(f.size)rules.push('font-size:'+(writing?Math.min(40,f.size):f.size)+'px');
  return '<span '+(f.size?'data-run-size="'+f.size+'" ':'')+'style="'+esc(rules.join(';'))+'">'+text+'</span>';
}
function inlineText(text,runs,start=0,end=text.length,writing=false){
  let out='',cursor=start;
  for(const r of runs){
    if(r.end<=start)continue;
    if(r.start>=end)break;
    const left=Math.max(cursor,r.start),right=Math.min(end,r.end);
    out+=esc(text.slice(cursor,left))+spanHTML(esc(text.slice(left,right)),r.style,writing);
    cursor=right;
  }
  return out+esc(text.slice(cursor,end));
}
function renderText(n,part,writing=false){
  const v=content(n),text=v[part]||'';
  let runs=v.runs?.[part]||[];
  // A descendant cannot cancel an ancestor's CSS underline. Apply it per run.
  if(styleOf(n,part).underline){
    const decorated=[];
    let cursor=0;
    for(const r of runs){
      appendRun(decorated,cursor,r.start,{underline:true});
      appendRun(decorated,r.start,r.end,{underline:true,...r.style});
      cursor=r.end;
    }
    appendRun(decorated,cursor,text.length,{underline:true});
    runs=decorated;
  }
  if(writing||part==='title')return inlineText(text,runs,0,text.length,writing)+(writing&&text.endsWith('\n')?'<br>':'');
  return rich(text,runs);
}
let selectionInfo=null,pendingTextEdit=null;
function writerFor(part){return editor.querySelector('.writer[data-field="'+part+'"]')}
function writerText(box){
  // A blank line can be a <div><br></div>. Count the block boundary
  // once, ignoring its trailing caret placeholder.
  if(!box.querySelector('br,div,p'))return box.textContent;
  let text='',previousBlock=false;
  for(const child of box.childNodes){
    const block=child.nodeName==='DIV'||child.nodeName==='P';
    if(child.previousSibling&&(block||previousBlock))text+='\n';
    if(child.nodeType===Node.TEXT_NODE)text+=child.data;
    else if(child.nodeName==='BR'){if(child.nextSibling&&!child.nextSibling.matches?.('div,p'))text+='\n'}
    else if(child.nodeType===Node.ELEMENT_NODE)text+=writerText(child);
    previousBlock=block;
  }
  return text;
}
function readOffsets(box){
  const selection=window.getSelection();
  if(!selection?.rangeCount)return null;
  const r=selection.getRangeAt(0);
  if(!box.contains(r.startContainer)||!box.contains(r.endContainer))return null;
  const pre=document.createRange();
  pre.selectNodeContents(box);pre.setEnd(r.startContainer,r.startOffset);
  const start=pre.toString().length;
  return {start,end:start+r.toString().length};
}
function restoreOffsets(box,start,end){
  const nodes=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);
  const r=document.createRange();r.selectNodeContents(box);
  let cursor=0,found=false;
  while(nodes.nextNode()){
    const t=nodes.currentNode;
    if(!found&&start<=cursor+t.length){r.setStart(t,Math.max(0,start-cursor));found=true}
    if(end<=cursor+t.length){r.setEnd(t,Math.max(0,end-cursor));break}
    cursor+=t.length;
  }
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);
}
function focusWriter(part,all=false){
  const box=writerFor(part);if(!box)return;
  box.focus();const len=box.textContent.length;
  restoreOffsets(box,all?0:len,len);
}
function rememberSelection(){
  const box=document.activeElement;
  if(!box?.matches('.writer')||!editor.contains(box)||box.getAttribute('aria-invalid')==='true')return;
  const offsets=readOffsets(box);if(!offsets)return;
  const key=box.dataset.field;
  const next=offsets.start===offsets.end?null:{id:selected,part:key,...offsets};
  if(key!==typePart||JSON.stringify(next)!==JSON.stringify(selectionInfo)){
    typePart=key;selectionInfo=next;updateTypeBar();
  }
}
function paintWriter(n,part,restore){
  const box=writerFor(part);if(!box)return;
  const top=box.scrollTop;
  box.innerHTML=renderText(n,part,true);
  formatText(box,n,part);
  if(restore)restoreOffsets(box,restore.start,restore.end);
  box.scrollTop=top;
}
function updateCardText(el,n,part){
  const text=el?.querySelector(part==='title'?'.node-head strong':part==='summary'?'.summary':'.long-note');
  if(!text)return false;
  text.innerHTML=renderText(n,part);
  updateReading(el,n);
  return true;
}
function editSpan(info,key,value,live){
  const {obj,part,range}=info,v=content(obj);
  const {start,end}=range;
  mark('span-'+obj.id+part+'-'+start+'-'+end+'-'+key);
  setSpan(v,part,start,end,key,value);
  const box=writerFor(part);
  paintWriter(obj,part,document.activeElement===box?range:null);
  const affected=[];
  for(const n of current().nodes){
    if(content(n)!==v)continue;
    const el=$('[data-id="'+n.id+'"]');
    if(updateCardText(el,n,part))affected.push(el);
  }
  if(affected.length)syncCardBounds(affected);
  if(!live)updateTypeBar();
  change();
}
document.addEventListener('selectionchange',rememberSelection);
editor.addEventListener('beforeinput',e=>{
  if(!e.target.matches('.writer'))return;
  pendingTextEdit=readOffsets(e.target);
  const text=['insertLineBreak','insertParagraph'].includes(e.inputType)?'\n':e.dataTransfer?.getData('text/plain')??e.data;
  if(pendingTextEdit&&e.inputType.startsWith('insert')&&text&&/[\r\n]/.test(text)){
    pendingTextEdit.multiline=text.replace(/\r\n?/g,'\n');
  }
});
editor.addEventListener('keydown',e=>{
  if(!e.target.matches('.writer')||e.isComposing||!(e.ctrlKey||e.metaKey))return;
  const k=e.key.toLowerCase(),cmd={b:'bold',i:'italic',u:'underline'}[k];
  if(e.target.getAttribute('aria-invalid')==='true'&&(cmd||k==='z'||k==='y')){
    e.preventDefault();e.stopPropagation();
    if(k==='z'){e.target.blur();focusWriter('title',true)}
    return;
  }
  if(cmd){
    e.preventDefault();rememberSelection();
    const info=typeSelection();
    if(info)setType(cmd,!(info.f[cmd]??(info.part==='title'&&cmd==='bold')));
  }else if(k==='z'||k==='y'){
    e.preventDefault();e.stopPropagation();
    const id=selected,part=e.target.dataset.field,offset=readOffsets(e.target);
    k==='y'||e.shiftKey?actions.redo():actions.undo();
    if(node(id)){
      editNode(id);const box=writerFor(part);box.focus();
      const len=box.textContent.length;
      if(offset)restoreOffsets(box,Math.min(len,offset.start),Math.min(len,offset.end));
    }
  }
});
function textField(key,n,rows,placeholder){
  const label=textNames[key],enabled=partsFor(n)[key],id='edit-'+key;
  return '<div class="text-field"><div><label for="'+id+'">'+label+'</label>'+
    '<label class="show-field">Show on card<input type="checkbox" role="switch" aria-label="Show '+label+'" data-part="'+key+'" '+(enabled?'checked':'')+'></label></div>'+
    '<div class="writer" id="'+id+'" role="textbox" aria-label="'+label+'" aria-multiline="true" contenteditable="plaintext-only" data-field="'+key+'" data-placeholder="'+esc(placeholder)+'" style="--rows:'+rows+'">'+renderText(n,key,true)+'</div>'+
    (key==='title'?'<div id="title-warning" role="alert" hidden></div>':'')+'</div>';
}
// Leave a conflicting draft in the editor so the user can finish a longer title.
// The canvas, the child board and autosave only see accepted titles.
function watchTitle(n,v){
  const box=writerFor('title'),warning=$('#title-warning');
  const capture=()=>({title:v.title,runs:structuredClone(v.runs?.title||[]),child:board(v.child)?.title});
  let original=capture();
  function clear(){
    box.removeAttribute('aria-invalid');box.removeAttribute('aria-describedby');
    warning.hidden=true;warning.textContent='';
  }
  box.onfocus=()=>{original=capture()};
  box.onblur=()=>{
    if(warning.hidden)return;
    clear();paintWriter(n,'title');
    toast('Node titles must be unique. The previous title was restored.');
  };
  box.oncompositionend=()=>{
    if(box.isConnected)box.dispatchEvent(new Event('input',{bubbles:true}));
  };
  return value=>{
    // Focus can span several autosaves. Keep the last saved title on a later conflict.
    if(!dirty&&!writing&&warning.hidden)original=capture();
    const conflict=value!==original.title&&titleConflict(value,v);
    if(!conflict){
      if(!warning.hidden){clear();pendingTextEdit=null}
      return true;
    }
    selectionInfo=null;pendingTextEdit=null;
    box.setAttribute('aria-invalid','true');box.setAttribute('aria-describedby','title-warning');
    warning.textContent='Node titles must be unique. This title is already in “'+conflict.title+'”.';
    warning.hidden=false;
    if(v.title!==original.title){
      v.title=original.title;saveRuns(v,'title',original.runs);
      if(board(v.child))board(v.child).title=original.child;
      refresh();
    }
    return false;
  };
}
function changePart(n,key,enabled){
  n.parts={...partsFor(n),[key]:enabled};
  const layout=n.parts.note?'full':'preview';
  if(n.mode!==layout)mode(n,layout);
  if(n.parts.title&&n.parts.summary&&n.parts.note)delete n.parts;
  else if(n.parts.title&&n.parts.summary&&!n.parts.note)delete n.parts;
}
function refresh(){
  renderNav();render();change();
}
function imageSizing(n,v){
  return pictures(v).map((_,i)=>{
    const width=v.imageWidths?.[i],label='Image '+(i+1)+' width';
    return '<div class="image-sizing"><label for="photo-size-'+i+'">'+label+'</label>'+
      '<input type="range" id="photo-size-'+i+'" data-size-image="'+i+'" min="60" max="1440" step="5" value="'+(width||Math.max(60,n.w-24))+'">'+
      '<output>'+(width?width+' px':'Auto')+'</output><button data-cmd="autoimg:'+i+'" title="Reset to auto width">'+ico('undo',15)+'</button></div>';
  }).join('');
}
function rememberImageLayout(v){
  for(const item of allNodes()){
    if(item!==v&&item.ref!==v.id)continue;
    const base=item.openedFrom||item;
    item.imageFrom??={w:base.w,h:base.h};
  }
}
function sizeImage(n,i,width){
  const v=content(n);
  mark('image-width-'+v.id+'-'+i);
  rememberImageLayout(v);
  v.imageWidths??=pictures(v).map(()=>null);
  v.imageWidths[i]=width;
  if(!v.imageWidths.some(Boolean))delete v.imageWidths;
  finishMotion();
  const affected=[];
  for(const item of current().nodes){
    if(content(item)!==v)continue;
    const card=cards.querySelector('[data-id="'+item.id+'"]'),photo=card?.querySelector('[data-photo="'+i+'"]');
    if(!photo)continue;
    if(width)photo.dataset.width=width;else delete photo.dataset.width;
    photo.style.width=width?width+'px':'';affected.push(card);
  }
  syncCardBounds(affected,true);change();
  const input=editor.querySelector('[data-size-image="'+i+'"]');
  input.value=width||n.w-24;
  input.nextElementSibling.textContent=width?width+' px':'Auto';
}
// Keep the title selection, scroll position and any unfinished link edits.
function syncMediaEditor(updated){
  const n=activePanel?.type==='node'&&node(activePanel.id);
  const v=n&&updated.get(n.ref||n.id);
  if(v){
    for(const el of editor.querySelectorAll('.thumbs [data-view]')){
      const path=v.images[+el.dataset.view];
      if(isFigure(path))(el.matches('img')?el:el.querySelector('img')).src=mediaURL(path);
    }
    for(const button of editor.querySelectorAll('.link-row .link-pill')){
      const l=v.links[+button.dataset.cmd.split(':')[1]];
      if(l?.kind!=='paper')continue;
      button.title=l.path;
      button.querySelector('span').textContent=l.name||l.path;
    }
  }
  if(!modal.open)return;
  const form=modal.querySelector('#link-form'),img=modal.querySelector('.photo-surface img');
  if(img){
    const path=updated.get(img.dataset.owner)?.images[+img.dataset.index];
    if(isFigure(path))img.src=mediaURL(path);
  }
  if(form?.dataset.owner){
    const l=updated.get(form.dataset.owner)?.links[+form.dataset.index];
    const path=form.querySelector('[data-field=path]'),name=form.querySelector('[data-field=name]');
    if(!l||path.value!==path.defaultValue||path.value===l.path)return;
    path.value=path.defaultValue=l.path;
    if(name.value===name.defaultValue)name.value=l.name||'';
    name.defaultValue=l.name||'';
  }
}
function editNode(id,focus=false){
  const n=node(id);if(!n)return;
  selectionInfo=null;pendingTextEdit=null;
  const sameNode=activePanel?.type==='node'&&activePanel.id===id;
  select(id);switchTool('pointer');
  activePanel={type:'node',id};editor.hidden=false;
  const v=content(n),child=n.child||v.child;
  let html=heading(n.ref?'Edit linked node':'Edit node',
    '<button class="'+(n.star?'starred':'')+'" data-cmd="star" title="Favorite">'+ico('star')+'</button>');
  html+='<div class="editor-content">'+
    (n.ref?'<div class="notice">Text, images and links stay in sync with the original. You can style this card independently.</div>':'')+
    '<div class="segmented">'+Object.entries(displayModes).map(([k,t])=>button('',t,'mode:'+k,!n.parts&&n.mode===k?'on':'')).join('')+'</div>'+
    textField('title',n,1,'Enter a title')+
    textField('summary',n,2,'Summarize in one or two sentences')+
    textField('note',n,5,'Describe the method, its limits and your thoughts…')+
    '<small>Select text to format it, or press Ctrl + B to make it bold. Hiding a field preserves its text and formatting.</small>'+
    '<h4>Image</h4><div class="thumbs">'+pictures(v).map((src,i)=>'<span>'+photoHTML(v,src,i,true)+'<button data-cmd="delimg:'+i+'" title="Remove image">'+ico('x',13)+'</button></span>').join('')+
    button('image','Add image','image','outline')+'</div>'+imageSizing(n,v)+'<small>Drop or paste an image. Click it to zoom or crop. Originals are saved in the figure folder.</small>'+
    '<h4>Links and attachments</h4>'+v.links.map((l,i)=>'<div class="link-row"><button data-cmd="open:'+i+'" class="link-pill" title="'+esc(l.path)+'">'+resourceIcon(l)+'<span>'+esc(l.name||l.path)+'</span></button><button data-cmd="editlink:'+i+'" title="Edit link">'+ico('edit',15)+'</button><button data-cmd="dellink:'+i+'" title="Remove link">'+ico('x',15)+'</button></div>').join('')+
    '<div class="add-links">'+button('file','Paper','paper','outline')+button('link','URL','web','outline')+button('file','File','file','outline')+button('folder','Folder','folder','outline')+'</div><small>Add a paper or drop a PDF to copy it into the paper folder.</small>'+
    '<h4>Child board</h4><div class="add-links">'+(child?button('layers','Open child board','child','outline')+(!n.ref?button('back','Detach board','detach'):''):button('plus','Create child board','child','outline')+button('layers','Link existing board','attach'))+'</div>'+
    '<h4>Appearance</h4>'+swatches(n)+
    dropdown('Shape','style',n.style||'card',{card:'Card',square:'Square corners',round:'Rounded corners',sticky:'Sticky note',text:'Text only'})+
    '<div class="pair">'+
    dropdown('Icon','icon',v.icon||'',{'':'None',cube:'Cube',boxes:'Geometry',network:'Network',dots:'Point cloud',image:'Image',note:'Note',star:'Star',focus:'Target',settings:'Settings'})+
    field('Tag','tag',v.tag,0,'e.g. 2024')+'</div>'+
    '<div class="editor-ops">'+button('lock',n.locked?'Unlock':'Lock','lock')+button('copy','Duplicate','dup')+button('trash','Delete','del','danger')+'</div></div>';
  const old=editor.querySelector('.editor-content')?.scrollTop||0;
  editor.innerHTML=html;
  for(const part of Object.keys(textNames))formatText(writerFor(part),n,part);
  const acceptTitle=watchTitle(n,v);
  if(sameNode)editor.querySelector('.editor-content').scrollTop=old;
  reveal(n);updateTypeBar();
  if(focus)focusWriter('title',true);
  editor.oninput=e=>{
    if(e.target.dataset.sizeImage!=null){sizeImage(n,+e.target.dataset.sizeImage,+e.target.value);return}
    if(e.target.dataset.part){
      const key=e.target.dataset.part,enabled=e.target.checked;
      mark();changePart(n,key,enabled);
      const show=partsFor(n);
      typePart=enabled?key:show.title?'title':show.summary?'summary':show.note?'note':'title';
      redrawNodeMode(n,true);return;
    }
    const key=e.target.dataset.field;if(!key)return;
    if(key==='title'&&e.isComposing){pendingTextEdit=null;return}
    const writing=e.target.matches('.writer');
    let val=writing?writerText(e.target):e.target.value,caret;
    if(writing){
      if(pendingTextEdit?.multiline&&!e.target.hasAttribute('aria-invalid')){
        const {start,end,multiline}=pendingTextEdit,old=v[key]||'';
        val=old.slice(0,start)+multiline+old.slice(end);
        caret=start+multiline.length;
      }
      if(key==='title'&&!acceptTitle(val))return;
    }
    mark(id+key);
    if(writing){selectionInfo=null;rebaseRuns(v,key,val,pendingTextEdit);pendingTextEdit=null}
    if(['style','font'].includes(key))n[key]=key==='font'?+val:val;else v[key]=val;
    if(key==='title'&&board(v.child))board(v.child).title=val.trim()||'Untitled board';
    if(writing&&!e.isComposing){
      const pos=readOffsets(e.target);
      // DOM Range.toString() omits line breaks represented by elements.
      if(pos&&caret!=null)pos.start=pos.end=caret;
      else if(pos&&pos.start===pos.end&&val.length!==e.target.textContent.length){
        pos.start=pos.end=clamp(pos.start+val.length-e.target.textContent.length,0,val.length);
      }
      if(e.target.innerHTML!==renderText(n,key,true))paintWriter(n,key,pos);
    }
    refresh();
    if(writing)reveal(n);
  };
  editor.onclick=e=>{
    if(e.composedPath().includes(typeBar))return;
    const el=e.target.closest('button');
    if(e.target.matches('[data-view]')){viewImage(v,+e.target.dataset.view);return}
    if(!el)return;
    let [cmd,param]=el.dataset.cmd?.split(':')||[];
    if(cmd==='close'){closeEditor();select('');return}
    if(cmd==='child'){openChild(n);return}
    if(cmd==='attach'){attachBoard(n);return}
    if(cmd==='detach'){
      mark();const child=board(n.child);
      if(child){child.parentId=null;delete child.rank}
      delete n.child;refresh();editNode(n.id);return;
    }
    if(cmd==='del'){removeNode(n);return}
    if(cmd==='dup'){duplicate(n);return}
    if(cmd==='image'){pickImages(n);return}
    if(cmd==='paper'){pickImages(n,true);return}
    if(cmd==='autoimg'){sizeImage(n,+param,null);return}
    if(['web','file','folder'].includes(cmd)){linkForm(n,cmd);return}
    if(cmd==='editlink'){linkForm(n,v.links[param].kind,+param);return}
    if(cmd==='open'){openLink(v.links[param]);return}
    if(cmd==='mode'){setNodeMode(n,param);return}
    mark();
    if(el.dataset.color)n.color=el.dataset.color;
    else if(cmd==='lock')n.locked=!n.locked;
    else if(cmd==='star')n.star=!n.star;
    else if(cmd==='delimg'){
      if(isFigure(v.images[+param])){
        if(local)toast('Browser storage only. The file stays on disk.');
        else queueMediaRemoval(v,[v.images[+param]],[]);
      }
      if(+param<v.images.length)v.images.splice(+param,1);else delete v.art;
      v.imageViews?.splice(+param,1);
      v.imageWidths?.splice(+param,1);
      if(!v.imageViews?.some(Boolean))delete v.imageViews;
    }
    else if(cmd==='dellink'){
      const link=v.links[+param];
      if(link?.kind==='paper'){
        if(local||link.manualPath)toast('Paper unlinked. The file stays on disk.');
        else queueMediaRemoval(v,[],[link]);
      }
      v.links.splice(+param,1);
    }
    refresh();editNode(n.id);
  };
}
function editLine(id){
  const l=edge(id);if(!l)return;
  closeEditor();switchTool('pointer');select('');lineId=id;renderEdges();
  activePanel={type:'edge',id};editor.hidden=false;
  const sides={l:'Left',r:'Right',t:'Top',b:'Bottom'};
  editor.innerHTML=heading('Edit connection')+'<div class="editor-content">'+
    '<p class="pathnames">'+esc(content(node(l.a)).title)+' → '+esc(content(node(l.b)).title)+'</p>'+
    field('Label','label',l.label,2,'Describe the relationship. Press Enter for a new line.')+
    '<h4>Color</h4>'+swatches(l)+'<div class="pair">'+
    dropdown('Arrowheads','arrow',l.arrow,{end:'End',start:'Start',both:'Both',none:'None'})+
    dropdown('Line style','dash',String(!!l.dash),{false:'Solid',true:'Dashed'})+'</div><div class="pair">'+
    dropdown('Start','start',l.start,sides)+dropdown('End','end',l.end,sides)+'</div>'+
    '<label class="field">Thickness<input type="range" data-field="width" min="1" max="7" step=".5" value="'+l.width+'"></label>'+
    '<label class="field">Curvature<input type="range" data-field="bend" min="-400" max="400" value="'+(l.bend||0)+'"></label>'+
    '<div class="editor-ops">'+button('undo','Reset curve','reset')+button('trash','Delete line','del','danger')+'</div></div>';
  editor.oninput=e=>{
    const k=e.target.dataset.field;if(!k)return;
    mark(id+k);let val=e.target.value;l[k]=['bend','width'].includes(k)?+val:k==='dash'?val==='true':val;
    renderEdges();revealLine();change();
  };
  editor.onclick=e=>{
    if(e.composedPath().includes(typeBar))return;
    const el=e.target.closest('button');if(!el)return;
    if(el.dataset.cmd==='close'){closeEditor();select('');return}
    if(el.dataset.cmd==='del'){removeEdge(id);return}
    mark();if(el.dataset.color)l.color=el.dataset.color;else l.bend=0;
    change();editLine(id);
  };
  revealLine();updateTypeBar();
}
function revealLine(){
  const label=$('.line-label.chosen');if(!label)return;
  const r=labelRect(label);
  reveal({x:r.x-12,y:r.y-12,w:r.w+24,h:r.h+24});
}
function openChild(n){
  const id=n.child||content(n).child;if(board(id)){enter(id);return}
  inputDialog('Create child board',content(n).title||'New board',title=>{
    mark();const id=uid();n.child=id;graph.boards.push({id,title,nodes:[],edges:[]});enter(id);
  },'Create and open');
}
function attachBoard(n){
  const tree=directory(),blocked=new Set(ancestry(current().id,tree));
  for(let id=current().id;id;id=tree.owners.get(id))blocked.add(id);
  const opts=graph.boards.filter(b=>!blocked.has(b.id)&&!tree.owners.has(b.id));
  if(!opts.length){toast('No boards are available to link. Create a new board first.');return}
  dialog('Link existing board',opts.map(b=>button('layers',ancestry(b.id,tree).map(id=>board(id).title).join(' / '),b.id,'result')).join(''),()=>{
    $$('#modal [data-cmd]').forEach(el=>el.onclick=()=>{
      modal.close();mark();n.child=el.dataset.cmd;
      const child=board(n.child);
      if(tree.parents.get(child.id)===null||tree.parents.get(child.id)===current().id){
        if(tree.parents.get(child.id)===null)delete child.rank;
        delete child.parentId;
      }
      showParents(child.id);refresh();editNode(n.id);
    });
  });
}
function removeEdge(id){
  mark();current().edges=current().edges.filter(e=>e.id!==id);lineId='';closeEditor();render();change();
}
function assignCopyTitle(n){
  const title=freeNodeTitle(n.title);
  if(title!==n.title){rebaseRuns(n,'title',title);n.title=title}
}
function detachReference(n,source){
  for(const key of ['title','summary','note','runs','links','images','imageViews','imageWidths','art','icon','tag']){
    n[key]=structuredClone(source[key]);
  }
  assignCopyTitle(n);
  delete n.ref;
}
function removalNotice(nodes){
  if(!nodes.some(n=>projectMedia(n).length))return '';
  return local?' Browser storage only. Files stay on disk.':
    ' Saving deletes imported images and PDFs when no other node uses them. Shared files stay on disk.';
}
function removeNode(n){
  const refs=allNodes().filter(o=>o.ref===n.id);
  confirmAction('Delete node','Remove “'+(content(n).title||'this node')+'” and its connections?'+(n.child?' The linked board will be kept.':'')+(refs.length?' Linked copies will become independent.':'')+removalNotice([n]),()=>{
    mark();queueMediaRemoval(n);
    current().nodes=current().nodes.filter(k=>k!==n);
    refs.forEach(r=>detachReference(r,n));
    current().edges=current().edges.filter(e=>e.a!==n.id&&e.b!==n.id);
    closeEditor();select('');refresh();
  },'Delete');
}
function duplicate(n,ref=false){
  const v=content(n),copy=structuredClone({...v,id:uid(),child:undefined,star:false,locked:false,ref:ref?v.id:undefined});
  delete copy.openedFrom;delete copy.imageFrom;
  mark();
  if(ref){
    const p=center();copy.x=p.x-copy.w/2;copy.y=p.y-copy.h/2;
    copy.images=[];copy.links=[];copy.note='';delete copy.runs;delete copy.imageViews;delete copy.imageWidths;
  }else{
    assignCopyTitle(copy);
    const {x,y}=displayBox(n);copy.x=x+32;copy.y=y+32;
  }
  current().nodes.push(copy);select(copy.id);refresh();
}
function nodeMenu(id,x,y){
  const n=node(id),child=n.child||content(n).child;
  popup(x,y,[
    ['edit','Edit node',()=>editNode(id)],['layers',child?'Open child board':'Create child board',()=>openChild(n)],
    ['line','Connect from here',()=>{switchTool('line');sourceId=id;hint('Choose a target · Esc to cancel');highlight()}],
    ['star',n.star?'Remove from favorites':'Add to favorites',()=>{mark();n.star=!n.star;refresh();if(activePanel)editNode(id)}],null,
    ['image','Insert image',()=>pickImages(n)],['link','Add URL',()=>linkForm(n,'web')],
    ['file','Link local file',()=>linkForm(n,'file')],['folder','Link folder',()=>linkForm(n,'folder')],null,
    ['copy','Duplicate node',()=>duplicate(n)],['lock',n.locked?'Unlock position':'Lock position',()=>{mark();n.locked=!n.locked;refresh();if(activePanel)editNode(id)}],
    ['trash','Delete node',()=>removeNode(n),'danger']
  ]);
}
function viewImage(n,i){
  finishMotion();
  const sources=pictures(n),src=sources[i],saved=n.imageViews?.[i];
  if(!src)return;
  const handles=['nw','n','ne','e','se','s','sw','w'].map(k=>'<i data-handle="'+k+'"></i>').join('');
  dialog(n.title||'Image','<div class="photo-workspace">'+
    '<div class="photo-stage" tabindex="0" aria-label="Image preview">'+
      '<div class="photo-surface" hidden><img draggable="false" alt="Full-size image" src="'+esc(src)+'"></div>'+
      '<canvas class="photo-lens" aria-hidden="true" hidden></canvas>'+
      '<div class="photo-selection" hidden>'+handles+'</div><span class="photo-loading">Loading image…</span></div>'+
    '<div class="photo-tools" hidden>'+
      '<div class="photo-group"><button data-cmd="minus" title="Zoom out" aria-label="Zoom out">'+ico('minus')+'</button>'+
      '<output class="photo-zoom"></output><button data-cmd="plus" title="Zoom in" aria-label="Zoom in">'+ico('plus')+'</button>'+
      button('','Fit','fit')+button('','Actual size','actual')+'</div>'+
      '<div class="photo-group photo-actions">'+button('','Magnifier','lens')+(saved?button('','Restore original','restore'):'')+button('','Crop','crop','primary')+'</div>'+
      '<div class="photo-group photo-crop-actions" hidden><select aria-label="Aspect ratio">'+
      '<option value="0">Freeform</option><option value="1">1:1</option><option value="1.3333333333333333">4:3</option><option value="1.7777777777777777">16:9</option></select>'+
      button('','Cancel','cancel')+button('','Apply crop','apply','primary')+'</div>'+
    '</div><div class="photo-info"><span></span><output></output></div></div>',()=>{
    const panel=modal.querySelector('.photo-workspace'),find=s=>panel.querySelector(s);
    const stage=find('.photo-stage'),surface=find('.photo-surface'),img=find('img'),frame=find('.photo-selection');
    img.dataset.owner=n.id;img.dataset.index=i;
    const ratio=find('select'),zoom=find('.photo-zoom'),hint=find('.photo-info span'),size=find('.photo-info output');
    let full,view,crop,gesture,scale=1,left=0,top=0;
    const lens=find('.photo-lens'),lensButton=find('[data-cmd="lens"]');
    let lensOn=false,point;
    function hideLens(){point=null;lens.hidden=true}
    function toggleLens(on){
      lensOn=on;hideLens();
      lensButton.setAttribute('aria-pressed',String(on));
      stage.classList.toggle('lens-on',on);
      hint.textContent=crop?'Drag the selection to move it or the handles to resize it. Scroll to zoom. Drag outside to pan.':on?'Move over the image to magnify details. Scroll to zoom and drag to pan.':'Scroll to zoom and drag to pan. Double-click to switch between actual size and fit.';
    }
    function drawLens(){
      if(!point||!view||crop)return;
      const {x,y}=point,W=stage.clientWidth,H=stage.clientHeight;
      const u=(x-left)/scale,v=(y-top)/scale;
      if(x<0||x>W||y<0||y>H||u<0||u>view.w||v<0||v>view.h){lens.hidden=true;return}
      // Sample the original pixels inside the saved crop, independent of the fitted preview.
      const w=Math.min(360,Math.floor(W/2)-28),h=Math.min(216,H-20,Math.round(w*2/3));
      if(w<=0||h<=0){lens.hidden=true;return}
      const mag=Math.max(1,scale*3),sw=Math.min(view.w,w/mag),sh=Math.min(view.h,h/mag);
      const sx=view.x+clamp(u-sw/2,0,view.w-sw),sy=view.y+clamp(v-sh/2,0,view.h-sh);
      const dpr=window.devicePixelRatio||1,pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(lens.width!==pw||lens.height!==ph){
        lens.width=pw;lens.height=ph;lens.style.width=w+'px';lens.style.height=h+'px';
      }
      const ctx=lens.getContext('2d');
      ctx.setTransform(pw/w,0,0,ph/h,0,0);ctx.clearRect(0,0,w,h);
      ctx.drawImage(img,sx,sy,sw,sh,(w-sw*mag)/2,(h-sh*mag)/2,sw*mag,sh*mag);
      const px=x+w+28<=W?x+18:x-w-18,py=clamp(y-h/2,10,H-h-10);
      lens.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px)';
      lens.hidden=false;
    }
    // Coordinates are in original image pixels until the crop is committed.
    function draw(){
      const box=crop?full:view,w=box.w*scale,h=box.h*scale;
      const limit=(pos,len,span)=>len<=span-32?(span-len)/2:clamp(pos,span-len-16,16);
      left=limit(left,w,stage.clientWidth);top=limit(top,h,stage.clientHeight);
      const place=(el,x,y,w,h)=>Object.assign(el.style,{transform:'translate('+x+'px,'+y+'px)',width:w+'px',height:h+'px'});
      place(surface,left,top,w,h);
      place(img,-box.x*scale,-box.y*scale,full.w*scale,full.h*scale);
      if(crop)place(frame,left+crop.x*scale,top+crop.y*scale,crop.w*scale,crop.h*scale);
      zoom.value=Math.round(scale*1000)/10+'%';
      size.value=Math.round((crop||view).w)+' × '+Math.round((crop||view).h)+' px';
      if(lensOn)drawLens();
    }
    function fitScale(){
      const box=crop?full:view;
      return Math.max(.0001,Math.min((stage.clientWidth-40)/box.w,(stage.clientHeight-40)/box.h));
    }
    function fit(){
      scale=fitScale();left=top=0;draw();
    }
    function magnify(value,x=stage.clientWidth/2,y=stage.clientHeight/2){
      const base=fitScale(),next=clamp(value,Math.min(.1,base/4),Math.max(12,base*4));
      left=x-(x-left)*next/scale;top=y-(y-top)*next/scale;
      scale=next;draw();
    }
    function chooseCrop(enabled){
      gesture=null;
      crop=enabled?(saved?{...view}:{x:full.w*.1,y:full.h*.1,w:full.w*.8,h:full.h*.8}):null;
      ratio.value='0';frame.classList.remove('fixed');
      frame.hidden=!enabled;find('.photo-actions').hidden=enabled;find('.photo-crop-actions').hidden=!enabled;
      toggleLens(false);
      fit();
    }
    function commit(region){
      mark();
      rememberImageLayout(n);
      const views=sources.map((_,j)=>j===i?region:n.imageViews?.[j]||null);
      if(views.some(Boolean))n.imageViews=views;else delete n.imageViews;
      modal.close();transitionLayout(()=>{refresh();if(activePanel?.type==='node')editNode(activePanel.id)});
    }
    ratio.onchange=()=>{
      const r=+ratio.value;frame.classList.toggle('fixed',!!r);
      if(!r)return;
      const w=Math.min(crop.w,crop.h*r),h=w/r;
      crop={x:crop.x+(crop.w-w)/2,y:crop.y+(crop.h-h)/2,w,h};draw();
    };
    panel.onclick=e=>{
      const cmd=e.target.closest('button')?.dataset.cmd;
      if(cmd==='plus'||cmd==='minus')magnify(scale*(cmd==='plus'?1.25:.8));
      if(cmd==='fit')fit();
      if(cmd==='actual')magnify(1);
      if(cmd==='lens'&&!crop)toggleLens(!lensOn);
      if(cmd==='crop'||cmd==='cancel')chooseCrop(cmd==='crop');
      if(cmd==='restore')commit(null);
      if(cmd==='apply')commit({x:crop.x/full.w,y:crop.y/full.h,w:crop.w/full.w,h:crop.h/full.h,ratio:crop.w/crop.h});
    };
    stage.onwheel=e=>{
      if(!full)return;
      e.preventDefault();
      const r=stage.getBoundingClientRect();
      if(lensOn)point={x:e.clientX-r.left,y:e.clientY-r.top};
      magnify(scale*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.002),e.clientX-r.left,e.clientY-r.top);
    };
    stage.ondblclick=()=>{if(full&&!crop)Math.abs(scale-1)<.001?fit():magnify(1)};
    stage.onpointerdown=e=>{
      if(!full||gesture||e.button!==0)return;
      const kind=e.target.dataset.handle||(frame.contains(e.target)?'move':'pan');
      gesture={id:e.pointerId,kind,x:e.clientX,y:e.clientY,left,top,box:{...crop}};
      stage.setPointerCapture(e.pointerId);e.preventDefault();
    };
    stage.onpointerleave=hideLens;
    stage.onpointermove=e=>{
      if(lensOn&&e.isPrimary){
        point={x:e.offsetX,y:e.offsetY};
        if(!gesture)drawLens();
      }
      const g=gesture;if(!g||e.pointerId!==g.id)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y,b=g.box,k=g.kind;
      if(k==='pan'){left=g.left+dx;top=g.top+dy}
      else if(k==='move'){
        crop.x=clamp(b.x+dx/scale,0,full.w-b.w);crop.y=clamp(b.y+dy/scale,0,full.h-b.h);
      }else{
        const west=k.includes('w'),north=k.includes('n'),r=+ratio.value;
        const ax=west?b.x+b.w:b.x,ay=north?b.y+b.h:b.y;
        const maxW=west?ax:full.w-ax,maxH=north?ay:full.h-ay,min=Math.max(1,20/scale);
        let w=b.w+(west?-dx:dx)/scale,h=b.h+(north?-dy:dy)/scale;
        if(r){
          const bound=Math.min(maxW,maxH*r);
          w=clamp((w*r+h)*r/(r*r+1),Math.min(min*Math.max(1,r),bound),bound);h=w/r;
        }else{
          w=k==='n'||k==='s'?b.w:clamp(w,Math.min(min,maxW),maxW);
          h=k==='e'||k==='w'?b.h:clamp(h,Math.min(min,maxH),maxH);
        }
        crop={x:west?ax-w:ax,y:north?ay-h:ay,w,h};
      }
      draw();
    };
    stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=e=>{if(gesture?.id===e.pointerId)gesture=null};
    const ready=()=>{
      if(full||!modal.open||!panel.isConnected)return;
      if(!img.naturalWidth){find('.photo-loading').textContent='Could not load the image. Check that the file still exists.';return}
      full={x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
      view=saved?{x:saved.x*full.w,y:saved.y*full.h,w:saved.w*full.w,h:saved.h*full.h}:full;
      find('.photo-loading').hidden=true;find('.photo-tools').hidden=false;surface.hidden=false;
      chooseCrop(false);
      const observer=new ResizeObserver(()=>{if(modal.open&&panel.isConnected)fit()});
      observer.observe(stage);
      modal.addEventListener('close',()=>observer.disconnect(),{once:true});
    };
    img.onload=img.onerror=ready;
    if(img.complete)ready();
  });
}
const preferWps=()=>!local&&(graph.prefs.wpsPDF??false);
async function openLink(l){
  try{
    if(l.kind==='paper'&&isPaper(l.path)&&!preferWps()){
      window.open(mediaURL(l.path),'_blank','noopener,noreferrer');return;
    }
    if(l.kind==='web'){
      const url=new URL(l.path);
      if(!['https:','http:'].includes(url.protocol))throw Error('Use an HTTP or HTTPS URL.');
      window.open(url.href,'_blank','noopener,noreferrer');
    }else{
      const res=await api('open',{path:l.path,preferWps:preferWps()});
      if(res.fallback)toast('WPS is unavailable. Opened with the Windows default app.',4000);
      if(res.revealed)toast('File selected in File Explorer');
    }
  }catch(err){toast(err.message,4000)}
}
function linkForm(n,kind,index=-1){
  const v=content(n),l=v.links[index],web=kind==='web',paper=kind==='paper';
  dialog((l?'Edit ':'Add ')+({file:'local file',folder:'local folder',web:'URL',paper:'paper'})[kind],
    '<form id="link-form">'+field('Display name','name',l?.name,0,'Optional')+field(web?'URL':paper?'Relative PDF path':'Local path','path',l?.path,0,web?'https://':paper?'paper/filename.pdf':'Full path or paper/filename.pdf')+
    '<div class="link-error"></div><div class="dialog-actions">'+(web||paper?'':button('folder','Browse…','pick','outline'))+'<button class="primary">Save link</button></div></form>',()=>{
      const name=$('#modal [data-field=name]'),path=$('#modal [data-field=path]'),error=$('.link-error');
      if(paper&&l){path.form.dataset.owner=v.id;path.form.dataset.index=index}
      path.focus();
      if(!web&&!paper)$('#modal [data-cmd=pick]').onclick=async e=>{
        const b=e.currentTarget;b.disabled=true;error.textContent='Choose an item in the system dialog.';
        try {const res=await api('pick',{kind});if(res.path)path.value=res.path;error.textContent=''}
        catch(err){error.textContent=err.message}finally{b.disabled=false}
      };
      $('#link-form').onsubmit=e=>{
        e.preventDefault();let val=path.value.trim().replace(/^"|"$/g,''),fallback;
        if(web){
          if(!/^[a-z][a-z\d+\-.]*:/i.test(val))val='https://'+val;
          try{const url=new URL(val);if(!/^https?:$/.test(url.protocol))throw Error();fallback=url.hostname;val=url.href}
          catch{error.textContent='Enter a valid HTTP or HTTPS address.';return}
        }else if(paper||kind==='file'&&isPaper(val.replaceAll('\\','/'))){
          val=val.replaceAll('\\','/');
          if(!isPaper(val)){error.textContent='Use a path like paper/filename.pdf';return}
          fallback=val.slice(6);kind='paper';
        }else{
          if(!/^[a-z]:[\\/]/i.test(val)){error.textContent='Enter a full local path or paper/filename.pdf';return}
          fallback=val.split(/[\\/]/).filter(Boolean).pop();
        }
        const link={kind,path:val,name:name.value.trim()||fallback};
        if(kind==='paper'&&(!l||l.manualPath||val!==l.path))link.manualPath=true;
        mark();v.links[index<0?v.links.length:index]=link;
        modal.close();refresh();editNode(n.id);
      };
    });
}
let imageTarget=null;
function pickImages(n,paper=false){
  const input=$('#images');
  imageTarget=n||null;input.value='';input.multiple=true;
  input.accept=paper?'application/pdf,.pdf':'image/png,image/jpeg,image/webp,image/gif,image/bmp';
  input.click();
}
async function addMedia(files,n,pt=center()){
  const b=current(),papers=[];
  let imgs=[];
  try{
    if(local)throw Error('Open Start.cmd before adding images or papers.');
    const isPdf=file=>file.type==='application/pdf'||/\.pdf$/i.test(file.name);
    const list=Array.from(files).filter(file=>isPdf(file)||/^image\/(png|jpeg|webp|gif|bmp)$/i.test(file.type));
    const first=list.find(isPdf)||list[0];
    const base=(n&&content(n).title?.trim())||first?.name.replace(/\.[^.]+$/,'').trim()||'';
    const title=n?base:freeNodeTitle(base);
    for(const file of list){
      const pdf=isPdf(file);
      if(file.size>(pdf?95:24)*1024*1024)throw Error(pdf?'Each PDF must be 95 MB or smaller.':'Each image must be 24 MB or smaller.');
      const data=await new Promise((ok,no)=>{
        const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);
        r.readAsDataURL(pdf?file.slice(0,file.size,'application/pdf'):file);
      });
      if(!pdf){const img=new Image();img.src=data;await img.decode()}
      const {path}=await api('media',{name:file.name,title,data});
      if(pdf)papers.push({kind:'paper',path,name:path.slice('paper/'.length,-4)});
      else if(!imgs.includes(path))imgs.push(path);
    }
    if(!imgs.length&&!papers.length){toast('Choose an image or a PDF.');return}
    if(current()!==b||n&&node(n.id)!==n){toast('Files saved. The board changed, so the files were not linked to a node.');return}
    if(!n){
      n=newNode(pt,'node',imgs,false);
      n.title=freeNodeTitle(title);
      if(!papers.length){refresh();return}
    }else{
      const v=content(n);
      imgs=imgs.filter(path=>!v.images.includes(path));
      if(!imgs.length&&papers.every(p=>v.links.some(l=>l.kind==='paper'&&l.path===p.path))){
        toast('These files are already attached.');return;
      }
      mark();
      if(imgs.length){
        rememberImageLayout(v);
        v.images.unshift(...imgs);
        v.imageViews?.unshift(...imgs.map(()=>null));
        v.imageWidths?.unshift(...imgs.map(()=>null));
        if(n.mode==='compact')mode(n,'preview');
        n.h=Math.max(n.baseH??n.h,n.child?285:224);delete n.baseH;
      }
    }
    const v=content(n);
    for(const l of papers)if(!v.links.some(item=>item.kind==='paper'&&item.path===l.path))v.links.push(l);
    transitionLayout(()=>{refresh();editNode(n.id)});
    if(papers.length)toast('Saved to the paper folder. Click the PDF to open it.');
  }catch(e){toast(e.message||'Could not read the file.',4200)}
}
$('#images').onchange=e=>addMedia(e.target.files,imageTarget);
document.addEventListener('paste',e=>{
  if(modal.open||!e.clipboardData.files.length)return;
  e.preventDefault();addMedia(e.clipboardData.files,node(selected));
});
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
document.addEventListener('drop',e=>{
  if(!e.dataTransfer.files.length)return;
  e.preventDefault();if(modal.open)return;
  addMedia(e.dataTransfer.files,node(byId(e.target))||(editor.contains(e.target)?node(selected):undefined),point(e));
});

function search(ref=false){
  dialog(ref?'Link existing node':'Search Knowledge Canvas','<input id="query" placeholder="Search titles, summaries and content" autocomplete="off"><div id="results"></div>',()=>{
    const q=$('#query');
    function update(){
      const list=[],s=q.value.trim().toLowerCase(),tree=directory();
      for(const b of graph.boards){
        const trail=ancestry(b.id,tree).map(id=>board(id).title);
        if(!ref&&b.title.toLowerCase().includes(s))list.push({title:b.title,icon:'layers',detail:trail.slice(0,-1).join(' / ')||'Top-level board',action:()=>enter(b.id)});
        for(const n of b.nodes){
          if(ref&&n.ref)continue;
          const v=content(n);
          if(![v.title,v.summary,v.note,v.tag,...v.links.map(l=>l.name)].join(' ').toLowerCase().includes(s))continue;
          list.push({title:v.title||'Untitled node',icon:v.icon||'note',detail:trail.join(' / '),action:()=>ref?duplicate(n,true):locate(n.id)});
        }
      }
      $('#results').innerHTML=list.map((o,i)=>'<button class="result" data-index="'+i+'">'+ico(o.icon)+'<span>'+esc(o.title)+'</span><small>'+esc(o.detail)+'</small></button>').join('')||'<p>No matches found</p>';
      $('#results').onclick=e=>{const b=e.target.closest('button');if(b){modal.close();list[b.dataset.index].action()}};
    }
    q.oninput=update;q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#results button')?.click()};q.focus();update();
  });
}
function exportData(){
  const link=document.createElement('a');
  const {mediaAliases,mediaEdits,...backup}=graph;
  link.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  link.download='Knowledge-Canvas-'+new Date().toISOString().slice(0,10)+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),4000);
}
function validate(g){
  const ids=new Set(),owners=new Map();
  const check=t=>{if(!t)throw Error('Invalid backup. Choose a JSON file exported by Knowledge Canvas.')};
  const id=s=>{check(typeof s==='string'&&/^[\w-]{1,100}$/.test(s)&&!ids.has(s));ids.add(s)};
  const finite=v=>Number.isFinite(v)&&Math.abs(v)<1e10;
  const str=v=>v==null||typeof v==='string';
  check(g.version===1&&Array.isArray(g.boards)&&g.boards.length&&g.prefs);
  for(const b of g.boards){
    id(b.id);check(typeof b.title==='string'&&Array.isArray(b.nodes)&&Array.isArray(b.edges));
    if(b.view)check([b.view.x,b.view.y,b.view.z].every(finite)&&b.view.z>=.12&&b.view.z<=3.5);
    const nodes=new Set();
    for(const n of b.nodes){
      id(n.id);nodes.add(n.id);
      check([n.title,n.summary,n.note,n.tag,n.icon,n.ref,n.child].every(str)&&Object.hasOwn(colors,n.color)&&typeof n.color==='string');
      if(n.runs!=null){
        check(typeof n.runs==='object'&&!Array.isArray(n.runs));
        for(const [key,runs] of Object.entries(n.runs)){
          check(Object.hasOwn(textNames,key)&&Array.isArray(runs));
          let end=0;
          for(const r of runs){
            check(Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=end&&r.end>r.start&&r.end<=(n[key]||'').length);
            r.style=cleanRunStyle(r.style);end=r.end;
          }
        }
      }
      check([n.x,n.y,n.w,n.h,n.font??17,n.compactHeight??62,n.previewHeight??127,n.fullHeight??370].every(finite));
      check([n.baseW??n.w,n.baseH??n.h].every(x=>finite(x)&&x>0));
      if(n.openedFrom!=null){
        check(['compact','preview'].includes(n.openedFrom.mode)&&[n.openedFrom.w,n.openedFrom.h].every(x=>finite(x)&&x>0));
      }
      if(n.imageFrom!=null)check([n.imageFrom.w,n.imageFrom.h].every(x=>finite(x)&&x>0));
      check(['compact','preview','full'].includes(n.mode)&&[undefined,'card','sticky','text','round','square'].includes(n.style));
      check(Array.isArray(n.links)&&n.links.every(l=>typeof l.path==='string'&&str(l.name)&&
        (['file','folder','web'].includes(l.kind)||l.kind==='paper'&&isPaper(l.path))));
      if(n.imageViews!=null)check(Array.isArray(n.imageViews)&&n.imageViews.every(c=>c==null||validCrop(c)));
      if(n.imageWidths!=null)check(Array.isArray(n.imageWidths)&&n.imageWidths.every(w=>w==null||finite(w)&&w>=60&&w<=1440));
      check(Array.isArray(n.images)&&n.images.every(x=>typeof x==='string'&&safeImage(x))&&[undefined,'bunny','splat','wire','nerf'].includes(n.art));
      if(n.child){check(!owners.has(n.child));owners.set(n.child,b.id)}
    }
    for(const e of b.edges){
      id(e.id);check(nodes.has(e.a)&&nodes.has(e.b)&&Object.hasOwn(colors,e.color)&&typeof e.color==='string');
      check(Object.hasOwn(ports,e.start)&&Object.hasOwn(ports,e.end)&&finite(e.width)&&finite(e.bend??0)&&str(e.label));
    }
  }
  const bs=new Set(g.boards.map(b=>b.id));check(bs.has(g.active));
  const tree=directory(g);
  for(const b of g.boards){
    check(b.parentId==null||bs.has(b.parentId));
    check(b.rank===undefined||Number.isSafeInteger(b.rank)&&b.rank>=0);
    check(b.folded===undefined||typeof b.folded==='boolean');
    const path=new Set();
    for(let cursor=b.id;cursor!=null;cursor=tree.parents.get(cursor)){
      check(bs.has(cursor)&&!path.has(cursor));path.add(cursor);
    }
  }
  for(const child of owners.keys()){
    check(bs.has(child));let cursor=child;const path=new Set();
    while(cursor){check(!path.has(cursor));path.add(cursor);cursor=owners.get(cursor)}
  }
  const nodes=g.boards.flatMap(b=>b.nodes);
  for(const n of nodes)if(n.ref)check(nodes.some(m=>!m.ref&&m.id===n.ref));
}
$('#load').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const data=JSON.parse(await f.text());validate(data);
    const conflict=importedConflict(data);
    if(conflict){toast('Node titles must be unique. Duplicate in backup: “'+conflict+'”.',5500);return}
    confirmAction('Import backup','Replace your current boards with this backup ('+data.boards.length+' total)? You can undo the import. Export your current work first to keep a copy.',()=>{
      mark();importHistory.add(undoStack.at(-1));pendingRemovals.clear();
      delete data.mediaEdits;
      graph=data;graph.revision=revision;enter(graph.active);
    },'Import');
  }catch{toast('Could not read the backup. Check its JSON format and version.')}
  finally{e.target.value=''}
};
function createBoard(parentId=null){
  const parent=board(parentId);
  inputDialog(parent?'New child board under “'+parent.title+'”':'New top-level board','Untitled board',title=>{
    mark();const id=uid();
    graph.boards.push({id,title,parentId,nodes:[],edges:[]});enter(id);
  },'Create');
}
const grip=document.createElement('div');
grip.id='sideGrip';grip.tabIndex=0;
grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');
grip.setAttribute('aria-label','Resize sidebar');grip.title='Drag to resize. Double-click to reset.';
$('#sidebar').append(grip);
function resizeSidebar(width){
  const side=$('#sidebar');
  if(width==null){delete graph.prefs.sidebarWidth;side.style.removeProperty('--side-width')}
  else{
    graph.prefs.sidebarWidth=clamp(Math.round(width),205,Math.min(620,innerWidth*.48));
    side.style.setProperty('--side-width',graph.prefs.sidebarWidth+'px');
  }
  grip.setAttribute('aria-valuenow',side.offsetWidth);
}
grip.onpointerdown=e=>{
  if(e.button!==0)return;
  grip.setPointerCapture(e.pointerId);grip.classList.add('resizing');
};
grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))resizeSidebar(e.clientX)};
grip.onlostpointercapture=()=>{grip.classList.remove('resizing');change()};
grip.ondblclick=()=>{resizeSidebar(null);change()};
grip.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft','Home'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  resizeSidebar(e.key==='Home'?null:$('#sidebar').offsetWidth+(e.key==='ArrowRight'?20:-20));
  change();
};
function toggleBranch(id){
  const b=board(id);if(!b)return;
  b.folded=!b.folded;renderNav();change();
}
function toggleAll(){
  const tree=directory(),parents=graph.boards.filter(b=>tree.groups.get(b.id).length);
  const fold=parents.some(b=>!b.folded);
  for(const b of parents)b.folded=fold;
  renderNav();change();
}
function moveBoard(id,parentId,relative=null,after=false){
  if(id===relative)return;
  const tree=directory(),b=board(id);
  if(!b||!tree.groups.has(parentId))return;
  if(ancestry(parentId,tree).includes(id)){toast('A board cannot move into itself or one of its descendants.');return}
  const oldParent=tree.parents.get(id);
  if(!relative&&oldParent===parentId){toast('This board is already at this level.');return}
  const siblings=tree.groups.get(parentId).filter(o=>o.id!==id);
  const at=relative?siblings.findIndex(o=>o.id===relative):siblings.length;
  if(at<0)return;
  siblings.splice(at+Number(after),0,b);
  mark();
  if(oldParent!==parentId)b.parentId=parentId;
  siblings.forEach((o,i)=>o.rank=i);
  showParents(id);
  renderNav();change();
  $('#tree [data-tree-id="'+id+'"] .board-name')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function boardPicker(moving=null){
  const tree=directory(),parent=tree.parents.get(moving);
  const rows=[];
  function add(id,title,level){
    const selected=moving?parent===id:id===current().id;
    rows.push('<button type="button" class="result '+(selected?'on':'')+'" data-destination="'+(id||'')+'" style="--level:'+level+'" title="'+esc(title)+'" '+(moving&&selected?'disabled':'')+'>'+ico(id?'layers':'board',16)+'<span>'+esc(title)+'</span>'+(selected?'<small>'+(moving?'Current location':'Current board')+'</small>':'')+'</button>');
  }
  if(moving)add(null,'Top level',0);
  walkBoards(tree,(b,level)=>{
    if(moving&&ancestry(b.id,tree).includes(moving))return;
    add(b.id,b.title,level+(moving?1:0));
  });
  dialog(moving?'Move “'+board(moving).title+'” to':'Switch board',
    (moving?'<div class="tree-caption">Child boards move with this board. Node links stay intact.</div>':'')+
    '<div id="destinations">'+rows.join('')+'</div>',()=>{
      $('#destinations').onclick=e=>{
        const target=e.target.closest('[data-destination]');if(!target||target.disabled)return;
        const id=target.dataset.destination||null;
        modal.close();if(moving)moveBoard(moving,id);else enter(id);
      };
    });
}
function treeMenu(id,x,y){
  const tree=directory(),parent=tree.parents.get(id);
  const siblings=tree.groups.get(parent),at=siblings.findIndex(o=>o.id===id);
  const actions=[
    ['plus','New child board',()=>createBoard(id)],
    ['edit','Rename board',()=>renameBoard(id)],
    ['folder','Move to…',()=>boardPicker(id)]
  ];
  if(parent)actions.push(['back','Move to top level',()=>moveBoard(id,null)]);
  if(at>0)actions.push(['open','Move up',()=>moveBoard(id,parent,siblings[at-1].id)]);
  if(at<siblings.length-1)actions.push(['down','Move down',()=>moveBoard(id,parent,siblings[at+1].id,true)]);
  if(tree.groups.get(id).length)actions.push(['layers',board(id).folded?'Expand children':'Collapse children',()=>toggleBranch(id)]);
  actions.push(null,['trash','Delete board',()=>removeBoard(id),'danger']);
  popup(x,y,actions);
}
$('#tree').oncontextmenu=e=>{
  const row=e.target.closest('[data-tree-id]');if(!row)return;
  e.preventDefault();treeMenu(row.dataset.treeId,e.clientX,e.clientY);
};
let dragBoard='';
function clearDrop(){
  $$('.drop-before,.drop-after,.drop-inside').forEach(el=>el.classList.remove('drop-before','drop-after','drop-inside'));
}
function finishBoardDrag(){
  dragBoard='';clearDrop();$$('#tree .dragging').forEach(el=>el.classList.remove('dragging'));
}
$('#tree').ondragstart=e=>{
  const row=e.target.closest('[data-tree-id]');if(!row)return;
  dragBoard=row.dataset.treeId;
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData('text/plain',row.querySelector('.board-name').textContent);
  row.classList.add('dragging');
};
$('#tree').ondragend=finishBoardDrag;
function dropTarget(e){
  if(!dragBoard)return;
  const row=e.target.closest('[data-tree-id],#treeHeading');
  if(!row)return;
  const id=row.dataset.treeId||null,tree=directory();
  if(ancestry(id,tree).includes(dragBoard))return;
  const r=row.getBoundingClientRect(),y=(e.clientY-r.top)/r.height;
  const side=!id?'inside':y<.23?'before':y>.77?'after':'inside';
  return {row,id,side,parent:side==='inside'?id:tree.parents.get(id)};
}
$('.side-scroll').addEventListener('dragover',e=>{
  const dest=dropTarget(e);clearDrop();if(!dest)return;
  e.preventDefault();e.dataTransfer.dropEffect='move';
  dest.row.classList.add('drop-'+dest.side);
});
$('.side-scroll').addEventListener('dragleave',e=>{
  if(!e.currentTarget.contains(e.relatedTarget))clearDrop();
});
$('.side-scroll').addEventListener('drop',e=>{
  if(!dragBoard)return;
  e.preventDefault();
  const dest=dropTarget(e),id=dragBoard;
  finishBoardDrag();
  if(dest)moveBoard(id,dest.parent,dest.side==='inside'?null:dest.id,dest.side==='after');
});
$('#tree').addEventListener('keydown',e=>{
  const row=e.target.closest('[data-tree-id]');
  if(!row||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const id=row.dataset.treeId,tree=directory(),items=$$('#tree .board-name');
  const pos=items.indexOf(row.querySelector('.board-name'));
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    items[pos+(e.key==='ArrowUp'?-1:1)]?.focus();return;
  }
  const sub=tree.groups.get(id),right=e.key==='ArrowRight';
  let next=right?sub[0]?.id:tree.parents.get(id);
  if(sub.length&&right===!!board(id).folded){toggleBranch(id);next=id}
  if(next)$('#tree [data-tree-id="'+next+'"] .board-name')?.focus();
});
function renameBoard(id=current().id){
  const b=board(id);
  inputDialog('Rename board',b.title,title=>{mark();b.title=title;refresh()});
}
function removeBoard(id=current().id){
  const b=board(id);
  if(!b)return;
  if(graph.boards.length===1){toast('Keep at least one board.');return}
  const children=directory().groups.get(id).length;
  const detail='Delete “'+b.title+'” and its contents ('+b.nodes.length+' nodes, '+b.edges.length+' connections)? '+
    (children?'Child boards will be kept at the top level. ':'')+'You can undo this action.';
  confirmAction('Delete board',detail+removalNotice(b.nodes),()=>{
    mark();const tree=directory(),parent=tree.parents.get(b.id);
    for(const n of b.nodes)queueMediaRemoval(n);
    for(const child of tree.groups.get(b.id)){child.parentId=null;delete child.rank}
    const originals=new Map(b.nodes.map(n=>[n.id,n]));
    graph.boards=graph.boards.filter(o=>o!==b);
    for(const n of allNodes()){
      if(n.child===b.id)delete n.child;
      if(originals.has(n.ref))detachReference(n,originals.get(n.ref));
    }
    if(graph.active===id)enter(parent||graph.boards[0].id);
    else enter(graph.active,true,true);
  },'Delete');
}
function settings(){
  finishMotion();
  dialog('Board settings',['grid','map','motion'].map((k,i)=>'<label class="pref">'+['Show dot grid','Show minimap','Animate node transitions'][i]+'<input type="checkbox" data-pref="'+k+'" '+(graph.prefs[k]!==false?'checked':'')+'></label>').join('')+
    (local?'':'<label class="pref">Prefer WPS for local PDFs<input type="checkbox" data-pref="wpsPDF" '+(preferWps()?'checked':'')+'></label>')+
    (reducedMotion.matches?'<small>Your system has reduced motion enabled. Nodes move instantly.</small>':'')+
    '<p>Nodes '+current().nodes.length+' · Connections '+current().edges.length+'</p><p>'+(local?'Changes are stored in this browser. Export a backup, launch Start.cmd and import the backup to save to HTML.':'Boards are saved in index.html. Images and papers use relative paths. Other local files and folders are linked by path.')+'</p>'+
    '<div class="add-links">'+button('download','Export backup','export','outline')+button('upload','Import backup','import','outline')+'</div>',()=>{
      $$('#modal [data-pref]').forEach(i=>i.onchange=()=>{mark();graph.prefs[i.dataset.pref]=i.checked;render();change()});
      $('#modal [data-cmd=export]').onclick=exportData;
      $('#modal [data-cmd=import]').onclick=()=>{modal.close();$('#load').click()};
    });
}
function help(){
  dialog('Help','<div class="help">'+[
    ['New / Edit node','Double-click a blank area to create a node or double-click a node to edit it.'],['Display mode','Hover over a node and pick Compact, Preview or Full.'],['Visible fields','Toggle Show on card for Title, Summary and Content.'],['Format text','Click text or a connection to format it. Labels and cards resize automatically.'],['Selection style','Select text in the editor, then use the toolbar. Ctrl + B / I / U toggle bold, italic and underline.'],['View image','Click the cover image.'],['Node menu','Right-click a node or click ···'],
    ['Auto spacing','Nearby nodes move aside on expansion and return on collapse. Drag a node to set a new position.'],
    ['Pan','Drag a blank area or hold Space and drag.'],['Zoom / Fit','Scroll / F'],['Select / Pan','V / H'],
    ['Overview','G to open, Esc to return. Click a node to focus it.'],['Magnifier','Open an image, choose Magnifier, then point at a detail.'],
    ['Node / Text / Note','N / T / B'],['Connect','Drag a node handle or press L and click two nodes.'],['Edit connection','Click the line or its label.'],
    ['Board tree','Click + beside a board to add a child. Right-click to move or reorder.'],['Organize','Drop on a name to nest, between rows to reorder or on My boards to move to the top level.'],
    ['Child board','Right-click to create a child board. Use the button on the card to open it.'],['Link a node','Top ··· menu → Link existing node'],
    ['Insert image','Drop, paste or press I'],['Search','Ctrl K'],['Undo / Redo','Ctrl Z / Ctrl Y'],['Save now','Ctrl S'],['Cancel','Esc']
  ].map(([a,b])=>'<div><span>'+a+'</span><span>'+b+'</span></div>').join('')+'</div>');
}
const actions={
  add:()=>newNode(center()),undo:()=>historyStep(undoStack,redoStack),redo:()=>historyStep(redoStack,undoStack),
  minus:()=>zoom(cam.z/1.18),plus:()=>zoom(cam.z*1.18),resetZoom:()=>zoom(1),fit:()=>fit(),
  collapse:()=>document.body.classList.toggle(small()?'expanded':'collapsed'),
  search:()=>search(),help,settings,
  save:()=>{
    const warning=editor.querySelector('#title-warning:not([hidden])');
    if(warning&&!editor.hidden){toast(warning.textContent);return}
    if(dirty)save();else if(!writing)toast(local?'Browser storage only. Use Start.cmd to save to HTML':'Saved locally');
  },
  board:()=>createBoard(),foldAll:toggleAll,
  boardMenu:el=>at(el,[['edit','Rename board',renameBoard],['plus','New child board',()=>createBoard(current().id)],['folder','Move to…',()=>boardPicker(current().id)],['layers','New top-level board',()=>actions.board()],['trash','Delete this board',removeBoard,'danger']]),
  switch:()=>boardPicker(),
  options:el=>at(el,[['link','Link existing node',()=>search(true)],['edit','Rename board',renameBoard],['settings','Board settings',settings],null,
    ['download','Export JSON backup',exportData],['upload','Import JSON backup',()=>$('#load').click()],null,['help','Help',help]])
};
function useTool(t){
  if(t==='image'){pickImages(node(selected));return}
  closeEditor();select('');switchTool(t);
}
document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true});
document.addEventListener('click',e=>{
  const el=e.target.closest('button,[data-act]');if(!el||modal.open||editor.contains(el)||menu.contains(el))return;
  const d=el.dataset;
  if(d.act)actions[d.act]?.(el);
  else if(d.tool)useTool(d.tool);
  else if(d.go)enter(d.go);
  else if(d.fold)toggleBranch(d.fold);
  else if(d.sub)createBoard(d.sub);
  else if(d.organize){const r=el.getBoundingClientRect();treeMenu(d.organize,r.left,r.bottom+3)}
  else if(d.locate)locate(d.locate);
  else if(d.more){select(d.more);const r=el.getBoundingClientRect();nodeMenu(d.more,r.left,r.bottom)}
  else if(d.resource!=null)openLink(content(node(byId(el))).links[d.resource]);
});
stage.addEventListener('click',e=>{
  const paper=e.target.closest('a[data-paper]');
  if(paper&&preferWps()&&!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
    e.preventDefault();
    openLink({kind:'paper',path:paper.dataset.paper});
    return;
  }
  if(e.target.dataset.photo!=null&&tool==='pointer'&&node(byId(e.target))&&e.detail===1&&performance.now()-movedAt>150)viewImage(content(node(byId(e.target))),+e.target.dataset.photo);
});
document.addEventListener('keydown',e=>{
  if(modal.open||e.isComposing)return;
  const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
  if(ctrl&&['k','s'].includes(k)){e.preventDefault();k==='k'?search():actions.save();return}
  if(k==='escape'){
    closeEditor();switchTool('pointer');select('');menu.hidden=true;
    document.body.classList.remove('expanded');return;
  }
  if(e.target.matches('input,select,textarea,[contenteditable]')||(!ctrl&&e.target.closest('#tree')))return;
  if(ctrl){
    if(k==='z'||k==='y'){e.preventDefault();k==='y'||e.shiftKey?actions.redo():actions.undo()}
    else if(k==='d'&&node(selected)){e.preventDefault();duplicate(node(selected))}
    return;
  }
  if(k===' '){e.preventDefault();space=true;hideModeBar();stage.classList.add('grabbing');return}
  if(e.repeat)return;
  const t=tools.find(a=>a&&a[2].toLowerCase()===k);
  if(t)useTool(t[0]);
  if(k==='f')fit();
  if(k==='g')openOverview();
  if(k==='?')help();
  if(k==='enter'&&node(selected))editNode(selected);
  if(k==='delete'||k==='backspace'){
    if(lineId)removeEdge(lineId);else if(node(selected))removeNode(node(selected));
  }
});
function ungrab(){space=false;stage.classList.remove('grabbing')}
window.addEventListener('keyup',e=>{if(e.key===' ')ungrab()});
window.addEventListener('blur',ungrab);
// Keep the display presets at screen scale, outside the draggable canvas.
const modeBar=document.createElement('div');
modeBar.id='modeBar';modeBar.className='float';modeBar.hidden=true;
modeBar.setAttribute('role','toolbar');modeBar.setAttribute('aria-label','Node display mode');
modeBar.innerHTML=Object.entries(displayModes).map(([k,t])=>
  '<button data-mode="'+k+'" aria-label="Switch to '+t+'">'+t+'</button>').join('');
$('main').append(modeBar);
let hoveredId='',modeTimer,modeBridge;
function hideModeBar(){
  clearTimeout(modeTimer);modeTimer=modeBridge=null;hoveredId='';modeBar.hidden=true;
}
function modeGap(){return Math.max(12,Math.ceil(27*cam.z)+4)}
function placeModeBar(){
  if(!hoveredId)return;
  const n=node(hoveredId),el=cards.querySelector('[data-id="'+hoveredId+'"]');
  if(!el||!n||tool!=='pointer'||drag||space||modal.open||!menu.hidden)return hideModeBar();
  const r=el.getBoundingClientRect(),s=stage.getBoundingClientRect();
  const limit=editor.hidden?s.width:editor.offsetLeft;
  if(r.right<s.left||r.left>s.left+limit||r.bottom<s.top||r.top>s.bottom||limit<168)return hideModeBar();
  modeBar.hidden=false;
  const w=modeBar.offsetWidth,h=modeBar.offsetHeight;
  const left=clamp((r.left+r.right)/2-s.left-w/2,7,limit-w-7);
  const above=r.top-modeGap()-h,below=r.bottom+12;
  let top=above>=s.top+6?above:below;
  if(!typeBar.hidden&&typeBar.parentNode!==editor){
    const t=typeBar.getBoundingClientRect();
    if(t.left<s.left+left+w&&t.right>s.left+left&&t.top<top+h&&t.bottom>top){
      if(top===above&&below+h<s.bottom-6)top=below;
      else if(t.bottom+6+h<s.bottom)top=t.bottom+6;
    }
  }
  if(top+h>s.bottom-6)top=s.top+7;
  modeBar.style.left=left+'px';modeBar.style.top=top+'px';
  // Preserve hover across the gap without a transparent layer blocking connectors.
  modeBridge={left:s.left+left-12,right:s.left+left+w+12,
    top:Math.min(r.bottom,top+h),bottom:Math.max(r.top,top)};
  for(const btn of modeBar.children){
    const active=!n.parts&&btn.dataset.mode===n.mode;
    btn.classList.toggle('on',active);btn.setAttribute('aria-pressed',String(active));
  }
}
function trackModeBar(e){
  if(e.pointerType==='touch'||e.buttons||drag||space||tool!=='pointer')return;
  const b=modeBridge;
  const between=b&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;
  const card=e.target.closest('#cards .card');
  if(card||between||modeBar.contains(e.target)){
    clearTimeout(modeTimer);modeTimer=null;
    if(card&&hoveredId!==card.dataset.id){hoveredId=card.dataset.id;placeModeBar()}
  }else if(hoveredId&&!modeTimer){
    modeTimer=setTimeout(hideModeBar,160);
  }
}
document.addEventListener('pointermove',trackModeBar);
window.addEventListener('pointerup',trackModeBar);
document.addEventListener('pointerdown',e=>{if(!modeBar.contains(e.target))hideModeBar()});
document.documentElement.addEventListener('pointerleave',hideModeBar);
window.addEventListener('blur',hideModeBar);
modeBar.onmousedown=e=>e.preventDefault();
modeBar.onclick=e=>{
  const value=e.target.closest('button')?.dataset.mode,id=hoveredId;
  if(!value||!id)return;
  setNodeMode(node(id),value);
  hoveredId=id;placeModeBar();
};
// Text tools are kept outside the zoomed world so they stay readable at any scale.
const typeBar=document.createElement('div');
typeBar.id='typeBar';typeBar.className='float';typeBar.hidden=true;
typeBar.setAttribute('role','toolbar');typeBar.setAttribute('aria-label','Text formatting');
$('main').append(typeBar);
let typePart='title';
const families={
  auto:['Default',''],yahei:['Microsoft YaHei','"Microsoft YaHei",sans-serif'],
  song:['SimSun','SimSun,"Songti SC",serif'],kai:['KaiTi','KaiTi,STKaiti,serif'],
  hei:['SimHei','SimHei,sans-serif'],fang:['FangSong','FangSong,serif'],
  serif:['Times New Roman','"Times New Roman",SimSun,serif'],sans:['Arial','Arial,"Microsoft YaHei",sans-serif'],
  mono:['Consolas','Consolas,"Courier New",monospace']
};
function styleOf(obj,part){return obj?.typeStyle?.[part]||(part==='summary'||part==='note'?obj?.typeStyle?.body:null)||{}}
function selectionStyle(obj,part,range){
  const f={...styleOf(obj,part)};
  if(range){
    const runs=content(obj).runs?.[part]||[];
    const first=runs.find(r=>r.start<=range.start&&r.end>range.start);
    Object.assign(f,first?.style||{});
    for(const key of ['bold','italic','underline']){
      const base=styleOf(obj,part)[key]??(key==='bold'&&part==='title');
      let cursor=range.start,all=true;
      for(const r of runs){
        if(r.start>=range.end)break;
        if(r.end<=range.start)continue;
        if(r.start>cursor&&!base)all=false;
        if(!(r.style[key]??base))all=false;
        cursor=r.end;
      }
      f[key]=all&&(cursor>=range.end||base);
    }
  }
  return f;
}
function formatText(el,obj,part){
  if(!el)return;
  const f=styleOf(obj,part);
  const style=el.style;
  const writing=el.classList.contains('writer');
  style.fontFamily=Object.hasOwn(families,f.family)?families[f.family][1]:'';
  style.fontWeight=f.bold==null?(writing&&part==='title'?'650':''):f.bold?'700':'400';
  style.fontSize=Number.isFinite(f.size)?clamp(f.size,8,writing?40:120)+'px':'';
  style.fontStyle=f.italic?'italic':'';
  style.textDecoration=part==='line'&&f.underline?'underline':'';
  style.color=/^#[\da-f]{6}$/i.test(f.ink)?f.ink:'';
  style.textAlign=['center','left','right'].includes(f.align)?f.align:'';
  if(part==='title'&&!writing){
    const title=el.querySelector('strong');
    title.style.flex=f.align?'1':'';
    title.style.fontWeight=f.bold==null?'':'inherit';
  }
}
function formatCard(el,n){
  formatText(el.querySelector('.node-head'),n,'title');
  formatText(el.querySelector('.summary'),n,'summary');
  formatText(el.querySelector('.long-note'),n,'note');
}
function typeSelection(){
  const isLine=!!lineId;
  const obj=isLine?edge(lineId):node(selected);
  const part=isLine?'line':typePart;
  if(!obj||tool!=='pointer')return;
  const target=isLine?$('.line-label[data-edge="'+lineId+'"]'):$('[data-id="'+selected+'"]');
  if(!target)return;
  const el=isLine?target:target.querySelector(part==='title'?'.node-head':part==='summary'?'.summary':'.long-note');
  const css=el?getComputedStyle(el):null;
  const range=!isLine&&selectionInfo?.id===obj.id&&selectionInfo.part===part&&writerFor(part)?selectionInfo:null;
  const f=selectionStyle(obj,part,range);
  const size=f.size||Math.round(parseFloat(css?.fontSize)||(part==='title'?17:14));
  const ink=/^#[\da-f]{6}$/i.test(f.ink)?f.ink:css?.color.startsWith('rgb')?'#'+css.color.match(/\d+/g).slice(0,3).map(i=>(+i).toString(16).padStart(2,'0')).join(''):isLine?colors[obj.color]:'#636d80';
  return {isLine,obj,part,target,el,f,size,ink,range};
}
function placeTypeBar(){
  if(motion&&typeBar.parentNode===editor){placeModeBar();return}
  if(typeBar.hidden){placeModeBar();return}
  const info=typeSelection();if(!info){typeBar.hidden=true;return}
  const r=info.target.getBoundingClientRect(),s=stage.getBoundingClientRect();
  const inside=!editor.hidden&&(s.width<745||activePanel?.type==='node');
  if(inside){
    if(typeBar.parentNode!==editor)editor.querySelector('.heading')?.after(typeBar);
    typeBar.style.cssText='';placeModeBar();return;
  }
  if(typeBar.parentNode!==$('main'))$('main').append(typeBar);
  const x0=s.width<801?8:58,x1=(editor.hidden?s.width:editor.offsetLeft)-9;
  typeBar.style.maxWidth=Math.max(250,x1-x0)+'px';
  typeBar.style.left=clamp((r.left+r.right)/2-s.left-typeBar.offsetWidth/2,x0,x1-typeBar.offsetWidth)+'px';
  const h=typeBar.offsetHeight;
  let top=r.top-h-(info.isLine?35:modeGap()+43);
  if(top<s.top+7)top=r.bottom+(!info.isLine&&r.top-modeGap()-36<s.top+6?55:15);
  if(top+h>s.bottom-5)top=s.top+8;
  typeBar.style.top=top+'px';
  placeModeBar();
}
function updateTypeBar(){
  const info=typeSelection();
  if(!info||drag?.moved){typeBar.hidden=true;return}
  const {part,isLine,f,size,ink,range}=info;
  const btn=(k,title,html,on=false)=>'<button data-fmt="'+k+'" title="'+title+'" aria-label="'+title+'" class="'+(on?'on':'')+'">'+html+'</button>';
  typeBar.innerHTML=(range?'<span class="range-count">'+[...content(info.obj)[part].slice(range.start,range.end)].length+' selected</span>':isLine?'<span>Label</span>':'<select aria-label="Text field" data-format="part">'+Object.entries(textNames).map(([k,t])=>'<option value="'+k+'" '+(k===part?'selected':'')+'>'+t+'</option>').join('')+'</select>')+
    '<select aria-label="Font" data-format="family">'+Object.entries(families).map(([key,val])=>'<option value="'+key+'" '+(key===f.family?'selected':'')+'>'+val[0]+'</option>').join('')+'</select>'+
    '<div class="sizes">'+btn('smaller','Decrease font size',ico('minus',14))+'<input aria-label="Font size" data-format="size" type="number" min="8" max="120" step="1" value="'+size+'">'+btn('larger','Increase font size',ico('plus',14))+'</div>'+
    btn('bold','Bold','<strong>B</strong>',f.bold??(part==='title'))+btn('italic','Italic','<em>I</em>',f.italic)+btn('underline','Underline','<u>U</u>',f.underline)+
    '<label class="ink" title="Text color" style="--ink:'+esc(ink)+'">A<input type="color" data-format="ink" aria-label="Text color" value="'+esc(ink)+'"></label>'+
    (isLine||range?'':btn('align','Cycle alignment between left, center and right','<svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7"><path d="M2 4h16M'+({left:2,right:8,center:5}[f.align]||2)+' 10h10M2 16h16"/></svg>'))+
    '<b></b>'+btn('reset',range?'Clear selection formatting':'Reset font',ico('undo',15))+(range?'':btn('all','Apply formatting to this board',ico('layers',16)));
  typeBar.hidden=false;placeTypeBar();
}
function setType(key,value,live=false){
  const info=typeSelection();if(!info)return;
  const {obj,part,isLine,target}=info;
  if(info.range&&(inlineKeys.includes(key)||key==='reset')){editSpan(info,key,value,live);return}
  mark('text-'+obj.id+part+key);
  obj.typeStyle??={};
  if(key==='reset')obj.typeStyle[part]={};
  else obj.typeStyle[part]={...styleOf(obj,part),[key]:value};
  if(isLine){formatText(target,obj,'line');revealLine()}
  else{
    if(key==='underline'||key==='reset')updateCardText(target,obj,part);
    formatCard(target,obj);syncCardBounds([target]);
    if(activePanel?.type==='node'&&activePanel.id===obj.id)paintWriter(obj,part,readOffsets(writerFor(part)));
  }
  if(!live)updateTypeBar();
  change();
}
typeBar.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
typeBar.onclick=e=>{
  const k=e.target.closest('button')?.dataset.fmt;
  const info=typeSelection();if(!k||!info)return;
  const {part,f,size,isLine,ink}=info;
  if(k==='smaller'||k==='larger')setType('size',clamp(size+(k==='smaller'?-1:1),8,120));
  if(['bold','italic','underline'].includes(k))setType(k,!(f[k]??(k==='bold'&&part==='title')));
  if(k==='reset')setType('reset');
  if(k==='align')setType('align',({left:'center',center:'right',right:'left'})[f.align]||'center');
  if(k==='all'){
    const list=isLine?current().edges:current().nodes;
    confirmAction('Apply to this board','Apply this formatting to '+(isLine?'all connection labels':'the '+textNames[part]+' field on every node')+' on this board? This affects '+list.length+' '+(isLine?'connection':'node')+(list.length===1?'':'s')+'.',()=>{
      mark();
      for(const o of list){
        o.typeStyle??={};
        o.typeStyle[part]={...f,size,ink};
      }
      render();change();
    },'Apply');
  }
};
typeBar.oninput=e=>{
  const k=e.target.dataset.format;
  if(k==='ink'){
    e.target.parentElement.style.setProperty('--ink',e.target.value);
    setType('ink',e.target.value,true);
  }else if(k==='size'&&e.target.valueAsNumber>=8&&e.target.valueAsNumber<=120)setType('size',Math.round(e.target.valueAsNumber),true);
};
typeBar.onchange=e=>{
  const k=e.target.dataset.format,val=e.target.value;
  if(k==='part'){selectionInfo=null;typePart=val;updateTypeBar()}
  if(k==='family')setType(k,val);
  if(k==='size'){
    if(val)setType(k,clamp(Math.round(+val),8,120));
    else updateTypeBar();
  }
};
typeBar.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.blur()}if(!['Escape','Tab'].includes(e.key)&&!e.ctrlKey)e.stopPropagation()};
typeBar.addEventListener('focusin',e=>{if(e.target.type==='number')e.target.select()});
editor.addEventListener('focusin',e=>{
  const field=e.target.dataset.field;
  if(['title','summary','note'].includes(field)){
    if(typePart!==field)selectionInfo=null;
    typePart=field;
    updateTypeBar();
  }
});
enter(current().id,false);
if(local)toast('Browser storage only · Open Start.cmd to save changes automatically to HTML',6500);
