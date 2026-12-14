// Personal Hub v1: pure task rules; no network, scheduling or side effects.
function route(domain){const routes={general:"manager",learning:"learning",creative:"creative",research:"research",english:"english",software:"engineering",radar:"research",school:"manager",life:"manager",system:"manager"};return routes[domain]||"manager";}

function validate(task){
 const errors=[];
 const states=["queued","running","waiting","review","verified","cancelled"];
 const domains=["general","learning","creative","research","english","software","radar","school","life","system"];
 const nonempty=x=>typeof x==="string"&&x.trim().length>0;
 if(!task||typeof task!=="object"||Array.isArray(task))return ["task must be an object"];
 for(const k of ["id","goal","project","next","acceptance","source","updated"])if(!nonempty(task[k]))errors.push("missing "+k);
 if(!/^[a-z0-9][a-z0-9-]{5,79}$/.test(task.id||""))errors.push("invalid id");
 if(!domains.includes(task.domain))errors.push("invalid domain");
 if(task.owner!==route(task.domain))errors.push("owner does not match domain");
 if(!states.includes(task.state))errors.push("invalid state");
 if(!["high","normal","low"].includes(task.priority))errors.push("invalid priority");
 if(!Array.isArray(task.depends)||!task.depends.every(nonempty)||new Set(task.depends).size!==task.depends.length||task.depends.includes(task.id))errors.push("invalid dependencies");
 if(!Array.isArray(task.evidence)||!task.evidence.every(nonempty))errors.push("invalid evidence");
 if(task.state==="waiting"&&!nonempty(task.trigger))errors.push("waiting needs trigger");
 if(task.state==="verified"&&(!task.evidence?.length||!nonempty(task.verified_by)||!nonempty(task.verified_at)))errors.push("verified needs evidence, verifier and date");
 if(task.due!==null&&(!nonempty(task.due)||!nonempty(task.due_source)))errors.push("deadline needs source");
 return errors;
}

function transition(task,state,patch={}){
 const allowed={queued:["running","waiting","cancelled"],running:["waiting","review","cancelled"],waiting:["queued","running","cancelled"],review:["running","verified","waiting","cancelled"],verified:[],cancelled:[]};
 if(validate(task).length)throw Error("invalid current task");
 if(!allowed[task.state]?.includes(state))throw Error("invalid transition");
 for(const k of ["id","domain","owner","project","source","state"])if(Object.hasOwn(patch,k))throw Error("immutable field: "+k);
 if(typeof patch.updated!=="string"||!patch.updated.trim())throw Error("transition requires updated");
 const next={...task,...patch,state};
 const errors=validate(next);if(errors.length)throw Error(errors.join("; "));return next;
}

function ready(tasks){
 const byId=new Map();for(const t of tasks){const e=validate(t);if(e.length)throw Error(e.join("; "));if(byId.has(t.id))throw Error("duplicate id");byId.set(t.id,t);}
 const rank={high:0,normal:1,low:2};
 return tasks.filter(t=>t.state==="queued"&&t.depends.every(id=>byId.get(id)?.state==="verified")).sort((a,b)=>rank[a.priority]-rank[b.priority]||a.id.localeCompare(b.id));
}

function selftest(){
 const base={id:"test-001",goal:"test",project:"test",domain:"english",owner:"english",state:"queued",priority:"normal",next:"check",acceptance:"evidence",source:"synthetic fixture",updated:"2026-11-26",due:null,depends:[],evidence:[]};
 let count=0;const assert=(v)=>{if(!v)throw Error("test failed "+(count+1));count++;};
 const rejects=f=>{try{f();return false;}catch{return true;}};
 assert(route("software")==="engineering");assert(route("unknown")==="manager");
 assert(validate(base).length===0);
 assert(rejects(()=>transition(base,"verified",{updated:"2026-11-26"})));
 const running=transition(base,"running",{updated:"2026-11-26"});
 assert(rejects(()=>transition(running,"waiting",{updated:"2026-11-26"})));
 assert(transition(running,"waiting",{updated:"2026-11-26",trigger:"reply"}).state==="waiting");
 const review=transition(running,"review",{updated:"2026-11-26"});
 assert(rejects(()=>transition(review,"verified",{updated:"2026-11-26"})));
 const done=transition(review,"verified",{updated:"2026-11-26",evidence:["test output"],verified_by:"fixture",verified_at:"2026-11-26"});
 assert(done.state==="verified");
 const child={...base,id:"test-002",depends:[base.id]};
 assert(ready([base,child]).length===1);
 assert(ready([done,child])[0].id===child.id);
 assert(ready([child]).length===0);
 assert(rejects(()=>ready([base,base])));
 assert(rejects(()=>transition(base,"running",{updated:"2026-11-26",id:"test-999"})));
 assert(validate({...base,due:"2026-12-01"}).includes("deadline needs source"));
 return count;
}

export { route, validate, transition, ready, selftest };
