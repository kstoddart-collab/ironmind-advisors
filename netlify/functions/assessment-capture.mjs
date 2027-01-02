import {normalizeSubmission} from '../lib/assessment-models.mjs';
import {env,equalSecret,store,reply,body} from '../lib/assessment-store.mjs';
import {deliver} from '../lib/assessment-outbox.mjs';
export const config={rateLimit:{action:'rate_limit',aggregateBy:['ip'],windowSize:60,windowLimit:40}};
export default async function capture(req,context){
 if(req.method!=='POST')return reply({error:'POST required'},405);
 const origin=req.headers.get('origin');
 const allowed=(env('ASSESSMENT_ALLOWED_ORIGINS')||'').split(',').filter(Boolean);
 const own=new URL(req.url).origin;
 const preview=env('CONTEXT')!=='production'&&origin===own;
 if(!allowed.includes(origin)&&!preview)return reply({error:'Origin not allowed.'},403);
 let data,record;try{data=await body(req);record=normalizeSubmission(data.record);}catch(e){return reply({error:e.message||'Invalid result.'},400);}
 if(record.kind!==env('ASSESSMENT_KIND'))return reply({error:'Incorrect assessment type.'},400);
 const test=data.test===true&&equalSecret(req.headers.get('x-assessment-test'),env('ASSESSMENT_INGEST_TOKEN'));
 if(data.test===true&&!test)return reply({error:'Test access required.'},403);
 if(!env('ASSESSMENT_INGEST_TOKEN'))return reply({error:'Intake is not configured.'},503);
 if(test){try{await deliver(record,true);return reply({saved:true,test:true});}catch{return reply({error:'Test delivery unavailable.'},503);}}
 const db=store('assessment-outbox-v1'),key='pending/'+record.id;
 try{await db.setJSON(key,record);}catch{return reply({error:'Results could not be saved. Please retry.'},503);}
 const forward=async()=>{try{await deliver(record);await db.delete(key);}catch{console.warn('Assessment queued for automatic retry');}};
 // Persist before acknowledging; the scheduled worker retries if delivery fails.
 if(context?.waitUntil)context.waitUntil(forward());else await forward();
 return reply({saved:true});
}
