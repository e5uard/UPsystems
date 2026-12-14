'use strict'
// A kind says what someone wrote. A relation says how they read an earlier entry.
// A result can challenge one claim while remaining an observation in its own right.
const studyKinds = {
  note: ['Note', 'An idea, a fragment, a feeling…'],
  observation: ['Observation', 'What did you see, hear or feel?'],
  question: ['Question', 'What are you wondering about?'],
  intention: ['Intention', 'What matters here, and to whom?'],
  claim: ['Claim', 'What do you think is happening?'],
  condition: ['Condition', 'What has changed or limits what you can do?'],
  attempt: ['Attempt', 'What will you try?'],
  result: ['Result', 'What actually happened, including surprises?'],
  decision: ['Decision', 'What have you decided, and why?'],
  next: ['Next step', 'What can you do next, with what you have?']
}
const studyLinks = {
  follows: 'Follows', asks: 'Questions', supports: 'Supports', challenges: 'Challenges',
  tests: 'Tests', outcome: 'Result of', changes: 'Revises', alternative: 'Alternative to'
}
const directions = ['Continue','Change direction','Pause','Stop','Finish']
const recordOf = id => db.studies?.[id]
const lastOf = (s,kind) => s?.entries.slice().reverse().find(e=>e.kind===kind&&!e.reply)
const studyName = s => (lastOf(s,'intention')?.text || s?.entries[0]?.text || 'New study').split('\n')[0]
const studyText = s => [s.place,...s.entries.flatMap(e=>[
  e.by,e.text,e.around,e.expected,e.counter,e.invitation,e.excerpt,e.choice,studyLinks[e.relation],studyKinds[e.kind][0],
  ...e.refs.flatMap(r=>[r.name,r.place,r.reason,r.source,r.credit,r.purpose])
])].join(' ').toLowerCase()
function studyRef(id, channel) {
  const x=db.items[id], c=db.channels[channel], edge=c?.edges[id]
  if(!x)return
  return {
    id, name:chosenName(x,edge), place:edge?c.name:x.folder||'Library',
    source:x.source||x.arena||(x.kind==='Link'?x.body:'')||x.path||x.name, credit:x.credit||'',
    purpose:edge?c.description||'':'', reason:edge?.note||'', draft:!!edge?.draft,
    kept:x.added||0, via:x.capture?.method||'', savedBy:x.capture?.by||'', filename:x.name,
    modified:x.modified||0, channel:edge?channel:'', point:edge?.point?{...edge.point}:null
  }
}
// Do not let a backup change a previous entry or attach replies to a different
// version. Divergent copies stay separate. Drafts never travel in a backup.
function verifyStudies(studies, safe) {
  const check=ok=>{if(!ok)throw Error('Invalid study')}
  const validKeys=(v,keys)=>keys.every(k=>v[k]===undefined||typeof v[k]==='string')
  check(studies&&typeof studies==='object'&&!Array.isArray(studies))
  for(const [id,s] of Object.entries(studies)){
    check(safe(id)&&s.id===id&&typeof s.place==='string'&&typeof s.scope==='string')
    check(Array.isArray(s.entries)&&s.entries.length>0)
    const previous=new Set()
    for(const e of s.entries){
      check(safe(e.id)&&!previous.has(e.id)&&typeof e.by==='string'&&typeof e.text==='string'&&e.text.trim())
      check(Number.isFinite(e.when)&&Math.abs(e.when)<8.64e15&&typeof e.kind==='string'&&Object.hasOwn(studyKinds,e.kind))
      check(validKeys(e,['around','expected','counter','choice','parent','relation','invitation','reply','receivedBy','excerpt']))
      check(!e.choice||directions.includes(e.choice))
      check(!e.parent?!e.relation:previous.has(e.parent)&&Object.hasOwn(studyLinks,e.relation))
      check(!e.reply||safe(e.reply)&&!!e.parent)
      check(Array.isArray(e.refs)&&e.refs.length<=2)
      for(const r of e.refs){
        const p=r.point
        check(safe(r.id)&&typeof r.name==='string'&&validKeys(r,['place','source','credit','reason','purpose','channel','via','savedBy','filename']))
        check(!r.channel||safe(r.channel))
        check([r.kept,r.modified].every(v=>v==null||Number.isFinite(v)))
        check(!p||[p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1))
      }
      previous.add(e.id)
    }
  }
}
function mergeStudies(incoming={}) {
  db.studies||={}
  for(const study of Object.values(incoming)){
    const local=recordOf(study.id)
    if(!local){db.studies[study.id]=study;continue}
    const prefix=local.entries.slice(0,study.entries.length)
    if(prefix.every((e,i)=>JSON.stringify(e)===JSON.stringify(study.entries[i]))){
      local.entries.push(...study.entries.slice(prefix.length))
    }else{
      if(Object.values(db.studies).some(s=>JSON.stringify(s.entries)===JSON.stringify(study.entries)))continue
      const id=uid()
      db.studies[id]={...study,id,place:study.place+' · imported copy'}
    }
  }
}
function studyBrief(s) {
  return [studyName(s),s.place,...s.entries.map((e,i)=>{
    const seq=s.entries.findIndex(m=>m.id===e.parent)
    return [
      pad(i+1)+'   '+studyKinds[e.kind][0]+(e.choice?' · '+e.choice:'')+'   '+e.by+' · '+(e.reply?'received, unverified · ':'')+new Date(e.when).toISOString(),
      e.parent?studyLinks[e.relation]+' '+pad(seq+1):'',
      e.excerpt?'Shared excerpt — '+e.excerpt:'',
      e.invitation?'Asked — '+e.invitation:'',
      e.text,
      e.around?'Circumstances — '+e.around:'',
      e.expected?'Expected — '+e.expected:'',
      e.counter?'Would reconsider if — '+e.counter:'',
      ...e.refs.map(r=>[r.name,r.place,r.point?'Point '+Math.round(r.point.x*100)+'%, '+Math.round(r.point.y*100)+'%':'',
        r.reason?(r.draft?'Suggested — ':'Reason — ')+r.reason:'',r.purpose,r.credit,r.source,r.filename,r.via,r.savedBy,atDate(r.kept)].filter(Boolean).join(' · '))
    ].filter(Boolean).join('\n')
  })].join('\n\n')
}
