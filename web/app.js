'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const bar=$('#bar'),heading=$('#heading'),surface=$('#surface'),view=$('#viewport'),canvas=$('#canvas'),focusView=$('#focus'),panel=$('aside'),footer=$('footer'),menu=$('#menu'),dlg=$('dialog')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const count=(n,label)=>n.toLocaleString()+' '+label+(n===1?'':'s')
const icon=(name,size=18)=>name?'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>':''
const button=(act,label,ic='',id='',cls='',hint='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'" '+(hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':'')+'>'+icon(ic)+label+'</button>'
const ib=(act,ic,hint,id='',cls='')=>button(act,'',ic,id,'icon '+cls,hint)
const kbd=x=>'<kbd>'+x+'</kbd>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const since=t=>{let h=Math.max(0,(Date.now()-t)/hour);return h<.02?'Just now':h<1?Math.floor(h*60)+'m ago':h<24?Math.floor(h)+'h ago':h<168?Math.floor(h/24)+'d ago':new Date(t).toLocaleDateString('en',{month:'short',day:'numeric'})}
const days=t=>new Date(t).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})
const palette=['#ff713e','#a6a2ff','#ffce54','#94d5b8','#ef91bb','#8dbffe','#c7d680','#f2a17a']
function glyph(i,size=36){
 const g=[
  repeat(12,j=>'<path transform="rotate('+30*j+' 20 20)" d="M20 2v12" stroke-width="3.3"/>'),
  repeat(5,j=>'<path d="M'+(3+j*5.5)+' 35V'+(15+j*2.7)+'L'+(15+j*5.5)+' '+(4+j*2.7)+'V35" stroke-width="2.2" stroke-linejoin="round"/>'),
  repeat(7,j=>'<ellipse cx="20" cy="20" rx="18" ry="7" stroke-width="1.6" transform="rotate('+j*180/7+' 20 20)"/>'),
  repeat(9,j=>'<path stroke-linecap="round" stroke-width="2.6" d="M'+(3+4.25*j)+' '+(20-[4,8,14,9,5,10,16,8,3][j])+' v'+2*[4,8,14,9,5,10,16,8,3][j]+'"/>'),
  repeat(4,j=>'<circle cx="20" cy="20" r="'+(17-4.5*j)+'" stroke-width="2.3"/>'),
  '<path fill="currentColor" stroke="none" d="M19 2a18 18 0 0 0 0 36zM22 2h15v16H22zM22 21a16 16 0 0 0 16 16V21z"/>',
  repeat(7,j=>'<path stroke-width="2.2" d="M2 '+(16+j*3.4)+'Q 18 '+(-10+j*3.4)+' 38 '+(16+j*3.4)+'"/>'),
  repeat(3,j=>'<path stroke-width="2" d="M2 '+(13+j*6)+' l18 -10 18 10 -18 10Z"/>')
 ]
 return '<svg class="glyph" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 40 40" fill="none" stroke="currentColor" style="color:'+palette[i]+'">'+g[i]+'</svg>'
}
let db=blank(),prefs={sound:true,haptic:true,theme:'dark',mode:'rows',size:208,sort:'updated',blocks:'grid',hide:false,labels:1},where={type:'channels'},back=[],forward=[],selected='',context='',zoom=false,query='',filter='',visible=[],layout={},lastSelected='',editTimer,noticeTimer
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
let audio,lastTick=0
function feel(key='tap'){
 const now=performance.now()
 if(key==='tick'&&now-lastTick<100)return
 if(key==='tick')lastTick=now
 if(prefs.haptic&&host&&['link','unfold','fold','step','tap','tick'].includes(key))native('feel',{key}).catch(()=>{})
 if(!prefs.sound)return
 try{
  audio||=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  let [pitch,vol,length,noise,pair]=({tap:[390,.052,.026,.29],tick:[580,.012,.014,.47],step:[540,.03,.021,.34],unfold:[215,.055,.074,.37,1.52],fold:[268,.04,.055,.43,.69],link:[770,.037,.042,.25,.49],paper:[236,.024,.079,1.6],switch:[422,.038,.026,.39,.83]})[key]
  const sr=audio.sampleRate,b=audio.createBuffer(1,Math.ceil(sr*(length+.05)),sr),data=b.getChannelData(0)
  function hit(freq,start,amp){
   let last=0
   for(let j=0;j<Math.ceil(length*sr);j++){
    const t=j/sr,ph=6.283*freq*t
    last=last*.62+(Math.random()*2-1)*.38
    data[j+start]+=vol*amp*Math.exp(-t*5/length)*Math.min(t*3000,1)*((key==='paper'?.12:1)*(Math.sin(ph)+Math.sin(ph*2.36)*.38)+last*noise*2)
   }
  }
  hit(pitch,0,1);if(pair)hit(pitch*pair,Math.floor(sr*.032),1.25)
  let a=audio.createBufferSource();a.buffer=b;a.connect(audio.destination);a.start()
 }catch{}
}
function snapshot(){return {where,selected,context,top:view.scrollTop,filter,query,zoom,panel:!panel.hidden}}
function remember(){prefs.resume=snapshot();try{localStorage.setItem('up.resume',JSON.stringify(prefs.resume))}catch{}}
function navigate(next,noHistory=false){
 if(!noHistory){back.push(snapshot());if(back.length>60)back.shift();forward=[]}
 closePop();where=next;selected=context=query=filter='';zoom=false;panel.hidden=true;view.scrollTop=0
 render();feel('unfold')
}
function restore(s){
 where=s.where;selected=s.selected;context=s.context;filter=s.filter||'';query=s.query||'';zoom=!!s.zoom;panel.hidden=!s.panel
 render();view.scrollTop=s.top||0;paint()
}
function travel(prev=true){
 let from=prev?back:forward,to=prev?forward:back
 if(!from.length)return
 to.push(snapshot());restore(from.pop());feel(prev?'fold':'unfold')
}
function mode(){return where.type==='channels'&&!query?prefs.mode:prefs.blocks}
function current(){return where.type==='channel'?db.channels[where.id]:null}
function currentTitle(){return current()?.name||where.path?.split('/').pop()||({channels:'Channels',blocks:'Blocks',folders:'Folders',saved:'Saved'})[where.type]}
const logo='<svg width="32" height="32" viewBox="0 0 38 38" fill="currentColor"><path d="M6 4h6v15a7 7 0 0 0 14 0V4h6v15a13 13 0 0 1-26 0zM16 4h6v15a3 3 0 0 1-6 0z"/></svg>'
function header(){
 if(!$('#search')){
  bar.innerHTML='<div class="group">'+button('home',logo+'UserPlace','','','brand')+'<i class="line"></i>'+ib('back','chevron-left','Go back  ⌘[')+ib('next','chevron-right','Go forward  ⌘]')+'</div><label class="search">'+icon('search',17)+'<input autocomplete="off" placeholder="Search library" aria-label="Search library" id="search" spellcheck="false">'+kbd('⌘ K')+ib('clear','x','Clear search')+'</label><div class="group right"></div>'
  $('#search').oninput=e=>{query=e.target.value;selected=context=filter='';panel.hidden=true;zoom=false;render();view.scrollTop=0;paint()}
 }
 if($('#search').value!==query)$('#search').value=query
 $('.search').classList.toggle('filled',!!query)
 $('[data-act=back]').disabled=!back.length;$('[data-act=next]').disabled=!forward.length
 $('#bar .right').innerHTML=ib('sound',prefs.sound?'volume-2':'volume-off',prefs.sound?'Mute interaction sounds':'Turn on interaction sounds')+ib('settings','settings','Settings  ⌘,')+button('add','Add','plus','','primary')
}
const tnames={channels:'Channels',blocks:'Blocks',folders:'Folders',saved:'Saved'}
function title(){
 let tabs=where.type in tnames&&!query,c=current(),folder=where.type==='folder'
 let m=mode(),nav=''
 if(zoom)nav=ib('closeZoom','chevron-left','Back to collection  Esc')+'<span class="focusname">'+esc(info(selected)?.name)+'</span>'
 else if(query)nav='<h1>Search results<sup>'+visible.length+'</sup></h1>'
 else if(tabs)nav='<nav>'+['channels','blocks','folders'].map((type,i)=>button('tab',tnames[type]+'<sup>'+[channels(),entries(),roots()][i].length+'</sup>','',type,type===where.type?'active':'')).join('')+'</nav>'
 else{
  let parts=folder?where.path.split('/'):[]
  nav='<div class="crumb">'+button('tab',folder?'Folders':'Channels','',folder?'folders':'channels')+'<span>/</span>'+(parts.length>1?button('parent',esc(parts.length>2?'…':parts[0]))+'<span>/</span>':'')+(c?glyph(c.icon,26):'')+button('jump',esc(currentTitle())+icon('chevron-down',20),'','','destination')+'</div>'
 }
 let options=zoom?ib('prevItem','chevron-left','Previous')+'<span class="position">'+(visible.indexOf(selected)+1)+' / '+visible.length+'</span>'+ib('nextItem','chevron-right','Next'):
 (folder?button('deep','Subfolders','folder-tree','',where.deep?'soft':'subtle','Include nested files'):'')+
 (c?ib('edit','ellipsis','Channel details',c.id):'')+
 (where.type!=='channels'||query?ib('filter','sliders-horizontal','Filter by type and adjust detail','',filter?'on':''):'')+
 button('sort',esc((c&&!prefs.chanSort?'Channel order':({updated:'Recently updated',alpha:'Name',old:'Oldest first'})[c?prefs.chanSort:prefs.sort]))+icon('chevron-down',15),'','','sortbtn','Sort')+
 '<div class="switcher">'+(where.type==='channels'&&!query?ib('mode','rows-2','Channel rows','rows',m==='rows'?'on':''):'')+ib('mode','layout-grid','Grid','grid',m==='grid'?'on':'')+ib('mode','list','List','list',m==='list'?'on':'')+'</div>'
 heading.innerHTML='<div class="navwrap">'+nav+'</div><div class="tools">'+options+'<i class="line"></i>'+ib('panel','panel-right','Context  I','',!panel.hidden?'on':'')+'</div>'
}
function foot(){
 footer.innerHTML=button('library',(prefs.hide?'My library':'With examples')+icon('chevron-down',13),'layers-2','','libbtn')+'<div class="keys">'+[['← ↑ ↓ →','Navigate','keys'],['Space','Preview','preview'],['I','Context','panel'],['C','Connect','link']].map(([key,l,a])=>button(a,kbd(key)+l)).join('')+ib('keys','keyboard','Keyboard shortcuts  ?')+'</div>'
}
let subfolders={}
function edgeText(e){return [e.note,...(e.history||[]).map(h=>h.note)].join(' ')}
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
   let match=[x.name,x.description,x.body,x.folder,x.kind,connections.get(x.id)].join(' ').toLowerCase()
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
 header();title();foot()
 surface.classList.toggle('zoom',zoom)
 focusView.hidden=!zoom
 if(zoom)showFull();else focusView.innerHTML=''
 if(!panel.hidden)inspect()
 layoutView();remember()
}
function mini(x,full=false){
 if(!x)return ''
 if(!x.kind&&!x.edges)return '<div class="fallback">'+icon('folder',36)+'</div>'
 if(x.edges)return '<div class="innerchan">'+glyph(x.icon)+'<b>'+esc(x.name)+'</b><small>'+count(Object.keys(x.edges).length,'block')+'</small></div>'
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
 return '<article class="row '+(selected===c.id?'sel':'')+'" data-index="'+i+'" data-id="'+c.id+'"><button class="chlabel" data-act="enter" data-id="'+c.id+'">'+glyph(c.icon)+'<strong>'+esc(c.name)+'</strong><small>'+count(ids.length,'block')+'<em>·</em>'+since(c.updated)+'</small></button><div class="strip">'+ids.slice(0,20).map(id=>'<button class="shot" title="'+esc(info(id).name)+'" aria-label="'+esc(info(id).name)+'" data-act="shot" data-id="'+id+'">'+mini(info(id))+'</button>').join('')+(ids.length>20?button('enter','View all','arrow-right',c.id,'shot'):'')+(!ids.length?button('enter','Add a block','plus',c.id,'soft'):'')+'</div>'+ib('slide','chevron-right','More blocks','','slide')+ib('slideL','chevron-left','Earlier blocks','','slide left')+'</article>'
}
function cell(id,i){
 let x=info(id)||subfolders[id],c=isChan(id),folder=!x.kind&&!c
 let ch=c?Object.keys(x.edges).filter(id=>info(id)&&available(info(id))):folder?x.children||entries().filter(t=>t.root===id).map(t=>t.id):null
 let note=current()?.edges[id]?.note||((prefs.labels===2||query)&&db.items[id]?db.channels[chooseContext(id)]?.edges[id]?.note:'')
 let line=ch?count(ch.length,c?'block':'file'):x.kind+(x.size?' · '+humanSize(x.size):'')
 let contents=ch?'<div class="mosaic">'+ch.slice(0,4).map(t=>'<div>'+mini(info(t))+'</div>').join('')+'</div>':mini(x)
 let isList=layout.mode==='list'
 return '<button class="cell '+(selected===id?'sel':'')+'" data-act="cell" data-id="'+esc(id)+'" data-index="'+i+'" aria-label="'+esc(x.name)+'" title="'+esc(x.name)+'"><div class="art">'+contents+'</div><div class="cap">'+(c?glyph(x.icon,19):folder?icon('folder',18):'')+'<span>'+esc(x.name)+'</span></div>'+(isList?'<span class="desc">'+esc(note||x.description||x.folder)+'</span><small>'+line+'</small><small>'+since(x.updated||x.added||Date.now())+'</small>':prefs.labels===2||ch?'<small>'+esc(note||line)+'</small>':'')+'</button>'
}
function layoutView(){
 if(zoom)return
 let width=canvas.clientWidth, m=mode(),cols=m==='grid'?Math.max(1,Math.floor((width+18)/(Math.min(prefs.size,width<600?150:1000)+18))):1
 let size=(width-18*(cols-1))/cols
 let label=where.type==='channels'||where.type==='folders'?2:prefs.labels
 let h=m==='rows'?(innerWidth<=670?Math.max(173,Math.round((width-42)/3)+72):Math.max(174,Math.min(302,Math.round((width*(innerWidth<=800?.72:innerWidth<=1150?.76:.795)-(innerWidth<=800?34:innerWidth<=1150?55:innerWidth>=1900?100:80))/(innerWidth<=800?3:innerWidth<=1150?4:innerWidth>=1900?6:5))+50))):m==='grid'?Math.round(size*.87)+[22,57,79][label]:72
 layout={mode:m,h,cols,size,width}
 canvas.className=m+' detail'+label
 canvas.style.setProperty('--h',h+'px');canvas.style.setProperty('--n',cols)
 canvas.replaceChildren();canvas.style.height=visible.length?Math.ceil(visible.length/cols)*h+'px':'100%'
 if(!visible.length){
  let text=query?'No matches':filter?'No '+filter.toLowerCase()+' blocks':current()?'This channel is empty':where.type==='channels'?'Start a channel':'No files here yet'
  canvas.innerHTML='<div class="empty">'+icon(query?'search':'layers',32)+'<h2>'+esc(text)+'</h2>'+(query?button('clear','Clear search','','','soft'):filter?button('filterKind','Clear filter','','','soft'):button('add','Add to library','plus','','primary'))+'</div>';return
 }
 paint()
}
function paint(){
 if(!visible.length||zoom||!layout.h)return
 const {h,cols,mode}=layout, start=Math.max(0,Math.floor(view.scrollTop/h)-2),end=Math.min(Math.ceil(visible.length/cols),Math.ceil((view.scrollTop+view.clientHeight)/h)+2)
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
let frame,scrollTimer,lastMark=0
view.onscroll=()=>{
 if(!frame)frame=requestAnimationFrame(()=>{
  frame=0;paint()
  let mark=Math.floor((view.scrollTop+10)/Math.max(1,layout.h))
  if(mark!==lastMark){lastMark=mark;feel('tick')}
 })
 clearTimeout(scrollTimer);scrollTimer=setTimeout(remember,220)
}
function bring(){
 let i=visible.indexOf(selected)
 if(i<0||zoom)return
 let y=Math.floor(i/layout.cols)*layout.h
 if(y<view.scrollTop)view.scrollTop=y
 else if(y+layout.h>view.scrollTop+view.clientHeight)view.scrollTop=y+layout.h-view.clientHeight
 paint()
}
function chooseContext(id){
 if(current()?.edges[id])return where.id
 let ps=parents(id)
 if(query)ps.sort((a,b)=>+edgeText(b.edges[id]).toLowerCase().includes(query.toLowerCase())-+edgeText(a.edges[id]).toLowerCase().includes(query.toLowerCase()))
 return ps[0]?.id||''
}
function select(id,scroll=true){
 selected=id;context=chooseContext(id)
 $$('#canvas [data-index]').forEach(n=>n.classList.toggle('sel',n.dataset.id===id))
 if(zoom){title();showFull()}
 if(!panel.hidden)inspect()
 if(scroll)bring()
 remember()
}
function enter(id,withContext=false){
 if(!id)return
 if(isChan(id)){navigate({type:'channel',id});return}
 if(db.roots[id]||subfolders[id]){navigate({type:'folder',id:subfolders[id]?.root||id,path:subfolders[id]?.path||info(id).name,deep:false});return}
 selected=id;context=chooseContext(id);zoom=true
 if(withContext)panel.hidden=false
 render();feel('unfold')
}
function closeZoom(){
 zoom=false;render();bring();feel('fold')
}
function showFull(){
 let x=info(selected);if(!x)return
 focusView.innerHTML='<div class="big">'+mini(x,true)+'</div>'
 hydrate(focusView)
}
function openContext(id,cid){
 if(!id)return toast('Select a block or channel first')
 if(!visible.includes(id)&&cid){navigate({type:'channel',id:cid})}
 selected=id;context=cid||chooseContext(id);panel.hidden=false;title();inspect();layoutView();bring();remember();feel('paper')
}
function togglePanel(){
 if(panel.hidden){
  if(!selected)selected=visible[0]||current()?.id
  openContext(selected,context)
 }else{panel.hidden=true;title();layoutView();bring();remember();feel('fold')}
}
function inspect(){
 let x=info(selected)||subfolders[selected]
 if(!x){panel.hidden=true;return}
 let chan=isChan(selected),folder=!x.kind&&!chan
 const all=parents(selected)
 let c=db.channels[context],edge=c?.edges[selected]
 let why=''
 if(edge)why='<div class="why"><label for="meaning">Why here?</label>'+button('inChannel',glyph(c.icon,17)+esc(c.name)+icon('arrow-up-right',14),'',context,'inlink')+'<textarea id="meaning" rows="4" placeholder="What caught your attention?">'+esc(edge.note)+'</textarea><div class="stamp">Connected '+days(edge.when)+ib('detach','link-2-off','Disconnect from this channel',context)+'</div>'+(edge.history?.length?'<details><summary>Earlier notes · '+edge.history.length+'</summary>'+edge.history.map(v=>'<div class="version"><small>'+days(v.when)+'</small><p>'+esc(v.note)+'</p></div>').join('')+'</details>':'')+'</div>'
 let other=all.filter(p=>p.id!==context)
 let linked=other.map(p=>button('change',glyph(p.icon,22)+'<span><b>'+esc(p.name)+'</b><small>'+esc(p.edges[selected].note||'Add a reason')+'</small></span>'+icon('chevron-right',16),'',p.id,'rel')).join('')
 panel.innerHTML='<div class="ahead">Context'+ib('panel','x','Close context')+'</div><div class="inside">'+(!zoom?'<div class="insPic" data-act="preview">'+mini(x)+'</div>':'')+'<h2>'+esc(x.name)+'</h2><p class="meta">'+(chan?count(Object.keys(x.edges).length,'block')+' · Channel':folder?'Folder':esc(x.kind)+(x.size?' · '+humanSize(x.size):'')+' · '+(x.example?'Example':days(x.added)))+'</p>'+
 (chan?'<p>'+esc(x.description)+'</p>'+button('edit','Edit channel','pencil',x.id,'soft'):folder?button('enter','Browse folder','folder',x.id,'soft'):x.kind==='Note'?button('editNote','Edit note','pencil',x.id,'soft'):x.kind==='Link'?button('visit','Open link','arrow-up-right',x.id,'soft'):'')+
 why+(!folder?'<section class="connections"><h3>'+(edge?'Also in':'Connections')+' <span>'+other.length+'</span></h3>'+linked+button('link','Connect to channel','plus',selected,'wide soft')+'</section>':'')+
 (x.folder||x.kind==='Link'?'<section><h3>Source</h3>'+(x.folder?button('origin',icon('folder',16)+esc(x.folder.replaceAll('/',' / ')),'',x.id,'source'):'<p class="source">'+esc(x.body)+'</p>')+
 (x.example?'<small>Sample library</small>':x.path?'<small>'+esc(x.path)+'</small>':'')+
 (host&&x.path?'<div class="actions">'+button('reveal','Reveal in Finder','folder-open',x.id,'soft')+button('original','Open','external-link',x.id,'soft')+button('copyFile','Copy file','copy',x.id,'soft')+'</div>':!host&&x.root&&!x.example&&!originals.has(x.id)?button('reconnect','Reconnect files','refresh-cw',x.root,'soft'):'')+'</section>':'')+
 (x.kind?button('copy','Copy reference','copy',x.id,'subtle'):'')+'</div>'
 if(!zoom)hydrate(panel)
 if(query&&edge?.history?.some(v=>v.note.toLowerCase().includes(query.toLowerCase()))&&panel.querySelector('details'))panel.querySelector('details').open=true
 const ta=$('#meaning')
 if(ta){
  let initial=edge.note,last=edge.edited||edge.when
  ta.oninput=()=>{
   if(initial&&initial!==ta.value){
    edge.history=[{note:initial,when:last},...(edge.history||[])]
    initial=''
   }
   edge.note=ta.value;edge.edited=c.updated=Date.now();clearTimeout(editTimer);editTimer=setTimeout(save,330)}
  ta.onchange=()=>{save();initial=edge.note;last=edge.edited;if(!zoom&&(mode()==='list'||prefs.labels===2))layoutView()
   let versions=panel.querySelector('details')
   if(edge.history?.length){
    if(!versions){versions=document.createElement('details');panel.querySelector('.why').append(versions)}
    versions.innerHTML='<summary>Earlier notes · '+edge.history.length+'</summary>'+edge.history.map(v=>'<div class="version"><small>'+days(v.when)+'</small><p>'+esc(v.note)+'</p></div>').join('')
   }
  }
 }
}
function connect(id,cid,note){
 let c=db.channels[cid]
 if(!c||!info(id)||id===cid||c.edges[id])return false
 c.edges={[id]:{note,when:Date.now()},...c.edges};c.updated=Date.now()
 return true
}
function pop(content,anchor,cls=''){
 closePop()
 menu.className=cls;menu.innerHTML=content;menu.hidden=false
 const r=anchor?.getBoundingClientRect()||{left:innerWidth/2,right:innerWidth/2+120,bottom:innerHeight*.32,top:innerHeight*.32}
 let width=menu.offsetWidth,h=menu.offsetHeight
 menu.style.left=Math.max(9,Math.min(innerWidth-width-9,r.right-width))+'px'
 menu.style.top=Math.max(8,Math.min(innerHeight-h-9,r.bottom+h>innerHeight-12?r.top-h-7:r.bottom+7))+'px'
 feel('tap')
}
function closePop(){menu.hidden=true;menu.innerHTML=''}
function modal(title,content){
 closePop()
 dlg.innerHTML='<form><div class="dlghead"><h2>'+esc(title)+'</h2>'+ib('cancel','x','Close')+'</div>'+content+'</form>'
 dlg.querySelector('form').onsubmit=e=>e.preventDefault()
 if(!dlg.open)dlg.showModal()
 dlg.querySelector('input:not([type=checkbox]),textarea,button[autofocus]')?.focus()
 feel('unfold')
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
 form(old?'Edit channel':'New channel',field('Name','name',old?.name,'Give it a name',true)+area('Purpose','description',old?.description,'What are you exploring?')+'<div class="swatches">'+palette.map((v,i)=>'<label><input type="radio" name="icon" value="'+i+'" '+(idx===i?'checked':'')+'>'+glyph(i,25)+'</label>').join('')+'</div>'+(attach?area('Why here?','why','','Optional'):''),old?'Save':'Create',v=>{
  let key=id||uid()
  db.channels[key]={...old,id:key,name:v.name.trim(),description:v.description,edges:old?.edges||{},updated:Date.now(),icon:Number(v.icon)}
  if(attach)connect(attach,key,v.why)
  else if(current()&&!old)connect(key,where.id,'')
  save();dlg.close()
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
  if(!id&&current())connect(key,where.id,v.why)
  save()
  if(!id&&!current())navigate({type:'blocks'})
  render();openContext(key)
 })
}
function connectDialog(id,reverse=false){
 if(!id||db.roots[id]||subfolders[id])return toast('Select a block or channel first')
 let candidates=reverse?[...channels(),...entries()]:channels()
 candidates=candidates.filter(t=>t.id!==id&&!(reverse?db.channels[id].edges[t.id]:t.edges[id]))
 modal(reverse?'Connect an existing block':'Connect to channel','<p class="muted">'+esc(info(id).name)+'</p><input id="find" placeholder="Search '+(reverse?'blocks or channels':'channels')+'"><div id="matches"></div>'+(!reverse?button('newLink','New channel','plus',id,'soft'):''))
 function results(){
  let match=candidates.filter(t=>t.name.toLowerCase().includes($('#find').value.toLowerCase())).slice(0,60)
  $('#matches').innerHTML=match.map(t=>button('propose',(t.edges?glyph(t.icon,20):icon(fileIcon(t.kind)))+esc(t.name)+icon('chevron-right',16),'',t.id,'option')).join('')||'<p class="muted">No more matches</p>'
 }
 results();$('#find').oninput=results
 dlg.onclick=e=>{
  let next=e.target.closest('[data-act=propose]')
  if(!next)return
  let cid=reverse?id:next.dataset.id,bid=reverse?next.dataset.id:id
  dlg.onclick=null
  form('Connect to '+db.channels[cid].name,'<p class="muted">'+esc(info(bid).name)+'</p>'+area('Why here?','note','','What matters in this channel? Optional.'),'Connect',v=>{
   connect(bid,cid,v.note);save();dlg.close();feel('link')
   if(reverse&&filter)filter=''
   render();if(visible.includes(bid))openContext(bid,cid);toast('Connected to '+db.channels[cid].name)
  })
 }
}
function settings(){
 modal('Settings','<div class="settings">'+[['sound','Interaction sounds'],['haptic','Trackpad feedback'],['light','Light appearance'],['hide','Hide example library']].filter(([k])=>k!=='haptic'||host).map(([k,l])=>'<label>'+l+'<input type="checkbox" data-pref="'+k+'" '+((k==='light'?prefs.theme==='light':prefs[k])?'checked':'')+'></label>').join('')+'</div><h3>Library</h3><p class="muted">Export includes notes, connections and file locations. Originals stay on your device.</p><div class="actions">'+button('export','Export JSON','download','','soft')+button('restore','Import JSON','upload','','soft')+'</div>'+(current()?button('markdown','Export channel as Markdown','file-text','','soft'):'')+'<hr>'+button('keys','Shortcuts','keyboard','','subtle')+button('guide','Field guide','book-open','','subtle')+(!host&&location.protocol!=='file:'?'<div class="downloads"><a href="UserPlace-Mac.zip" download>Mac app ↗</a><a href="UserPlace-Source.zip" download>Source &amp; guide ↗</a></div>':''))
 dlg.querySelectorAll('[data-pref]').forEach(input=>input.onchange=()=>{
   let k=input.dataset.pref
   if(k==='light')document.documentElement.dataset.theme=prefs.theme=input.checked?'light':'dark'
   else prefs[k]=input.checked
   if(k==='hide'){back=[];forward=[];navigate({type:'channels'},true)}
   feel('switch');save();render()
 })
}
function shortcuts(){
 modal('Keyboard shortcuts','<div class="shortcuts">'+[['Move selection','← ↑ ↓ →'],['Enter folder or preview','Return / ⌘ ↓'],['Up one level','⌘ ↑'],['Preview or return','Space'],['Open context','I'],['Connect selection','C'],['Search library','⌘ K or /'],['Back or forward','⌘ [   ⌘ ]'],['Switch view','1   2   3'],['Adjust grid size','−   +'],['Settings','⌘ ,'],['Close or go back','Esc']].map(([a,b])=>'<p>'+a+kbd(b)+'</p>').join('')+'</div>')
}
function saveMD(){
 let c=current()
 if(!c)return
 download(c.name+'.md','# '+c.name+'\n\n'+c.description+'\n'+Object.entries(c.edges).map(([id,e])=>{let x=info(id);return '\n## '+x.name+'\n\n'+e.note+'\n\n'+(x.path||x.body||x.folder||x.description||'')+'\n'}).join(''),'text/markdown');dlg.close()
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
   if(x.src&&!/^media\/[a-z]+\.(jpg|svg|mp4|wav)$/.test(x.src))throw Error()
   if(obj===data.roots&&(x.edges||x.kind))throw Error()
   if(obj===data.items){
    if(!['Audio','Video','Code','Image','Link','Text','Note','PDF','File'].includes(x.kind)||x.edges||x.root&&!Object.hasOwn(data.roots,x.root))throw Error()
    if(x.kind==='Link'&&(typeof x.body!=='string'||!['https:','http:'].includes(new URL(x.body).protocol)))throw Error()
    if(x.root&&(!safe(x.root)||typeof x.folder!=='string'))throw Error()
    if(x.body!=null&&typeof x.body!=='string')throw Error()
   }
   if(obj===data.channels){
    if(!Number.isInteger(x.icon)||!palette[x.icon]||x.kind||!x.edges||Array.isArray(x.edges)||typeof x.edges!=='object')throw Error()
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
 save();render();bring();feel('step')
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
 if(visible[j]&&j!==i){if(!zoom)view.focus({preventScroll:true});select(visible[j]);feel('step')}
}
function playPreview(){if(zoom)closeZoom();else enter(selected||visible[0])}
async function act(a,id,el){
 if(a!=='cancel'&&menu.contains(el))closePop()
 switch(a){
  case 'back':travel();break
  case 'next':travel(false);break
  case 'home':navigate({type:'channels'});break
  case 'tab':navigate({type:id});break
  case 'parent':up();break
  case 'jump':{
   let folder=where.type==='folder'
   pop((folder?roots():channels()).map(x=>button('enter',(folder?icon('folder'):glyph(x.icon,17))+esc(x.name),'',x.id,x.id===where.id?'on':'')).join('')+(folder&&host&&!db.roots[where.id].example&&where.id!=='files'?'<hr>'+button('refresh','Refresh folder','refresh-cw',where.id):folder&&!host&&!db.roots[where.id].example?'<hr>'+button('reconnect','Reconnect files','refresh-cw',where.id):''),el)
   break
  }
  case 'clear':clearSearch();break
  case 'deep':where={...where,deep:!where.deep};view.scrollTop=0;render();feel('switch');break
  case 'sound':prefs.sound=!prefs.sound;save();header();feel('switch');break
  case 'keys':shortcuts();break
  case 'settings':settings();break
  case 'guide':modal('UserPlace field guide',fieldGuide+'<div class="submit">'+button('settings','Settings','chevron-left','','subtle')+button('cancel','Done','','','primary')+'</div>');break
  case 'library':pop(button('toggleExamples','My library',prefs.hide?'check':'layers', 'hide')+button('toggleExamples','Include examples',!prefs.hide?'check':'layers','show')+'<hr>'+button('settings','Settings','settings'),el);break
  case 'toggleExamples':prefs.hide=id==='hide';back=[];forward=[];navigate({type:'channels'},true);save();break
  case 'mode':changeMode(id);break
  case 'sort':{
   let c=current(), active=c?prefs.chanSort:prefs.sort
   pop([...(c?[['','Channel order']]:[]),['updated','Recently updated'],['alpha','Name'],['old','Oldest first']].map(([key,l])=>button('sortby',l,(active||'')===key?'check':'arrow-down-up',key)).join(''),el);break
  }
  case 'sortby':prefs[current()?'chanSort':'sort']=id;save();render();feel('step');break
  case 'filter':{
   let kinds=['',...new Set(entries().map(x=>x.kind).concat('Channel'))]
   pop('<h4>Grid captions</h4>'+['Hidden','Name','Name and context'].map((l,i)=>button('labels',l,prefs.labels===i?'check':'type',i)).join('')+'<hr><h4>Show</h4>'+kinds.map(k=>button('filterKind',esc(k||'All types'),filter===k?'check':fileIcon(k),k)).join(''),el);break
  }
  case 'labels':prefs.labels=+id;save();render();break
  case 'filterKind':filter=id;view.scrollTop=0;render();break
  case 'slideL':case 'slide':{
   let strip=el.parentElement.querySelector('.strip')
   strip.scrollBy({left:(a==='slide'?1:-1)*strip.clientWidth*.82,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});feel('paper');break
  }
  case 'enter':enter(id);break
  case 'cell':
   if(isChan(id)||!db.items[id])enter(id)
   else if(!panel.hidden&&id!==selected){select(id,false);feel('step')}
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
  case 'change':context=id;inspect();remember();feel('paper');break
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
   let x=info(id),ref=[x.name,x.path||x.body||x.folder,db.channels[context]?.edges[id]?.note].filter(Boolean).join('\n')
   if(host)await native('copy',{text:ref})
   else await navigator.clipboard.writeText(ref)
   toast('Reference copied');feel('tap');break
  }
  case 'detach':{
   let c=info(id),b=selected,edge=c.edges[b]
   modal('Disconnect from '+c.name+'?','<p>This removes the connection and its note. The original and other connections stay intact.</p><div class="submit">'+button('cancel','Cancel','','','soft')+button('removeEdge','Disconnect','','','primary')+'</div>')
   dlg.querySelector('[data-act=removeEdge]').onclick=()=>{
    delete c.edges[b];c.updated=Date.now();context=chooseContext(b);save();dlg.close();render();feel('fold')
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
  case 'cancel':dlg.close();feel('fold');break
  case 'export':download('UserPlace.json',JSON.stringify(db,null,2));dlg.close();break
  case 'markdown':saveMD();break
  case 'restore':if(host){let raw=await native('import');if(raw)restoreJSON(raw)}else $('#restore').click();break
 }
}
document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!e.target.closest('[data-act="add"],[data-act="jump"],[data-act="library"],[data-act="sort"],[data-act="filter"]'))closePop()})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]')
 if(el){
  const a=el.dataset.act
  if(!menu.hidden&&!menu.contains(el)&&['add','jump','library','sort','filter'].includes(a)){closePop();return}
  act(a,el.dataset.id||'',el).catch(err=>{console.warn(err);toast('Couldn’t complete that action. Check file access and try again.')})
 }
})
dlg.onclose=()=>{dlg.onclick=null}
dlg.onpointerdown=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)dlg.close()}}
document.addEventListener('keydown',e=>{
 let cmd=e.metaKey||e.ctrlKey,k=e.key,small=k.toLowerCase(),text=e.target.matches('input,textarea,[contenteditable]')
 if(dlg.open)return
 if(k==='Escape'){
  if(!menu.hidden)closePop()
  else if(text&&e.target.id!=='search')e.target.blur()
  else if(zoom)closeZoom()
  else if(query||text)clearSearch()
  else if(!panel.hidden)togglePanel()
  else if(back.length)travel()
  else select('')
  e.preventDefault();return
 }
 if(cmd&&small==='k'||!text&&k==='/'){e.preventDefault();$('#search').select();$('#search').focus();return}
 if(text){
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
 document.documentElement.dataset.theme=prefs.theme
 if(host)document.body.classList.add('mac')
 let s=prefs.resume
 try{s=JSON.parse(localStorage.getItem('up.resume'))||s}catch{}
 if(s?.where&&(!s.where.id||info(s.where.id)))restore(s)
 else render()
 new ResizeObserver(()=>{layoutView();bring()}).observe(view)
 window.onresize=closePop
 window.addEventListener('pagehide',remember)
}
start()
