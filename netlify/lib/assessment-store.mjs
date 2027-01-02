import {getStore} from '@netlify/blobs';
import {timingSafeEqual} from 'node:crypto';
export const env=k=>globalThis.Netlify?.env?.get(k)??process.env[k];
export function equalSecret(a,b){if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export const store=(name)=>getStore({name,consistency:'strong'});
export const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function body(req){const raw=await req.text();if(raw.length>64000)throw Error('Request too large.');return JSON.parse(raw);}
