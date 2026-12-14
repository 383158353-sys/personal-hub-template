// Personal Hub v1.1. Local-only; no API keys, network, scheduling or implicit execution.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {route,validate,transition,ready,selftest} from './task-core.mjs';
const root=fileURLToPath(new URL('../tasks/',import.meta.url));
const json=x=>JSON.stringify(x,null,2)+'\n';
const hash=x=>createHash('sha256').update(x).digest('hex');
const safeId=id=>{if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{5,79}$/.test(id))throw Error('invalid ID');return id;};
const input=file=>JSON.parse(fs.readFileSync(file,'utf8'));
function all(){
 const tasks=fs.readdirSync(root).filter(n=>n.endsWith('.json')).map(n=>{const t=input(path.join(root,n));if(n!==safeId(t.id)+'.json')throw Error('filename mismatch');return t;});
 ready(tasks);
 const graph=new Map(tasks.map(t=>[t.id,t.depends])),active=new Set(),seen=new Set();
 function visit(id){if(active.has(id))throw Error('dependency cycle: '+id);if(seen.has(id)||!graph.has(id))return;active.add(id);graph.get(id).forEach(visit);active.delete(id);seen.add(id);}
 graph.forEach((_,id)=>visit(id));return tasks;
}
function locked(fn){const lock=path.join(root,'.write-lock');try{fs.mkdirSync(lock);}catch(e){if(e.code==='EEXIST')throw Error('local write lock exists; verify no writer before manual recovery');throw e;}try{return fn();}finally{fs.rmdirSync(lock);}}
function persist(t,expected){const file=path.join(root,safeId(t.id)+'.json'),tmp=file+'.'+randomUUID()+'.tmp';const e=validate(t);if(e.length)throw Error(e.join('; '));
 if(expected===null){if(fs.existsSync(file))throw Error('ID already exists');}else if(hash(fs.readFileSync(file))!==expected)throw Error('stale version; reread and merge');
 try{fs.writeFileSync(tmp,json(t),{flag:'wx'});fs.renameSync(tmp,file);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}return {id:t.id,state:t.state,version:hash(fs.readFileSync(file))};}
const now=()=>new Date().toISOString();
function create(data){return locked(()=>{const ts=all();const t={...data,owner:route(data.domain),state:'queued',updated:now(),due:data.due??null,depends:data.depends??[],evidence:[]};
 if(ts.some(x=>x.id===t.id))throw Error('ID already exists');if(!Array.isArray(t.depends)||t.depends.some(id=>!ts.some(x=>x.id===id)))throw Error('unknown dependency');return persist(t,null);});}
function move(id,state,expected,patch){return locked(()=>{const ts=all(),t=ts.find(x=>x.id===safeId(id));if(!t)throw Error('task not found');if(!patch||typeof patch!=='object'||Array.isArray(patch))throw Error('patch must be an object');
 const allowed=['next','trigger','evidence','verified_by','verified_at','claim','note','handoff'];for(const k of Object.keys(patch))if(!allowed.includes(k))throw Error('unsupported patch: '+k);
 if(typeof patch.claim!=='string'||!patch.claim.trim())throw Error('claim requires actual executor/session identifier');if(t.state==='running'&&t.claim!==patch.claim)throw Error('running task belongs to another claim; recover manually after verifying inactivity');
 if(state==='running'&&!t.depends.every(d=>ts.some(x=>x.id===d&&x.state==='verified')))throw Error('dependencies not verified');
 if(state==='review'&&(!Array.isArray(patch.evidence)||!patch.evidence.length))throw Error('review requires deliverable evidence');
 const next=transition(t,state,{...patch,updated:now()});return persist(next,expected);});}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dashboard(ts){const r=new Set(ready(ts).map(t=>t.id));const states=['queued','running','waiting','review','verified','cancelled'];return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Personal Hub</title><style>body{font:16px system-ui;background:#10151a;color:#e9eef4;margin:28px;max-width:1100px}h1{letter-spacing:2px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}article,li{background:#1d2730;border:1px solid #35424d;border-radius:12px;padding:14px}ul{padding:0;list-style:none}li{margin:9px 0}small,p{color:#b5c4d0}strong{color:#9ee0cf}</style><h1>Personal Hub</h1><p>本地只读快照 · '+esc(now())+' · 不代表后台正在运行</p><section>'+states.map(s=>'<article>'+esc(s)+'<h2>'+ts.filter(t=>t.state===s).length+'</h2></article>').join('')+'</section><h2>任务</h2><ul>'+ts.map(t=>'<li><strong>'+esc(t.goal)+'</strong> · '+esc(t.project)+'<p>'+esc(t.state)+' / '+esc(t.owner)+' / '+esc(t.priority)+(r.has(t.id)?' / 可接单':'')+'</p><p>下一步：'+esc(t.next)+'</p><small>'+esc(t.trigger||'')+'</small></li>').join('')+'</ul>'+(!ts.length?'<p>暂无跨会话任务卡；不代表项目没有待办。</p>':'')+'</html>';}
try{const [cmd,id,state,version,patch]=process.argv.slice(2);let out;
 if(cmd==='selftest')out={passed:selftest()};
 else if(cmd==='check'){const ts=all();out={total:ts.length,ready:ready(ts).length,missing:ts.flatMap(t=>t.depends.filter(d=>!ts.some(x=>x.id===d)).map(d=>({id:t.id,dependency:d})))};}
 else if(cmd==='ready')out=ready(all());
 else if(cmd==='show'){const raw=fs.readFileSync(path.join(root,safeId(id)+'.json'));out={version:hash(raw),task:JSON.parse(raw)};}
 else if(cmd==='create')out=create(input(id));
 else if(cmd==='move')out=move(id,state,version,input(patch));
 else if(cmd==='dashboard'){console.log(dashboard(all()));process.exit(0);}
 else throw Error('usage: os.mjs selftest|check|ready|show ID|create FILE|move ID STATE VERSION PATCHFILE|dashboard');
 console.log(json(out));
}catch(e){console.error(e.message);process.exitCode=1;}
