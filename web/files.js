const host=window.webkit?.messageHandlers?.userplace
const native=(cmd,body={})=>host.postMessage({cmd,...body})
const originals=new Map(),sessionURLs=new Map(),mediaCache=new Map()
let database,writing,dirty,activeScan=false,scancount=0
function storage(mode,key,value){
 return new Promise((ok,no)=>{
  if(!database){no(Error('Storage unavailable'));return}
  let tx=database.transaction('library',mode==='get'?'readonly':'readwrite')
  let store=tx.objectStore('library'),req=mode==='get'?store.get(key):store.put(value,key)
  tx.oncomplete=()=>ok(req.result)
  tx.onabort=()=>no(tx.error)
 })
}
async function load(){
 try{
  if(host){let data=await native('read');return data?JSON.parse(data):null}
  database=await new Promise((ok,no)=>{
    let req=indexedDB.open('UserPlace-v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('library')
    req.onerror=()=>no(req.error)
    req.onsuccess=()=>ok(req.result)
  })
  return await storage('get','state')
 }catch(err){console.warn(err); setTimeout(()=>toast('Local storage unavailable. Export your connections before closing.',9000),400);return null}
}
function save(){
 dirty=true
 if(writing)return
 async function write(){
  try{
   while(dirty){
    dirty=false
    const state={db,prefs}
    if(host)await native('write',{json:JSON.stringify(state)})
    else await storage('put','state',state)
   }
  }catch{toast('Couldn’t save. Export a copy in Settings.',6000)}
  writing=null
 }
 writing=write()
}
function extension(name){return name.split('.').pop().toLowerCase()}
function fileKind(name){
 const ext=extension(name)
 for(const [kind,list] of Object.entries({
  Image:'jpg jpeg png heic avif webp tiff tif bmp gif svg ico heif',
  Video:'mov mp4 webm m4v mkv avi mpg', Audio:'wav mp3 m4a ogg opus aac flac aiff',
  Code:'swift js c h ts css mts jsx tsx py htm html json sass less go m mm java xml sh sql rs rb php yaml yml cc cpp r kt lua toml',Text:'md txt tex csv log srt',PDF:'pdf'
 }))if(list.split(' ').includes(ext))return kind
 return 'File'
}
function humanSize(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB'}
function fileIcon(kind){return ({Image:'image',Video:'film',Audio:'music',Link:'globe',Code:'file-code',Text:'file-text',Note:'sticky-note',PDF:'file-text'})[kind]||'file'}
function mount(folder,files,oldRoot){
 let root=oldRoot||uid(), first=files[0],name=folder?(first.webkitRelativePath||first.upPath).split('/')[0]:'Selected files'
 if(!oldRoot&&!folder)root='files'
 let old=new Map()
 if(db.roots[root])for(let x of Object.values(db.items))if(x.root===root)old.set(x.folder+'/'+x.name,x)
 db.roots[root]={id:root,name,local:true}
 let list=[]
 for(const file of files){
  let path=file.webkitRelativePath||file.upPath||name+'/'+file.name
  if(path.split('/').some(s=>s.startsWith('.')))continue
  let folder=path.slice(0,path.lastIndexOf('/')),item=old.get(path)
  if(item && !oldRoot&&(item.size!==file.size||item.modified!==file.lastModified))item=null
  const id=item?.id||uid()
  db.items[id]={id,name:file.name,kind:fileKind(file.name),root,folder,size:file.size,added:item?.added||Date.now(),modified:file.lastModified}
  const block=db.items[id]
  block.added=item?.added||block.added
  block.capture=item?.capture||capture(block,webMethod||'File picker')
  for(const k of ['credit','source','alias'])if(item?.[k])block[k]=item[k]
  originals.set(id,file);list.push(id)
 }
 return {root,list}
}
let reselect=null,webMethod=""
async function choose(folder,root){
 closePop()
 if(host){
  try{await native(root?'rescan':'choose',{folder,root:root||''})}catch(e){toast(String(e))}
 }else{ webMethod=folder?'Folder picker':'File picker';reselect=root;$(folder?'#folders':'#files').click() }
}
async function dropped(items,files){
 webMethod='Drag and drop'
 let out=[]
 async function visit(entry,path){
  if(!entry||entry.name.startsWith('.'))return
  if(entry.isFile){let file=await new Promise((ok,no)=>entry.file(ok,no));file.upPath=path+entry.name;out.push(file)}
  else{
   let reader=entry.createReader()
   for(;;){let entries=await new Promise((ok,no)=>reader.readEntries(ok,no));if(!entries.length)break
    for(let child of entries)await visit(child,path+entry.name+'/')}
  }
 }
 if(!items[0])return webFiles(files,false)
 for(let entry of items)await visit(entry,'')
 webFiles(out,out.some(x=>x.upPath.includes('/')))
}
async function webFiles(files,folder){
 if(!files.length)return
 let keep=reselect; reselect=null
 if(keep&&folder&&db.roots[keep].name!==(files[0].webkitRelativePath||files[0].upPath).split('/')[0])return toast('Choose the original folder to reconnect it.')
 toast('Reading '+files.length.toLocaleString()+' files…',12000,true)
 await new Promise(res=>setTimeout(res,40))
 const groups=new Map()
 for(let f of files){let p=f.webkitRelativePath||f.upPath||'';let k=p.includes('/')?p.split('/')[0]:'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
 let first,ids=[]
 for(let [k,g] of groups){let a=mount(!!k,g,keep);first=first||a.root;ids.push(...a.list)}
 if(!ids.length)return toast('No visible files in this folder')
 finishFiles(first,ids,!!keep)
}
function finishFiles(root,ids,refresh){
 let channel=where.type==='channel'&&!refresh?where.id:null
 if(channel){
  const c=db.channels[channel], additions={},when=Date.now()
  for(const id of ids)if(!c.edges[id])additions[id]=connection(c,id,'',when,'Added to channel')
  c.edges={...additions,...c.edges};c.updated=when
  filter='';query='';where={...where,shared:''}
 }
 save()
 if(!refresh)feedback('connect')
 if(refresh){render();toast('Folder refreshed');return}
 if(channel){render();openContext(ids[0],channel);toast('Connected '+count(ids.length,'block'));return}
 if(where.type==='folder'&&where.id===root)render()
 else navigate({type:'folder',id:root,path:db.roots[root].name,deep:true})
 if(ids.length===1)openContext(ids[0])
 toast(count(ids.length,'file')+' added')
}
let inScan=[]
window.receiveFiles=(root,batch,done,refresh)=>{
 if(!activeScan){
  activeScan=true;inScan=[];scancount=0
  db.roots[root.id]=root
  if(refresh)for(const x of Object.values(db.items))if(x.root===root.id)x.missing=true
 }
 for(let x of batch){
  const prior=db.items[x.id]
  x.kind=fileKind(x.name);x.added=prior?.added||Date.now()
  x.capture=prior?.capture||(prior?{original:prior.path,firstName:prior.name}:capture(x,root.method||'Added from Mac'))
  for(const k of ['credit','source','alias'])if(prior?.[k])x[k]=prior[k]
  db.items[x.id]=x
  inScan.push(x.id)
 }
 scancount+=batch.length
 if(!done){
  toast('Indexing '+root.name+' · '+scancount.toLocaleString(),20000,true)
  if(scancount<=256||scancount===1024||scancount%16384===0){
   if(where.type==='folder'&&where.id===root.id)render()
   else if(!refresh&&where.type!=='channel'&&scancount<=256)navigate({type:'folder',id:root.id,path:root.name,deep:true})
  }
 }else{
  activeScan=false
  if(!batch.length&&!inScan.length){save();render();toast('No visible files found');return}
  finishFiles(root.id,inScan,refresh)
 }
}
function keepURL(key,blob){
 const url=URL.createObjectURL(blob)
 sessionURLs.set(key,url)
 if(sessionURLs.size>240){const k=sessionURLs.keys().next().value;URL.revokeObjectURL(sessionURLs.get(k));sessionURLs.delete(k)}
 return url
}
const jobQueue=[];let running=0
function pump(){
 while(jobQueue.length&&running<4){
  const job=jobQueue.shift()
  if(!job.el.isConnected)continue
  running++;job.run().catch(()=>{}).finally(()=>{running--;pump()})
 }
}
function cached(key,value){
 mediaCache.set(key,value)
 if(mediaCache.size>95)mediaCache.delete(mediaCache.keys().next().value)
 return value
}
async function resource(x,full){
 let key=x.id+'-'+(x.modified||0)+'-'+full
 if(x.example&&x.src)return x.src
 if(x.body!=null)return x.body
 if(x.cloud||x.missing)throw Error('offline')
 if(mediaCache.has(key))return mediaCache.get(key)
 if(sessionURLs.has(key))return sessionURLs.get(key)
 let text=['Code','Text'].includes(x.kind)
 if(host){
   const v=await native('preview',{id:x.id,full,text})
   if(!v)throw Error('unavailable')
   if(!full&&v.length<500000)cached(key,v)
   return v
 }
 const f=originals.get(x.id)
 if(!f)throw Error('reconnect')
 if(text)return f.slice(0,full?160000:600).text()
 if(!full&&x.kind==='Image'&&window.createImageBitmap&&extension(x.name)!=='svg'){
  try{
   const bm=await createImageBitmap(f,{resizeWidth:420,resizeQuality:'medium'})
   if(bm.height>2600){bm.close();throw Error()}
   let c=document.createElement('canvas');c.width=bm.width;c.height=bm.height
   c.getContext('2d').drawImage(bm,0,0);bm.close()
   const b=await new Promise(r=>c.toBlob(r,'image/webp',.83))
   if(b)return keepURL(key,b)
  }catch{}
 }
 return keepURL(key,f)
}
function hydrate(parent){
 for(const el of parent.querySelectorAll('[data-load]')){
  let x=db.items[el.dataset.load];delete el.dataset.load
  let full=el.classList.contains('large')
  let job={el,run:async()=>{
   try{
    let src=await resource(x,full)
    if(!el.isConnected)return
    if(x.kind==='Text'||x.kind==='Code')el.innerHTML='<pre>'+esc(src)+'</pre>'
    else{
     let tag=x.kind==='Video'&&(!host||full)?'video':x.kind==='Audio'?'audio':'img'
     let media=document.createElement(tag);media.onloadedmetadata=media.onload=()=>{el.classList.remove('waiting');if(full)positionMark()}
     media.onerror=()=>{el.classList.remove('waiting');el.innerHTML=fallback(x,full)}
     if(tag!=='img'){media.controls=full;media.preload='metadata';media.playsInline=true;media.muted=!full}
     media.src=src;el.replaceChildren(media)
    }
   }catch{
    if(el.isConnected)el.innerHTML=fallback(x,full)
   }finally{el.classList.remove('waiting')}
  }}
  full?jobQueue.unshift(job):jobQueue.push(job)
 }
 pump()
}
function fallback(x,full){
 const local=!host&&!x.example&&!originals.has(x.id)&&!x.body
 return '<div class="fallback">'+icon(x.cloud?'cloud-download':x.missing?'cloud-off':fileIcon(x.kind),34)+'<span>'+esc(full?(host&&x.size>33554432&&['Audio','Video'].includes(x.kind)&&!x.cloud?'Open large media in its default app':x.cloud?'Available in iCloud':x.missing?'Original unavailable':local?'Choose the original again to preview it':'Preview unavailable'):x.name)+'</span>'+(full?(host?button(x.cloud?'fetch':'original',x.cloud?'Download from iCloud':'Open original','',x.id,'soft'):local?button('reconnect','Reconnect files','',x.root,'soft'):''):'')+'</div>'
}
function download(name,content,type='application/json'){
 if(host)return native('export',{name,content}).catch(()=>toast('Couldn’t export'))
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
