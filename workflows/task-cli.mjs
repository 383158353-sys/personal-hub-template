// Read-only task index CLI. Node.js 18+; no dependencies.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ready, selftest } from "./task-core.mjs";
try {
  const cmd=process.argv[2]||"check";
  if(cmd==="selftest"){console.log(JSON.stringify({passed:selftest()}));}
  else if(["check","ready"].includes(cmd)){
    const dir=fileURLToPath(new URL("../tasks/",import.meta.url));
    const tasks=readdirSync(dir).filter(n=>n.endsWith(".json")).map(n=>{
      const t=JSON.parse(readFileSync(join(dir,n),"utf8"));
      if(n!==t.id+".json")throw Error("filename/id mismatch: "+n);
      return t;
    });
    const available=ready(tasks);
    const ids=new Set(tasks.map(t=>t.id));
    const missing=tasks.flatMap(t=>t.depends.filter(id=>!ids.has(id)).map(id=>({task:t.id,missing:id})));
    const graph=new Map(tasks.map(t=>[t.id,t.depends]));
    const visiting=new Set(),visited=new Set();
    function visit(id){
      if(visiting.has(id))throw Error("dependency cycle: "+id);
      if(visited.has(id)||!graph.has(id))return;
      visiting.add(id);for(const dep of graph.get(id))visit(dep);
      visiting.delete(id);visited.add(id);
    }
    for(const id of ids)visit(id);
    console.log(JSON.stringify(cmd==="ready"?available.map(t=>({id:t.id,owner:t.owner,next:t.next,priority:t.priority})):{valid:true,total:tasks.length,ready:available.length,missing},null,2));
  }else throw Error("usage: task-cli.mjs selftest|check|ready");
}catch(e){console.error(e.message);process.exitCode=1;}
