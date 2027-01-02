import {env,store} from './assessment-store.mjs';
export async function deliver(record,test=false){
 const token=env('ASSESSMENT_INGEST_TOKEN');if(!token)throw Error('Intake is not configured.');
 const r=await fetch('https://command.theathletecheck.com/.netlify/functions/assessment-results',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'submit',record,test}),signal:AbortSignal.timeout(8000)});
 if(!r.ok||!(await r.json()).saved)throw Error('Command center unavailable.');
}
export async function flush(){
 const db=store('assessment-outbox-v1'),start=Date.now();
 for await(const page of db.list({prefix:'pending/',paginate:true})){
  for(const blob of page.blobs){
   if(Date.now()-start>20000)return;
   const record=await db.get(blob.key,{type:'json'});if(!record)continue;
   try{await deliver(record);await db.delete(blob.key);}catch{console.warn('Assessment delivery pending');return;}
  }
 }
}
