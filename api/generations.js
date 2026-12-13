import {database,sameOrigin,payload} from '../lib/db.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Method not allowed'});
 let id;
 if(req.method==='POST'){
  if(!sameOrigin(req))return res.status(403).json({error:'Origin not allowed'});
  let body;try{body=payload(req)}catch{return res.status(400).json({error:'Invalid event'})}
  if(!body||Object.keys(body).length!==1||typeof body.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id))return res.status(400).json({error:'Invalid event'});
  id=body.id;
 }
 try{
  const db=database();
  if(id)await db.query('INSERT INTO wrapped_browsers(id) VALUES($1) ON CONFLICT DO NOTHING',[id]);
  const {rows}=await db.query('SELECT count(*)::integer AS total FROM wrapped_browsers');
  return res.status(200).json(rows[0]);
 }catch{return res.status(503).json({error:'Counter unavailable'})}
}
