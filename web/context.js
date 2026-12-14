'use strict'
const purposes=['purpose','observation','intention','proposal']
const tones=['images','titles','reasons','origins']
const who=()=>prefs.signature?.trim()||'You'
const atDate=t=>t?new Date(t).toLocaleString('en',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):''
const originName=x=>x.credit||x.source||(x.kind==='Link'?new URL(x.body).hostname:x.folder||x.kind)
const purposeName=c=>purposes.includes(c.purpose)?c.purpose:'purpose'
const chosenName=(x,e)=>e?.label||x.alias||x.caption||x.name
function capture(x,method){
 return {method,by:who(),original:x.path||x.folder||'',firstName:x.name,channel:current()?.name||''}
}
function connection(c,id,note,when=Date.now(),method='Connected'){
 const src=current()
 return {note,when,method,by:who(),from:src&&src.id!==c.id&&src.edges[id]?src.name:'',purpose:c.description||'',title:c.name}
}
function detailControl(){
 const level=prefs.labels
 return '<div class="detailControl">'+button('level','−','',Math.max(0,level-1),'','Less context')+button('level',tones[level],'',(level+1)%4,'','Cycle through images, titles, reasons and origins')+button('level','+','',Math.min(3,level+1),'','More context')+'</div>'
}
function related(c){
 const ps=parents(c.id)
 const others=channels().filter(y=>y!==c)
 const overlaps=others.map(y=>{
  const small=Object.keys(y.edges)
  return [y,small.reduce((n,id)=>n+Number(!!c.edges[id]),0)]
 }).filter(([,n])=>n).sort((a,b)=>b[1]-a[1])
 let html=ps.map(p=>button('inParent','<span>'+esc(p.name)+'</span><small>parent ↗</small>','',p.id,'overlap')).join('')
 html+=overlaps.map(([p,n])=>button('shared','<span>'+esc(p.name)+'</span><small>'+(where.shared===p.id?'show all ×':n+' shared')+'</small>','',p.id,'overlap'+(where.shared===p.id?' active':''),'See blocks shared with '+p.name)).join('')
 return '<div class="related">'+(html||'<p>No shared files yet</p>')+'</div>'+button('link','Connect channel ↗','',c.id,'bare')
}
function purposeColumn(c){
 const last=prefs.places?.[c.id]
 const entry=last&&c.edges[last]&&db.items[last]
 const action=button('edit',esc(c.description||'Add a purpose…'),'',c.id,'purposeText','Read or edit this channel’s purpose')
 return action+'<div class="smallActions">'+(entry&&available(entry)?button('resume','Resume · '+esc(chosenName(entry,c.edges[last])),'',last,'resume'):'')+button('edit','Edit','',c.id,'bare')+'</div>'
}
function recordPlace(){
 if(!zoom||!current()||query||!db.items[selected])return
 prefs.places||={}
 prefs.places[where.id]=selected
 try{localStorage.setItem('up.places',JSON.stringify(prefs.places))}catch{}
}
function purposeField(c){
 return '<label>What starts this channel?<select name="purpose">'+purposes.map(p=>'<option '+(p===purposeName(c||{})?'selected':'')+'>'+p+'</option>').join('')+'</select></label>'+area('In your words','description',c?.description,'A detail, a question or something to try…')+
 (c?.suggestion&&c.description!==c.suggestion?'<div class="proposal"><small>Suggested purpose</small><p>'+esc(c.suggestion)+'</p>'+button('adoptPurpose','Use this draft','',c.id,'soft')+'</div>':'')+
 (c?.arena?'<details><summary>Original on Are.na</summary><p>'+esc(c.originalDescription)+'</p>'+button('arenaSource','View channel ↗','',c.id,'soft')+'</details>':'')+
 (c?.revisions?.length?'<details><summary>Earlier purposes · '+c.revisions.length+'</summary>'+c.revisions.map(r=>'<div class="version">'+esc(r.kind)+' · '+atDate(r.until)+'<p>'+esc(r.text)+'</p></div>').join('')+'</details>':'')
}
function sourceEditor(x){
 form('Source and credit',field('Your title','alias',x.alias,'Keep '+x.name)+field('Source or page URL','source',x.source,'A page, book or conversation')+field('Creator or credit','credit',x.credit,'Who made it?')+'<p class="muted">These details follow this file everywhere. Its name in Finder stays the same.</p>','Save',v=>{
  for(let k of ['alias','source','credit'])x[k]=v[k].trim()
  save();dlg.close();inspect();layoutView();feedback('connect')
 })
}
function originPanel(x,edge){
 const lines=[]
 const put=(label,value)=>{if(value)lines.push('<div class="fact"><small>'+label+'</small><div>'+esc(value)+'</div></div>')}
 put('posted by',x.uploader)
 put('posted',atDate(x.posted))
 put('description',x.description)
 if(!x.arena)put('original',x.path||[x.folder,x.name].filter(Boolean).join(' / '))
 else put('original title',x.originalTitle)
 if(x.capture?.original&&x.capture.original!==(x.path||x.folder))put('first location',x.capture.original)
 if(x.capture?.firstName!==x.name)put('first name',x.capture?.firstName)
 put('source',x.source||(x.kind==='Link'?x.body:''))
 put('credit',x.credit)
 put('kept',atDate(x.added))
 put('how',x.capture?.method||(x.example?'Example library':''))
 put('saved by',x.capture?.by)
 put('first channel',x.capture?.channel)
 if(edge){
  if(edge.when!==x.added)put('connected',atDate(edge.when))
  if(edge.by!==x.capture?.by)put('connected by',edge.by)
  if(!x.arena||edge.method!=='Are.na connection')put('via',edge.method)
  if(edge.title&&edge.title!==db.channels[context]?.name)put('channel at the time',edge.title)
  put('from channel',edge.from)
  put('purpose at the time',edge.purpose)
 }
 return '<div class="origin">'+lines.join('')+'</div>'+(x.arena?button('arenaSource','View on Are.na ↗','',x.id,'soft'):'')+button('sourceEdit','Edit source and credit','',x.id,'soft')+(/^https?:\/\//i.test(x.source||'')?button('sourceOpen','Open source ↗','',x.id,'soft'):'')
}
function edgeEditor(x,c,e){
 form('In '+c.name,field('Title in this channel','label',e.label,x.alias||x.name)+area('Why here?','why',e.note,'Which detail matters?')+'<p class="muted">Only this connection will change.</p>','Save',v=>{
  if(e.note&&e.note!==v.why)e.history=[{note:e.note,draft:e.draft,when:e.edited||e.when},...(e.history||[])]
  delete e.draft;e.label=v.label.trim();e.note=v.why;e.edited=c.updated=Date.now()
  save();dlg.close();inspect();layoutView();feedback('connect')
 })
}
function memoryText(x,e){
 return [chosenName(x,e),e?.draft?'Draft · '+e.note:e?.note,x.credit,x.source,x.arena,x.path||x.body||x.folder,
  x.capture?.method,x.capture?.by,atDate(x.added),e?.when?'Connected '+atDate(e.when):'',e?.by,e?.from,e?.purpose,
  e?.point?'Detail at '+Math.round(e.point.x*100)+'% across, '+Math.round(e.point.y*100)+'% down':''].filter(Boolean).join('\n')
}
// A mark is relative to the visible image content, regardless of panel width.
let marking=false,markObserver
function positionMark(){
 const img=focusView.querySelector('.big img'),mark=focusView.querySelector('.marker')
 if(!img||!mark||!img.naturalWidth)return
 const p=db.channels[context]?.edges[selected]?.point
 if(!p)return
 const r=photoBounds(img),b=mark.parentNode.getBoundingClientRect()
 mark.style.left=r.x-b.left+p.x*r.w+'px'
 mark.style.top=r.y-b.top+p.y*r.h+'px'
 mark.hidden=false
}
function photoBounds(img){
 const r=img.getBoundingClientRect(),scale=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight)
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale
 return {x:r.x+(r.width-w)/2,y:r.y+(r.height-h)/2,w,h}
}
function showMark(){
 marking=false
 markObserver?.disconnect()
 const big=focusView.querySelector('.big')
 if(!big)return
 big.classList.remove('aim')
 big.querySelector('.marker')?.remove()
 if(!zoom||panel.hidden||!db.channels[context]?.edges[selected]?.point)return
 big.insertAdjacentHTML('beforeend','<i class="marker" hidden></i>')
 const image=big.querySelector('img')
 if(image&&!image.complete)image.addEventListener('load',positionMark,{once:true})
 markObserver=new ResizeObserver(positionMark)
 markObserver.observe(big)
 if(big.querySelector('img'))markObserver.observe(big.querySelector('img'))
 positionMark()
}
function placeMark(e){
 if(!marking)return
 const img=e.target.closest('.big img')
 if(!img?.naturalWidth)return
 const r=photoBounds(img),x=(e.clientX-r.x)/r.w,y=(e.clientY-r.y)/r.h
 if(x<0||x>1||y<0||y>1)return
 const c=db.channels[context]
 c.edges[selected].point={x,y};c.updated=Date.now()
 save();feedback('connect');inspect()
}
