import {topics} from './import.js';
import {links} from './model.js';
import {summarize} from './story.js';
export function sourceName(url){
 const host=new URL(url).hostname.toLowerCase().replace(/^www\./,'').replace(/\.$/,'');
 return /(^|\.)linkedin\.com$/.test(host)||['lnkd.in','lndin.in'].includes(host)?'LinkedIn':host;
}
export const palettes=[['#41162a','#dde46f','#fff2da'],['#bcff65','#372284','#210c47'],['#feadc9','#f54112','#28114c'],['#143e38','#beff59','#fff3aa'],['#242280','#9a83ff','#ffef98']];
function rank(values){
 const map=new Map();for(const v of values)map.set(v,(map.get(v)||0)+1);
 return [...map].sort((a,b)=>b[1]-a[1]);
}
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
export function chapters(rows,period,preview=false,now=new Date(),plain=false){
 const {start,cards:old,totals}=summarize(plain?[]:rows,period,now);
 const saved=plain?rows:rows.filter(r=>new Date(r.savedAt)>=start&&new Date(r.savedAt)<=now).sort((a,b)=>a.savedAt.localeCompare(b.savedAt));
 const cards=[],unit=preview?'messages':'saves',dates=saved.map(r=>new Date(r.savedAt)),days=new Set(dates.map(d=>d.toDateString())).size;
 const add=(title,hero,sub,list=[],details=[])=>cards.push({title,hero:String(hero),sub,list,details});
 const units=n=>n===1?unit.slice(0,-1):unit;const counts=[saved.length+' '+units(saved.length),days+' active '+(days===1?'day':'days')];
 if(saved.length){
 const info=saved.map((r,i)=>({r,d:dates[i],tags:topics(r),domains:links(r.text).map(sourceName)}));
 const domains=rank(info.flatMap(i=>i.domains)),tags=rank(info.flatMap(i=>i.tags));
 const linkCount=info.reduce((n,i)=>n+i.domains.length,0);
 if(plain)counts.pop();counts.push(linkCount+(linkCount===1?' link':' links'));
 add('Your curiosity in numbers',saved.length,plain?units(saved.length)+' · '+counts[1]:units(saved.length)+' across '+days+' active '+(days===1?'day':'days')+' · '+counts[2],[],saved);
 if(tags.length){
 const [tag,n]=tags[0];add('Your leading interest',tag,n+' of '+saved.length+' '+units(saved.length)+' matched.',tags.slice(0,5),info.filter(i=>i.tags.includes(tag)).map(i=>i.r));
 const pairs=rank(info.flatMap(i=>i.tags.flatMap((a,k)=>i.tags.slice(k+1).map(b=>[a,b].sort().join(' × ')))));
 if(pairs.length)add('Where your interests met',pairs[0][0],pairs[0][1]+' shared '+units(pairs[0][1])+'',pairs.slice(1,4));
 }
 if(domains.length)add('Your most saved source',domains[0][0],domains.length+(domains.length===1?' distinct site':' distinct sites')+'',domains.slice(0,5),info.filter(i=>i.domains.includes(domains[0][0])).map(i=>i.r));
 if(!plain){
 const stamps=[...new Set(dates.map(d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000))];let best=0,run=0,prev=-2;
 for(const t of stamps){run=t===prev+1?run+1:1;best=Math.max(best,run);prev=t}
 if(best>1)add('Your longest run',best+' days','Consecutive days with '+unit);
 const months=rank(dates.map(key)),label=k=>new Date(k+'-01T12:00:00').toLocaleDateString('en',{month:'short',year:'numeric'});
 if(months.length>1){
 add('Your busiest month',label(months[0][0]),months[0][1]+' '+units(months[0][1])+' in one month',months.slice(0,5).map(([k,n])=>[label(k),n]),info.filter(i=>key(i.d)===months[0][0]).map(i=>i.r));
 const era=new Map();for(const i of info){const k=key(i.d);if(!era.has(k))era.set(k,[]);era.get(k).push(...i.tags)}
 const turns=[];for(const [k,t] of era){const top=rank(t)[0];if(top&&turns.at(-1)?.[1]!==top[0])turns.push([label(k),top[0]])}
 if(turns.length>1)add('How your interests shifted',turns.length+' chapters','Monthly leading topic · latest changes shown',turns.slice(-5));
 }
 if(dates.length>=3){
 const times=['After midnight','Morning','Afternoon','Evening'],blocks=rank(dates.map(d=>times[Math.floor(d.getHours()/6)]));
 add('Your saving rhythm',blocks[0][0],['00–06','06–12','12–18','18–24'][times.indexOf(blocks[0][0])]+' h · local timestamps',blocks);
 }
 if(days>1)add('Back to the beginning',dates[0].toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),'Your first entry in this period. Reveal it privately below.',[],[saved[0]]);
 }
 }
 if(!preview&&old.length){
 if(totals[1]!=='0 opens'||totals[2]!=='0 finishes')add('Your reading diary',totals[2],totals[1]+' · recorded in Revisit only');
 for(const [title,body,caption] of old.slice(1,-1))if(['You returned to this','Worth the wait','In your own words'].includes(title))add(title,title==='In your own words'?'A note you kept':caption,body);
 add('Dear future me…','One question','What do you want to carry forward?');cards.at(-1).letter=true;
 }
 if(!preview&&old.length)counts.splice(0,counts.length,...totals);
 if(cards.length){add(preview?'Full Wrapped':'Revisit Wrapped',counts[0],counts.slice(1).join(' · ')||totals.slice(1).join(' · '));cards.at(-1).summary=true}
 return {cards,counts,start,first:dates[0],last:dates.at(-1),highlight:cards.find(c=>c.title==='Where your interests met')?.hero||cards.find(c=>c.title==='Your leading interest')?.hero||''};
}

export function poster(report,theme,showInterest,mascot){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
 const ctx=canvas.getContext('2d'),[bg,accent,ink]=palettes[theme];
 const text=(value,x,y,size,color=ink,max=928,font='Georgia')=>{ctx.font=size+'px '+font;ctx.fillStyle=color;ctx.fillText(value,x,y,max)};
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 box(0,0,1080,1920,bg);
 ctx.save();ctx.translate(920,285);ctx.rotate(-.3);ctx.strokeStyle=accent;ctx.lineWidth=8;
 for(let i=0;i<10;i++){ctx.beginPath();ctx.ellipse(0,0,130+i*27,55+i*19,i*.10,0,Math.PI*2);ctx.stroke()}ctx.restore();
 text('REVISIT   /   SELF-CHAT',76,125,32,ink,928,'system-ui');
 text('Interest',67,410,156);text('Wrapped',67,579,156);
 box(72,660,936,520,'#fff2da');
 text(showInterest&&report.highlight?'A thread in my self-chat':'A note to future me',110,753,37,'#41162a');
 const title=showInterest&&report.highlight?report.highlight.replace(/ x /g,' × '):'Look what I kept.';
 text(title,105,890,84,'#41162a',854);
 const range=[report.first,report.last].map(d=>d.toLocaleDateString('en-GB',{month:'short',year:'numeric'})).join(' – ');
 text(range,110,1033,46,'#41162a',660);
 if(mascot?.complete&&mascot.naturalWidth)ctx.drawImage(mascot,755,932,200,250);
 report.counts.slice(0,3).forEach((v,i)=>text(v,78,1315+i*145,82));
 box(76,1720,928,4,accent);
 text('What would your self-chat reveal?',76,1800,41);
 return canvas;
}
