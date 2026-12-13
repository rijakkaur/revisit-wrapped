import {database,sameOrigin,payload} from '../lib/db.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 if(!sameOrigin(req))return res.status(403).json({error:'Origin not allowed'});
 let body;try{body=payload(req)}catch{return res.status(400).json({error:'Invalid signup'})}
 const email=typeof body?.email==='string'?body.email.trim().toLowerCase():'';
 if(body?.consent!==true||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2)return res.status(400).json({error:'Enter a valid email and confirm consent.'});
 try{
  await database().query('INSERT INTO update_signups(email) VALUES($1) ON CONFLICT DO NOTHING',[email]);
  return res.status(200).json({ok:true});
 }catch{return res.status(503).json({error:'Signup unavailable. Try again later.'})}
}
