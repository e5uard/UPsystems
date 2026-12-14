'use strict'
// Distinct, short transients. Only physical movement or a completed action makes a sound.
let audio, lastDetent=0
function unlockSound(){
 if(!prefs.sound)return
 try{
  audio||=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{}
}
function feedback(key){
 const now=performance.now()
 if(key==='scroll'||key==='size'){
  if(now-lastDetent<115)return
  lastDetent=now
 }
 if(host&&prefs.haptic)native('feel',{key}).catch(()=>{})
 if(!prefs.sound)return
 unlockSound()
 if(!audio||audio.state!=='running'&&audio.state!=='suspended')return
 if(key==='step'){previewTick();return}
 // Frequency, gain, decay, impact noise, second contact delay
 const [freq,gain,duration,noise,delay]={
  scroll:[730,.014,.012,.88,0],select:[425,.026,.021,.63,0],
  open:[248,.045,.043,.6,.014],close:[181,.044,.04,.48,0],
  panel:[290,.031,.047,.89,0],connect:[420,.043,.029,.56,.026],
  size:[545,.019,.016,.65,0],switch:[387,.027,.02,.78,.009]
 }[key]
 const rate=audio.sampleRate,b=audio.createBuffer(1,Math.ceil(rate*(duration+delay+.01)),rate),d=b.getChannelData(0)
 function strike(offset,weight){
  let filtered=0
  for(let i=0;i<duration*rate;i++){
   const t=i/rate,phase=t*freq*2*Math.PI
   filtered=.58*filtered+.42*(2*Math.random()-1)
   const impulse=filtered*noise*2+(1-noise)*(Math.sin(phase)+.35*Math.sin(phase*2.7))
   d[i+offset]+=impulse*weight*gain*Math.exp(-6*t/duration)*Math.min(1,t*4000)
  }
 }
 strike(0,delay ? .64 : 1)
 if(delay)strike(Math.floor(rate*delay),1)
 const source=audio.createBufferSource()
 source.buffer=b;source.connect(audio.destination);source.start()
}
function mountDivider(){
 const bar=document.createElement('div')
 bar.id='divider'
 bar.tabIndex=0
 bar.setAttribute('role','separator')
 bar.setAttribute('aria-label','Resize context panel')
 bar.title='Drag to resize · Double-click to reset'
 panel.prepend(bar)
 let drag
 const vertical=()=>innerWidth>720
 function size(){
  const v=vertical(),high=v?Math.floor(innerWidth*.58):Math.floor(innerHeight*.76)
  const low=Math.min(high,v?248:180)
  const value=v?prefs.sideWidth||Math.max(292,Math.min(400,innerWidth*.225)):prefs.sideHeight||innerHeight*.51
  const w=Math.min(high,Math.max(low,Math.round(value)))
  document.documentElement.style.setProperty(v?'--side':'--sheet',w+'px')
  const note=panel.querySelector('#meaning')
  if(note){note.style.height='auto';note.style.height=note.scrollHeight+2+'px'}
  bar.setAttribute('aria-orientation',v?'vertical':'horizontal')
  for(const [k,n] of Object.entries({min:low,max:high,now:w}))bar.setAttribute('aria-value'+k,n)
  return w
 }
 function set(w){
  const key=vertical()?'sideWidth':'sideHeight'
  prefs[key]=Math.max(1,w)
  prefs[key]=size()
 }
 const pos=e=>vertical()?e.clientX:e.clientY
 bar.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault()
  const w=size()
  drag={start:pos(e),w,last:w}
  bar.setPointerCapture(e.pointerId)
  bar.classList.add('engaged')
  feedback('size')
 }
 bar.onpointermove=e=>{
  if(!drag)return
  set(drag.w+drag.start-pos(e))
  const width=+bar.getAttribute('aria-valuenow')
  if(Math.abs(width-drag.last)>=48){feedback('size');drag.last=width}
 }
 const done=()=>{if(!drag)return;drag=null;bar.classList.remove('engaged');save()}
 bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=done
 bar.ondblclick=()=>{delete prefs[vertical()?'sideWidth':'sideHeight'];size();save();feedback('panel')}
 bar.onkeydown=e=>{
  if(!['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Home','End'].includes(e.key))return
  e.stopPropagation();e.preventDefault()
  const delta=['ArrowLeft','ArrowUp'].includes(e.key)?1:-1
  set(e.key==='Home'?1:e.key==='End'?9999:size()+delta*(e.shiftKey?48:12))
  feedback('size');save()
 }
 bar.refresh=size
 size()
}
window.addEventListener('resize',()=>document.getElementById('divider')?.refresh())
document.addEventListener('pointerdown',unlockSound,{capture:true})
document.addEventListener('keydown',unlockSound,{capture:true})
