'use strict'
// The path, file stage and footer occupy the same slots in each view.
Object.assign(icons,{
 study:'<g stroke="none"><path fill="#cbcf96" d="M1 4h5a10 10 0 0 1 10 10v6h-5A10 10 0 0 1 1 10z"/><path fill="#e69c74" d="M23 4h-5A10 10 0 0 0 8 14v6h5a10 10 0 0 0 10-10z"/><path fill="#5d5036" d="M12 6a10 10 0 0 0-4 8v5.55q4 .9 8 0V14a10 10 0 0 0-4-8z"/></g>',
 cross:'<circle cx="12" cy="12" r="7.5"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 swap:'<path d="M2 7h20l-5-5m5 15H2l5 5"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a7 6 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6"/>',
 folio:'<path d="M2 19V5h7l2 2h10v3M2 19h17l3-9H5z" stroke-linejoin="miter"/>',
 contact:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" stroke-linejoin="miter"/>',
 plate:'<path d="M3 3h18v18H3z" stroke-linejoin="miter"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
 index:'<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
 pair:'<circle cx="8" cy="12" r="6.5"/><circle cx="16" cy="12" r="6.5"/>'
})
const foot=document.querySelector("#rail")
const pad=n=>String(n).padStart(2,'0')
const inFolder=()=>where.type==='folder'
const section=()=>inFolder()?'folders':current()?'channels':where.type
const scoped=()=>inFolder()||!!current()
const placeKey=w=>[w.type,w.id,w.path].join('/')
let allResults=false,priorSearch,folderVisit
const locations=new Map()
function keepLocation(){
 if(!inFolder()||query)return
 folderVisit={...snapshot(),panel:false,zoom:false}
 locations.set(placeKey(where),folderVisit)
 prefs.lastFolder=folderVisit
 try{localStorage.setItem('up.lastFolder',JSON.stringify(folderVisit))}catch{}
}
function visitFolder(w){
 const last=locations.get(placeKey(w))
 if(last){
  closePop();priorSearch=null;keepLocation();back.push(snapshot());forward=[]
  restore({...last,panel:false,zoom:false})
 }else navigate(w)
}
function switchLibrary(id){
 if(id==='folders'&&section()!=='folders'){
  const last=folderVisit||prefs.lastFolder
  if(last&&db.roots[last.where.id]&&available(db.roots[last.where.id]))return visitFolder(last.where)
 }
 navigate({type:id})
}
function studyButton(){
 return button('study','<span>Studies</span>','study','','launch','Open studies · S')
}
function header(){
 if(!$('#search')){
  bar.innerHTML='<nav id="path" aria-label="Path"></nav><div class="right">'+studyButton()+ib('search','search','Search  ⌘K')+'<label class="search"><input autocomplete="off" aria-label="Search" id="search" spellcheck="false">'+ib('clear','x','Clear search')+'</label>'+button('add','<span>Add</span>','plus','','add','Add files, folders or a channel')+ib('more','ellipsis','More options')+'</div>'
  $('#search').oninput=e=>{
   if(!priorSearch)priorSearch=snapshot()
   query=e.target.value;selected=context=filter='';panel.hidden=true;view.scrollTop=0;render()
  }
  $('#search').onblur=()=>{if(!query)setTimeout(()=>{if(document.activeElement!==$('#search'))bar.classList.remove('searching')},150)}
 }
 const input=$('#search')
 input.placeholder=scoped()&&!allResults?'Search '+currentTitle():'Search library'
 if(input.value!==query)input.value=query
 bar.classList.toggle('searching',!!query||document.activeElement===input)
 const f=inFolder(),c=current()
 const parts=[]
 if(f||c){
  const root=f?'folders':'channels'
  parts.push(button('home',f?'Folders':'Channels',f?'folio':'pair',root,'brand'))
  if(f){
   const path=where.path.split('/')
   path.slice(0,-1).forEach((p,i)=>parts.push(button('ancestor',esc(p),'',path.slice(0,i+1).join('/'))))
  }else for(const id of where.trail||[])if(db.channels[id])parts.push(button('ancestor',esc(info(id).name),'',id))
  parts.push(button('jump',esc(currentTitle())+icon('chevron-down',16),'','','current',f?'Switch folder':'Switch channel'))
 }else parts.push(button('library',esc(currentTitle())+icon('chevron-down',16),section()==='folders'?'folio':section()==='channels'?'pair':'contact','','current','Browse library'))
 $('#path').innerHTML=parts.join('<i>/</i>')+'<small>'+visible.length.toLocaleString()+'</small>'
 $('#path').scrollLeft=$('#path').scrollWidth
 document.title=parts.map(p=>{const el=document.createElement('span');el.innerHTML=p;return el.textContent}).join(' / ')
 if(host)native('title',{title:document.title,light:prefs.theme==='light'}).catch(()=>{})
}
function channelStatement(c){
 if(c.suggestion && c.description===c.originalDescription && (!c.description||/^a living .*archive/i.test(c.description)))
  return '<span class="proposed">draft</span>'+esc(c.suggestion)
 return esc(c.description||'Add a purpose…')
}
function title(){
 const c=current(),m=mode(),tabs={folders:'Folders',channels:'Channels',blocks:'All files'}
 let lead=''
 if(query&&scoped()){
  lead=button('scope',esc(currentTitle()),'','local',allResults?'':'active')+button('scope','Entire library','','all',allResults?'active':'')
 }else if(c&&!query){
  lead='<div class="intent">'+button('edit',channelStatement(c),'',c.id,'statement',purposeName(c)+' · Edit')+button('related','Connections '+icon('chevron-down',14),'','','relations')+'</div>'
 }
 if(where.shared&&c&&!query&&info(where.shared))lead+=button('shared','Shared with '+esc(info(where.shared).name)+' ×','',where.shared,'active')
 if(filter)lead+=button('filterKind',esc(filter)+' ×','','','active')
 heading.className=lead?'hasLead':''
 heading.innerHTML=lead+(m==='list'?'<div class="tableHead"><span></span><span>title</span><span>context</span><span>source</span><span>kept</span></div>':'')
 const modes=[['grid','contact','Grid'],where.type==='channels'&&!query?['rows','rows-2','Channel rows']:['focus','plate','Focus'],['list','index','Table']]
 let end=m==='grid'?'<div class="sizing">'+ib('resizeDown','minus','Smaller thumbnails')+'<input id="size" aria-label="Thumbnail size" type="range" min="100" max="450" value="'+prefs.size+'">'+ib('resizeUp','plus','Larger thumbnails')+'</div>':''
 const last=c&&prefs.places?.[c.id]
 if(!end&&last&&visible.includes(last))end=button('resume','Resume','',last)
 foot.innerHTML='<nav aria-label="Library">'+Object.entries(tabs).map(([id,label])=>button('tab',label,'',id,section()===id?'active':'')).join('')+'</nav><div class="layouts">'+modes.map(([id,ic,hint])=>ib('mode',ic,hint,id,m===id?'active':'')).join('')+'</div>'+end
 foot.hidden=zoom
 if($('#size'))$('#size').oninput=e=>setSize(+e.target.value)
}
icons.minus='<path d="M5 12h14"/>'
function setSize(value){
 prefs.size=Math.max(100,Math.min(450,value))
 if($('#size'))$('#size').value=prefs.size
 feedback('size');layoutView();bring();save()
}
function placeMenu(el){
 const folder=inFolder()
 const totals=new Map()
 if(folder)for(const x of entries())totals.set(x.root,(totals.get(x.root)||0)+1)
 const rows=(folder?roots():channels()).map(x=>button(folder?'switchFolder':'enter','<span>'+esc(x.name)+'</span><small>'+(folder?totals.get(x.id)||0:Object.keys(x.edges).length)+'</small>',folder?'folio':'pair',x.id,x.id===where.id?'on':'')).join('')
 const extra=folder?button('deep',where.deep?'Hide nested files':'Include subfolders',where.deep?'check':'folder-tree')+button('folder','Add folder…','plus'):button('new','New channel','plus')
 pop(rows+'<hr>'+extra,el,'places')
}
function viewerButtons(){
 const x=info(selected),idx=visible.indexOf(selected)
 const prev=visible.slice(0,idx).some(id=>db.items[id]),next=visible.slice(idx+1).some(id=>db.items[id])
 const arrow=(a,s,enabled)=>ib(a,'chevron-'+s,a==='prevItem'?'Previous':'Next').replace('<button','<button '+(enabled?'':'disabled'))
 return '<div class="viewerButtons">'+button('closeZoom','<span>'+esc(currentTitle())+'</span>','corner-up-left','','return','Return to '+esc(currentTitle()))+'<div class="filename">'+esc(chosenName(x,db.channels[context]?.edges[x.id]))+'</div><div>'+studyButton()+button('link','<span>Connect</span>','pair',x.id,'','Connect')+button('panel','<span>Context</span>','panel-right','',panel.hidden?'':'active','Context')+'</div></div><div class="transport">'+arrow('prevItem','left',prev)+'<span>'+pad(idx+1)+' / '+pad(visible.length)+'</span>'+arrow('nextItem','right',next)+'</div>'
}
function updateViewer(){
 if(!zoom)return
 focusView.querySelector('.viewerButtons')?.remove()
 focusView.querySelector('.transport')?.remove()
 focusView.querySelector('.lightbox')?.insertAdjacentHTML('beforeend',viewerButtons())
}

// A small contact strip stays within the current connection and folder scope.
function neighbours(channel,id){
 if(!channel||!zoom)return ''
 const ids=Object.keys(channel.edges).filter(key=>db.items[key]?.kind==='Image'&&available(info(key))&&key!==id&&visible.includes(key))
 if(!ids.length)return ''
 const keys=Object.keys(channel.edges),pos=keys.indexOf(id)
 const pivot=keys.slice(pos+1).find(key=>ids.includes(key))
 const start=pivot?ids.indexOf(pivot):0
 const order=ids.slice(start).concat(ids.slice(0,start)).slice(0,4)
 return '<div class="beside"><small>Kept with</small><div>'+order.map(key=>button('beside',mini(info(key)),'',key,'',chosenName(info(key),channel.edges[key]))).join('')+'</div></div>'
}
