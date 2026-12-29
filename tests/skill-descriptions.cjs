const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../public');
const noop=()=>{}, node={addEventListener:noop,querySelector:()=>node,querySelectorAll:()=>[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},style:{},dataset:{},value:'',setAttribute:noop,appendChild:noop,replaceChildren:noop};
const ctx=vm.createContext({console,performance,setTimeout,clearTimeout,URL,AbortController,fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/assets/battle-engine.v2.json','utf8'))}),localStorage:{getItem:()=>null,setItem:noop},document:{querySelector:()=>node,querySelectorAll:()=>[],getElementById:()=>node,addEventListener:noop,body:node,createElement:()=>node,documentElement:node},addEventListener:noop,history:{replaceState:noop,pushState:noop},location:{hash:'',search:'',href:'http://localhost'},scrollTo:noop,requestAnimationFrame:noop,window:null});
ctx.window=ctx;
for(const f of ['db.v9.js','roster.v1.js','assist-unlock.v1.js','combat-rules.v3.js','skill-audit.v1.js'])vm.runInContext(fs.readFileSync(root+'/assets/'+f,'utf8'),ctx,{filename:f});
const html=fs.readFileSync(root+'/index.html','utf8'),code=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).sort((a,b)=>b.length-a.length)[0];
// Exclude late DOM startup; combat and roster setup is real production code.
vm.runInContext(code.slice(0,code.indexOf('try{history.replaceState({i:0}')) ,ctx,{filename:'index.html'});
vm.runInContext(fs.readFileSync(root+'/assets/skill-effects.v1.js','utf8'),ctx);
vm.runInContext(`(()=>{
 let slots=0,forms=0,groups=0;
 for(const c of DB.CH){
  const output=characterSkills(c);
  if(!output||output.includes('目前無法讀取技能敘述')||output.includes('>undefined<'))throw Error('missing description '+c.b);
  groups++;
  let expected=0;
  for(const id of c.i.map(String)){
   const original=c.sk?.find(r=>String(r[0])===id)?.[1]||[];
   const ordered=audit.f[id]?.[0];
   if(ordered){
    ordered.forEach((sid,k)=>{
     if(!sid)return;
     const text=original[k]?.[1]||original[k]?.[2]||EL_SKILL_TEXT[sid];
     if(!text?.trim()||!output.includes(esc(text))||!output.includes('actionskill_'+sid+'/'))throw Error(id+' skill '+sid);
     expected++;slots++;
    });
   }else if(original.length)expected+=original.length;
   else throw Error('missing form '+id);
   forms++;
  }
  if((output.match(/class="skill-entry"/g)||[]).length!==expected)throw Error('slot count '+c.b);
 }
 if(slots!==audit.stats.slots)throw Error('audit coverage');
 console.log({groups,forms,slots,descriptions:Object.keys(EL_SKILL_TEXT).length});
})()`,ctx);
