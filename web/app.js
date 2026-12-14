'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const bar=$('#bar'),heading=$('#heading'),surface=$('#surface'),view=$('#viewport'),canvas=$('#canvas'),focusView=$('#focus'),panel=$('aside'),menu=$('#menu'),dlg=$('dialog')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const count=(n,label)=>n.toLocaleString()+' '+label+(n===1?'':'s')
const icon=(name,size=18)=>name?'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>':''
const button=(act,label,ic='',id='',cls='',hint='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'" '+(hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':'')+'>'+icon(ic)+label+'</button>'
const ib=(act,ic,hint,id='',cls='')=>button(act,'',ic,id,'icon '+cls,hint)
const kbd=x=>'<kbd>'+x+'</kbd>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const since=t=>{let h=Math.max(0,(Date.now()-t)/hour);return h<.02?'Just now':h<1?Math.floor(h*60)+'m ago':h<24?Math.floor(h)+'h ago':h<168?Math.floor(h/24)+'d ago':new Date(t).toLocaleDateString('en',{month:'short',day:'numeric'})}
const days=t=>new Date(t).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})
let db=blank(),prefs={sound:true,haptic:true,theme:'dark',mode:'rows',size:235,sort:'updated',blocks:'grid',hide:false,labels:2},where={type:'channels'},back=[],forward=[],selected='',context='',zoom=false,query='',filter='',visible=[],layout={},editTimer,noticeTimer
const info=id=>db.items[id]||db.channels[id]||db.roots[id]
const isChan=id=>!!db.channels[id]
const available=o=>!prefs.hide||!o.example
const entries=()=>Object.values(db.items).filter(available)
const channels=()=>Object.values(db.channels).filter(available)
const roots=()=>Object.values(db.roots).filter(available)
const parents=id=>channels().filter(c=>Object.hasOwn(c.edges,id))
function toast(msg,duration=2500,wait=false){
 clearTimeout(noticeTimer)
 let t=$('#notice');t.innerHTML=(wait?'<span class="loader"></span>':'')+esc(msg);t.hidden=false
 noticeTimer=setTimeout(()=>t.hidden=true,duration)
}
function previewTick(){
 if(!prefs.sound)return
 try{
  audio||=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  const pitch=540,vol=.03,length=.021,noise=.34
  const sr=audio.sampleRate,b=audio.createBuffer(1,Math.ceil(sr*(length+.05)),sr),data=b.getChannelData(0)
  function hit(freq,start,amp){
   let last=0
   for(let j=0;j<Math.ceil(length*sr);j++){
    const t=j/sr,ph=6.283*freq*t
    last=last*.62+(Math.random()*2-1)*.38
    data[j+start]+=vol*amp*Math.exp(-t*5/length)*Math.min(t*3000,1)*((Math.sin(ph)+Math.sin(ph*2.36)*.38)+last*noise*2)
   }
  }
  hit(pitch,0,1)
  let a=audio.createBufferSource();a.buffer=b;a.connect(audio.destination);a.start()
 }catch{}
}
function snapshot(){return {where,selected,context,top:view.scrollTop,filter,query,zoom,panel:!panel.hidden}}
function remember(){prefs.resume=snapshot();try{localStorage.setItem('up.resume',JSON.stringify(prefs.resume))}catch{}}
function navigate(next,noHistory=false){
 if(!noHistory){back.push(snapshot());if(back.length>60)back.shift();forward=[]}
 closePop();where=next;selected=context=query=filter='';zoom=false;panel.hidden=true;view.scrollTop=0
 render();
}
function restore(s){
 where=s.where;selected=s.selected;context=s.context;filter=s.filter||'';query=s.query||'';zoom=!!s.zoom;panel.hidden=!s.panel
 render();view.scrollTop=s.top||0;paint()
}
function travel(prev=true){
 let from=prev?back:forward,to=prev?forward:back
 if(!from.length)return
 to.push(snapshot());restore(from.pop())
}
function mode(){return where.type==='channels'&&!query?prefs.mode:prefs.blocks}
function current(){return where.type==='channel'?db.channels[where.id]:null}
function currentTitle(){return current()?.name||where.path?.split('/').pop()||({channels:'Channels',blocks:'Blocks',folders:'Folders',saved:'Saved'})[where.type]}
const tnames={channels:'Channels',blocks:'Blocks',folders:'Folders'}
const connectLabel='Connect '+icon('arrow-right',16)
const statLine=(k,v)=>'<div class="stat"><span>'+k+'</span><span>'+v+'</span></div>'
function header(){
 if(!$('#search')){
  bar.innerHTML='<nav id="path"></nav><div class="right">'+ib('search','search','Search  ⌘K')+'<label class="search"><input autocomplete="off" placeholder="Search library" aria-label="Search library" id="search" spellcheck="false">'+ib('clear','x','Clear search')+'</label>'+button('add','Add '+icon('plus',15),'','','primary','Add files, folders or a channel')+ib('more','ellipsis','More options')+'</div>'
  $('#search').oninput=e=>{query=e.target.value;selected=context=filter='';panel.hidden=true;zoom=false;view.scrollTop=0;render()}
  $('#search').onblur=()=>{if(!query)setTimeout(()=>{if(document.activeElement!==$('#search'))bar.classList.remove('searching')},150)}
 }
 if($('#search').value!==query)$('#search').value=query
 bar.classList.toggle('searching',!!query||document.activeElement===$('#search'))
 let parts=[button('home','UserPlace','','','brand')]
 if(query)parts.push('<span>Search</span>')
 else if(where.type==='folder'){
  parts.push(button('tab','Folders','','folders'))
  let path=where.path.split('/')
  for(const [i,p] of path.entries())parts.push(button(i===path.length-1?'jump':'ancestor',esc(p),'',path.slice(0,i+1).join('/'),'','Browse '+p))
 }else if(current()){
  parts.push(button('tab','Channels','','channels'))
  for(let id of where.trail||[])if(db.channels[id])parts.push(button('ancestor',esc(db.channels[id].name),'',id))
  parts.push(button('jump',esc(currentTitle()),'','','','Switch channel'))
 }else parts.push(button('library',esc(currentTitle()),'','','','Browse library'))
 $('#path').innerHTML=parts.join('<i>/</i>')
 $('#path').scrollLeft=$('#path').scrollWidth
 document.title=Array.from($('#path').children).map(el=>el.textContent).join(' ')
 if(host)native('title',{title:document.title,light:prefs.theme==='light'}).catch(()=>{})
}
function find(){
 if(zoom)closeZoom()
 bar.classList.add('searching')
 $('#search').focus();$('#search').select()
}
function title(){
 let c=current(),folder=where.type==='folder'&&!query
 let home=!query&&!!tnames[where.type],m=mode()
 const column=(k,body)=>'<div class="col"><div class="label">'+k+'</div>'+body+'</div>'
 const choice=(a,id,label,on)=>button(a,label,'',id,on?'picked':'')
 let about='',rel='',views=''
 if(home){
  about=statLine('Channels',channels().length)+statLine('Blocks',entries().length)+statLine('Folders',roots().length)
  views=Object.keys(tnames).map(t=>choice('tab',t,tnames[t],where.type===t&&(t==='channels'||m!=='list'))).join('')
  if(where.type!=='channels')views+=choice('mode','list','Table',m==='list')
 }else{
  if(query)about=statLine('Results',visible.length)
  else if(c){
   about=purposeColumn(c)
   rel=column('connections',related(c))
  }else if(folder){
   about=statLine('Location',esc(db.roots[where.id].name))+statLine('Showing',count(visible.length,'item'))+button('deep',where.deep?'Hide nested files':'Include subfolders','','','soft')
  }
  views=choice('mode','grid','Grid',m==='grid')+choice('mode','list','Table',m==='list')
 }
 heading.classList.toggle('folded',!!prefs.fold)
 heading.innerHTML='<div class="columns">'+column(c&&!query?purposeName(c):'info',about)+rel+column('view','<div class="choices">'+views+'</div>'+(m==='grid'?detailControl():'')+(c&&!query?'<div class="volume">'+count(visible.length,'block')+' · '+since(c.updated)+'</div>':''))+'</div>'+ib('fold','chevron-down',prefs.fold?'Show information':'Hide information','','fold')
 if(where.shared&&c&&!query&&info(where.shared))heading.innerHTML+=button('shared','Shared with '+esc(info(where.shared).name)+' ×','',where.shared,'clearFilter shared')
 if(m==='list')heading.innerHTML+='<div class="tableHead"><span></span><span>title</span><span>context</span><span>source</span><span>kept</span></div>'
 if(filter)heading.innerHTML+=button('filterKind',esc(filter)+' ×','','','clearFilter')
}
function more(el){
 let actions=''
 if(current())actions+=button('edit','Edit channel','pencil',where.id)+button('link',connectLabel,'',where.id)
 if(where.type==='folder'&&!db.roots[where.id].example&&(!host||where.id!=='files'))actions+=button(host?'refresh':'reconnect',host?'Refresh folder':'Reconnect files','refresh-cw',where.id)
 if(where.type==='channels'&&!query)actions+=button('mode','Channel rows','','rows')+button('mode','Grid','','grid')+button('mode','Table','','list')
 else actions+=button('filter','Filter and captions','sliders-horizontal')
 pop(actions+button('sort','Sort by…','arrow-down-up')+button('panel','Context','panel-right')+'<hr>'+button('toggleExamples',prefs.hide?'Show examples':'Hide examples','',prefs.hide?'show':'hide')+button('keys','Keyboard shortcuts','keyboard')+button('settings','Settings','settings'),el)
}

let subfolders={}
function edgeText(e){return [e.note,e.label,e.from,e.by,e.purpose,e.title,...(e.history||[]).map(h=>h.note)].join(' ')}
function items(){
 subfolders={}
 const c=current(),root=where.id
 let ids=[],s=c?prefs.chanSort:prefs.sort
 if(query){
  let terms=query.trim().toLowerCase().split(/\s+/)
  let connections=new Map()
  for(let c of channels())for(let [id,e] of Object.entries(c.edges))
   connections.set(id,(connections.get(id)||'')+' '+c.name+' '+edgeText(e))
  ids=[...channels(),...entries()].filter(x=>{
   let match=[x.name,x.alias,x.path,x.description,x.source,x.credit,x.purpose,x.body,x.folder,x.kind,x.capture?.method,x.capture?.by,x.capture?.original,x.capture?.channel,x.revisions?.map(r=>r.text).join(' '),connections.get(x.id)].join(' ').toLowerCase()
   return terms.every(t=>match.includes(t))
  }).map(x=>x.id)
 }else if(c)ids=Object.keys(c.edges).filter(id=>info(id)&&available(info(id)))
 else if(where.type==='channels')ids=channels().map(c=>c.id)
 else if(where.type==='folders')ids=roots().map(r=>r.id)
 else if(where.type==='folder'){
  for(let x of entries()){
   if(x.root!==root)continue
   if(x.folder===where.path)ids.push(x.id)
   else if(x.folder.startsWith(where.path+'/')){
    if(where.deep)ids.push(x.id)
    else{
     const name=x.folder.slice(where.path.length+1).split('/')[0],id='dir:'+name
     if(!subfolders[id]){subfolders[id]={id,root,name,path:where.path+'/'+name,children:[]};ids.push(id)}
     subfolders[id].children.push(x.id)
    }
   }
  }
 }else ids=entries().map(x=>x.id)
 if(c&&where.shared&&db.channels[where.shared]&&!query)ids=ids.filter(id=>db.channels[where.shared].edges[id])
 if(filter)ids=ids.filter(id=>(info(id)?.kind||(isChan(id)?'Channel':'Folder'))===filter)
 if(!s)return ids
 const key=id=>info(id)||subfolders[id],stamp=x=>x.updated||x.added||0
 return ids.sort((a,b)=>{
  const x=key(a),y=key(b)
  if(!!x.path!==!!y.path&&!!subfolders[a]!==!!subfolders[b])return subfolders[a]?-1:1
  if(s==='alpha')return x.name.localeCompare(y.name,undefined,{numeric:true})
  return (stamp(y)-stamp(x))*(s==='old'?-1:1)
 })
}
function render(){
 visible=items()
 if(selected&&!visible.includes(selected)&&selected!==where.id){selected='';context='';zoom=false;panel.hidden=true}
 header();title()
 surface.classList.toggle('zoom',zoom)
 bar.inert=zoom;view.inert=zoom
 focusView.hidden=!zoom
 if(zoom)showFull();else {marking=false;markObserver?.disconnect();focusView.innerHTML=''}
 if(!panel.hidden)inspect()
 layoutView();remember()
}
function mini(x,full=false){
 if(!x)return ''
 if(!x.kind&&!x.edges)return '<div class="fallback">'+icon('folder',36)+'</div>'
 if(x.edges)return '<div class="innerchan">'+'<b>'+esc(x.name)+'</b><small>'+count(Object.keys(x.edges).length,'block')+'</small></div>'
 let nm=esc(x.name),src=esc(x.src),more=full?'large':'',kind=x.kind
 if(kind==='Note'||(kind==='Code'&&x.body))return '<div class="paper '+kind+' '+more+'">'+(kind==='Note'?'<b>'+nm+'</b><p>'+esc(x.body)+'</p>':'<pre>'+esc(x.body)+'</pre>')+'</div>'
 if(kind==='Link')return '<div class="weblink '+more+'">'+icon('arrow-up-right',25)+'<div>'+nm+'</div><small>'+esc(new URL(x.body).hostname)+'</small></div>'
 if(kind==='Audio'&&!full)return '<div class="wave">'+repeat(48,j=>'<i style="height:'+(7+Math.sin(j*.72)**2*40*Math.cos(j*.17)**2+15*Math.sin(j*5549)**2)+'%"></i>')+'<span>'+icon('play',14)+nm+'</span></div>'
 if(x.example&&x.src&&!full)return '<img loading="lazy" decoding="async" alt="'+nm+'" src="'+(kind==='Video'?'media/phase.jpg':src)+'">'+(kind==='Video'?'<span class="play">'+icon('play',15)+'0:04</span>':'')
 if(x.cloud||x.missing||(!host&&['PDF','File'].includes(kind)))return fallback(x,full)
 return '<div class="load waiting '+more+'" data-load="'+x.id+'"></div>'
}
function row(c,i){
 let ids=Object.keys(c.edges).filter(id=>info(id)&&available(info(id)))
 const shots=ids.slice(0,20).map(id=>'<button class="shot" title="'+esc(info(id).name)+'" aria-label="'+esc(info(id).name)+'" data-act="shot" data-id="'+id+'">'+mini(info(id))+'</button>').join('')
 return '<article class="row '+(selected===c.id?'sel':'')+'" data-index="'+i+'" data-id="'+c.id+'"><button class="chlabel" data-act="enter" data-id="'+c.id+'"><strong>'+esc(c.name)+'</strong>'+(c.description?'<span class="rowPurpose">'+esc(c.description)+'</span>':'')+'<small>'+count(ids.length,'block')+' · '+since(c.updated)+'</small></button><div class="strip">'+shots+(ids.length>20?button('enter','View all','arrow-right',c.id,'shot'):'')+(!ids.length?button('enter','Add a block','plus',c.id,'soft'):'')+'</div>'+ib('slide','chevron-right','More blocks','','slide')+ib('slideL','chevron-left','Earlier blocks','','slide left')+ib('blockMenu','ellipsis','Channel options',c.id,'dotmenu')+'</article>'
}
function cell(id,i){
 let x=info(id)||subfolders[id],c=isChan(id),folder=!x.kind&&!c
 let ch=c?Object.keys(x.edges).filter(id=>info(id)&&available(info(id))):folder?x.children||entries().filter(t=>t.root===id).map(t=>t.id):null
 const edge=(query?null:current()?.edges[id])||(!folder&&(query||!current())?db.channels[chooseContext(id)]?.edges[id]:null)
 const note=edge?.note||x.description||''
 const name=chosenName(x,edge)
 const source=originName(x)
 const when=edge?.when||x.added||x.updated
 let line=ch?count(ch.length,c?'block':'file'):x.kind+(x.size?' · '+humanSize(x.size):'')
 let contents=ch?'<div class="mosaic">'+ch.slice(0,4).map(t=>'<div>'+mini(info(t))+'</div>').join('')+'</div>':mini(x)
 let isList=layout.mode==='list'
 let actions=folder?'':ib('blockMenu','ellipsis','Block options',id,'dotmenu')+(isList?'':button('link',connectLabel,'',id,'connectHover'))
 const label='<div class="cap"><span>'+esc(name)+'</span></div>'
 const art='<div class="art">'+contents+'</div>'
 const contextLine=note||source||line
 let caption=label
 if(isList)caption+='<span class="desc">'+esc(note||line)+'</span><small>'+esc(source||line)+'</small><small>'+esc(when?since(when):'')+'</small>'
 else{
  if(layout.label===0)caption=''
  if(layout.label>=2)caption+='<small>'+esc(contextLine)+'</small>'
  if(layout.label===3)caption+='<small class="provenance">'+esc([note?source:'',x.capture?.by||edge?.by,when?days(when):''].filter(Boolean).join(' · '))+'</small>'
 }
 return '<div class="slot">'+actions+'<button class="cell '+(selected===id?'sel':'')+'" data-act="cell" data-id="'+esc(id)+'" data-index="'+i+'" aria-label="'+esc(name)+'" title="'+esc([name,note,source].filter(Boolean).join(' · '))+'">'+art+caption+'</button></div>'
}
function layoutView(){
 if(zoom)return
 let width=canvas.clientWidth,m=mode(),gap=width<560?10:15
 let cols=m==='grid'?Math.max(1,Math.floor((width+gap)/(Math.min(prefs.size,width<560?135:width<800?185:1000)+gap))):1
 let size=(width-gap*(cols-1))/cols
 let label=prefs.labels
 const rowCols=width<530?3:width<930?4:5
 const rowSize=Math.floor((width-30-15*(rowCols-1))/rowCols)
 let h=m==='rows'?rowSize+65:m==='grid'?Math.round(size)+[45,84,104,123][label]:72
 layout={mode:m,h,cols,size,width,label}
 heading.style.setProperty('--across',width<520?2:width<800?3:width<1160?4:5)
 canvas.className=m+' detail'+label
 canvas.style.setProperty('--shot',rowSize+'px');canvas.style.setProperty('--gap',gap+'px')
 canvas.style.setProperty('--h',h+'px');canvas.style.setProperty('--n',cols)
 canvas.replaceChildren();canvas.style.height=visible.length?Math.ceil(visible.length/cols)*h+'px':'100%'
 if(!visible.length){
  canvas.style.height=Math.max(view.clientHeight-heading.offsetHeight,170)+'px'
  let text=query?'No matches':filter?'No '+filter.toLowerCase()+' blocks':current()?'This channel is empty':where.type==='channels'?'Start a channel':where.type==='folders'?'Drop a folder here':'No files here yet'
  canvas.innerHTML='<div class="empty">'+icon(query?'search':'layers',32)+'<h2>'+esc(text)+'</h2>'+(query?button('clear','Clear search','','','soft'):filter?button('filterKind','Clear filter','','','soft'):(where.type==='folders'?button('folder','Choose a folder…','','','primary'):button('add','Add to library','plus','','primary')))+'</div>';return
 }
 paint()
}
function paint(){
 if(!visible.length||zoom||!layout.h)return
 const {h,cols,mode}=layout, start=Math.max(0,Math.floor((view.scrollTop-heading.offsetHeight)/h)-2),end=Math.min(Math.ceil(visible.length/cols),Math.ceil((view.scrollTop+view.clientHeight-heading.offsetHeight)/h)+2)
 let wanted=new Set()
 for(const el of [...canvas.children]){
  let j=+el.dataset.band
  if(j<start||j>=end)el.remove();else wanted.add(j)
 }
 for(let j=start;j<end;j++){
  if(wanted.has(j))continue
  let band=document.createElement('div')
  band.dataset.band=j;band.className='band';band.style.top=j*h+'px'
  band.innerHTML=visible.slice(j*cols,(j+1)*cols).map((id,k)=>mode==='rows'?row(db.channels[id],j):cell(id,j*cols+k)).join('')
  canvas.append(band);hydrate(band)
  const strip=band.querySelector('.strip')
  if(strip){
   function showArrows(){strip.parentElement.classList.toggle('r',strip.scrollWidth-strip.clientWidth-strip.scrollLeft>4);strip.parentElement.classList.toggle('l',strip.scrollLeft>2)}
   strip.onscroll=showArrows;showArrows()
  }
 }
}
let frame,scrollTimer,scrollStop=0,wheelUntil=0
view.addEventListener('wheel',()=>wheelUntil=performance.now()+220,{passive:true})
view.addEventListener('touchmove',()=>wheelUntil=performance.now()+300,{passive:true})
view.onscroll=()=>{
 if(!frame)frame=requestAnimationFrame(()=>{
  frame=0;paint()
  const stop=Math.floor(view.scrollTop/Math.max(52,Math.min(126,layout.h||100)))
  if(stop!==scrollStop&&performance.now()<wheelUntil)feedback('scroll')
  scrollStop=stop
 })
 clearTimeout(scrollTimer);scrollTimer=setTimeout(remember,220)
}
function bring(){
 let i=visible.indexOf(selected)
 if(i<0||zoom)return
 let y=heading.offsetHeight+Math.floor(i/layout.cols)*layout.h
 if(y<view.scrollTop)view.scrollTop=i<layout.cols?0:y
 else if(y+layout.h>view.scrollTop+view.clientHeight)view.scrollTop=y+layout.h-view.clientHeight
 paint()
}
function chooseContext(id){
 if(!query&&current()?.edges[id])return where.id
 let ps=parents(id)
 if(query){
  const words=query.toLowerCase().trim().split(/\s+/)
  const score=c=>{
   const text=(c.name+' '+edgeText(c.edges[id])).toLowerCase()
   return words.filter(word=>text.includes(word)).length
  }
  ps.sort((a,b)=>score(b)-score(a))
 }
 return ps[0]?.id||''
}
function select(id,scroll=true){
 selected=id;context=chooseContext(id)
 $$('#canvas [data-index]').forEach(n=>n.classList.toggle('sel',n.dataset.id===id))
 if(zoom){showFull()}
 if(!panel.hidden)inspect()
 if(scroll)bring()
 remember()
}
function enter(id,withContext=false){
 if(id)feedback('open')
 if(!id)return
 if(isChan(id)){
  let trail=current()&&!query?[...(where.trail||[]),where.id]:[]
  if(trail.includes(id))trail=trail.slice(0,trail.indexOf(id))
  navigate({type:'channel',id,trail});return
 }
 if(db.roots[id]||subfolders[id]){navigate({type:'folder',id:subfolders[id]?.root||id,path:subfolders[id]?.path||info(id).name,deep:false});return}
 selected=id;context=chooseContext(id);zoom=true
 if(withContext)panel.hidden=false
 inspectorTab='connections'
 render();
}
function closeZoom(){
 feedback('close')
 zoom=false;panel.hidden=true;render();bring();
}
function showFull(){
 let x=info(selected);if(!x)return
 focusView.innerHTML='<div class="veil" data-act="closeZoom"></div><div class="lightbox"><div class="big">'+mini(x,true)+'</div>'+viewerButtons()+'</div>'
 recordPlace();hydrate(focusView)
}
function openContext(id,cid){
 if(!id)return toast('Select a block or channel first')
 if(!visible.includes(id)&&cid){navigate({type:'channel',id:cid})}
 selected=id;context=cid||chooseContext(id);panel.hidden=false;title();inspect();layoutView();bring();remember();
}
function togglePanel(){
 feedback('panel')
 if(panel.hidden){
  if(!selected)selected=visible[0]||current()?.id
  openContext(selected,context)
 }else{panel.hidden=true;showMark();title();layoutView();bring();remember();}
}
let inspectorTab='connections'
function viewerButtons(){
 return '<div class="viewerButtons">'+ib('prevItem','chevron-left','Previous')+ib('nextItem','chevron-right','Next')+ib('panel','panel-right','Context  I')+ib('closeZoom','x','Close  Esc')+'</div>'
}
function inspect(){
 let x=info(selected)||subfolders[selected]
 if(!x){panel.hidden=true;return}
 let chan=isChan(selected),folder=!x.kind&&!chan
 const all=parents(selected).sort((a,b)=>b.edges[selected].when-a.edges[selected].when)
 let c=db.channels[context],edge=c?.edges[selected]
 const why=edge?'<div class="why">'+button('inChannel',esc(c.name)+' ↗','',context,'inlink','Go to this channel')+'<textarea id="meaning" aria-label="Why here?" rows="2" placeholder="Why here?">'+esc(edge.note)+'</textarea>'+(edge.history?.length?'<details><summary>Earlier notes · '+edge.history.length+'</summary>'+edge.history.map(v=>'<div class="version"><small>'+days(v.when)+'</small><p>'+esc(v.note)+'</p></div>').join('')+'</details>':'')+'</div>':''
 const meta=(x.credit?statLine('Credit',esc(x.credit)):'')+(edge?statLine('Connected',since(edge.when)):'')+statLine('Kept',since(x.added||x.updated||Date.now()))+(x.modified||edge?.edited?statLine(x.modified?'File modified':'Note edited',since(x.modified||edge?.edited)):'')+statLine('Type',chan?'Channel':folder?'Folder':esc(x.kind))+(x.size?statLine('Size',humanSize(x.size)):'')+(x.folder?statLine('Folder',button('origin',esc(x.folder.split('/').pop()),'',x.id,'source',x.folder)):'')
 let rows='',month=''
 for(const p of all){
  let e=p.edges[selected],date=new Date(e.when).toLocaleDateString('en',{month:'long',year:'numeric'})
  if(date!==month){rows+='<div class="month"><span>'+(month?'':'All connections')+'</span>'+date+'</div>';month=date}
  rows+=button('change','<span>'+esc(p.name)+' <small>'+Object.keys(p.edges).length+'</small></span><small>'+since(e.when)+'</small>','',p.id,'rel '+(p.id===context?'here':''),e.note||p.name)
 }
 let direct=chan?button('edit','Edit channel','',x.id,'soft'):folder?button('enter','Browse folder','',x.id,'soft'):x.kind==='Note'?button('editNote','Edit note','',x.id,'soft'):x.kind==='Link'?button('visit','Open link ↗','',x.id,'soft'):''
 const files=host&&x.path?button('reveal','Reveal in Finder','',x.id,'soft')+button('original','Open ↗','',x.id,'soft'):!host&&x.root&&!x.example&&!originals.has(x.id)?button('reconnect','Reconnect files','',x.root,'soft'):''
 const pin=zoom&&edge&&x.kind==='Image'&&!x.cloud&&!x.missing
 const use=edge?'<div class="smallActions">'+button('edgeEdit','Edit title & note','','','bare')+(pin?button('mark',edge.point?'Move point':'Mark a detail','','','bare')+(edge.point?button('unmark','Clear','','','bare'):''):'')+'</div>':''
 let details='<div class="sourceDetails">'+(x.kind?originPanel(x,edge):'')+(x.kind?button('copy','Copy reference','',x.id,'soft'):'')+(x.path&&host?button('copyFile','Copy file','',x.id,'soft'):'')+(edge?button('detach','Disconnect from '+esc(c.name),'',c.id,'subtle'):'')+'</div>'
 panel.innerHTML=(!zoom?'<div class="ahead">'+ib('panel','x','Close context')+'</div>':'')+'<div class="inside">'+(!zoom?'<div class="insPic" data-act="preview">'+mini(x)+'</div>':'')+'<h2>'+esc(chosenName(x,edge))+'</h2>'+(chosenName(x,edge)!==x.name?'<small>'+esc(x.name)+'</small>':'')+(chan?'<p>'+esc(x.description)+'</p>':'')+why+use+(edge?.purpose&&edge.purpose!==c.description?'<details><summary>Purpose when connected</summary><p>'+esc(edge.purpose)+'</p></details>':'')+'<div class="facts">'+meta+'</div><div class="actions">'+(!folder?button('link',connectLabel,'',x.id,'soft'):'')+direct+files+(!folder?ib('fileMenu','ellipsis','More actions',x.id):'')+'</div>'+(!folder?'<div class="tabs">'+button('insTab','Connections <small>'+all.length+'</small>','','connections',inspectorTab==='connections'?'here':'')+button('insTab',x.kind?'Origin':'Details','','details',inspectorTab==='details'?'here':'')+'</div>'+(inspectorTab==='connections'?(rows||'<p class="muted">No connections yet</p>'+(x.kind?button('sourceEdit','Add source or credit','','','bare'):'')):details):'')+'</div>'
 const facts=panel.querySelector('.facts')
 if(x.kind==='Image'&&!x.cloud&&!x.missing){
  const showDimensions=size=>{
   if(facts.isConnected&&size)facts.insertAdjacentHTML('beforeend',statLine('Dimensions',esc(size)))
  }
  if(host&&x.path)native('dimensions',{id:x.id}).then(showDimensions).catch(()=>{})
  else if(x.src||originals.has(x.id)){
   const image=new Image(),url=x.src||URL.createObjectURL(originals.get(x.id))
   const release=()=>{if(!x.src)URL.revokeObjectURL(url)}
   image.onload=()=>{showDimensions(image.naturalWidth+' × '+image.naturalHeight);release()}
   image.onerror=release
   image.src=url
  }
 }
 panel.querySelector('.inside').scrollTop=0
 mountDivider();showMark()
 if(!zoom)hydrate(panel)
 if(query&&edge?.history?.some(v=>v.note.toLowerCase().includes(query.toLowerCase()))&&panel.querySelector('details'))panel.querySelector('details').open=true
 const ta=$('#meaning')
 if(ta){
  const resize=()=>{ta.style.height='auto';ta.style.height=ta.scrollHeight+2+'px'}
  resize()
  let initial=edge.note,last=edge.edited||edge.when
  ta.oninput=()=>{resize()
   if(initial&&initial!==ta.value){
    edge.history=[{note:initial,when:last},...(edge.history||[])]
    initial=''
    let versions=panel.querySelector('.why details')
    if(!versions){versions=document.createElement('details');panel.querySelector('.why').append(versions)}
    versions.innerHTML='<summary>Earlier notes · '+edge.history.length+'</summary>'+edge.history.map(v=>'<div class="version"><small>'+days(v.when)+'</small><p>'+esc(v.note)+'</p></div>').join('')
   }
   edge.note=ta.value;edge.edited=c.updated=Date.now();clearTimeout(editTimer);editTimer=setTimeout(save,330)}
  ta.onchange=()=>{save();initial=edge.note;last=edge.edited;if(!zoom&&(mode()==='list'||prefs.labels>=2))layoutView()

  }
 }
}
function connect(id,cid,note){
 let c=db.channels[cid]
 if(!c||!info(id)||id===cid||c.edges[id])return false
 c.edges={[id]:connection(c,id,note),...c.edges};c.updated=Date.now()
 return true
}
function pop(content,anchor,cls=''){
 closePop()
 menu.className=cls;menu.innerHTML=content;menu.hidden=false
 const r=anchor?.getBoundingClientRect()||{left:innerWidth/2,right:innerWidth/2+120,bottom:innerHeight*.32,top:innerHeight*.32}
 let width=menu.offsetWidth,h=menu.offsetHeight
 menu.style.left=Math.max(9,Math.min(innerWidth-width-9,r.right-width))+'px'
 menu.style.top=Math.max(8,Math.min(innerHeight-h-9,r.bottom+h>innerHeight-12?r.top-h-7:r.bottom+7))+'px'
}
function closePop(){menu.hidden=true;menu.innerHTML=''}
function modal(title,content){
 closePop()
 dlg.innerHTML='<form><div class="dlghead"><h2>'+esc(title)+'</h2>'+ib('cancel','x','Close')+'</div>'+content+'</form>'
 dlg.querySelector('form').onsubmit=e=>e.preventDefault()
 if(!dlg.open)dlg.showModal()
 dlg.querySelector('input:not([type=checkbox]),textarea,button[autofocus]')?.focus()
}
function form(title,content,label,cb){
 modal(title,content+'<div class="submit">'+button('cancel','Cancel','','','subtle')+'<button class="primary" type="submit">'+label+'</button></div>')
 let f=dlg.querySelector('form')
 f.onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(f));cb(values)}
}
const field=(label,key,value='',placeholder='',required=false)=>'<label>'+esc(label)+'<input autocomplete="off" type="text" name="'+key+'" value="'+esc(value)+'" maxlength="160" placeholder="'+esc(placeholder)+'" '+(required?'required pattern=".*\\S.*"':'')+'></label>'
const area=(label,key,value='',placeholder='')=>'<label>'+esc(label)+'<textarea rows="4" name="'+key+'" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></label>'
function addMenu(el){
 pop(button('new','New channel','layers-2')+button('note','Write a note','sticky-note')+button('url','Save a link','link-2')+'<hr>'+button('files','Add files…','file-plus-2')+button('folder','Add folder…','folder-plus')+(current()?'<hr>'+button('existing','Connect existing…','plus'):'')+'<p>'+(host?'Originals stay in Finder.':'Files stay on your device. Reconnect after reloading to see previews.')+'</p>',el)
}
function makeChannel(id,attach){
 const old=db.channels[id],idx=old?.icon??channels().length%8
 form(old?'Edit channel':'New channel',field('Name','name',old?.name,'Give it a name',true)+purposeField(old)+(attach?area('Why here?','why','','Optional'):''),old?'Save':'Create',v=>{
  let key=id||uid()
  const revisions=old?.revisions?.slice()||[]
  if(old&&(old.description!==v.description||purposeName(old)!==v.purpose))revisions.unshift({text:old.description,kind:purposeName(old),until:Date.now()})
  db.channels[key]={...old,id:key,name:v.name.trim(),description:v.description,purpose:v.purpose,revisions,edges:old?.edges||{},updated:Date.now(),icon:idx}
  if(attach)connect(attach,key,v.why)
  else if(current()&&!old)connect(key,where.id,'')
  save();dlg.close();feedback('connect')
  if(old)render()
  else if(attach){render();openContext(attach,key)}
  else navigate({type:'channel',id:key})
 })
}
function makeNote(link,id){
 let x=db.items[id],type=link?'Link':'Note'
 form(id?'Edit note':link?'Save a link':'New note',field('Title','name',x?.name,'Title',true)+(link?'<label>URL<input type="url" required pattern="https?://.+" name="body" placeholder="https://"></label>':area('Note','body',x?.body,'Write something…'))+(current()&&!id?area('Why in '+current().name+'?','why','','Optional'):''),id?'Save':'Add',v=>{
  let key=id||uid()
  db.items[key]={...x,id:key,name:v.name.trim(),body:v.body,kind:type,added:x?.added||Date.now()}
  dlg.close()
  if(!id)db.items[key].capture=capture(db.items[key],link?'Saved link':'Written in UserPlace')
  feedback('connect')
  if(!id&&current()){connect(key,where.id,v.why);filter=query='';where={...where,shared:''}}
  save()
  if(!id&&!current())navigate({type:'blocks'})
  render();openContext(key)
 })
}
function connectDialog(id,reverse=false){
 if(!id||db.roots[id]||subfolders[id])return toast('Select a block or channel first')
 let candidates=reverse?[...channels(),...entries()]:channels().sort((a,b)=>b.updated-a.updated)
 candidates=candidates.filter(t=>t.id!==id&&!(reverse?db.channels[id].edges[t.id]:t.edges[id]))
 modal(reverse?'Connect an existing block':'Connect to channel','<div class="sample"><div>'+mini(info(id))+'</div>'+esc(info(id).name)+'</div><input id="find" placeholder="Type to search…"><div class="recent">'+(reverse?'In this library':'Recent channels')+'</div><div id="matches"></div>'+(!reverse?button('newLink','New channel','plus',id,'soft'):''))
 function results(){
  let match=candidates.filter(t=>t.name.toLowerCase().includes($('#find').value.toLowerCase())).slice(0,60)
  $('#matches').innerHTML=match.map(t=>button('propose','<span>'+esc(t.name)+'</span><small>'+(t.edges?Object.keys(t.edges).length:esc(t.kind))+'</small>','',t.id,'option')).join('')||'<p class="muted">No more matches</p>'
 }
 hydrate(dlg);results();$('#find').oninput=results
 $('#find').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#matches button')?.click()}}
 dlg.onclick=e=>{
  let next=e.target.closest('[data-act=propose]')
  if(!next)return
  let cid=reverse?id:next.dataset.id,bid=reverse?next.dataset.id:id
  dlg.onclick=null
  form('Connect to '+db.channels[cid].name,'<p class="muted">'+esc(info(bid).name)+'</p><p>'+esc(db.channels[cid].description)+'</p>'+field('Title here · optional','label','','Keep '+info(bid).name)+area('Why here?','note','','What matters in this channel? Optional.'),'Connect',v=>{
   if(connect(bid,cid,v.note))db.channels[cid].edges[bid].label=v.label.trim()
   feedback('connect');save();dlg.close();
   if(reverse){filter='';where={...where,shared:''}}
   render();if(visible.includes(bid))openContext(bid,cid);toast('Connected to '+db.channels[cid].name)
  })
 }
}
function settings(){
 modal('Settings','<div class="settings">'+[['sound','Interaction sounds'],['haptic','Trackpad feedback'],['light','Light appearance'],['hide','Hide example library']].filter(([k])=>k!=='haptic'||host).map(([k,l])=>'<label>'+l+'<input type="checkbox" data-pref="'+k+'" '+((k==='light'?prefs.theme==='light':prefs[k])?'checked':'')+'></label>').join('')+'</div>'+field('Saved by','signature',prefs.signature,'You')+'<h3>Library</h3><p class="muted">Export includes notes, connections and file locations. Originals stay on your device.</p><div class="actions">'+button('export','Export JSON','download','','soft')+button('restore','Import JSON','upload','','soft')+'</div>'+(current()?button('markdown','Export channel as Markdown','file-text','','soft'):'')+'<hr>'+button('keys','Shortcuts','keyboard','','subtle')+button('guide','Field guide','book-open','','subtle')+(!host&&location.protocol!=='file:'?'<div class="downloads"><a href="UserPlace-Mac.zip" download>Mac app ↗</a><a href="UserPlace-Source.zip" download>Source &amp; guide ↗</a></div>':''))
 dlg.querySelector('[name=signature]').oninput=e=>{prefs.signature=e.target.value;save()}
 dlg.querySelectorAll('[data-pref]').forEach(input=>input.onchange=()=>{
   let k=input.dataset.pref
   if(k==='light')document.documentElement.dataset.theme=prefs.theme=input.checked?'light':'dark'
   else prefs[k]=input.checked
   if(k==='hide'){back=[];forward=[];navigate({type:'channels'},true)}
   if(k==='sound'&&input.checked)feedback('step')
   save();render()
 })
}
function shortcuts(){
 modal('Keyboard shortcuts','<div class="shortcuts">'+[['Move selection','← ↑ ↓ →'],['Enter folder or preview','Return / ⌘ ↓'],['Up one level','⌘ ↑'],['Preview or return','Space'],['Open context','I'],['Connect selection','C'],['Search library','⌘ K or /'],['Back or forward','⌘ [   ⌘ ]'],['Switch view','1   2   3'],['Adjust grid size','−   +'],['Settings','⌘ ,'],['Close or go back','Esc']].map(([a,b])=>'<p>'+a+kbd(b)+'</p>').join('')+'</div>')
}
function saveMD(){
 let c=current()
 if(!c)return
 download(c.name+'.md','# '+c.name+'\n\n'+c.description+'\n'+Object.entries(c.edges).map(([id,e])=>{let x=info(id);return '\n## '+memoryText(x,e).replaceAll('\n','  \n')+'\n'}).join(''),'text/markdown');dlg.close()
}
function verifyImport(raw){
 let data=JSON.parse(raw)
 let safe=s=>typeof s==='string'&&/^[a-zA-Z0-9._ -]{1,140}$/.test(s)&&!(s in Object.prototype)
 if(data.version!==1)throw Error()
 let all=new Set()
 for(let obj of [data.items,data.channels,data.roots]){
  if(!obj||Array.isArray(obj)||typeof obj!=='object')throw Error()
  for(let [id,x] of Object.entries(obj)){
   if(!safe(id)||id!==x.id||!x.name||typeof x.name!=='string'||all.has(id))throw Error()
   all.add(id)
   for(let key of ['alias','credit','source','description','purpose'])if(x[key]!=null&&typeof x[key]!=='string')throw Error()
   if(x.capture&&(typeof x.capture!=='object'||Array.isArray(x.capture)||Object.values(x.capture).some(v=>typeof v!=='string')))throw Error()
   if(x.revisions&&(!Array.isArray(x.revisions)||x.revisions.some(r=>!r||typeof r.text!=='string'||typeof r.kind!=='string'||!Number.isFinite(r.until))))throw Error()
   if(x.edges)for(const e of Object.values(x.edges)){
    if(e.point&&(!Number.isFinite(e.point.x)||!Number.isFinite(e.point.y)||Math.min(e.point.x,e.point.y)<0||Math.max(e.point.x,e.point.y)>1))throw Error()
    for(let k of ['label','title','purpose','method','from','by'])if(e[k]!=null&&typeof e[k]!=='string')throw Error()
   }
   if(x.src&&!/^media\/[a-z]+\.(jpg|svg|mp4|wav)$/.test(x.src))throw Error()
   if(obj===data.roots&&(x.edges||x.kind))throw Error()
   if(obj===data.items){
    if(!['Audio','Video','Code','Image','Link','Text','Note','PDF','File'].includes(x.kind)||x.edges||x.root&&!Object.hasOwn(data.roots,x.root))throw Error()
    if(x.kind==='Link'&&(typeof x.body!=='string'||!['https:','http:'].includes(new URL(x.body).protocol)))throw Error()
    if(x.root&&(!safe(x.root)||typeof x.folder!=='string'))throw Error()
    if(x.body!=null&&typeof x.body!=='string')throw Error()
   }
   if(obj===data.channels){
    if(!Number.isInteger(x.icon)||x.icon<0||x.icon>=8||x.kind||!x.edges||Array.isArray(x.edges)||typeof x.edges!=='object')throw Error()
    for(let [k,e] of Object.entries(x.edges))if(!safe(k)||typeof e.note!=='string'||(e.history&&(!Array.isArray(e.history)||e.history.some(h=>typeof h.note!=='string')))||!(Object.hasOwn(data.channels,k)||Object.hasOwn(data.items,k)))throw Error()
   }
  }
 }
 return data
}
function restoreJSON(raw){
 try{
  const data=verifyImport(raw)
  modal('Import connections?','<p>Merge '+count(Object.keys(data.channels).length,'channel')+' and '+count(Object.keys(data.items).length,'block')+'. Existing entries keep their current notes.</p><div class="submit">'+button('cancel','Cancel','','','soft')+button('merge','Merge','','','primary')+'</div>')
  dlg.querySelector('[data-act=merge]').onclick=()=>{
   for(let [id,c] of Object.entries(data.channels))if(db.channels[id])db.channels[id].edges={...c.edges,...db.channels[id].edges}
   for(let key of ['items','channels','roots'])db[key]={...data[key],...db[key]}
   save();dlg.close();navigate({type:'channels'});toast('Library merged')
  }
 }catch{toast('Choose a valid UserPlace JSON export.');dlg.close()}
}
function changeMode(m){
 if(!query&&where.type==='channels')prefs.mode=m
 else prefs.blocks=m==='rows'?'grid':m
 save();render();bring();
}
function up(){
 if(zoom)return closeZoom()
 if(query)return clearSearch()
 if(where.type==='folder'&&where.path.includes('/'))navigate({...where,path:where.path.slice(0,where.path.lastIndexOf('/'))})
 else if(where.type==='folder')navigate({type:'folders'})
 else if(current()&&back.length)travel()
 else navigate({type:'channels'})
}
function clearSearch(){query='';filter='';panel.hidden=true;zoom=false;selected='';$('#search').blur();render()}
function move(delta){
 let i=visible.indexOf(selected)
 let j=i<0?0:Math.min(Math.max(0,i+delta),visible.length-1)
 if(zoom)while(j>=0&&j<visible.length&&!db.items[visible[j]])j+=Math.sign(delta)
 if(visible[j]&&j!==i){if(!zoom)view.focus({preventScroll:true});select(visible[j]);feedback(zoom?'step':'select')}
}
function playPreview(){if(zoom)closeZoom();else enter(selected||visible[0])}
async function act(a,id,el){
 if(a!=='cancel'&&menu.contains(el)){closePop();if(['sort','filter'].includes(a))el=$('[data-act=more]')}
 if(['add','search','more','link','insTab','tab','mode','level','filterKind','fold','sortby','shared','mark','unmark','deep','settings','edit','new','labels','library','jump','ancestor','home','cancel','slideL','slide'].includes(a))feedback('switch')
 switch(a){
  case 'shared':navigate({...where,shared:where.shared===id?'':id});break
  case 'resume':filter='';where={...where,shared:''};enter(id,true);break
  case 'sourceEdit':sourceEditor(info(selected));break
  case 'sourceOpen':{
   let url
   try{url=new URL(info(selected).source)}catch{return toast('Check the source URL')}
   if(['https:','http:'].includes(url.protocol)){
    if(host)await native('link',{url:url.href});else window.open(url.href,'_blank','noopener,noreferrer')
   }
   break
  }
  case 'edgeEdit':edgeEditor(info(selected),info(context),info(context).edges[selected]);break
  case 'mark':{
   marking=!marking
   $('.big').classList.toggle('aim',marking)
   el.textContent=marking?'Cancel point':info(context).edges[selected].point?'Move point':'Mark a detail'
   if(marking)toast('Click a detail in the image')
   break
  }
  case 'unmark':delete info(context).edges[selected].point;save();inspect();break
  case 'search':find();break
  case 'more':more(el);break
  case 'fold':prefs.fold=!prefs.fold;view.scrollTop=0;save();title();paint();break
  case 'ancestor':
   if(where.type==='folder')navigate({...where,path:id,deep:false})
   else navigate({type:'channel',id,trail:where.trail.slice(0,where.trail.indexOf(id))})
   break
  case 'inParent':navigate({type:'channel',id});break
  case 'insTab':inspectorTab=id;inspect();break
  case 'fileMenu':{
   let x=info(id)
   pop((x.path&&host?button('copyFile','Copy file','copy',id):'')+(x.kind?button('copy','Copy reference','',id):'')+(context?button('detach','Disconnect from '+esc(info(context).name),'',context):'')+button('settings','Settings'),el)
   break
  }
  case 'blockMenu':{
   pop(button('link','Connect','arrow-right',id)+(isChan(id)?button('edit','Edit channel','',id):button('present','Present','play',id))+(info(id).path&&host?button('reveal','Reveal in Finder','folder-open',id):''),el)
   break
  }
  case 'present':panel.hidden=true;enter(id,false);break
  case 'back':travel();break
  case 'next':travel(false);break
  case 'home':navigate({type:'channels'});break
  case 'tab':if(where.type===id&&id!=='channels'&&mode()==='list')changeMode('grid');else navigate({type:id});break
  case 'parent':up();break
  case 'jump':{
   let folder=where.type==='folder'
   pop((folder?roots():channels()).map(x=>button('enter',(folder?icon('folder'):'')+esc(x.name),'',x.id,x.id===where.id?'on':'')).join('')+(folder&&host&&!db.roots[where.id].example&&where.id!=='files'?'<hr>'+button('refresh','Refresh folder','refresh-cw',where.id):folder&&!host&&!db.roots[where.id].example?'<hr>'+button('reconnect','Reconnect files','refresh-cw',where.id):''),el)
   break
  }
  case 'clear':clearSearch();break
  case 'deep':where={...where,deep:!where.deep};view.scrollTop=0;render();break
  case 'sound':prefs.sound=!prefs.sound;save();header();break
  case 'keys':shortcuts();break
  case 'settings':settings();break
  case 'guide':modal('UserPlace field guide',fieldGuide+'<div class="submit">'+button('settings','Settings','chevron-left','','subtle')+button('cancel','Done','','','primary')+'</div>');break
  case 'library':pop(Object.entries(tnames).map(([k,l])=>button('tab',l,'',k)).join('')+'<hr>'+button('toggleExamples','My library',prefs.hide?'check':'layers', 'hide')+button('toggleExamples','Include examples',!prefs.hide?'check':'layers','show')+'<hr>'+button('settings','Settings','settings'),el);break
  case 'toggleExamples':prefs.hide=id==='hide';back=[];forward=[];navigate({type:'channels'},true);save();break
  case 'mode':changeMode(id);break
  case 'sort':{
   let c=current(), active=c?prefs.chanSort:prefs.sort
   pop([...(c?[['','Channel order']]:[]),['updated','Recently updated'],['alpha','Name'],['old','Oldest first']].map(([key,l])=>button('sortby',l,(active||'')===key?'check':'arrow-down-up',key)).join(''),el);break
  }
  case 'sortby':prefs[current()?'chanSort':'sort']=id;save();render();break
  case 'filter':{
   let kinds=['',...new Set(entries().map(x=>x.kind).concat('Channel'))]
   pop('<h4>Grid captions</h4>'+['Hidden','Title','Title and reason','Full origin'].map((l,i)=>button('labels',l,prefs.labels===i?'check':'type',i)).join('')+'<hr><h4>Show</h4>'+kinds.map(k=>button('filterKind',esc(k||'All types'),filter===k?'check':fileIcon(k),k)).join(''),el);break
  }
  case 'level':case 'labels':prefs.labels=+id;save();render();break
  case 'filterKind':filter=id;view.scrollTop=0;render();break
  case 'slideL':case 'slide':{
   let strip=el.parentElement.querySelector('.strip')
   strip.scrollBy({left:(a==='slide'?1:-1)*strip.clientWidth*.82,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});break
  }
  case 'enter':enter(id);break
  case 'cell':
   if(isChan(id)||!db.items[id])enter(id)
   else if(!panel.hidden&&id!==selected){select(id,false);feedback('select')}
   else enter(id,true)
   break
  case 'shot':{
   let cid=el.closest('.row').dataset.id
   navigate({type:'channel',id:cid});enter(id,true);break
  }
  case 'preview':playPreview();break
  case 'closeZoom':closeZoom();break
  case 'prevItem':move(-1);break
  case 'nextItem':move(1);break
  case 'panel':togglePanel();break
  case 'change':context=id;feedback('switch');inspect();remember();break
  case 'inChannel':{
   let prev=selected; navigate({type:'channel',id});openContext(prev,id);break
  }
  case 'origin':{
   let x=info(id);navigate({type:'folder',id:x.root,path:x.folder,deep:false});select(id);break
  }
  case 'visit':{
   let url=info(id).body
   if(host)await native('link',{url});else window.open(url,'_blank','noopener,noreferrer')
   break
  }
  case 'copy':{
   let x=info(id),ref=memoryText(x,db.channels[context]?.edges[id])
   if(host)await native('copy',{text:ref})
   else await navigator.clipboard.writeText(ref)
   toast('Reference copied');break
  }
  case 'detach':{
   let c=info(id),b=selected,edge=c.edges[b]
   modal('Disconnect from '+c.name+'?','<p>This removes the connection and its note. The original and other connections stay intact.</p><div class="submit">'+button('cancel','Cancel','','','soft')+button('removeEdge','Disconnect','','','primary')+'</div>')
   dlg.querySelector('[data-act=removeEdge]').onclick=()=>{
    delete c.edges[b];c.updated=Date.now();context=chooseContext(b);save();dlg.close();render();
    toast('Disconnected',6000);$('#notice').innerHTML+=button('undo','Undo')
    $('[data-act=undo]').onclick=()=>{c.edges[b]=edge;save();render();toast('Connection restored')}
   };break
  }
  case 'add':addMenu(el);break
  case 'link':connectDialog(id||selected);break
  case 'existing':connectDialog(where.id,true);break
  case 'newLink':makeChannel('',id);break
  case 'edit':makeChannel(id);break
  case 'new':makeChannel();break
  case 'editNote':makeNote(false,id);break
  case 'note':makeNote(false);break
  case 'url':makeNote(true);break
  case 'files':case 'folder':choose(a==='folder');break
  case 'reconnect':case 'refresh':choose(id!=='files',id);break
  case 'copyFile':case 'reveal':case 'original':case 'fetch':
    if(host){let msg=await native(a,{id});if(msg)toast(msg,5000)}
    break
  case 'cancel':dlg.close();break
  case 'export':download('UserPlace.json',JSON.stringify(db,null,2));dlg.close();break
  case 'markdown':saveMD();break
  case 'restore':if(host){let raw=await native('import');if(raw)restoreJSON(raw)}else $('#restore').click();break
 }
}
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!e.target.closest('[data-act="add"],[data-act="more"],[data-act="jump"],[data-act="library"],[data-act="sort"],[data-act="filter"]'))closePop()})
document.addEventListener('click',e=>{
 if(marking&&e.target.closest('.big')){placeMark(e);return}
 const el=e.target.closest('[data-act]')
 if(el){
  const a=el.dataset.act
  if(!menu.hidden&&!menu.contains(el)&&['add','jump','library','sort','filter','more'].includes(a)){closePop();return}
  act(a,el.dataset.id||'',el).catch(err=>{console.warn(err);toast('Couldn’t complete that action. Check file access and try again.')})
 }
})
dlg.onclose=()=>{dlg.onclick=null}
dlg.onpointerdown=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)dlg.close()}}
document.addEventListener('keydown',e=>{
 let cmd=e.metaKey||e.ctrlKey,k=e.key,small=k.toLowerCase(),text=e.target.matches('input,textarea,[contenteditable]')
 if(dlg.open)return
 if(k==='Escape'){
  if(marking){inspect();e.preventDefault();return}
  if(!menu.hidden)closePop()
  else if(text&&e.target.id!=='search')e.target.blur()
  else if(zoom)closeZoom()
  else if(query||text)clearSearch()
  else if(!panel.hidden)togglePanel()
  else if(back.length)travel()
  else select('')
  e.preventDefault();return
 }
 if(cmd&&small==='k'||!text&&k==='/'){e.preventDefault();find();return}
 if(text||e.target.matches('select')){
  if(e.target.id==='search'&&['Enter','ArrowDown'].includes(k)){e.preventDefault();e.target.blur();select(visible[0]||'')}
  return
 }
 if((k==='Enter'||k===' ')&&e.target.matches('button:focus-visible'))return
 if(cmd){
  if(k==='ArrowUp')up()
  else if(k==='ArrowDown')playPreview()
  else if(k==='['||k===']')travel(k==='[')
  else if(k===',')settings()
  else return
 }else if(k.startsWith('Arrow')){
  const dy=zoom?1:layout.cols
  move(({ArrowLeft:-1,ArrowRight:1,ArrowUp:-dy,ArrowDown:dy})[k])
 }else if(small==='i')togglePanel()
 else if(small==='c')connectDialog(selected||visible[0])
 else if(k===' '||k==='Enter')playPreview()
 else if(k==='?')shortcuts()
 else if(k==='Backspace')up()
 else if('123'.includes(k)&&!zoom)changeMode(['rows','grid','list'][Number(k)-1])
 else if(['-','+','='].includes(k)&&!zoom){
  prefs.size=Math.min(450,Math.max(100,prefs.size+(k==='-'?-35:35)))
  changeMode('grid')
 }else return
 e.preventDefault()
})
for(let input of [$('#files'),$('#folders')])input.onchange=()=>{webFiles([...input.files],input.id==='folders');input.value=''}
$('#restore').onchange=async e=>{let f=e.target.files[0];if(f)restoreJSON(await f.text());e.target.value=''}
document.ondragover=e=>{e.preventDefault();if(!host&&e.dataTransfer.types.includes('Files'))$('#drop').hidden=false}
document.ondragleave=e=>{if(!e.relatedTarget)$('#drop').hidden=true}
document.ondrop=e=>{
 e.preventDefault();$('#drop').hidden=true
 if(host)return
 reselect=null
 dropped([...e.dataTransfer.items].map(i=>i.webkitGetAsEntry?.()),[...e.dataTransfer.files]).catch(()=>toast('Couldn’t read these files'))
}
async function start(){
 let state=await load()
 if(state){db=state.db;prefs={...prefs,...state.prefs}}
 else{
  db=examples()
  for(let o of [...channels(),...roots()])o.example=true
  save()
 }
 if(prefs.contextModel!==3){
  if(state&&prefs.labels===1)prefs.labels=2
  // Only extend the example connections. Keep existing titles, notes and user channels intact.
  if(state&&db.items.radio?.example){
   const demo=examples()
   for(const id of ['objects','touch','color']){
    const c=db.channels[id],e=c?.edges.radio,sample=demo.channels[id]
    if(!c?.example||!e)continue
    c.purpose??=sample.purpose
    e.label??=sample.edges.radio.label
    e.point??=sample.edges.radio.point
   }
  }
  prefs.contextModel=3
  save()
 }
 document.documentElement.dataset.theme=prefs.theme
 if(host)document.body.classList.add('mac')
 if(host&&!state){prefs.hide=true;where={type:'folders'};save()}
 try{prefs.places=JSON.parse(localStorage.getItem('up.places'))||prefs.places}catch{}
 let s=prefs.resume
 try{s=JSON.parse(localStorage.getItem('up.resume'))||s}catch{}
 if(s?.where&&(!s.where.id||info(s.where.id)))restore(s)
 else render()
 new ResizeObserver(()=>{layoutView();bring()}).observe(view)
 window.onresize=closePop
 window.addEventListener('pagehide',remember)
}
start()
