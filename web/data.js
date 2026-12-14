const hour=3600000, day=24*hour, uid=()=>crypto.randomUUID?.()||'id'+Date.now()+Math.random().toString(36).slice(2);
const blank=()=>({version:1,items:{},channels:{},roots:{},pins:[]});
const seedLibrary=null
