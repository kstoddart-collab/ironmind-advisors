/* Shared result delivery. No tracking, emails, or marketing actions. */
(()=>{
 const pending=new Map();
 function notice(entry,message,retry){
  let box=document.getElementById('assessment-save-status');
  if(!box){box=document.createElement('div');box.id='assessment-save-status';box.setAttribute('role','status');box.style.cssText='position:fixed;bottom:16px;right:16px;z-index:10000;max-width:min(420px,90vw);padding:14px 18px;border:1px solid #9aafc5;border-radius:8px;background:#fff;color:#18334b;font:14px/1.5 system-ui;box-shadow:0 3px 20px #0002';document.body.append(box);}
  box.replaceChildren(document.createTextNode(message));
  if(retry){const button=document.createElement('button');button.type='button';button.textContent='Retry saving';button.style.cssText='margin-left:10px;text-decoration:underline;color:inherit;background:none;border:0;font:inherit;cursor:pointer';button.onclick=()=>send(entry);box.append(button);}
  else if(message.startsWith('Shared')){const close=document.createElement('button');close.textContent='Dismiss';close.type='button';close.style.cssText='margin-left:10px';close.onclick=()=>box.remove();box.append(close);}
 }
 async function send(entry){
  if(entry.busy)return;entry.busy=true;
  try{
   const r=await fetch('/.netlify/functions/assessment-capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({record:entry.record}),keepalive:true,signal:AbortSignal.timeout(15000)});
   if(!r.ok||!(await r.json()).saved)throw Error('Save failed');
   pending.delete(entry.key);notice(entry,'Shared securely with Coach Kenny.');
  }catch{
   entry.attempts++;notice(entry,'Your report is ready, but sharing with Kenny is pending. Keep this page open and retry.',true);
   if(entry.attempts<4)setTimeout(()=>send(entry),Math.min(2000*2**entry.attempts,30000));
  }finally{entry.busy=false;}
 }
 const versions={athlete:'athlete-check-8-v1',executive:'identity-gain-40-v1',cadet:'cadet-readiness-8-v1',college:'college-reflection-8-v2'};
 const delivered=new Map();
 window.AssessmentSync={submit(data){
  // Same answers/contact in one attempt reuse the identifier; retakes can reset it.
  const key=JSON.stringify([data.kind,data.name,data.email,data.role,data.answers]);
  let entry=delivered.get(key);if(entry){if(pending.has(key))send(entry);return entry.record.id;}
  entry={key,attempts:0,busy:false,record:{...data,id:crypto.randomUUID(),version:versions[data.kind],completedAt:new Date().toISOString(),consent:'coach-results-v1'}};
  delivered.set(key,entry);pending.set(key,entry);notice(entry,'Sharing your report securely with Kenny…');send(entry);return entry.record.id;
 },reset(){delivered.clear();}};
 window.addEventListener('online',()=>pending.forEach(send));
 window.addEventListener('beforeunload',e=>{if(pending.size){e.preventDefault();e.returnValue='';}});
})();
