export function summarize(items,period,now=new Date()){
 const start=period==='All time'?new Date(0):new Date(now.getFullYear(),period==='Year'?0:now.getMonth(),period==='Year'||period==='Month'?1:now.getDate()-6);
 const within=x=>new Date(x)>=start&&new Date(x)<=now;
 const saved=items.filter(i=>within(i.savedAt)),done=items.filter(i=>i.done&&within(i.finishedAt)).sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt));
 const opened=items.flatMap(i=>(i.visits||[]).filter(within).map(()=>i));
 const active=[...new Set([...done,...saved,...opened])];
 const cards=[],short=i=>(i.text||'').slice(0,110),count=(n,word)=>n+' '+word+(n===1?'':'s');
 const totals=[count(saved.length,'save'),count(opened.length,'open'),count(done.length,'finish'+(done.length===1?'':'e'))];
 if(!active.length)return {cards:[],start,totals};
 cards.push(['Your '+(period==='7 days'?'week':period.toLowerCase())+' in curiosity',totals.join('  ·  '),'From the entries still in your diary']);
 const freq=arr=>{const map=new Map;for(const t of arr)map.set(t,(map.get(t)||0)+1);return [...map].sort((a,b)=>b[1]-a[1])};
 const topics=freq(active.flatMap(i=>i.tags||[])),top=topics[0];
 if(top){
 const tagged=i=>i.tags?.includes(top[0]);
 cards.push([top[0],count(top[1],'active entry').replace('entrys','entries')+' · '+done.filter(tagged).length+' finished',short(active.find(tagged))]);
 }
 const duo=freq(active.flatMap(i=>(i.tags||[]).flatMap((a,k)=>i.tags.slice(k+1).map(b=>[a,b].sort().join(' × ')))))[0];
 if(duo)cards.push(['A thread between interests',duo[0],count(duo[1],'entry').replace('entrys','entries')+' with both tags']);
 const repeated=freq(opened)[0];
 if(repeated?.[1]>1)cards.push(['You returned to this',short(repeated[0]),repeated[1]+' opens']);
 const longest=done.map(i=>[i,Math.floor((Date.parse(i.finishedAt)-Date.parse(i.savedAt))/86400000)]).sort((a,b)=>b[1]-a[1])[0];
 if(longest?.[1]>0)cards.push(['Worth the wait',short(longest[0]),count(longest[1],'day')+' from save to finish']);
 const thought=done.find(i=>i.reflection?.trim());
 if(thought)cards.push(['In your own words',thought.reflection,short(thought)]);
 if(cards.length===1)cards.push([done.length?'A page you finished':'A page to remember',short(active[0]),active[0].note||active[0].category]);
 cards.push(['Dear future me…','What question do you want to carry forward?','Private · saved on this device']);
 return {cards,start,totals};
}


