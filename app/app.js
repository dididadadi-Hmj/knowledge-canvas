'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const icons = {
  panel:'M4 3.5h16q1.5 0 1.5 1.5v14q0 1.5-1.5 1.5H4q-1.5 0-1.5-1.5V5Q2.5 3.5 4 3.5ZM9 4v16',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Zm-2 5.4 5 5.1',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'m6 6 12 12M6 18 18 6',
  more:'M4 12h.2m7.7 0h.2m7.7 0h.2',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
  undo:'M8 5 3 10l5 5M4 10h10q7 0 7 8',redo:'m16 5 5 5-5 5m4-5H10q-7 0-7 8',
  cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  layers:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  board:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  folder:'M2 6V5q0-1 1-1h6l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20',
  file:'M5 2h9l5 5v15H5zM13 2v6h6M8 12h8m-8 4h5',
  star:'m12 2 3 6.4 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1z',
  fit:'M3 9V4q0-1 1-1h5m6 0h5q1 0 1 1v5m0 6v5q0 1-1 1h-5m-6 0H4q-1 0-1-1v-5',
  settings:'M10 2h4l.7 2.5 2.1.9 2.3-1.2 2.7 3-1.3 2.2.8 2.1 1.2.5v2l-2.2.8-.9 2.2.9 2-2.8 2.4-2-1.4-2 .6-.5 1.4h-3l-.8-2-2.1-.8-2 1.1-2.6-2.9 1.3-2.2-.7-2.1-1.6-.8V9.8l2.3-.8.9-2-1.1-2.1 3-2.2 2 1.4 1.4-.6zM15.6 12a3.6 3.6 0 1 0-7.2 0 3.6 3.6 0 1 0 7.2 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .5-1 1.3-1 2M12 17h.01',
  saved:'M5 18a4.5 4.5 0 0 1 .4-9 6.7 6.7 0 0 1 13-.2A4.6 4.6 0 0 1 19 18m-11-4 3 3 5-5',
  pointer:'m4 3 16.5 7.4-7 2.5-2.8 7.4z',
  hand:'M7 13V5a1.5 1.5 0 0 1 3 0v6-7.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v6-3.5a1.5 1.5 0 0 1 3 0V15q0 7-6 7-4.5 0-6.5-3L2 12a1.6 1.6 0 0 1 2.5-2z',
  text:'M4 7V4h16v3m-8-3v16m-4 0h8',
  link:'m10 13 4-4m-5 0 4-4a4.5 4.5 0 1 1 6 6l-4 4m0-4-5 5m-1-7-4 4a4.5 4.5 0 1 0 6 6l4-4',
  line:'M6 18h4q3 0 3-3V9q0-3 3-3h5m-3-3 3 3-3 3M6 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 18l6-6 4 4 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  note:'M3 4h18v11l-6 6H3zM15 21v-6h6M7 8h10m-10 4h6',
  boxes:'m12 2 5 2.8v5.5l5 2.8v5.6l-5 2.8-5-2.8-5 2.8-5-2.8v-5.6l5-2.8V4.8zM7 4.8l5 2.8 5-2.8M12 7.6v5.5m-5-2.8 10 5.6v5.6M2 13.1l5 2.8 10-5.6m-10 5.6v5.6m5-8.4v5.6m5-2.8 5-2.8',
  network:'M5 8v8m14-8v8M7 6l10 12M7 18 17 6M7 6h10M7 18h10M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  dots:'M12 3h.1M6 6h.1m12 0h.1M3 12h.1m6 0h.1m5.8 0h.1m6 0h.1M6 18h.1m12 0h.1M12 21h.1M12 7.5h.1m0 9h.1',
  focus:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  open:'m6 18 12-12M7 6h11v11',edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4',
  trash:'M3 6h18m-13 0V3h8v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  download:'M4 15v6h16v-6m-8 0V3M7 10l5 5 5-5',upload:'M4 15v6h16v-6M12 3v12M7 8l5-5 5 5',
  check:'m4 12 5 5L20 6',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  alert:'M12 3 2 21h20zM12 9v5m0 3h.01',back:'m10 5-7 7 7 7m-7-7h18',
  node:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3M8 12h8m-4-4v8'
};
function ico(i,s=18) {
  return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(i==='dots'||i==='more'?3.4:1.8)+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(Object.hasOwn(icons,i)?icons[i]:icons.note)+'"/></svg>';
}
$$('[data-ico]').forEach(b=>b.innerHTML=ico(b.dataset.ico));
const colors={purple:'#7865e6',blue:'#528ff0',green:'#24ac8b',orange:'#ee904b',red:'#db6678',gray:'#8994a6',yellow:'#d2a434'};
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), uid=()=>crypto.randomUUID();
const stage=$('#stage'),world=$('#world'),cards=$('#cards'),wires=$('#wires'),editor=$('#editor'),menu=$('#menu'),modal=$('#modal');
const local=location.protocol==='file:';
let graph=JSON.parse($('#graph-data').textContent);
if(local) {try{graph=JSON.parse(localStorage.getItem('canvas:'+location.pathname))||graph}catch{}}
let revision=graph.revision, dirty=false,writing=false,saveTimer,toastTimer,fail='';
const board=id=>graph.boards.find(b=>b.id===id);
const current=()=>board(graph.active)||graph.boards[0],node=id=>current().nodes.find(n=>n.id===id);
const edge=id=>current().edges.find(e=>e.id===id);
const allNodes=()=>graph.boards.flatMap(b=>b.nodes);
const content=n=>n.ref?allNodes().find(k=>k.id===n.ref)||n:n;
// Titles belong to independent nodes. A reference edits the same owner.
const titleKey=value=>(value||'').trim().normalize('NFC').toUpperCase();
function titleConflict(value,owner){
  const key=titleKey(value);
  return key&&graph.boards.find(b=>b.nodes.some(n=>!n.ref&&n!==owner&&titleKey(n.title)===key));
}
function freeNodeTitle(value){
  if(!titleConflict(value))return value;
  const titles=new Set(allNodes().filter(n=>!n.ref).map(n=>titleKey(n.title)));
  const base=value.trim().replace(/ \((?:[2-9]|[1-9]\d+)\)$/,'');
  let i=2;
  while(titles.has(titleKey(base+' ('+i+')')))i++;
  return base+' ('+i+')';
}
function titleGroups(data){
  const groups=new Map();
  for(const b of data.boards)for(const n of b.nodes){
    if(n.ref)continue;
    const key=titleKey(n.title);
    if(!key)continue;
    if(!groups.has(key))groups.set(key,new Set());
    groups.get(key).add(n.id);
  }
  return groups;
}
// Older projects may already contain duplicates. Keep those exact owners editable.
const legacyTitles=new Map([...titleGroups(graph)].filter(([,ids])=>ids.size>1));
function importedConflict(data){
  for(const [key,ids] of titleGroups(data)){
    if(ids.size>1&&[...ids].some(id=>!legacyTitles.get(key)?.has(id)))return key;
  }
}
// Layout is derived from the saved manual positions. Never serialize a detour.
const displaced=new Map();
let motion=null;
const displayBox=n=>displaced.get(n)||n;
const overlaps=(a,b,gap=0)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
const small=()=>matchMedia('(max-width: 800px)').matches;
let selected='',lineId='',drag=null,tool='pointer',sourceId='',space=false,cam,activePanel=null;
let shiftX=0,shiftY=0,movedAt=-Infinity;
const undoStack=[],redoStack=[];
// A removal belongs to the transition between snapshots, never to exported board data.
const removalHistory=new WeakMap(),importHistory=new WeakSet(),pendingRemovals=new Set();
function removalSteps(){
  return [...undoStack,...redoStack].map(state=>removalHistory.get(state)).filter(Boolean);
}
function projectMedia(n,images=n.images,links=n.links){
  if(n.ref)return [];
  return [...images.filter(isFigure),...links.filter(l=>l?.kind==='paper'&&!l.manualPath&&isPaper(l.path)).map(l=>l.path)];
}
function queueMediaRemoval(n,images,links){
  if(local)return;
  const paths=new Set(projectMedia(n,images,links));
  if(!paths.size)return;
  const snapshot=undoStack.at(-1);
  let step=removalHistory.get(snapshot);
  if(!step){
    step={key:uid(),entries:[]};
    removalHistory.set(snapshot,step);
  }
  for(const path of paths)step.entries.push({id:n.id,path});
  pendingRemovals.add(step);
}
function mediaFeedback({mediaRemoved=0,mediaKept=0,mediaRestored=0}){
  const messages=[];
  const count=n=>n+(n===1?' file':' files');
  if(mediaRemoved)messages.push(count(mediaRemoved)+' deleted');
  if(mediaKept)messages.push(mediaKept+(mediaKept===1?' shared file kept':' shared files kept'));
  if(mediaRestored){
    messages.push(count(mediaRestored)+' restored');
    render();
    syncMediaEditor(new Map(allNodes().map(n=>[n.id,n])));
  }
  if(messages.length)toast(messages.join(' · '),3400);
}
function toast(msg,delay=2700){
  clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=msg;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,delay);
}
async function api(route,body) {
  if(local) throw Error('Double-click Start.cmd to use local files.');
  let res;
  try {res=await fetch('/api/'+route,{method:'POST',headers:{'X-Canvas':'1','Content-Type':'application/json'},body:JSON.stringify(body)});}
  catch{throw Error('The local service is offline. Run Start.cmd again, then retry.')}
  const out=await res.json();
  if (!res.ok || !out.ok) throw Error(out.error||'The operation failed.');
  return out;
}
function status(){
  const el=$('#status');
  el.classList.toggle('error',!!fail);
  el.title=fail|| (local?'Saved in this browser only. Run Start.cmd to save to HTML.':'Linked to index.html · Save now (Ctrl S)');
  el.innerHTML=ico(fail?'alert':'saved',19)+'<span>'+(fail?'Save failed · Retry':writing?'Saving…':dirty?'Unsaved':local?'Browser only':'Saved')+'</span>';
  $('[data-act=undo]').disabled=!undoStack.length;
  $('[data-act=redo]').disabled=!redoStack.length;
}
function change(){
  dirty=true;status();clearTimeout(saveTimer);
  saveTimer=setTimeout(save,420);
}
async function save(){
  clearTimeout(saveTimer);
  if(writing||!dirty)return;
  writing=true;dirty=false;fail='';status();
  try {
    if(local) localStorage.setItem('canvas:'+location.pathname,JSON.stringify(graph));
    else {
      // Acknowledge only the submitted batch. New edits and failed requests stay queued.
      const remove=[...pendingRemovals],history=removalSteps().map(step=>step.key);
      const res=await api('save',{...graph,revision:revision+1,mediaEdits:{remove,history}});
      for(const step of remove)pendingRemovals.delete(step);
      graph.revision=revision=res.revision;
      if(res.mediaChanges?.length)applyMediaChanges(res.mediaChanges);
      mediaFeedback(res);
    }
  } catch(e) {
    fail=local?'Browser storage is full. Export a backup.':e.message;
    dirty=true;toast(fail,5500);
  } finally {
    writing=false;status();
    if(dirty&&!fail)saveTimer=setTimeout(save,100);
  }
}
window.addEventListener('beforeunload',e=>{if(dirty||writing){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)save()});
let lastEdit='',editTime=0;
function mark(key=''){
  const now=Date.now();
  if(!key||lastEdit!==key||now-editTime>900){
    undoStack.push(structuredClone(graph));
    if(undoStack.length>60)undoStack.shift();
    redoStack.length=0;
  }
  editTime=now;lastEdit=key;
}
function historyStep(restore,other){
  if(!restore.length)return;
  const next=restore.at(-1),same=next.active===graph.active;
  const apply=()=>{
    finishMotion();
    const step=removalHistory.get(next);
    if(step){
      removalHistory.delete(next);
      removalHistory.set(graph,step);
      if(restore===redoStack)pendingRemovals.add(step);
      else pendingRemovals.delete(step);
    }
    if(importHistory.has(next)){
      importHistory.delete(next);importHistory.add(graph);
      pendingRemovals.clear();
    }
    other.push(graph);
    graph=restore.pop();graph.revision=revision;lastEdit='';
    enter(current().id,false,same);change();
    if(step&&!local)save();
  };
  if(same)transitionLayout(apply);else apply();
}
const tools=[['pointer','Select','V'],['hand','Pan','H'],null,['node','Add node','N'],['line','Connect nodes','L'],['text','Add text','T'],['image','Insert image','I'],['note','Sticky note','B']];
$('#tools').innerHTML=tools.map(t=>t?'<button data-tool="'+t[0]+'" title="'+t[1]+'  '+t[2]+'" aria-label="'+t[1]+'">'+ico(t[0],20)+'</button>':'<b></b>').join('');
function switchTool(t){
  hideModeBar();
  tool=t;sourceId='';stage.dataset.tool=t;
  $$('[data-tool]').forEach(el=>el.classList.toggle('on',t===el.dataset.tool));
  hint(({line:'Click the start node, then the end node · Esc to exit',node:'Click the canvas to place a node',text:'Click the canvas to add text',note:'Click the canvas to place a sticky note'})[t]);
  if(cam)highlight();
}
function hint(msg){$('#hint').hidden=!msg;$('#hint').textContent=msg||''}
// A node link supplies the initial parent. A manual move only changes the directory.
// An explicit null means the board has been moved to the top level.
function directory(data=graph){
  const owners=new Map(),parents=new Map(),groups=new Map([[null,[]]]);
  for(const b of data.boards){
    groups.set(b.id,[]);
    for(const n of b.nodes)if(n.child)owners.set(n.child,b.id);
  }
  for(const b of data.boards){
    const parent=Object.hasOwn(b,'parentId')?b.parentId:owners.get(b.id)??null;
    parents.set(b.id,parent);
    groups.get(parent)?.push(b);
  }
  for(const items of groups.values())items.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity));
  return {owners,parents,groups};
}
function ancestry(id,tree=directory()){
  const chain=[],seen=new Set();
  while(id&&!seen.has(id)&&tree.parents.has(id)){
    chain.push(id);seen.add(id);id=tree.parents.get(id);
  }
  return chain.reverse();
}
function showParents(id,tree=directory()){
  for(const parent of ancestry(id,tree).slice(0,-1))delete board(parent).folded;
}
function walkBoards(tree,cb,parent=null,depth=0){
  for(const b of tree.groups.get(parent)){
    cb(b,depth);walkBoards(tree,cb,b.id,depth+1);
  }
}
function renderNav(){
  $('#sidebar').style.setProperty('--side-width',Number.isFinite(graph.prefs.sidebarWidth)?clamp(graph.prefs.sidebarWidth,205,620)+'px':'');
  const tree=directory(),path=ancestry(current().id,tree);
  const item=b=>{
    const id=b.id,children=tree.groups.get(id),open=!b.folded;
    const active=id===current().id,name=esc(b.title),has=children.length>0;
    const expanded=has?(' aria-expanded="'+open+'"'):'';
    return '<li><div class="row'+(active?' chosen':path.includes(id)?' ancestor':'')+'" data-tree-id="'+id+'" draggable="true">'+
      (has?'<button class="fold" data-fold="'+id+'" title="'+(open?'Collapse ':'Expand ')+name+'"'+expanded+'>'+ico(open?'down':'right',14)+'</button>':'<i class="leaf"></i>')+
      '<button class="board-name" data-go="'+id+'" title="'+name+'"'+(active?' aria-current="page"':'')+'>'+ico(tree.parents.get(id)?'layers':'board',16)+'<span>'+name+'</span></button>'+
      '<span class="tree-tools"><button data-sub="'+id+'" title="Add a child board to '+name+'">'+ico('plus',15)+'</button>'+
      '<button data-organize="'+id+'" title="Manage '+name+'">'+ico('more',15)+'</button></span></div>'+
      (open&&has?'<ul>'+children.map(item).join('')+'</ul>':'')+'</li>';
  };
  $('#tree').innerHTML='<ul>'+tree.groups.get(null).map(item).join('')+'</ul>';
  const toggle=$('[data-act=foldAll]');
  const parents=graph.boards.filter(b=>tree.groups.get(b.id).length);
  const fold=parents.some(b=>!b.folded);
  toggle.hidden=!parents.length;
  toggle.title=fold?'Collapse all':'Expand all';
  toggle.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+(fold?'M5 3l5 5 5-5M5 17l5-5 5 5':'M5 8l5-5 5 5M5 12l5 5 5-5')+'"/></svg>';
  $('#stars').innerHTML=graph.boards.flatMap(b=>b.nodes.filter(n=>n.star).map(n=>
    '<button data-locate="'+n.id+'" title="'+esc(content(n).title)+'">'+ico('star',16)+'<span>'+esc(content(n).title||'Untitled node')+'</span></button>')).join('')||'<p>Star a node from its menu.</p>';
  $('#crumbs').innerHTML='<button data-act="switch" title="Switch boards">'+ico('layers',19)+'<span>My boards</span></button>'+path.map((id,i)=>
    ico('right',14)+'<button class="'+(i===path.length-1?'cur':'')+'" data-go="'+id+'" title="'+esc(board(id).title)+'">'+esc(board(id).title)+'</button>').join('')+'<button data-act="boardMenu" title="Board options">'+ico('down',14)+'</button>';
  $('#crumbs').scrollLeft=$('#crumbs').scrollWidth;
  document.title=current().title+' · Knowledge Canvas';
}
function enter(id,persist=true,keepView=false){
  finishMotion();
  closeEditor();menu.hidden=true;selected=lineId='';drag=null;
  graph.active=id;if(persist)showParents(id);
  if(small())document.body.classList.remove('expanded');
  if(!keepView){
    cam={...current().view};
    if(!cam.width||!cam.height)cam={x:0,y:0,z:1};
  }
  switchTool('pointer');renderNav();render();
  $('#tree .chosen .board-name')?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!keepView)resizeView();
  if(persist)change();
}
function locate(id){
  const b=graph.boards.find(b=>b.nodes.some(n=>n.id===id));if(!b)return;
  enter(b.id);
  const n=displayBox(node(id));selected=id;
  cam.z=Math.max(.9,cam.z);cam.x=stage.clientWidth/2-(n.x+n.w/2)*cam.z;cam.y=stage.clientHeight/2-(n.y+n.h/2)*cam.z;
  transform(true);highlight();
}
function bounds(ns=current().nodes.map(displayBox)){
  if(!ns.length)return {l:-150,r:150,t:-100,b:100};
  return {l:Math.min(...ns.map(n=>n.x)),r:Math.max(...ns.map(n=>n.x+n.w)),t:Math.min(...ns.map(n=>n.y)),b:Math.max(...ns.map(n=>n.y+n.h))};
}
function resizeView(){
  const v=current().view;
  if(!v?.width||!v.height||v.fit){fit(false);return}
  cam={...v,x:v.x+(stage.clientWidth-v.width)/2,y:v.y+(stage.clientHeight-v.height)/2};
  transform();
}
function fit(persist=true){
  finishMotion();
  world.classList.remove('distant');
  let {l,r,t,b}=bounds();
  const w=stage.clientWidth,h=stage.clientHeight;
  for(const label of $$('.line-label')){
    const rect=labelRect(label);
    l=Math.min(l,rect.x);r=Math.max(r,rect.x+rect.w);
    t=Math.min(t,rect.y);b=Math.max(b,rect.y+rect.h);
  }
  const marginX=small()?36:Math.min(148,w*.124),marginY=small()?150:Math.min(136,h*.165);
  cam.z=clamp(Math.min((w-marginX)/(r-l),(h-marginY)/(b-t)),.12,1.12);
  const offset=small()?0:24;
  const mapEl=$('#map'),bottom=mapEl.offsetWidth ? h-(mapEl.offsetTop-stage.offsetTop)+14:0;
  const reserve=small()?Math.max(115,bottom):bottom;
  if((w+(r-l)*cam.z)/2+offset>mapEl.offsetLeft-10||small()){
    cam.z=Math.max(.12,Math.min(cam.z,(h-reserve-Math.min(38,h*.05))/(b-t)));
    cam.y=Math.min((h-(t+b)*cam.z)/2-7,h-reserve-b*cam.z);
  }else cam.y=(h-(t+b)*cam.z)/2-7;
  cam.x=(w-(r+l)*cam.z)/2+offset;
  transform(persist,true);
}
// Reposition just the presentation while editing. Closing the inspector restores the view.
function reveal(n){
  if(editor.hidden||stage.clientWidth<620)return;
  n=displayBox(n);
  const margin=small()?14:65,right=editor.offsetLeft-19,base=cam.x+n.x*cam.z;
  const maxX=Math.max(margin,right-n.w*cam.z);
  shiftX=clamp(base,margin,maxX)-base;
  const top=cam.y+n.y*cam.z;
  shiftY=clamp(top,20,Math.max(20,stage.clientHeight-n.h*cam.z-24))-top;
  transform();
}
function transform(persist=false,fitted=false){
  world.classList.toggle('distant',cam.z<.63);
  world.style.setProperty('--scale',cam.z);
  world.style.setProperty('--inverse',1/cam.z);
  world.style.transform='translate('+(cam.x+shiftX)+'px,'+(cam.y+shiftY)+'px) scale('+cam.z+')';
  const grid=clamp(23*cam.z,18,48);
  stage.style.backgroundSize=grid+'px '+grid+'px';
  stage.style.backgroundPosition=(cam.x+shiftX)+'px '+(cam.y+shiftY)+'px';
  $('#percent').textContent=Math.round(cam.z*100)+'%';
  if(persist){current().view={...cam,width:stage.clientWidth,height:stage.clientHeight,fit:fitted};change()}
  paintMap();placeTypeBar();
}
function zoom(z,x=stage.clientWidth/2,y=stage.clientHeight/2){
  if(motion)motion.pan=false;
  const next=clamp(z,.12,3.5);
  x-=shiftX;y-=shiftY;
  cam.x=x-(x-cam.x)*next/cam.z;cam.y=y-(y-cam.y)*next/cam.z;cam.z=next;transform(true);
}
function localPoint(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function project(p){return {x:(p.x-cam.x-shiftX)/cam.z,y:(p.y-cam.y-shiftY)/cam.z}}
function point(e){return project(localPoint(e))}
function center(){return project({x:stage.clientWidth/2,y:stage.clientHeight/2})}
let miniCamera;
function paintMap(boxes=motion?.boxes){
  if(!graph.prefs.map||$('#map').hidden)return;
  const cvs=$('#mini'),ctx=cvs.getContext('2d'),map=boxes||layoutBoxes();
  const {l,r,t,b}=bounds([...map.values()]);
  const vp=project({x:0,y:0}),w=stage.clientWidth/cam.z,h=stage.clientHeight/cam.z;
  const x=Math.min(l,vp.x),y=Math.min(t,vp.y),maxX=Math.max(r,vp.x+w),maxY=Math.max(b,vp.y+h);
  const s=Math.min(308/(maxX-x),166/(maxY-y));
  const dx=170-s*(x+maxX)/2,dy=98-s*(y+maxY)/2;
  miniCamera={dx,dy,s};
  ctx.clearRect(0,0,340,196);
  ctx.fillStyle='#f5f5ff';ctx.strokeStyle='#bdb5fa';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.roundRect(vp.x*s+dx,vp.y*s+dy,w*s,h*s,5);ctx.fill();ctx.stroke();
  ctx.lineWidth=2.3;ctx.strokeStyle='#cbd2e0';
  for(const e of current().edges){
    const a=map.get(e.a),b=map.get(e.b);
    if(!a||!b)continue;
    ctx.beginPath();ctx.moveTo((a.x+a.w/2)*s+dx,(a.y+a.h/2)*s+dy);ctx.lineTo((b.x+b.w/2)*s+dx,(b.y+b.h/2)*s+dy);ctx.stroke();
  }
  for(const n of current().nodes){
    const r=map.get(n.id);
    if(!r)continue;
    ctx.fillStyle=colors[n.color]+'99';ctx.beginPath();ctx.roundRect(r.x*s+dx,r.y*s+dy,r.w*s,r.h*s,3.5);ctx.fill();
  }
}
const ports={l:[0,.5,-1,0],r:[1,.5,1,0],t:[.5,0,0,-1],b:[.5,1,0,1]};
function anchor(n,side){
  n=displayBox(n);
  const [rx,ry,ux,uy]=ports[side];
  return {x:n.x+n.w*rx,y:n.y+n.h*ry,ux,uy};
}
function nearest(n,pos){
  n=displayBox(n);
  const dx=(pos.x-n.x)/n.w-.5,dy=(pos.y-n.y)/n.h-.5;
  return Math.abs(dx)>Math.abs(dy)?dx>0?'r':'l':dy>0?'b':'t';
}
function middle(n){const r=displayBox(n);return {x:r.x+r.w/2,y:r.y+r.h/2}}
function wireShape(p,q,bend=0,minimumArm=45){
  const dist=Math.hypot(p.x-q.x,p.y-q.y), arm=clamp(dist*.48,minimumArm,248);
  const dx=(!p.ux&&!q.ux?bend:0)*4/3,dy=(p.ux||q.ux?bend:0)*4/3;
  const c1={x:p.x+p.ux*arm+dx,y:p.y+p.uy*arm+dy},c2={x:q.x+q.ux*arm+dx,y:q.y+q.uy*arm+dy};
  const path='M'+p.x+','+p.y+' C'+c1.x+','+c1.y+' '+c2.x+','+c2.y+' '+q.x+','+q.y;
  return {path,x:(p.x+q.x+3*c1.x+3*c2.x)/8,y:(p.y+q.y+3*c1.y+3*c2.y)/8};
}
function labelRect(el){
  const w=el.offsetWidth,h=el.offsetHeight;
  return {x:parseFloat(el.style.left)-w/2,y:parseFloat(el.style.top)-h/2,w,h};
}
const edgeDefs='<defs>'+Object.entries(colors).map(([key,color])=>'<marker id="arrow-'+key+'" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 10 5 0 10 2.2 5Z" fill="'+color+'"/></marker>').join('')+'</defs>';
let edgeViews=[];
function layoutBoxes(){
  return new Map(current().nodes.map(n=>[n.id,displayBox(n)]));
}
// Every visible path, hit area, endpoint and caption uses the same frame.
function drawEdges(boxes,views=edgeViews){
  for(const {e,stroke,hit,dot,label} of views){
    const a=boxes.get(e.a),b=boxes.get(e.b);
    if(!a||!b)continue;
    const p=anchor(a,e.start||nearest(a,middle(b))),q=anchor(b,e.end||nearest(b,middle(a)));
    const {path,x,y}=wireShape(p,q,e.bend);
    stroke.setAttribute('d',path);hit.setAttribute('d',path);
    if(dot){dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y)}
    if(label){
      const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w);
      label.style.left=x+'px';label.style.top=y+'px';
      if(gap>0&&p.ux&&q.ux)label.style.setProperty('--room',Math.max(0,gap-18)+'px');
      else label.style.removeProperty('--room');
    }
  }
}
function renderEdges(keepTools=false){
  const edges=current().edges;
  let lines=edgeDefs,labels='';
  for(const e of edges){
    const color=colors[e.color],marker='url(#arrow-'+e.color+')';
    const first=['start','both'].includes(e.arrow),last=['end','both'].includes(e.arrow);
    lines+='<g data-edge="'+e.id+'" fill="none" stroke="'+color+'" class="'+(lineId===e.id?'chosen':'')+'"><path class="hit"/><path class="stroke" stroke-width="'+e.width+'" '+(e.dash?'stroke-dasharray="7 5"':'')+' marker-start="'+(first?marker:'none')+'" marker-end="'+(last?marker:'none')+'"/>'+
      (first?'':'<circle r="4.5" stroke="white" stroke-width="1" fill="'+color+'"/>')+'</g>';
    if(e.label||e.id===lineId)labels+='<button data-edge="'+e.id+'" class="line-label '+(lineId===e.id?'chosen':'')+'" style="--c:'+color+'">'+esc(e.label||'Edit connection')+'</button>';
  }
  wires.innerHTML=lines+'<path id="ghost" fill="none" stroke="#7163eb" stroke-width="2.5" stroke-dasharray="6 4"/>';
  $('#labels').innerHTML=labels;
  const captions=new Map([...$('#labels').children].map(el=>[el.dataset.edge,el]));
  edgeViews=edges.map((e,i)=>{
    const [hit,stroke,dot]=wires.children[i+1].children,label=captions.get(e.id);
    if(label)formatText(label,e,'line');
    return {e,hit,stroke,dot,label};
  });
  if(motion)motion.links=edgeViews;
  drawEdges(motion?.boxes||layoutBoxes());
  if(!keepTools)updateTypeBar();
}
const isFigure=s=>/^figure\/[^\\/:*?"<>|\x00-\x1f]+\.(png|jpe?g|webp|gif|bmp)$/i.test(s);
const isPaper=s=>/^paper\/[^\\/:*?"<>|\x00-\x1f]+\.pdf$/i.test(s);
const safeImage=s=>isFigure(s)||/^data:image\/(png|jpe?g|webp|gif|bmp);base64,[a-zA-Z\d+/=]+$/i.test(s);
const mediaURL=path=>path.split('/').map(encodeURIComponent).join('/');
function applyMediaChanges(changes){
  // A save can finish after a move, an undo, or another edit. Match the owner
  // and the old path together so a shared file can acquire several names.
  const paths=new Map(),updated=new Map();
  for(const {id,from,to} of changes){
    if(!paths.has(id))paths.set(id,new Map());
    paths.get(id).set(from,to);
  }
  for(const step of new Set([...pendingRemovals,...removalSteps()])){
    for(const item of step.entries)item.path=paths.get(item.id)?.get(item.path)??item.path;
  }
  for(const state of [graph,...undoStack,...redoStack]){
    for(const b of state.boards)for(const v of b.nodes){
      const map=paths.get(v.id);
      if(!map||v.ref)continue;
      v.images=v.images.map(path=>map.get(path)??path);
      for(const l of v.links){
        if(l.kind!=='paper'||l.manualPath||!map.has(l.path))continue;
        const file=l.path.slice('paper/'.length);
        l.path=map.get(l.path);
        if(!l.name||l.name===file||l.name===file.slice(0,-4))l.name=l.path.slice('paper/'.length,-4);
      }
      if(state===graph)updated.set(v.id,v);
    }
  }
  if(current().nodes.some(n=>updated.has(n.ref||n.id)))render();
  syncMediaEditor(updated);
}
function pictures(n){
  const images=(n.images||[]).map(path=>isFigure(path)?mediaURL(path):path);
  if(n.art)images.push(graphArt(n.art));
  return images.filter(Boolean);
}
function validCrop(c){
  return c&&[c.x,c.y,c.w,c.h,c.ratio].every(Number.isFinite)&&c.x>=0&&c.y>=0&&c.w>0&&c.h>0&&
    c.x+c.w<=1.000001&&c.y+c.h<=1.000001&&c.ratio>0;
}
function photoHTML(v,src,i,thumbnail=false){
  const view=v.imageViews?.[i],width=thumbnail?0:v.imageWidths?.[i];
  const attr=(thumbnail?'data-view':'data-photo')+'="'+i+'"'+(width?' data-width="'+Number(width)+'"':'');
  const css=width?'width:'+Number(width)+'px;':'';
  const alt=esc(v.title||'Image'),title='Click to zoom or crop';
  if(!validCrop(view))return '<img class="'+(thumbnail?'thumb-image':'cover')+'" src="'+esc(src)+'" '+attr+' style="'+css+'" draggable="false" alt="'+alt+'" title="'+title+'">';
  const {x,y,w,h,ratio}=view;
  return '<div class="photo-crop '+(thumbnail?'thumb-image':'cover')+'" '+attr+' style="'+css+'aspect-ratio:'+ratio+';--crop-ratio:'+ratio+'" title="'+title+'">'+
    '<img src="'+esc(src)+'" alt="'+alt+'" draggable="false" style="width:'+100/w+'%;height:'+100/h+'%;left:'+-100*x/w+'%;top:'+-100*y/h+'%"></div>';
}
function resourceIcon(l){return l.kind==='paper'?'<b class="pdf-label">PDF</b>':ico(l.kind==='web'?'link':l.kind,15)}
function paperLink(l,short=''){
  const name=esc(l.name||l.path);
  return '<a class="'+(short?'quick-pdf':'link-pill paper-link')+'" data-paper="'+esc(l.path)+'" href="'+esc(mediaURL(l.path))+'" target="_blank" rel="noopener" title="Open local paper · '+name+'" aria-label="Open local paper '+name+'">'+(short?esc(short):resourceIcon(l)+name)+'</a>';
}
// Deliberately small, offline math subset. Only generated tags enter the DOM.
function formula(src) {
  if(src.length>1024)return esc('$'+src+'$');
  const symbols={alpha:'α',beta:'β',gamma:'γ',delta:'δ',theta:'θ',lambda:'λ',mu:'μ',sigma:'σ',rho:'ρ',phi:'φ',psi:'ψ',omega:'ω',pi:'π',epsilon:'ε',tau:'τ',eta:'η',Delta:'Δ',Sigma:'Σ',Omega:'Ω',Phi:'Φ',
    sum:'∑',int:'∫',prod:'∏',infty:'∞',times:'×',cdot:'·',div:'÷',pm:'±',approx:'≈',neq:'≠',leq:'≤',geq:'≥',in:'∈',to:'→',rightarrow:'→',partial:'∂',nabla:'∇',ldots:'…'};
  const tokens=src.match(/\\[A-Za-z]+|\d+\.?\d*|[^\s]/gu)||[];
  let at=0;
  function atom(depth) {
    if(depth>40||at>=tokens.length)throw Error();
    const t=tokens[at++];
    if(t==='{'){
      const m=row(depth+1);
      if(tokens[at++]!=='}')throw Error();
      return m;
    }
    if(t==='\\frac')return '<mfrac>'+atom(depth+1)+atom(depth+1)+'</mfrac>';
    if(t==='\\sqrt')return '<msqrt>'+atom(depth+1)+'</msqrt>';
    if(t[0]==='\\'&&!Object.hasOwn(symbols,t.slice(1)))return '<mtext>'+esc(t)+'</mtext>';
    const char=t[0]==='\\'?symbols[t.slice(1)]:t;
    const tag=/^\d/.test(char)?'mn':/^\p{L}$/u.test(char)?'mi':'mo';
    return '<'+tag+'>'+esc(char)+'</'+tag+'>';
  }
  function row(depth){
    let out='';
    while(at<tokens.length&&tokens[at]!=='}'){
      const base=atom(depth);
      let sub='',sup='';
      while(tokens[at]==='_'||tokens[at]==='^'){
        if(tokens[at++]==='_')sub=atom(depth);else sup=atom(depth);
      }
      const tag=sub&&sup?'msubsup':sub?'msub':sup?'msup':'';
      out+=tag?'<'+tag+'>'+base+sub+sup+'</'+tag+'>':base;
    }
    return '<mrow>'+out+'</mrow>';
  }
  try{
    const body=row(0);
    if(at!==tokens.length)throw Error();
    return '<math title="'+esc(src)+'">'+body+'</math>';
  }catch{return esc('$'+src+'$')}
}
function rich(text='',runs=[]){
  const re=/```([\s\S]*?)```|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\$([^$\n]+)\$/g;
  let out='',cursor=0;
  for(const match of text.matchAll(re)){
    const [raw,block,code,bold,math]=match;
    out+=inlineText(text,runs,cursor,match.index);
    const start=match.index,end=start+raw.length;
    if(math!=null){
      const r=runs.find(r=>r.start<end&&r.end>start);
      out+=r?spanHTML(formula(math),r.style):formula(math);
    }else{
      const tag=block!=null?'pre':code!=null?'code':'strong',margin=block!=null?3:code!=null?1:2;
      out+='<'+tag+'>'+inlineText(text,runs,start+margin,end-margin)+'</'+tag+'>';
    }
    cursor=match.index+raw.length;
  }
  return out+inlineText(text,runs,cursor);
}
function partsFor(n){
  return n.parts||{title:true,summary:n.mode!=='compact',note:n.mode==='full'};
}
function cardHTML(n){
  const v=content(n),imgs=pictures(v),head=v.icon?'<i class="node-icon">'+ico(v.icon,v.icon==='cube'?21:20)+'</i>':'';
  const parts=partsFor(n),links=v.links||[],full=n.mode==='full',tiny=n.mode==='compact';
  const pic=(src,i)=>photoHTML(v,src,i);
  const papers=links.filter(l=>l.kind==='paper'&&isPaper(l.path));
  const quick=links.findIndex(l=>l.kind!=='paper');
  const openChild=n.child||v.child;
  const media=full||(!parts.title&&!parts.summary&&!parts.note);
  const extra=(parts.note&&v.note?'<div class="long-note">'+renderText(n,'note')+'</div>':'')+
    (media?imgs.slice(1).map((x,i)=>pic(x,i+1)).join('')+links.map((l,i)=>l.kind==='paper'&&isPaper(l.path)?paperLink(l):'<button class="link-pill" data-resource="'+i+'">'+resourceIcon(l)+esc(l.name||l.path)+'</button>').join(''):'');
  return '<div class="inside">'+(!tiny&&imgs.length?pic(imgs[0],0):'')+
    (parts.title?'<div class="node-head">'+head+'<strong>'+renderText(n,'title')+'</strong>'+
    (v.tag?'<span class="tag">'+esc(v.tag)+'</span>':'')+'</div>':'')+
    (parts.summary&&v.summary?'<div class="summary">'+renderText(n,'summary')+'</div>':'')+extra+
    (openChild&&!tiny?'<button class="child" data-go="'+openChild+'" title="Open child board">'+ico('layers',15)+'Child board'+ico('open',13)+'</button>':'')+
    '</div><button class="node-more" data-more="'+n.id+'" title="Node menu">'+ico('more',16)+'</button>'+
    (quick>=0&&!full?'<button class="quick-link" data-resource="'+quick+'" title="'+esc(links[quick].name||links[quick].path)+'">'+resourceIcon(links[quick])+'</button>':'')+
    (!media&&papers.length?'<div class="quick-papers" style="right:'+(quick>=0?57:29)+'px">'+papers.slice(0,2).map((l,i)=>paperLink(l,papers.length===1?'PDF':'PDF '+(i+1))).join('')+'</div>':'')+
    (tiny&&openChild?'<button class="child-icon" data-go="'+openChild+'" title="Open child board">'+ico('layers',16)+'</button>':'')+
    (n.locked?'<span class="locked">'+ico('lock',13)+'</span>':'')+
    (n.ref?'<span class="ref" title="Shared content">'+ico('link',14)+'</span>':'')+
    Object.keys(ports).map(side=>'<i class="port '+side+'" data-port="'+side+'" title="Drag to connect"></i>').join('')+
    (n.locked?'':'<i class="size" title="Drag to resize"></i>');
}
// Reading labels are siblings of the measured content. Never save them as card dimensions.
function readingText(n){
  const v=content(n),parts=partsFor(n);
  const lines=['title','summary','note'].filter(k=>parts[k]&&v[k]?.trim()).map(k=>v[k].trim());
  return {name:lines[0]||v.links?.[0]?.name||(v.art||v.images?.length?'Image':'Untitled'),detail:lines.slice(1).join('\n')};
}
function updateReading(el,n){
  const {name,detail}=readingText(n),face=el.querySelector('.reading');
  face.querySelector('strong').textContent=name;
  face.querySelector('small').innerHTML=rich(detail.slice(0,240));
  face.title=[name,detail].filter(Boolean).join('\n').slice(0,650);
}
function renderNode(n){
  const v=content(n),el=document.createElement('article');
  el.className=['card',n.mode,n.style||'',v.art||v.images?.length?'has-image':'',v.icon?'has-icon':'',n.child||v.child?'has-child':'',n.tag||v.tag?'has-tag':''].join(' ');
  el.dataset.id=n.id;el.style.cssText='--c:'+colors[n.color]+';--fs:'+(n.font||17)+'px';
  position(el,n);el.innerHTML=cardHTML(n);
  formatCard(el,n);
  const face=document.createElement('div'),child=n.child||v.child;
  face.className='reading';
  face.innerHTML='<strong></strong><small></small>';
  const photo=el.firstElementChild.querySelector('[data-photo]');
  if(photo){
    const copy=photo.cloneNode(true);
    copy.classList.replace('cover','reading-image');
    copy.style.removeProperty('width');
    face.prepend(copy);
  }
  if(child)face.insertAdjacentHTML('beforeend','<button data-go="'+esc(child)+'" title="Open subcanvas">'+ico('layers',15)+'</button>');
  el.firstElementChild.after(face);
  updateReading(el,n);
  return el;
}
function position(el,n){
  const {x,y}=displayBox(n);
  Object.assign(el.style,{left:x+'px',top:y+'px',width:n.w+'px',height:n.h+'px'});
}
// Only the final layout belongs to the graph. Use one clock for every moving
// card, its connectors, the miniature view and the inspector's temporary pan.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motionEnabled=()=>graph.prefs.motion!==false&&!reducedMotion.matches;
function finishMotion(){
  if(!motion)return;
  cancelAnimationFrame(motion.frame);
  paintMotion(1);
}
function prepareContent(track,previous){
  const {el,to,from}=track,inner=el.firstElementChild;
  const clip=document.createElement('div');
  clip.className='motion-clip';
  clip.style.setProperty('--to-w',(to.w-2)+'px');
  clip.style.setProperty('--to-h',(to.h-2)+'px');
  el.prepend(clip);clip.append(inner);
  track.clip=clip;track.inner=inner;
  // Keep the old content at its original scale until the new layout is visible.
  if(previous&&previous!==el&&!previous.isConnected){
    const out=document.createElement('div');
    out.className=previous.className+' motion-old';
    out.inert=true;out.setAttribute('aria-hidden','true');
    out.style.width=(from.w-2)+'px';out.style.height=(from.h-2)+'px';
    out.style.setProperty('--cover-height',previous.style.getPropertyValue('--cover-height'));
    out.append(previous.firstElementChild);clip.append(out);track.out=out;
  }
}
function paintMotion(k){
  const m=motion,done=k===1;
  const mix=(a,b)=>done?b:a+(b-a)*k;
  for(const {el,from,to,rect,clip,inner,out} of m.tracks){
    rect.x=mix(from.x,to.x);rect.y=mix(from.y,to.y);
    rect.w=mix(from.w,to.w);rect.h=mix(from.h,to.h);
    position(el,rect);
    if(clip&&done){inner.style.opacity='';clip.replaceWith(inner)}
    else if(out){
      const fade=clamp((k-.10)/.62,0,1);
      out.style.opacity=1-fade;inner.style.opacity=fade;
    }
  }
  drawEdges(m.boxes,m.links);
  if(done)motion=null;
  if(m.pan){
    shiftX=mix(m.x,m.toX);shiftY=mix(m.y,m.toY);
    transform();
  }else{
    paintMap(m.boxes);placeTypeBar();
  }
  if(done&&m.measure)remeasureCards();
}
function motionStep(now){
  const m=motion;
  if(!m)return;
  const t=clamp((now-m.start)/m.duration,0,1);
  paintMotion(t*t*(3-2*t));
  if(motion===m)m.frame=requestAnimationFrame(motionStep);
}
function transitionLayout(update){
  if(!motionEnabled()||document.hidden||drag){finishMotion();update();return}
  // Read inline canvas coordinates, including the last painted partial frame
  // when a second click reverses the first transition.
  const before=new Map();
  for(const el of cards.children){
    const s=el.style;
    before.set(el.dataset.id,{el,x:parseFloat(s.left),y:parseFloat(s.top),w:parseFloat(s.width),h:parseFloat(s.height)});
  }
  const x=shiftX,y=shiftY,id=current().id;
  finishMotion();
  update();
  if(id!==current().id||!before.size)return;
  const boxes=layoutBoxes(),tracks=[],moving=new Set();
  let distance=0;
  for(const el of cards.children){
    const key=el.dataset.id,from=before.get(key),to=boxes.get(key);
    if(!from||!to)continue;
    const d=Math.max(Math.abs(from.x-to.x),Math.abs(from.y-to.y),Math.abs(from.w-to.w),Math.abs(from.h-to.h));
    if(d<.01)continue;
    const track={el,from,to,rect:{}};
    if(from.w!==to.w||from.h!==to.h)prepareContent(track,from.el);
    boxes.set(key,track.rect);moving.add(key);tracks.push(track);
    distance=Math.max(distance,d);
  }
  if(!tracks.length)return;
  const links=edgeViews.filter(({e})=>moving.has(e.a)||moving.has(e.b));
  motion={tracks,boxes,links,x,y,toX:shiftX,toY:shiftY,pan:x!==shiftX||y!==shiftY,
    start:performance.now(),duration:clamp(215+Math.sqrt(distance*cam.z)*5,235,365)};
  paintMotion(0);
  motion.frame=requestAnimationFrame(motionStep);
}
reducedMotion.addEventListener('change',finishMotion);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishMotion()});
function redrawNodeMode(n,editing){
  transitionLayout(()=>{
    const old=cards.querySelector('[data-id="'+n.id+'"]'),el=renderNode(n);
    old.replaceWith(el);fitCards([el]);
    const boxes=layoutBoxes();
    drawEdges(boxes);paintMap(boxes);highlight();
    if(editing)editNode(n.id);
    change();
  });
}
// Push along the original row or column. Sweep the occupied intervals in order
// so a single pass also clears locked nodes and previously displaced cards.
function slidePast(n,settled,vertical,forward){
  const [axis,size,cross,span]=vertical?['y','h','x','w']:['x','w','y','h'];
  const row=settled.filter(r=>r[cross]<n[cross]+n[span]&&r[cross]+r[span]>n[cross]);
  row.sort((a,b)=>forward?a[axis]-b[axis]:b[axis]+b[size]-a[axis]-a[size]);
  const rect={x:n.x,y:n.y,w:n.w,h:n.h};
  for(const r of row){
    if(!overlaps(rect,r))continue;
    rect[axis]=forward?r[axis]+r[size]+28:r[axis]-rect[size]-28;
  }
  return rect;
}
const restingBox=n=>n.openedFrom||n.imageFrom||n;
function makeRoom(n,source,settled){
  const start=restingBox(n),other=restingBox(source);
  const dx=n.x+start.w/2-source.x-other.w/2,dy=n.y+start.h/2-source.y-other.h/2;
  const vertical=Math.abs(dy)*(start.w+other.w)>=Math.abs(dx)*(start.h+other.h);
  return slidePast(n,settled,vertical,(vertical?dy:dx)>=0);
}
function clearFixedNodes(n,pin,settled,waiting){
  // Keep the original order across a pinned obstacle. Prefer the nearest
  // clear side over pushing a new row of cards out of the way.
  const home=restingBox(n);
  const sides=[[false,false],[false,true],[true,false],[true,true]];
  const choices=[];
  for(const [vertical,forward] of sides){
    const [axis,size]=vertical?['y','h']:['x','w'];
    if(forward?n[axis]+home[size]<=pin[axis]:n[axis]>=pin[axis]+pin[size])continue;
    const rect=slidePast(n,settled,vertical,forward);
    let hits=0;
    for(const other of waiting)if(overlaps(rect,other))hits++;
    choices.push({rect,hits,distance:Math.abs(rect[axis]-n[axis])});
  }
  return choices.sort((a,b)=>a.hits-b.hits||a.distance-b.distance)[0].rect;
}
function arrangeExpanded(byKey){
  const nodes=[...byKey.values()];
  const grows=n=>{
    const home=restingBox(n);
    return n.w>home.w||n.h>home.h;
  };
  if(!displaced.size&&!nodes.some(grows))return false;
  const previous=new Map(displaced);
  displaced.clear();
  const ordered=nodes.sort((a,b)=>a.y+a.x-b.y-b.x);
  const waiting=new Set(ordered.filter(n=>!n.locked));
  const settled=ordered.filter(n=>n.locked);
  // Each card joins the queue at most once. Unrelated overlaps in the user's
  // original drawing are left alone, even when several cards are open.
  for(const root of ordered){
    if(!grows(root)||(!root.locked&&!waiting.has(root)))continue;
    const queue=[root];
    if(!root.locked){
      waiting.delete(root);
      const hit=settled.find(r=>overlaps(root,r));
      if(hit)displaced.set(root,hit.locked?clearFixedNodes(root,hit,settled,waiting):makeRoom(root,hit,settled));
      settled.push(displayBox(root));
    }
    for(const source of queue){
      const box=displayBox(source);
      for(const n of waiting){
        if(!overlaps(n,box))continue;
        const rect=makeRoom(n,source,settled);
        displaced.set(n,rect);settled.push(rect);
        waiting.delete(n);queue.push(n);
      }
    }
  }
  let changed=false;
  for(const el of cards.children){
    const n=byKey.get(el.dataset.id),before=previous.get(n)||n,now=displayBox(n);
    if(before.x===now.x&&before.y===now.y)continue;
    position(el,n);changed=true;
  }
  return changed;
}
// Keep the user's manual size separate from the current, content-dependent bounds.
// Offset dimensions are in canvas units, independent of the zoom transform.
function fitCards(elements){
  const byKey=new Map(current().nodes.map(n=>[n.id,n]));
  const batch=[];
  for(const el of elements){
    const n=byKey.get(el.dataset.id);
    if(!n||!cards.contains(el))continue;
    const w=n.baseW??n.w,h=n.baseH??n.h;
    el.classList.add('measure-width');
    el.style.width=w+'px';
    batch.push({el,n,w,h,inner:el.firstElementChild});
  }
  for(const item of batch){
    const {el,n,w,inner}=item;
    const inset=w-inner.clientWidth+parseFloat(getComputedStyle(inner).paddingInlineStart)+parseFloat(getComputedStyle(inner).paddingInlineEnd);
    let width=w;
    for(const photo of inner.querySelectorAll('.cover[data-width]'))width=Math.max(width,+photo.dataset.width+inset);
    for(const text of inner.querySelectorAll('.node-head,.summary,.long-note')){
      const title=text.classList.contains('node-head'),css=getComputedStyle(text);
      let size=parseFloat(css.fontSize);
      for(const run of text.querySelectorAll('[data-run-size]'))size=Math.max(size,Number(run.dataset.runSize));
      const natural=text.offsetWidth+inset+parseFloat(css.marginLeft)+parseFloat(css.marginRight)+1;
      // Keep paragraphs readable and wrap long titles rather than making a single endless row.
      const target=title?Math.max(340,Math.min(1060,11*size+inset)):w+Math.min(940,Math.max(0,size-14)*10);
      width=Math.max(width,Math.min(natural,target));
    }
    item.width=width===w?w:Math.ceil(width);
  }
  for(const {el,width} of batch){
    el.classList.remove('measure-width');
    el.classList.add('measure-height');
    el.style.width=width+'px';
    el.style.setProperty('--cover-height',clamp((width-26)*.45,48,190)+'px');
  }
  for(const item of batch){
    const {inner,el,h,width}=item;
    // Unbreakable math can be wider than the normal text wrap limit.
    const overflow=inner.scrollWidth-inner.clientWidth;
    if(overflow>1){item.width=width+overflow+2;el.style.width=item.width+'px'}
  }
  for(const item of batch)item.height=Math.max(item.h,Math.ceil(parseFloat(getComputedStyle(item.inner).height)+2));
  let changed=false;
  for(const {el,n,w,h,width,height} of batch){
    changed ||= n.w!==width||n.h!==height;
    if(width!==w)n.baseW=w;else delete n.baseW;
    if(height!==h)n.baseH=h;else delete n.baseH;
    n.w=width;n.h=height;
    el.classList.remove('measure-height');position(el,n);
  }
  return arrangeExpanded(byKey)||changed;
}
function syncCardBounds(elements,live=false){
  const update=()=>{
    if(fitCards(elements)){
      const boxes=layoutBoxes();drawEdges(boxes);paintMap(boxes);
    }
    const n=node(selected);
    if(n&&activePanel?.type==='node')reveal(n);
    placeTypeBar();
  };
  if(live){finishMotion();update()}
  else if(motion||displaced.size||current().nodes.some(n=>n.openedFrom||n.imageFrom))transitionLayout(update);
  else update();
}
let sizingFrame=0;
function remeasureCards(){
  if(motion){motion.measure=true;return}
  if(!sizingFrame)sizingFrame=requestAnimationFrame(()=>{
    sizingFrame=0;
    if(motion){motion.measure=true;return}
    if(cards.childElementCount)syncCardBounds(cards.children);
  });
}
cards.addEventListener('load',e=>{if(e.target.closest('.card.full,.cover[data-width]'))remeasureCards()},true);
document.fonts?.addEventListener('loadingdone',remeasureCards);
function highlight(){
  $$('.card').forEach(el=>el.classList.toggle('selected',el.dataset.id===(sourceId||selected)));
  updateTypeBar();
}
function render(){
  finishMotion();
  stage.classList.toggle('plain',!graph.prefs.grid);$('#map').hidden=!graph.prefs.map;
  cards.replaceChildren(...current().nodes.map(renderNode));
  fitCards(cards.children);
  $('#empty').hidden=!!current().nodes.length;
  $('#empty').innerHTML=ico('node',34)+'<h3>Add your first node</h3>Double-click the canvas or choose New node at the top right.';
  highlight();renderEdges(true);paintMap();status();
}
function select(id){
  if(activePanel&&(activePanel.id!==id||activePanel.type!=='node'))closeEditor();
  selected=id;sourceId='';if(lineId){lineId='';renderEdges()}highlight();
}
function newNode(pt,type='node',images=[],edit=true){
  mark();
  const sticky=type==='note',text=type==='text',has=!!images.length;
  const title=has?'':freeNodeTitle(sticky?'Sticky note':text?'Text':'New node');
  const n={id:uid(),title,note:'',summary:'',links:[],images,
    color:sticky?'yellow':'purple',mode:text?'compact':sticky?'full':'preview',style:sticky?'sticky':text?'text':'card',
    w:has?270:230,h:has?178:text?60:sticky?175:124};
  n.x=pt.x-n.w/2;n.y=pt.y-n.h/2;
  // Keep automatically placed cards distinct from existing nodes.
  if(Math.abs(pt.x-center().x)<1&&Math.abs(pt.y-center().y)<1){
    const baseX=n.x,baseY=n.y;
    for(let i=0;i<80;i++){
      if(!current().nodes.some(o=>overlaps(n,displayBox(o),16)))break;
      const angle=i*2.4,r=Math.sqrt(i+1)*94;
      n.x=baseX+r*Math.cos(angle);n.y=baseY+r*Math.sin(angle);
    }
  }
  current().nodes.push(n);switchTool('pointer');select(n.id);render();change();
  if(edit)editNode(n.id,true);
  return n;
}
function connect(a,b,start,end){
  if(!a||!b)return;
  mark();
  const same=current().edges.filter(e=>e.a===a.id&&e.b===b.id).length;
  const e={id:uid(),a:a.id,b:b.id,color:a.color,label:'',start:start||(a===b?'r':nearest(a,middle(b))),end:end||(a===b?'t':nearest(b,middle(a))),width:2,arrow:'end',bend:same%2?40*Math.ceil(same/2):-40*(same/2)};
  if(a===b&&e.start===e.end)e.end=e.start==='r'?'t':'r';
  current().edges.push(e);switchTool('pointer');select('');lineId=e.id;renderEdges();paintMap();change();editLine(e.id);
}
const byId=t=>t.closest?.('[data-id]')?.dataset.id;
function pointerDown(e){
  if(e.button===2||drag)return;
  const visible=motion?.boxes.get(byId(e.target));
  const origin=visible&&{x:visible.x,y:visible.y};
  if(motion&&(!visible||e.target.dataset.port||e.target.closest('.size')||tool!=='pointer'||space||e.button===1))finishMotion();
  selectionInfo=null;
  menu.hidden=true;
  const id=byId(e.target),n=node(id),xy=point(e),edgeId=e.target.closest?.('[data-edge]')?.dataset.edge;
  const pan=space||e.button===1||tool==='hand';
  if(!pan&&e.target.closest('button,a')&&!edgeId)return;
  const start={x:e.clientX,y:e.clientY,pointer:e.pointerId};
  if(!pan&&tool==='line'){
    if(!n)return;
    if(sourceId){connect(node(sourceId),n);return}
    select(id);sourceId=id;hint('Choose the end node · Esc to cancel');highlight();return;
  }
  if(!pan&&tool!=='pointer'){newNode(xy,tool);return}
  if(!pan&&e.target.dataset.port){
    select(id);drag={...start,kind:'wire',id,side:e.target.dataset.port};
  }else if(!pan&&edgeId){
    editLine(edgeId);return;
  }else if(!pan&&n){
    const parts=partsFor(n);
    typePart=e.target.closest('.summary')?'summary':e.target.closest('.long-note')?'note':parts.title?'title':parts.summary?'summary':'note';
    select(id);
    if(n.locked)return;
    const {x,y,w,h}=displayBox(n);
    drag={...start,kind:e.target.classList.contains('size')?'size':'move',id,orig:{x,y,w,h,...origin}};
  }else{
    if(!pan)select('');
    drag={...start,kind:'pan',orig:{x:cam.x,y:cam.y}};
  }
  if(drag.kind==='pan')stage.classList.add('panning');
  if(drag.kind==='wire')stage.classList.add('linking');
  // Keep capture on the original node so the browser still sends dblclick.
  e.target.setPointerCapture?.(e.pointerId);
}
function pointerMove(e){
  if(!drag||e.pointerId!==drag.pointer)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<3)return;
  const n=node(drag.id),o=drag.orig;
  if(!drag.moved&&['move','size'].includes(drag.kind)){
    finishMotion();
    mark();typeBar.hidden=true;
    drag.links=edgeViews.filter(({e})=>e.a===n.id||e.b===n.id);
  }
  drag.moved=true;
  if(drag.kind==='pan'){cam.x=o.x+dx;cam.y=o.y+dy;transform();return}
  if(drag.kind==='wire'){
    const end=point(e),p=anchor(n,drag.side);
    $('#ghost').setAttribute('d',wireShape(p,{...end,ux:0,uy:0}).path);
    const target=byId(document.elementFromPoint(e.clientX,e.clientY));
    $$('.card').forEach(el=>el.classList.toggle('target',target===el.dataset.id));
    return;
  }
  if(drag.kind==='move'){displaced.delete(n);n.x=o.x+dx/cam.z;n.y=o.y+dy/cam.z}
  const el=$('[data-id="'+n.id+'"]');
  if(drag.kind==='size'){
    if(Math.abs(dx)>1)n.baseW=clamp(o.w+dx/cam.z,115,4000);
    if(Math.abs(dy)>1)n.baseH=clamp(o.h+dy/cam.z,45,Math.max(4000,o.h));
    fitCards([el]);
  }
  position(el,n);
  const boxes=layoutBoxes();
  drawEdges(boxes,drag.kind==='move'?drag.links:edgeViews);paintMap(boxes);
}
function pointerUp(e){
  if(!drag||drag.pointer!==e.pointerId)return;
  const d=drag;drag=null;
  if(d.moved)movedAt=performance.now();
  stage.classList.remove('panning','linking');$$('.target').forEach(el=>el.classList.remove('target'));
  if(d.kind==='wire'){
    $('#ghost').removeAttribute('d');
    if(e.type!=='pointerup')return;
    const dest=document.elementFromPoint(e.clientX,e.clientY),b=node(byId(dest));
    if(b&&d.moved)connect(node(d.id),b,d.side,dest.dataset.port||nearest(b,point(e)));
    else{switchTool('line');sourceId=d.id;highlight();hint('Click a node to connect · Esc to cancel')}
  }else if(d.moved){
    if(d.kind==='move')syncCardBounds([]);
    if(d.kind==='pan')transform(true);else change();
  }
  updateTypeBar();
}
stage.addEventListener('pointerdown',pointerDown);
window.addEventListener('pointermove',pointerMove);
window.addEventListener('pointerup',pointerUp);
window.addEventListener('pointercancel',pointerUp);
stage.addEventListener('dblclick',e=>{
  if(tool!=='pointer'||space||e.target.closest('button,a,[data-edge],.port,.size'))return;
  const id=byId(e.target);
  if(id){
    const field=typePart;
    editNode(id);
    focusWriter(field);
  }else newNode(point(e));
});
stage.addEventListener('wheel',e=>{
  e.preventDefault();
  const p=localPoint(e);zoom(cam.z*Math.exp(-clamp(e.deltaY,-160,160)*.0015),p.x,p.y);
},{passive:false});
stage.addEventListener('contextmenu',e=>{
  e.preventDefault();const id=byId(e.target),line=e.target.closest('[data-edge]')?.dataset.edge;
  if(id){select(id);nodeMenu(id,e.clientX,e.clientY)}
  else if(line)editLine(line);
  else popup(e.clientX,e.clientY,[['node','Add node here',()=>newNode(point(e))],['note','Add sticky note here',()=>newNode(point(e),'note')],['fit','Fit to view',()=>fit()],
    null,['trash','Delete current board',()=>removeBoard(),'danger']]);
});
const mini=$('#mini');
function mapMove(e){
  finishMotion();
  if(!miniCamera)return;
  const r=mini.getBoundingClientRect(),{dx,dy,s}=miniCamera;
  cam.x=stage.clientWidth/2-((e.clientX-r.left)*340/r.width-dx)/s*cam.z;
  cam.y=stage.clientHeight/2-((e.clientY-r.top)*196/r.height-dy)/s*cam.z;transform(true);
}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);mapMove(e)};
mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))mapMove(e)};
new ResizeObserver(()=>{if(cam)resizeView()}).observe(stage);

// A temporary diagram in screen pixels. All positions below are disposable.
const overviewButton=document.createElement('button');
overviewButton.id='overviewButton';
overviewButton.title='Read the full map (G)';
overviewButton.innerHTML=ico('board',16)+'Overview';
overviewButton.onclick=openOverview;
$('#zoom').append(overviewButton);

function spaceOverview(boxes,w,h){
  // Separate short labels along the least obstructed axis. Never change the graph.
  function contain(a){
    a.x=clamp(a.x,10,w-a.w-10);a.y=clamp(a.y,10,h-a.h-10);
  }
  boxes.forEach(contain);
  for(let pass=0;pass<50;pass++){
    let changed=false;
    const ordered=[...boxes].sort((a,b)=>a.x-b.x);
    for(let i=0;i<ordered.length;i++){
      const a=ordered[i];
      for(let j=i+1;j<ordered.length;j++){
        const b=ordered[j];
        if(b.x-a.x-a.w>=14)break;
        const dx=b.x+b.w/2-a.x-a.w/2,dy=b.y+b.h/2-a.y-a.h/2;
        const x=(a.w+b.w)/2+14-Math.abs(dx),y=(a.h+b.h)/2+9-Math.abs(dy);
        if(x<.25||y<.25)continue;
        const axis=x<y?'x':'y',sign=(axis==='x'?dx:dy)<0?-1:1;
        const amount=axis==='x'?x:y,old=a[axis];
        a[axis]-=sign*amount/2;contain(a);
        b[axis]+=sign*amount+(a[axis]-old);contain(b);
        changed=true;
      }
    }
    if(!changed)break;
  }
}
function placeOverviewLabel(el,mid,blocked,w,h){
  const r={w:el.offsetWidth,h:el.offsetHeight};
  let best=Infinity,place;
  for(const dy of [0,-1,1,-2,2,-3,3]){
    for(const dx of [0,-1,1,-2,2]){
      const x=clamp(mid.x-r.w/2+dx*r.w*.45,4,w-r.w-4);
      const y=clamp(mid.y-r.h/2+dy*(r.h+3),4,h-r.h-4);
      let score=Math.hypot(x+r.w/2-mid.x,y+r.h/2-mid.y);
      for(const b of blocked){
        const ox=Math.min(b.x+b.w,x+r.w)-Math.max(b.x,x);
        const oy=Math.min(b.y+b.h,y+r.h)-Math.max(b.y,y);
        if(ox>-4&&oy>-4)score+=100+(ox+4)*(oy+4);
      }
      if(score<best){place={x,y,...r};best=score}
      if(!score)break;
    }
    if(!best)break;
  }
  blocked.push(place);
  el.style.left=place.x+'px';el.style.top=place.y+'px';
}
function overviewMedia(n){
  const v=content(n),src=n.mode!=='compact'&&pictures(v)[0];
  if(!src)return '';
  const crop=v.imageViews?.[0];
  if(!validCrop(crop))return '<img draggable="false" alt="" src="'+esc(src)+'">';
  return photoHTML(v,src,0,true);
}
function openOverview(){
  if(modal.open||drag)return;
  if(!current().nodes.length){toast('This canvas has no nodes yet.');return}
  finishMotion();hideModeBar();menu.hidden=true;
  const nodes=current().nodes,edges=current().edges;
  dialog(current().title+' · '+nodes.length+' nodes',
    '<div class="overview"><svg aria-hidden="true"></svg><aside hidden></aside></div>',()=>{
    const area=modal.querySelector('.overview'),svg=area.querySelector('svg'),peek=area.querySelector('aside');
    const help=document.createElement('span');
    help.className='overview-help';
    help.textContent='Hover for details  ·  Click to focus  ·  Esc to return';
    modal.querySelector('[data-dismiss]').before(help);
    let timer;
    function clear(){
      clearTimeout(timer);peek.hidden=true;
      area.querySelectorAll('.related').forEach(el=>el.classList.remove('related'));
    }
    function preview(n,el){
      clear();
      for(const link of links){
        if(link.e.a!==n.id&&link.e.b!==n.id)continue;
        for(const item of [link.path,link.label,byNode.get(link.e.a).el,byNode.get(link.e.b).el])item?.classList.add('related');
      }
      timer=setTimeout(()=>{
        if(!area.isConnected||!modal.open)return;
        const {name,detail}=readingText(n),image=overviewMedia(n);
        if(!image&&!detail&&name.length<25)return;
        peek.innerHTML='<b>'+esc(name)+'</b>'+image+'<div class="peek-detail">'+rich(detail.slice(0,650))+'</div>';
        peek.hidden=false;
        const margin=12,w=peek.offsetWidth,h=peek.offsetHeight;
        const side=el.offsetLeft+el.offsetWidth+margin;
        peek.style.left=clamp(side+w<area.clientWidth?side:el.offsetLeft-w-margin,6,area.clientWidth-w-6)+'px';
        peek.style.top=clamp(el.offsetTop+el.offsetHeight/2-h/2,6,area.clientHeight-h-6)+'px';
      },320);
    }
    const boxes=nodes.map(n=>{
      const el=document.createElement('button'),name=readingText(n).name;
      el.className='overview-node';el.style.setProperty('--c',colors[n.color]);
      el.innerHTML='<span class="overview-name">'+esc(name)+'</span>';el.setAttribute('aria-label',name);
      el.onclick=()=>{clear();modal.close();locate(n.id)};
      el.onpointerenter=el.onfocus=()=>preview(n,el);
      el.onpointerleave=el.onblur=clear;
      area.append(el);
      return {el,n,source:middle(n)};
    });
    const byNode=new Map(boxes.map(b=>[b.n.id,b]));
    svg.innerHTML=edgeDefs.replaceAll('id="arrow-','id="overview-arrow-');
    const links=[];
    for(const e of edges){
      const a=byNode.get(e.a),b=byNode.get(e.b);
      if(!a||!b)continue;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('stroke',colors[e.color]);path.setAttribute('fill','none');
      for(const end of ['start','end'])if(e.arrow===end||e.arrow==='both')path.setAttribute('marker-'+end,'url(#overview-arrow-'+e.color+')');
      if(e.dash)path.setAttribute('stroke-dasharray','6 4');
      svg.append(path);
      let label;
      if(e.label){
        label=document.createElement('span');label.className='overview-label';
        label.textContent=label.title=e.label;label.style.setProperty('--c',colors[e.color]);
        area.append(label);
      }
      links.push({a,b,e,path,label});
    }
    let lastW,lastH;
    function arrange(){
      const w=area.clientWidth,h=area.clientHeight;
      if(!w||!h||lastW===w&&lastH===h)return;
      lastW=w;lastH=h;clear();
      area.classList.toggle('dense',w*h/nodes.length<23000);
      const roomy=w>=880&&h>=490&&nodes.length<=9&&w*h/nodes.length>85000;
      area.classList.toggle('roomy',roomy);
      if(roomy)for(const b of boxes){
        if(b.el.children.length>1)continue;
        const detail=readingText(b.n).detail;
        b.el.insertAdjacentHTML('beforeend',overviewMedia(b.n)+'<span class="overview-detail">'+rich(detail.slice(0,540).replace(/\n{2,}/g,'\n'))+'</span>');
      }
      const centers=bounds(boxes.map(b=>({...b.source,w:0,h:0})));
      let mx=0,my=0;
      const scale=(v,a,b,m,size)=>a===b?size/2:m+(v-a)/(b-a)*Math.max(0,size-2*m);
      function layout(){
        mx=my=0;
        for(const b of boxes){
          b.w=b.el.offsetWidth;b.h=b.el.offsetHeight;
          mx=Math.max(mx,b.w/2+20);my=Math.max(my,b.h/2+18);
        }
        for(const b of boxes){
          b.x=scale(b.source.x,centers.l,centers.r,mx,w)-b.w/2;
          b.y=scale(b.source.y,centers.t,centers.b,my,h)-b.h/2;
        }
        spaceOverview(boxes,w,h);
      }
      layout();
      if(roomy&&boxes.some((a,i)=>boxes.slice(i+1).some(b=>overlaps(a,b,4)))){
        area.classList.remove('roomy');layout();
      }
      if(!area.classList.contains('dense')&&boxes.some((a,i)=>boxes.slice(i+1).some(b=>overlaps(a,b,1)))){
        area.classList.add('dense');layout();
      }
      const blocked=boxes.slice();
      for(const b of boxes){
        b.el.style.left=Math.round(b.x)+'px';b.el.style.top=Math.round(b.y)+'px';
      }
      for(const {a,b,e,path,label} of links){
        const p=anchor(a,e.start||nearest(a,middle(b))),q=anchor(b,e.end||nearest(b,middle(a)));
        const mid=wireShape(p,q,(e.bend||0)*.55,a===b?36:8);
        path.setAttribute('d',mid.path);
        if(label)placeOverviewLabel(label,mid,blocked,w,h);
      }
    }
    const observer=new ResizeObserver(arrange);
    observer.observe(area);arrange();
    modal.addEventListener('close',()=>{observer.disconnect();clear();area.replaceChildren()},{once:true});
  });
}
