import pg from 'pg';
let pool;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
  return pool ??= new pg.Pool({connectionString:process.env.DATABASE_URL,max:2});
}
export function sameOrigin(req) {
  const origin=req.headers.origin;
  const host=req.headers.host;
  return origin==='https://'+host || (process.env.NODE_ENV!=='production'&&origin==='http://'+host);
}
export function payload(req) {
  const body=typeof req.body==='string'?req.body:JSON.stringify(req.body??null);
  if(Buffer.byteLength(body)>512)throw new Error('Too large');
  return JSON.parse(body);
}
