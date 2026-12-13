import {links,normalize} from './model.js';
const rules={
'Cars':/cars?|automotive|mustang|porsche|bmw|ferrari|motorsport|formula 1|motorsports|hypercars?/,
'Scent':/fragrances?|scents?|aromas?|perfum\w*|olfactory|perfumery/,
'Textiles':/textiles?|fabrics?|weaving|yarns?|cotton|knitting/,
'Food':/food|recipes?|baking|cook\w*|chocolate|cocoa|coffee|fermentation/,
'Design':/design\w*|figma|typography|illustration|architecture/,
'Careers':/internships?|fellowships?|scholarships?|careers?|hiring|resume/,
'Business':/startups?|founders?|marketing|entrepreneur\w*|branding/,
'Technology':/coding|software|javascript|python|developer|chatgpt|machine learning|artificial intelligence|ai/,
'Science':/science|research|chemistry|materials|engineering|physics|catalysts?|hydrogen/,
'Music':/music|songs?|guitar|piano|jazz|concerts?|playlists?/,
'Sport':/sports?|football|cricket|badminton|tennis|basketball|marathon/,
'Travel':/travel\w*|hotels?|flights?|hiking|itinerary|tourism/,
'Books':/books?|novels?|poetry|literature|fiction|reading/,
'Art':/painting|drawing|photography|sketch\w*|cinema|films?/,
'Money':/finance|financial|investing|stocks?|mutual funds?|equity|savings/,
'Health':/medicine|medical|fitness|health|surgery|hospitals?|nutrition|workouts?/};
Object.assign(rules,{'Photography':/camera|lenses|aperture|photography|shutter speed/,'Scent':/fragrances?|scents?|aromas?|perfum\w*|olfactory|essential oils?|eau de parfum|attar|olfaction|top notes/,'Cars':/cars?|automotive|mustang|porsche|bmw|ferrari|motorsport|formula 1|motorsports|hypercars?|supercars?|classic cars|lamborghini|sedans?|hatchbacks?/});
const patterns=Object.entries(rules).map(([t,r])=>[t,new RegExp('\\b(?:'+r.source+')\\b','i')]);
export function topics(i){
 if(i.tags?.length)return i.tags;
 const text=i.text.replace(/https?:\/\/\S+/gi,url=>{try{return new URL(url).pathname.replace(/[_-]/g,' ')}catch{return ''}});
 return patterns.filter(([,r])=>r.test(text)).map(([t])=>t.toLowerCase()).slice(0,4);
}
export async function openExport(file){
 if(file.size>32*1024*1024)throw Error('Choose a text-only export under 32 MB.');
 if(!/\.zip$/i.test(file.name))return [{name:file.name,read:()=>file.text()}];
 const buf=await file.arrayBuffer(),v=new DataView(buf),u=i=>v.getUint16(i,true),n=i=>v.getUint32(i,true);
 let end=buf.byteLength-22;
 while(end>=0&&n(end)!==0x06054b50)end--;
 if(end<0)throw Error('Invalid ZIP. Extract the chat text file first.');
 let pos=n(end+16),choices=[];
 for(let i=0;i<u(end+10);i++){
  if(n(pos)!==0x02014b50)throw Error('Extract the .txt file and choose it directly.');
  const name=new TextDecoder().decode(buf.slice(pos+46,pos+46+u(pos+28)));
  if(/\.txt$/i.test(name)&&!name.includes('__MACOSX'))choices.push({pos,name});
  pos+=46+u(pos+28)+u(pos+30)+u(pos+32);
 }
 if(!choices.length)throw Error('No chat TXT file found in this ZIP.');
 return choices.map(({pos,name})=>({name,read:async()=>{const off=n(pos+42),start=off+30+u(off+26)+u(off+28),method=u(pos+10);
 if(u(pos+8)&1||![0,8].includes(method))throw Error('Extract the chat .txt file first.');
 let stream=file.slice(start,start+n(pos+20)).stream();
 if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
 const reader=stream.getReader(),chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>33554432){await reader.cancel();throw Error('Text exceeds 32 MB.')}chunks.push(value)}
 if(size!==n(pos+24))throw Error('Incomplete archive.');
 return new Blob(chunks).text();
 }}));
}
export async function readFile(file){
 const files=await openExport(file);
 if(files.length!==1)throw Error('Choose a chat TXT from this ZIP.');
 return files[0].read();
}
export function parseChat(source,order='DMY',inspect=false){
 const records=[];let current,skipped=0;
 const re=/^\[?(\d{1,4})[.\/-](\d{1,2})[.\/-](\d{1,4}),?\s+(\d{1,2}):(\d\d)(?::(\d\d))?\s*([ap]\.?m\.?)?\]?\s*(?:[-–]\s*)?(.*)$/i;
 for(let line of source.replace(/[\ufeff\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u202f\u00a0]/g,' ').split(/\r?\n/)){
  const m=line.match(re);
  if(!m){if(current)current.text+='\n'+line;continue}
  current=null;
  let [,a,b,c,h,min,sec,ap,body]=m;
  const match=body.match(/^(.{1,160}?):\s+(.*)$/);
  if(!match){skipped++;continue}
  let [d,mo,y]=a.length===4?[+c,+b,+a]:order==='MDY'?[+b,+a,+c]:[+a,+b,+c];
  if(y<100)y+=2000;
  if(ap&&(+h>12||+h<1)){skipped++;continue}
  const hour=ap?+h%12+(/^p/i.test(ap)?12:0):+h;
  const date=new Date(y,mo-1,d,hour,+min,+(sec||0));
  if(date.getDate()!==d||date.getMonth()!==mo-1||date.getFullYear()!==y||+min>59||hour>23||+sec>59||date>Date.now()){skipped++;continue}
  current={sender:match[1].trim(),text:match[2],savedAt:date.toISOString()};records.push(current);
 }
 const rows=records.filter(r=>{r.text=r.text.trim();return r.text&&!/^(?:<?(?:media|image|video|audio|sticker|document|gif|contact card|voice message) omitted>?|<attached:.*>|.*\(file attached\)|(?:you deleted this message|this message was deleted)\.?)$/i.test(r.text)});
 if(!rows.length)throw Error('No dated messages found. Check the date order or choose a WhatsApp text export.');
 if(!inspect&&new Set(rows.map(r=>r.sender)).size>1)throw Error('Several sender names found. Choose only your Message yourself export.');
 return {rows,skipped:skipped+records.length-rows.length};
}
export function batch(rows,existing){
 const seen=new Set(existing.map(i=>normalize(i.text))),added={};let duplicates=0,oversize=0;
 for(const r of rows){
  if(r.text.length>20000){oversize++;continue}
  const key=normalize(r.text);if(seen.has(key)){duplicates++;continue}seen.add(key);
  const id=crypto.randomUUID(),minutes=Math.min(180,Math.max(1,Math.ceil(key.split(' ').length/220),links(r.text).length?5:1));
  added['item:'+id]={id,text:r.text,savedAt:r.savedAt,category:'Unsorted',minutes,note:'',tags:[],done:false,lastPicked:0,imported:true};
 }
 return {added,duplicates,oversize};
}


