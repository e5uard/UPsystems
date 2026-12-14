'use strict'
// A deliberately narrow exchange. Never serialize db, an entry or a file path
// into the invitation. The random handle resolves only on the inviting device.
const exchange=(()=>{
  const roles={observation:'I noticed',question:'I wonder',claim:'I think',condition:'A constraint',note:'A thought'}
  const links={follows:'Adds to',challenges:'Challenges',supports:'Supports',alternative:'An alternative'}
  function menu(api){
    const {popSheet,btn,entriesHere,label}=api
    popSheet('Exchange a perspective',btn('read',icon('download')+'Read a reply','s-soft')+
      '<p class="s-hint">Or choose one entry to ask someone about. You decide what leaves your device.</p>'+
      entriesHere().slice().reverse().map(e=>btn('ask','<span>'+esc(e.text)+'<small>'+label(e)+' · '+esc(e.by)+'</small></span>','studyCard',e.id)).join(''),
      (a,k)=>a==='read'?receive(api):ask(api,api.findEntry(k)))
  }
  async function preview(r){
    const x=db.items[r.id]
    const img=new Image()
    // WebKit treats separate file URLs as distinct origins. The Mac host can
    // supply a bundled preview as bytes, restricted to bundled WebP files.
    img.src=host&&x.src?.endsWith('.webp')?
      await native('bundledImage',{name:x.src.split('/').pop()}):x.src||await resource(x,true)
    if(!img.getAttribute('src'))throw Error('Missing picture')
    await img.decode()
    const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight))
    c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s))
    const ctx=c.getContext('2d')
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
    if(r.point){
      const size=Math.max(3,Math.max(c.width,c.height)*.012)
      ctx.beginPath();ctx.arc(r.point.x*c.width,r.point.y*c.height,size,0,2*Math.PI)
      ctx.strokeStyle='#fff';ctx.lineWidth=size*.5;ctx.fillStyle='#cc4f24';ctx.fill();ctx.stroke()
    }
    return c.toDataURL('image/jpeg',.78)
  }
  function ask(api,e){
    const {popSheet,btn,sub,message,dismiss}=api
    const photos=e.refs.filter(r=>db.items[r.id]?.kind==='Image')
    let picture='',pending=0
    popSheet('Ask someone',`<p class="s-hint">The file contains the text below, a reply code and any picture you choose. Send it yourself to someone you trust.</p>
      <label>Excerpt · ${studyKinds[e.kind][0]}<textarea id="excerpt" rows="4" maxlength="16000">${esc(e.text)}</textarea></label>
      <label>Your question<input id="invite" maxlength="1000" placeholder="What am I missing?"></label>
      ${photos.length?'<label>Picture<select id="photo"><option value="">No picture</option>'+photos.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+'</option>').join('')+'</select></label><div id="sample"></div>':''}
      ${btn('download',icon('download')+'Save invitation','s-keep')}`,async()=>{
        const text=sub('#excerpt').value.trim(),question=sub('#invite').value.trim()||'What am I missing?'
        if(!text)return message('Keep some text so the other person knows what you mean.')
        const code=uid()
        prefs.invitations||={}
        prefs.invitations[code]={study:api.studyId(),parent:e.id,text,question}
        save()
        const html=invitation(code,studyKinds[e.kind][0],text,question,picture)
        if(host){
          try{
            if(!await native('export',{name:'Invitation.html',content:html})){
              delete prefs.invitations[code];save();return
            }
          }catch{delete prefs.invitations[code];save();return message('Could not write the invitation. Try another location.')}
        }else download('Invitation.html',html,'text/html')
        dismiss()
      })
    if(photos.length)sub('#photo').onchange=async event=>{
      const input=event.target,idx=input.value,version=++pending
      picture=''
      sub('#sample').replaceChildren()
      message('')
      const saveBtn=sub('[data-do=download]')
      saveBtn.disabled=idx!==''
      if(!idx)return
      try{
        const jpeg=await preview(photos[+idx])
        if(!input.isConnected||pending!==version)return
        picture=jpeg
        sub('#sample').innerHTML='<img alt="Included picture" src="'+jpeg+'"><small>The full frame and any marked point will be visible.</small>'
      }catch{
        if(!input.isConnected||pending!==version)return
        input.value=''
        message(!host&&!db.items[photos[+idx].id].src&&!originals.has(photos[+idx].id)?'Reconnect this file in the library to include it.':'Cannot include this picture here. You can still send the text.')
      }finally{if(pending===version)saveBtn.disabled=false}
    }
  }
  function invitation(code,kind,text,question,picture){
    const options=o=>Object.entries(o).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')
    return `<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
      <title>A question · UserPlace</title>
      <style>*{box-sizing:border-box}body{max-width:570px;padding:24px;margin:auto;font:16px/1.48 "Helvetica Neue",Arial,sans-serif;color:#302f2b}h1{font:34px Georgia,serif}h1,p{overflow-wrap:anywhere;white-space:pre-wrap}small{color:#626354}img{width:100%;max-height:46vh;object-fit:contain}textarea,select,button,input{color:inherit;font:inherit;width:100%;background:#f5f4ee;padding:12px;border:0;border-radius:10px;margin:6px 0 16px}button{background:#d4d8ac;cursor:pointer;border-radius:24px}hr{border:0;border-top:1px solid #bbb;margin:30px 0}</style>
      <body><small>●　UserPlace　/　${esc(kind)}</small><p>${esc(text)}</p>
      ${picture?'<img alt="Shared picture" src="'+picture+'">':''}<h1>${esc(question)}</h1>
      <hr><p>Open this file in a browser. Save your reply and send the JSON file back to the person who asked. Nothing is sent automatically.</p>
      <form><label>Your name or initials<input required maxlength="100" name="by"></label>
      <label>Perspective<select name="kind">${options(roles)}</select></label>
      <label>Your response<textarea rows="5" required maxlength="16000" name="text"></textarea></label>
      <label>How it relates<select name="relation">${options(links)}</select></label>
      <button>Save reply</button><small role="status"></small></form>
      <script>
      document.querySelector('form').onsubmit=function(event){
        event.preventDefault()
        const data=Object.fromEntries(new FormData(this))
        if(!data.by.trim()||!data.text.trim())return
        const msg={format:'userplace-reply-1',code:'${code}',...data}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([JSON.stringify(msg)],{type:'application/json'}))
        a.download='Reply.json'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),3000)
        document.querySelector('small[role]').textContent='Return Reply.json to the person who asked.'
      }
      </script></body></html>`
  }
  function receive(api){
    const {popSheet,sub,btn,message}=api
    popSheet('Read a reply','<p>Choose the Reply.json file returned to you. You can review it here before keeping it.</p><input hidden type="file" accept=".json">'+btn('read','Choose reply','s-soft'),async()=>{
      if(!host)return sub('input').click()
      try{const raw=await native('import');if(raw)review(api,raw)}
      catch{message('Could not read the file.')}
    })
    sub('input').onchange=async event=>{
      const f=event.target.files[0]
      if(!f)return
      event.target.value=''
      try{if(f.size>150000)throw Error();review(api,await f.text())}
      catch{message('Choose a small Reply.json file.')}
    }
  }
  function review(api,raw){
    const {index,popSheet,message,btn,dismiss,accept}=api
    try{
      const data=JSON.parse(raw),{code,kind,relation,text,by}=data
      if(data.format!=='userplace-reply-1'||typeof code!=='string'||typeof kind!=='string'||!Object.hasOwn(roles,kind)||
        typeof relation!=='string'||!Object.hasOwn(links,relation)||typeof by!=='string'||!by.trim()||by.length>100||
        typeof text!=='string'||!text.trim()||text.length>16000)throw Error()
      const invite=prefs.invitations?.[code]
      if(!invite?.parent)return message('No matching invitation on this device.')
      const s=index().find(s=>s.id===invite.study&&s.entries.some(e=>e.id===invite.parent))
      if(!s)return message('The original entry is no longer here.')
      if(s.entries.some(e=>e.reply===code&&e.text===text&&e.by===by&&e.relation===relation&&e.kind===kind))return message('Already kept this reply.')
      popSheet('Keep this perspective?',`<p class="s-hint">Sent excerpt</p><p>${esc(invite.text)}</p><p>${esc(invite.question)}</p>
        <div class="s-fact"><small>${esc(by)} · name unverified · ${links[relation].toLowerCase()} your entry</small>${esc(text)}</div>
        <p class="s-hint">This will add a ${studyKinds[kind][0].toLowerCase()} to “${esc(studyName(s))}”.</p>
        ${btn('accept','Keep reply','s-keep')} ${btn('dismiss','Cancel','s-soft')}`,()=>{
          dismiss()
          accept(s.id,{id:uid(),kind,text,by,parent:invite.parent,relation,refs:[],when:Date.now(),reply:code,receivedBy:who(),invitation:invite.question,excerpt:invite.text})
        })
    }catch{message('Choose a valid UserPlace reply.')}
  }
  return {menu,ask,receive}
})()
