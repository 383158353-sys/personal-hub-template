import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hub-os-test-'));
try{
 fs.mkdirSync(path.join(dir,'workflows'));fs.mkdirSync(path.join(dir,'tasks'));
 for(const file of ['os.mjs','task-core.mjs'])fs.copyFileSync(fileURLToPath(new URL(file,import.meta.url)),path.join(dir,'workflows',file));
 let count=0;const run=(args,ok=true)=>{const r=spawnSync(process.execPath,[path.join(dir,'workflows','os.mjs'),...args],{encoding:'utf8'});assert.equal(r.status===0,ok,r.stderr||r.stdout);count++;return ok&&args[0]!=='dashboard'?JSON.parse(r.stdout):r.stdout;};
 const file=path.join(dir,'input.json');const put=x=>{fs.writeFileSync(file,JSON.stringify(x));return file;};
 const task={id:'test-001',goal:'<script>test</script>',project:'fixture',domain:'english',priority:'normal',next:'test',acceptance:'test',source:'fixture'};
 assert.equal(run(['selftest']).passed,14);
 const first=run(['create',put(task)]);
 run(['create',put(task)],false);
 const child=run(['create',put({...task,id:'test-002',depends:['test-001']})]);
 run(['move',child.id,'running',child.version,put({claim:'one'})],false);
 const r=run(['move',first.id,'running',first.version,put({claim:'one'})]);
 run(['move',first.id,'review',first.version,put({claim:'one',evidence:['test']})],false);
 run(['move',first.id,'review',r.version,put({claim:'two',evidence:['test']})],false);
 run(['move',first.id,'waiting',r.version,put({claim:'one'})],false);
 const w=run(['move',first.id,'waiting',r.version,put({claim:'one',trigger:'reply'})]);
 const resumed=run(['move',first.id,'running',w.version,put({claim:'two'})]);
 run(['move',first.id,'review',resumed.version,put({claim:'two'})],false);
 const rev=run(['move',first.id,'review',resumed.version,put({claim:'two',evidence:['test']})]);
 run(['move',first.id,'verified',rev.version,put({claim:'reviewer'})],false);
 run(['move',first.id,'verified',rev.version,put({claim:'reviewer',verified_by:'reviewer',verified_at:'2026-11-26'})]);
 assert.equal(run(['ready'])[0].id,child.id);
 assert.equal(run(['show',child.id]).version,child.version);
 assert.equal(run(['check']).total,2);
 const html=run(['dashboard']);assert.ok(html.includes('&lt;script&gt;test'));assert.ok(!html.includes('<script>test'));
 for(const [domain,owner] of [['general','manager'],['learning','learning']]){
  const result=run(['create',put({...task,id:'sample-'+domain,domain})]);
  assert.equal(run(['show',result.id]).task.owner,owner);
 }
 console.log(JSON.stringify({cli_cases:count,core_cases:14}));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
