export const MODELS = {
 athlete: {version:'athlete-check-8-v1',name:'The Athlete Check',url:'https://www.theathletecheck.com/athlete-check',domains:['Professional readiness','Voice & presence','Reputation & brand','Identity beyond the jersey','Purpose & direction','Values & standards','Resilience','Leadership'],choices:['Rarely','Sometimes','Often','Almost always'],min:0,max:3,count:1},
 executive:{version:'identity-gain-40-v1',name:'Identity Gain',url:'https://www.ironmindadvisors.com/identityscore',domains:['Identity Beyond the Title','Resilience','Values & Boundaries','Physical Vitality','Relationships & Belonging','Purpose & Direction','Financial Confidence','Legacy & Vision'],min:1,max:5,count:5},
 cadet:{version:'cadet-readiness-8-v1',name:'Cadet Readiness',url:'https://cadets.ironmindadvisors.com/',domains:['Professional toolkit','Interview & video presence','Professional communication','Direction & next step','Identity beyond the Corps','Values & decisions','Network & opportunity','Leadership without rank'],choices:['Not yet','Getting started','Nearly ready','Ready'],min:0,max:3,count:1,paths:['Commissioning','Civilian Career','Graduate School','Still Deciding']},
 college:{version:'college-reflection-8-v2',name:'College Readiness Reflection',url:'https://ironmindelite.com/quizzes/',domains:['Managing time','Following through','Asking for help','Handling setbacks','Speaking up','Making decisions','Managing everyday needs','Finding direction'],choices:['Consistently','Sometimes','Still developing','Not sure yet'],values:['consistent','sometimes','developing','unsure'],count:1}
};
export function scoreAssessment(kind, answers){
 const m=MODELS[kind];if(!m||!Array.isArray(answers)||answers.length!==8)throw Error('Eight complete domains are required.');
 if(kind==='college'){
  if(!answers.every(v=>m.values.includes(v)))throw Error('Invalid reflection response.');
  const rank={consistent:3,sometimes:2,developing:1};
  const known=answers.map((v,i)=>({i,v,s:rank[v]})).filter(x=>x.s!==undefined);
  const strength=known.length?[...known].sort((a,b)=>b.s-a.s||a.i-b.i)[0].i:0;
  const others=answers.map((v,i)=>({i,v,s:rank[v]})).filter(x=>x.i!==strength);
  const practice=others.filter(x=>x.s!==undefined&&x.s<3).sort((a,b)=>a.s-b.s||a.i-b.i);
  const area=(practice[0]||others.find(x=>x.v==='unsure')||others[0]).i;
  return {score:null,scale:null,tier:'Reflection',strength:m.domains[strength],focus:m.domains[area],domains:answers.map((v,i)=>({name:m.domains[i],answer:m.choices[m.values.indexOf(v)]}))};
 }
 const raw=answers.map(a=>m.count===1?[a]:a);
 if(!raw.every(a=>Array.isArray(a)&&a.length===m.count&&a.every(v=>Number.isInteger(v)&&v>=m.min&&v<=m.max)))throw Error('Invalid or incomplete answers.');
 const sums=raw.map(a=>a.reduce((s,v)=>s+v,0));
 const pcts=sums.map(s=>kind==='executive'?Math.round((s-5)/20*100):kind==='cadet'?Math.round(s/25*100):null);
 const score=m.count===1?Math.round(sums.reduce((s,v)=>s+v,0)*100/24):kind==='executive'?pcts.reduce((s,v)=>s+Math.round(v*1.25),0):Math.round(pcts.reduce((s,v)=>s+v,0)/8);
 const tier=kind==='athlete'?'':kind==='executive'?(score>=800?'Identity Architect':score>=650?'Identity Builder':score>=500?'Identity Seeker':score>=350?'Identity Fragmented':'Identity Crisis'):(score>=80?'IronMind Prepared':score>=65?'IronMind Ready':score>=50?'Developing':score>=35?'Emerging':'Beginning');
 const domains=sums.map((s,i)=>({name:m.domains[i],raw:s,...(m.count===1?{answer:m.choices[s]}:{percentage:pcts[i]})}));
 const ordered=domains.map((d,i)=>({...d,index:i})).sort((a,b)=>(m.count===1?b.raw-a.raw:b.percentage-a.percentage)||a.index-b.index);
 const result={score,scale:kind==='executive'?1000:100,tier,domains,strength:ordered[0].name,focus:m.count===1?domains[sums.indexOf(Math.min(...sums))].name:ordered.at(-1).name};
 if(kind==='cadet')result.pillars=[['Readiness',[0,1,2]],['Clarity',[3,4,5]],['Transition Strength',[6,7]]].map(([name,indices])=>({name,percentage:Math.round(indices.reduce((s,i)=>s+sums[i],0)/(indices.length*3)*100)}));
 return result;
}
export function normalizeSubmission(data){
 const m=MODELS[data?.kind];if(!m||data.version!==m.version)throw Error('Unknown assessment version.');
 if(typeof data.id!=='string'||! /^[a-zA-Z0-9_-]{8,100}$/.test(data.id))throw Error('Invalid result identifier.');
 if(data.consent!=='coach-results-v1')throw Error('Permission to share results is required.');
 const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
 const name=clean(data.name,100)||'Anonymous reflection',email=clean(data.email,254).toLowerCase();
 if(email&&! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))throw Error('Invalid email address.');
 if(data.kind!=='college'&&(!email||!clean(data.name,100)))throw Error('Name and email are required.');
 if(data.kind==='cadet'&&!m.paths.includes(data.path))throw Error('Select a graduation path.');
 if(data.kind==='college'&&!['senior','parent'].includes(data.role))throw Error('Select senior or parent.');
 const date=new Date(data.completedAt);if(!Number.isFinite(date.getTime())||date.getTime()>Date.now()+86400000)throw Error('Invalid completion date.');
 return {id:data.id,kind:data.kind,version:m.version,name,email,role:clean(data.role,40),phone:clean(data.phone,40),path:clean(data.path,100),completedAt:date.toISOString(),consent:data.consent,source:m.url,answers:data.answers,result:scoreAssessment(data.kind,data.answers)};
}
