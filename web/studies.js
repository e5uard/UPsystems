'use strict'
const studies=(()=>{
  const book=document.querySelector('#studies'), sheet=document.querySelector('#studySheet')
  const get=q=>book.querySelector(q), sub=q=>sheet.querySelector(q)
  const symbols={
    note:'<path d="M4 5q0-2 2-2h10l4 4v12q0 2-2 2H6q-2 0-2-2zM8 10h8m-8 4h6"/>',
    observation:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    intention:'<circle cx="12" cy="12" r="9"/><path d="M3 12h9l7-9"/>',
    question:'<path d="M12 17v-2c0-4 7-3 7-8C19 0 5 1 5 9m7 12v-.5"/>',
    claim:'<path d="M12 2C10 6 4 11 4 14a8 7 0 0 0 16 0c0-3-6-8-8-12zm0 0v19"/>',
    attempt:'<path d="M3 21 12 3l9 18zm4-8h10"/>',
    condition:'<path d="M4 3v18m16-18v18M4 12h16"/><circle cx="12" cy="12" r="4" fill="var(--bg)"/>',
    result:'<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m0 0q4-8 9 0t9 0"/>',
    decision:'<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
    next:'<path d="M2 12h19m-8-8 8 8-8 8M3 4v16"/>'
  }
  for(const [k,v] of Object.entries(symbols))icons['s-'+k]=v
  const glyph=(key,size=20)=>icon('s-'+key,size)
  const btn=(action,body,cls='',id='',hint='')=>`<button type="button" class="${cls}" data-do="${action}" data-key="${esc(id)}" ${hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':''}>${body}</button>`
  const round=(action,symbol,hint,id='')=>btn(action,icon(symbol),'disc',id,hint)
  const textBox=(key,placeholder,value='',lines=2)=>`<textarea rows="${lines}" data-field="${key}" aria-label="${esc(placeholder)}" maxlength="16000" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
  let id, draft, scope, place, origin, aiming, timer, sheetAction, deck=[], card=0
  const index=()=>Object.values(db.studies||{}).sort((a,b)=>b.entries.at(-1).when-a.entries.at(-1).when)
  const entriesHere=()=>recordOf(id)?.entries||[]
  const findEntry=key=>entriesHere().find(e=>e.id===key)
  const includesFile=(s,k)=>s.entries.some(e=>e.refs.some(r=>r.id===k))
  const clean=refs=>({kind:'note',text:'',around:'',expected:'',counter:'',choice:'',parent:'',relation:'',refs})
  const hasText=()=>['text','around','expected','counter'].some(k=>draft[k].trim())
  const matchDraft=()=>Object.entries(prefs.studyDrafts||{}).find(([,d])=>origin?d.refs.some(r=>r.id===origin):d.scope===scope)
  function persist(){
    prefs.studyDrafts||={}
    if(hasText())prefs.studyDrafts[id]={...draft,scope,place}
    else delete prefs.studyDrafts[id]
    clearTimeout(timer)
    timer=setTimeout(save,220)
  }
  function open(file,studyId){
    if(book.open)return
    closePop()
    origin=file||''
    card=0
    deck=visible.filter(k=>{
      const x=db.items[k]
      return x?.kind==='Image'&&!x.cloud&&!x.missing&&(host||x.src||originals.has(k))
    })
    place=currentTitle()
    scope=placeKey(where)
    const s=studyId||matchDraft()?.[0]||index().find(s=>origin?includesFile(s,origin):s.scope===scope)?.id
    book.showModal()
    loadStudy(s)
    feedback('panel')
  }
  function loadStudy(key){
    id=key||uid()
    const prior=prefs.studyDrafts?.[id],study=recordOf(id)
    scope=prior?.scope||study?.scope||placeKey(where)
    place=prior?.place||study?.place||currentTitle()
    const latest=study?.entries.slice().reverse().find(e=>e.refs.length)
    const pinned=origin&&study?.entries.slice().reverse().find(e=>e.refs.some(r=>r.id===origin))
    const refs=pinned?.refs||(origin?[studyRef(origin,context)].filter(Boolean):latest?.refs||[])
    draft=prior?{...prior}:clean(refs)
    aiming=false
    renderBook()
  }
  function close(){
    if(sheet.open)sheet.close()
    watchImage.disconnect()
    book.close()
    book.replaceChildren()
    sheet.replaceChildren()
    sheetAction=null
    clearTimeout(timer)
    save()
    feedback('panel')
    if(!panel.hidden)inspect()
  }
  function popSheet(title,html,fn,cls=''){
    sheetAction=fn
    sheet.className=cls
    sheet.innerHTML=`<div class="s-row sheetHead"><h2 id="studySheetTitle">${esc(title)}</h2>${round('dismiss','x','Close')}</div>${html}<div class="s-error" role="status"></div>`
    if(!sheet.open)sheet.showModal()
    sheet.scrollTop=0
    sub('[data-do=dismiss]')?.focus({preventScroll:true})
    hydrate(sheet)
  }
  function message(t){sub('.s-error').textContent=t}
  function switcher(){
    const drafts=Object.entries(prefs.studyDrafts||{}).filter(([key])=>!recordOf(key))
    const list=index()
    const card=(k,name,line,img)=>btn('load',`<div class="s-tiny">${img?mini(db.items[img]):icon('study',28)}</div><span>${esc(name)}<small>${esc(line)}</small></span>${k===id?icon('check'):''}`,'studyCard',k)
    popSheet('Studies',`<div class="s-row">${btn('new',icon('plus')+'New study','s-soft')}${btn('receive',icon('download')+'Read a reply','s-link')}</div>
      <input id="findStudy" type="search" aria-label="Search studies" placeholder="Search thoughts, people and sources">
      <div id="studyResults"></div>`,(a,k)=>{
      if(a==='receive')return exchange.receive(api)
      sheet.close()
      if(a==='new'||k!==id)loadStudy(a==='new'?null:k)
    })
    function show(){
      const q=sub('input').value.toLowerCase().trim()
      sub('#studyResults').innerHTML=drafts.filter(([,d])=>(d.place+' '+d.text).toLowerCase().includes(q)).map(([k,d])=>card(k,d.text||d.place,'Draft · '+d.place,d.refs[0]?.id)).join('')+
        list.filter(s=>studyText(s).includes(q)).map(s=>{
          const e=s.entries.at(-1)
          const line=[prefs.studyDrafts?.[s.id]?'Draft':origin&&includesFile(s,origin)?'With this file':'',s.place,days(e.when)].filter(Boolean).join(' · ')
          return card(s.id,studyName(s),line,s.entries.find(m=>m.refs.length)?.refs[0].id)
        }).join('')||'<p class="s-hint">'+(q?'No matching studies.':'Keep a first note to return to it here.')+'</p>'
      hydrate(sheet)
    }
    sub('input').oninput=show
    show()
  }
  function renderBook(){
    const s=recordOf(id)
    const purpose=s&&lastOf(s,'intention')
    const name=purpose?.text||place
    book.innerHTML=`<div class="s-row s-head">
      ${btn('switcher',icon('study',33)+'Studies'+icon('chevron-down',15),'s-title')}
      <span class="s-place" title="${esc(place)}">/　${esc(name)}</span><div class="s-grow"></div>
      ${btn('new',icon('plus')+'<span>New study</span>','s-link','','Start a new study')}
      ${s?btn('review',icon('route')+'<span>Review</span>','s-link','','Review this study')+btn('exchange',icon('people')+'<span>Exchange</span>','s-soft','','Exchange a perspective')+round('more','ellipsis','Study options'):''}
      ${round('close','x','Back to '+currentTitle())}</div>
      <div class="s-plane"><div class="s-stage"></div><div class="s-paper">
      <div class="s-journal"></div><div class="s-compose"></div></div></div>
      <div class="s-status" role="status" hidden></div>`
    stage()
    journal()
    composer()
    const log=get('.s-journal')
    log.scrollTop=log.scrollHeight
  }
  function markPoint(){
    get('.s-plane')?.querySelectorAll('.s-object').forEach((el,i)=>{
      const p=draft.refs[i]?.point,img=el.querySelector('img'),pin=el.querySelector('.s-point')
      if(!p||!img||!pin)return
      function draw(){
        if(!img.naturalWidth||!img.isConnected)return
        const rect=photoBounds(img),b=el.getBoundingClientRect()
        pin.style.left=rect.x-b.x+p.x*rect.w+'px'
        pin.style.top=rect.y-b.y+p.y*rect.h+'px'
        pin.hidden=false
      }
      img.onload=draw
      draw()
    })
  }
  const watchImage=new ResizeObserver(markPoint)
  // A finite stack follows the current view. Turning it never attaches a file.
  function loose(){
    if(!deck.length||entriesHere().length||origin)return `<div class="s-empty">${btn('choose',icon('study',156)+'<span>Choose a reference　＋</span>','','','Choose a reference')}</div>`
    const x=db.items[deck[card]]
    const fan=deck.slice(0,3).map((_,i)=>'<div class="s-card">'+mini(db.items[deck[(card+i)%deck.length]])+'</div>').reverse().join('')
    return `<div class="s-fan">${btn('take',fan,'s-stack',x.id,'Use '+chosenName(x))}
      <div class="s-row s-leaf">${deck.length>1?round('prevCard','chevron-left','Previous picture'):''}
      ${btn('take',icon('plus',17)+'<span>'+esc(chosenName(x))+'</span>','s-soft',x.id)}
      ${deck.length>1?round('nextCard','chevron-right','Next picture'):''}</div>
      ${btn('choose','Browse library','s-link')}</div>`
  }
  function leaf(by){
    card=(card+by+deck.length)%deck.length
    stage()
    feedback('step')
  }
  function stage(){
    const refs=draft.refs, all=refs.map(r=>db.items[r.id])
    const canMark=all.some(x=>x?.kind==='Image'&&!x.cloud&&!x.missing)
    watchImage.disconnect()
    get('.s-stage').innerHTML=`<div class="s-objects ${aiming?'s-aim':''}">${refs.map((r,i)=>{
      const x=all[i]
      return `<div class="s-frame">
        <div class="s-object" data-i="${i}">${mini(x,!!x&&!x.cloud&&!x.missing&&['Audio','Video'].includes(x.kind)&&(host||originals.has(x.id)))||icon('file',54)}<i class="s-point" hidden></i></div>
        <div class="s-row s-credit">${btn('source',esc(r.name),'s-ellipsis',i,'Source · '+r.name)}${round('remove','x','Put aside '+r.name,i)}</div>
      </div>`
    }).join('')||loose()}</div>
    <div class="s-row s-tools">${refs.length?btn('choose',icon('layers-2')+'Change','s-link',0,refs.length===2?'Replace left reference':'Change reference'):''}
    ${refs.length===1?btn('compare',icon('pair')+'Compare','s-soft'):refs.length===2?btn('swap',icon('swap')+'Swap','s-soft'):''}
    ${canMark?btn('aim',icon('cross')+(aiming?'Cancel':refs.some(r=>r.point)?'Move point':'Mark'),'s-link'):''}
    ${refs.some(r=>r.point)?round('clearMark','eye-off','Clear the marks'):''}</div>`
    const stack=get('.s-stack')
    if(stack){
      let start=null
      stack.onpointerdown=e=>{
        if(e.button!==0||deck.length<2)return
        start=e.clientX
        stack.setPointerCapture(e.pointerId)
      }
      stack.onpointermove=e=>{
        if(start===null)return
        const dx=Math.max(-120,Math.min(120,e.clientX-start))
        stack.lastElementChild.style.transform='translateX('+dx+'px) rotate('+dx/12+'deg)'
      }
      stack.onpointerup=e=>{
        if(start===null)return
        const dx=e.clientX-start
        start=null
        if(Math.abs(dx)>35)leaf(dx<0?1:-1)
        else stack.lastElementChild.style.transform=''
      }
      stack.onpointercancel=()=>{start=null;stack.lastElementChild.style.transform=''}
    }
    hydrate(get('.s-stage'))
    for(const obj of book.querySelectorAll('.s-object')){
      watchImage.observe(obj)
      obj.onclick=e=>{
        if(!aiming)return
        const i=+obj.dataset.i,img=obj.querySelector('img')
        if(!img?.naturalWidth||all[i]?.kind!=='Image')return
        const b=photoBounds(img),x=(e.clientX-b.x)/b.w,y=(e.clientY-b.y)/b.h
        if(x<0||x>1||y<0||y>1)return
        draft.refs=draft.refs.map((r,j)=>i===j?{...r,point:{x,y}}:r)
        changedStage()
      }
    }
    markPoint()
  }
  function changedStage(){
    aiming=false
    stage()
    persist()
  }
  function source(i){
    const r=draft.refs[i],x=db.items[r.id]
    const row=(key,t)=>t?`<div class="s-fact"><small>${key}</small>${esc(t)}</div>`:''
    popSheet('Reference',row('Name',r.name)+row('Kept in',r.place)+row('At the time',r.purpose)+row(r.draft?'Suggested reason':'Why here',r.reason)+row('Credit',r.credit)+row('Source',r.source)+row('Original name',r.filename!==r.name?r.filename:'')+row('Saved', [r.savedBy,r.via,atDate(r.kept)].filter(Boolean).join(' · '))+row('Point',r.point?Math.round(r.point.x*100)+'% across, '+Math.round(r.point.y*100)+'% down':'')+
      (!x||x.missing?'<p>Original unavailable.</p>':x.modified&&r.modified&&x.modified!==r.modified?'<p>The file changed. You’re seeing its current contents.</p>':'')+
      (x?btn('original','Open in library '+icon('arrow-up-right'),'s-soft'):''),()=>{
        close()
        if(!visible.includes(r.id))navigate(r.channel&&db.channels[r.channel]?.edges[r.id]?{type:'channel',id:r.channel}:{type:'blocks'})
        enter(r.id,true)
        if(r.channel&&db.channels[r.channel]?.edges[r.id]){context=r.channel;inspect();remember()}
      })
  }
  function chooseRef(i){
    const here=new Set([origin,...visible,...entriesHere().flatMap(e=>e.refs.map(r=>r.id))].filter(k=>db.items[k]))
    const other=draft.refs[1-i]?.id
    const ids=[...new Set([...here,...entries().map(x=>x.id)])].filter(k=>k!==other&&available(db.items[k]))
    let limit=48
    popSheet(i?'Compare with':draft.refs.length===2?'Replace left reference':'Choose a reference','<input type="search" placeholder="Search your library" aria-label="Search your library"><div class="s-pick"></div><div id="s-tail"></div>',(a,k)=>{
      if(a==='more'){limit+=48;show();return}
      const refs=draft.refs.slice()
      refs[i]=studyRef(k,k===origin?context:chooseContext(k))
      draft.refs=refs
      sheet.close()
      changedStage()
    },'wide')
    function show(){
      const q=sub('input').value.trim().toLowerCase()
      const hits=ids.filter(k=>{
        const x=db.items[k]
        return !q||[x.name,x.alias,x.caption,x.folder,x.credit,x.source,x.body].join(' ').toLowerCase().includes(q)
      })
      sub('.s-pick').innerHTML=hits.slice(0,limit).map(k=>{
        const x=db.items[k]
        return btn('pick','<div>'+mini(x)+'</div><span>'+esc(chosenName(x))+'</span>','',k)
      }).join('')
      sub('#s-tail').innerHTML=hits.length>limit?btn('more','Show more','s-soft'):!hits.length?'No files found. Add files in your library first.':''
      hydrate(sheet)
    }
    sub('input').oninput=()=>{limit=48;show()}
    show()
  }
  const offset=e=>entriesHere().indexOf(e)+1
  const label=e=>pad(offset(e))+' · '+studyKinds[e.kind][0]
  const detail=(t,v)=>v?`<span class="s-extra"><span>${t}</span>${esc(v)}</span>`:''
  function review(){
    const list=entriesHere()
    const purpose=lastOf(recordOf(id),'intention')
    const lines=list.map(e=>{
      const p=findEntry(e.parent)
      const said=p?studyLinks[e.relation]+' '+pad(offset(p))+' · '+p.text:''
      const second=e.kind==='attempt'&&!list.some(t=>t.parent===e.id&&t.kind==='result')?'No result linked':''
      const changed=e.refs.some(r=>r.modified&&db.items[r.id]?.modified&&db.items[r.id].modified!==r.modified)
      return {e,html:btn('read',`<span class="s-num">${pad(offset(e))}</span><span class="s-summary">
        <small>${studyKinds[e.kind][0]}${e.choice?' · '+esc(e.choice):''}　${esc(e.by)}${e.reply?' · unverified':''}　${days(e.when)}</small>
        ${esc(e.text)}${detail('Expected',e.expected)}${detail('Would reconsider if',e.counter)}${detail('Conditions',e.around)}
        ${said?'<small>'+esc(said)+'</small>':''}${second?'<em>'+second+'</em>':''}
        ${changed?'<em>File changed since this entry</em>':''}</span>`,'s-summaryRow',e.id)}
    })
    const group=(title,fn)=>{
      const matches=lines.filter(({e})=>fn(e))
      return matches.length?'<h3>'+title+'</h3>'+matches.map(t=>t.html).join(''):''
    }
    const intentionAction=btn('intent',icon(purpose?'pencil':'plus',16)+(purpose?'Revise intention':'Set an intention'),'s-soft')
    popSheet('Review',(!hasText()?intentionAction:'')+group('What matters',e=>e.kind==='intention'||e.kind==='question')+
      group('Circumstances',e=>e.kind==='condition')+
      group('What we thought',e=>e.kind==='claim')+
      group('Attempts and results',e=>['attempt','result'].includes(e.kind))+
      group('Observations and notes',e=>['observation','note'].includes(e.kind))+
      group('Challenges and alternatives',e=>['challenges','alternative','asks'].includes(e.relation))+
      group('What changed',e=>e.relation==='changes')+
      group('Decisions and next steps',e=>['decision','next'].includes(e.kind)),(a,k)=>{
        sheet.close()
        if(a==='intent'){
          draft=clean(draft.refs)
          if(purpose){draft.parent=purpose.id;draft.relation='changes'}
          setKind('intention')
          return
        }
        jump(k)
      },'wide review')
  }
  function journal(){
    const log=get('.s-journal'), list=entriesHere()
    if(!list.length){
      const channel=current()
      const thread=channel?.description||channel?.suggestion?'<div class="s-context">'+channelStatement(channel)+'</div>':''
      log.innerHTML=`<div class="s-start"><h1>What caught <br>your attention?</h1>
        <div class="s-paths">${[['observation','I noticed'],['question','I wonder'],['intention','I want to'],['attempt','I’ll try']].map(([k,t])=>btn('kind',glyph(k,32)+t,draft.kind===k?'on':'',k)).join('')}</div>
        ${thread||'<p>Start anywhere. A single note is enough.</p>'}</div>`
      return
    }
    const intention=lastOf(recordOf(id),'intention')
    const action=list.slice().reverse().find(e=>!e.reply&&['decision','next','attempt','result'].includes(e.kind))
    const pending=action?.kind==='next'||action?.kind==='attempt'&&!list.some(e=>!e.reply&&e.parent===action.id&&e.kind==='result')
    const summary=pending||action?.choice?action:intention
    const heading=summary&&list.length>1?btn('jump',glyph(summary.kind)+'<span>'+esc(summary.choice||studyKinds[summary.kind][0])+'</span><b>'+esc(summary.text)+'</b>'+icon('arrow-up',14),'s-pin',summary.id):''
    log.innerHTML=heading+list.map(e=>{
      const parent=findEntry(e.parent)
      const children=list.filter(t=>t.parent===e.id)
      const link=parent?btn('jump',icon('corner-up-left',14)+studyLinks[e.relation]+' '+pad(offset(parent))+'<span>'+esc(parent.text)+'</span>','s-back',parent.id):''
      const hasResult=children.some(t=>t.kind==='result'&&!t.reply)
      const go=e.kind==='attempt'&&!hasResult?btn('result','Record result','s-strong',e.id):
        e.kind==='next'?btn('try','Try this','s-strong',e.id):''
      const former=parent&&e.relation==='outcome'?detail('Expected then',parent.expected)+detail('Would reconsider if',parent.counter):''
      const changed=e.refs.some(r=>r.modified&&db.items[r.id]?.modified&&r.modified!==db.items[r.id].modified)
      const media=e.refs.length?btn('see',e.refs.map(r=>'<div class="s-tiny">'+mini(db.items[r.id])+'</div>').join('')+'<span>'+esc(e.refs.map(r=>r.name).join(' + '))+'</span>','s-media',e.id,'Reopen references · '+label(e)):''
      return `<article data-entry="${esc(e.id)}" tabindex="-1">
        <div class="s-row s-meta">${glyph(e.kind)}${label(e)}${e.choice?' · '+esc(e.choice):''}
        <small title="${esc(atDate(e.when))}">${esc(e.by)} · ${days(e.when)}</small></div>
        ${e.reply?'<small class="s-guest">Reply received · name unverified</small>':''}
        ${link}${e.excerpt&&parent?.text!==e.excerpt?detail('Shared excerpt',e.excerpt):''}${detail('Asked',e.invitation)}${former}<p class="s-words">${esc(e.text)}</p>
        ${detail('Circumstances',e.around)}${detail('Expected',e.expected)}${detail('Would reconsider if',e.counter)}
        ${media}${changed?'<small class="s-guest">Showing a newer version of this file.</small>':''}
        <div class="s-row s-actions">${go}${btn('respond','Respond','',e.id)}${btn('share','Ask someone','',e.id)}
        ${children.length?btn('trail',count(children.length,'response')+' ↓','',e.id):''}</div>
      </article>`
    }).join('')
    hydrate(log)
  }
  function jump(key){
    const el=Array.from(book.querySelectorAll('article')).find(a=>a.dataset.entry===key)
    if(!el)return
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'center',behavior:'instant'})
  }
  function trail(key){
    popSheet('Responses to '+pad(offset(findEntry(key))),entriesHere().filter(e=>e.parent===key).map(e=>
      btn('jump','<span>'+esc(e.text)+'<small>'+studyLinks[e.relation]+' · '+esc(e.by)+' · '+label(e)+'</small>','studyCard',e.id)).join(''),(a,k)=>{sheet.close();jump(k)})
  }
  function kindPicker(){
    popSheet('What kind of entry?',Object.entries(studyKinds).map(([k,[name,hint]])=>btn('kind',
      glyph(k,27)+'<span>'+name+'<small>'+hint+'</small></span>'+(draft.kind===k?icon('check'):''),
      'studyCard',k)).join(''),(a,k)=>{sheet.close();setKind(k)})
  }
  function setKind(k){
    const priorKind=draft.kind
    draft.kind=k
    if(draft.parent&&['follows','outcome','tests'].includes(draft.relation)&&priorKind!==k)
      draft.relation=k==='result'?'outcome':k==='attempt'?'tests':'follows'
    persist()
    if(!entriesHere().length)journal()
    composer(true)
  }
  function composer(focus=false){
    const p=findEntry(draft.parent), k=draft.kind
    const link=p?`<div class="s-row s-reply"><select id="s-rel" aria-label="Relationship">${Object.entries(studyLinks).map(([v,n])=>`<option value="${v}" ${draft.relation===v?'selected':''}>${n}</option>`).join('')}</select>
      ${btn('jump',pad(offset(p))+'　'+esc(p.text),'s-ellipsis',p.id)}${round('unlink','x','Remove relationship')}</div>
      ${k==='result'?detail('Expected then',p.expected)+detail('Would reconsider if',p.counter):''}`:''
    const exp=['claim','attempt'].includes(k)
    const details=exp||['observation','condition','result','decision','next'].includes(k)
    get('.s-compose').innerHTML=`${link}
      <div class="s-write">
      <div class="s-row s-kind">${btn('types',glyph(k)+studyKinds[k][0]+icon('chevron-down',14),'s-link')}
        ${k==='decision'?'<select id="s-choice" aria-label="Direction"><option value="">Direction…</option>'+directions.map(n=>'<option '+(draft.choice===n?'selected':'')+'>'+n+'</option>').join('')+'</select>':''}
        <div class="s-grow"></div>${btn('reset','Clear','s-reset')}</div>
      ${textBox('text',studyKinds[k][1],draft.text,k==='attempt'?2:3)}
      ${k==='attempt'||draft.expected?textBox('expected','What do you expect to happen?',draft.expected,1):''}
      ${exp||draft.counter?textBox('counter','What would change your mind?',draft.counter,1):''}
      ${details||draft.around?textBox('around',k==='decision'?'Who is affected? What could go wrong?':k==='next'?'With whom? What do you need?':'Where, with whom, under what conditions?',draft.around,1):''}
      <div class="s-row s-submit">${!p&&entriesHere().length?btn('attach',icon('link-2',17)+'Relate','s-link'):''}
      <small>${draft.refs.length?count(draft.refs.length,'reference'):'Text only'}</small><div class="s-grow"></div>
      ${btn('keep','Keep '+icon('arrow-up',16),'s-keep','','Keep entry')}</div></div>`
    for(const input of book.querySelectorAll('textarea')){
      const grow=()=>{input.style.height='auto';input.style.height=Math.min(168,input.scrollHeight+2)+'px'}
      input.oninput=()=>{
        draft[input.dataset.field]=input.value
        persist();grow()
        get('[data-do=keep]').disabled=!draft.text.trim()
      }
      grow()
    }
    get('[data-do=keep]').disabled=!draft.text.trim()
    if(p)get('#s-rel').onchange=e=>{draft.relation=e.target.value;persist()}
    if(k==='decision')get('#s-choice').onchange=e=>{draft.choice=e.target.value;persist()}
    if(focus)get('[data-field=text]').focus()
  }
  function respond(e,kind){
    draft.parent=e.id
    const next=kind||draft.kind
    draft.relation=next==='result'?'outcome':next==='attempt'?'tests':'follows'
    setKind(kind||draft.kind)
  }
  function append(entry){
    db.studies||={}
    const s=db.studies[id]??={id,scope,place,entries:[]}
    s.entries.push(entry)
    save()
    feedback('connect')
    renderBook()
    requestAnimationFrame(()=>{const log=get('.s-journal');if(log)log.scrollTop=log.scrollHeight})
  }
  function keep(){
    if(!draft.text.trim())return
    const {kind,text,refs,around,expected,counter,parent,relation,choice}=draft
    const e={id:uid(),when:Date.now(),by:who(),kind,text:text.trim(),refs,around,expected,counter,parent,relation,choice:kind==='decision'?choice:''}
    draft=clean(refs)
    aiming=false
    persist()
    append(e)
  }
  function clearDraft(){
    const reset=()=>{
      draft=clean(draft.refs)
      persist()
      renderBook()
    }
    if(!hasText())return reset()
    popSheet('Discard this draft?',btn('yes','Discard draft','s-keep'),()=>{sheet.close();reset()})
  }
  function options(){
    popSheet('Study options','<p>Text includes names, source locations and reasons. Keep it private.</p>'+
      btn('export',icon('download')+'Save as text','s-soft')+btn('forget',icon('trash-2')+'Delete study','s-remove'),a=>{
      const s=recordOf(id)
      if(a==='export'){sheet.close();download('Study.txt',studyBrief(s),'text/plain');return}
      popSheet('Delete this study?',`<p>${esc(studyName(s))}</p><p>Removes ${s.entries.length+(s.entries.length===1?' entry':' entries')} and the draft on this device. Your files stay in the library. You can’t undo this.</p>${btn('yes','Delete study','s-keep')}`,()=>{
        const deleted=new Set(s.entries.map(e=>e.id))
        for(const [code,invite] of Object.entries(prefs.invitations||{}))if(deleted.has(invite.parent))delete prefs.invitations[code]
        delete db.studies[id]
        if(prefs.studyDrafts)delete prefs.studyDrafts[id]
        save();sheet.close();loadStudy()
      })
    })
  }
  const api={
    popSheet,sub,btn,message,index,findEntry,entriesHere,label,studyId:()=>id,
    dismiss:()=>sheet.close(),
    accept:(key,e)=>{if(key!==id){origin='';loadStudy(key)}append(e)}
  }
  const actions={
    prevCard:()=>leaf(-1),nextCard:()=>leaf(1),
    take:k=>{draft.refs=[studyRef(k,chooseContext(k))];changedStage()},
    switcher,review,close,new:()=>loadStudy(),choose:()=>chooseRef(0),compare:()=>chooseRef(1),
    swap:()=>{draft.refs=draft.refs.slice().reverse();changedStage()},
    remove:k=>{draft.refs=draft.refs.filter((_,i)=>i!==+k);changedStage()},
    source,aim:()=>{aiming=!aiming;stage()},
    clearMark:()=>{draft.refs=draft.refs.map(r=>({...r,point:null}));changedStage()},
    see:k=>{draft.refs=findEntry(k).refs;changedStage();jump(k)},
    respond:k=>respond(findEntry(k)),result:k=>respond(findEntry(k),'result'),try:k=>respond(findEntry(k),'attempt'),
    attach:()=>popSheet('Relate to an earlier entry',entriesHere().slice().reverse().map(e=>
      btn('link','<span>'+esc(e.text)+'<small>'+label(e)+' · '+esc(e.by)+'</small></span>','studyCard',e.id)).join(''),(a,k)=>{sheet.close();respond(findEntry(k))}),
    jump,trail,types:kindPicker,kind:setKind,keep,reset:clearDraft,
    unlink:()=>{draft.parent=draft.relation='';persist();composer(true)},
    more:options,exchange:()=>exchange.menu(api),share:k=>exchange.ask(api,findEntry(k))
  }
  book.onclick=e=>{
    const el=e.target.closest('[data-do]')
    if(!el)return
    if(!['keep','close','prevCard','nextCard'].includes(el.dataset.do))feedback('switch')
    actions[el.dataset.do](el.dataset.key)
  }
  sheet.onclick=e=>{
    const el=e.target.closest('[data-do]')
    if(!el)return
    if(el.dataset.do==='dismiss')sheet.close()
    else sheetAction(el.dataset.do,el.dataset.key)
  }
  book.oncancel=e=>{e.preventDefault();close()}
  book.onkeydown=e=>{
    if(get('.s-stack')&&!e.target.matches('textarea,input,select')&&['ArrowLeft','ArrowRight'].includes(e.key))leaf(e.key==='ArrowRight'?1:-1)
    if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();keep()}
  }
  window.addEventListener('pagehide',()=>{if(book.open)save()})
  function storageError(){
    if(!book.open)return
    const status=get('.s-status')
    status.hidden=false
    status.textContent='Couldn’t save on this device. Save a text copy from the study menu before closing.'
  }
  return {open,storageError,active:()=>book.open,links:file=>index().filter(s=>includesFile(s,file)).map(s=>
    btnStudy(s)).join('')}
  function btnStudy(s){
    return button('openStudy','<span>'+esc(studyName(s))+'</span>'+icon('arrow-up-right',16),'study',s.id,'s-related')
  }
})()
