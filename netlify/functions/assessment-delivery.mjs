import {flush} from '../lib/assessment-outbox.mjs';
export const config={schedule:'*/5 * * * *'};
export default async function(){await flush();return new Response('OK');}
