import {openExport,parseChat} from './import.js';
import {chapters,palettes,poster} from './wrapped.js';
import {endpoint} from './config.js';
const entry=document.querySelector('#entry'),result=document.querySelector('#result'),form=document.querySelector('#import'),status=document.querySelector('#status');
let report,index=0;
const put=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n};
const button=(txt,fn,parent)=>{const b=put('button',txt,parent);b.onclick=fn;return b};
const date=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const reactions={
 'Your curiosity in numbers':'Look what you kept.',
 'Your leading interest':'You came back to this one.',
 'Where your interests met':'These two belong on the same page.',
 'Back to the beginning':'Let’s turn back a few pages.',
 'Full Wrapped':'Keep a snapshot for later.'
};
let theme=0,includeInterest=false,shareBlob=null;
const mascotArt=new Image();mascotArt.src='bookmark.svg';
function openDetails(c){
 const dialog=document.createElement('dialog');dialog.className='insight';
 document.body.append(dialog);put('h2',c.title,dialog);
 for(const [key,val] of c.list)put('p',key+' · '+val,dialog).className='line';
 for(const i of c.details.slice(0,5))put('p',date(new Date(i.savedAt))+' · '+i.text.slice(0,200),dialog);
 button('Close',()=>dialog.close(),dialog);
 dialog.onclose=()=>dialog.remove();dialog.showModal();
}
function downloadShare(){
 if(!shareBlob)return;
 const url=URL.createObjectURL(shareBlob),a=document.createElement('a');
 a.href=url;a.download='Interest-Wrapped.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function sharePanel(body){
 let canvas=poster(report,theme,includeInterest,mascotArt);
 const preview=put('div','',body);preview.className='poster-preview';preview.append(canvas);
 const tools=put('div','',body);tools.className='share-tools';
 const share=button('Share image',async()=>{
   if(!shareBlob)return;
   const file=new File([shareBlob],'Interest-Wrapped.png',{type:'image/png'});
   if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:'My Interest Wrapped'});return}catch(error){if(error.name==='AbortError')return}
   }
   downloadShare();feedback.textContent='Image downloaded. Attach it to an Instagram Story, Reel or X post.';
 },tools);
 const feedback=put('small','',tools);feedback.setAttribute('role','status');
 button('Download PNG',downloadShare,tools);
 button('Copy app link',async()=>{
  try{await navigator.clipboard.writeText(location.origin+location.pathname);feedback.textContent='App link copied.'}catch{feedback.textContent='Copy the address of this page to share the app.'}
 },tools);
 const switchTheme=button('Change colours',()=>{theme=(theme+1)%palettes.length;refreshPoster()},tools);
 if(report.highlight){
  const label=put('label',' Include my interest on the image',tools);
  const t=document.createElement('input');t.type='checkbox';t.checked=includeInterest;label.prepend(t);
  t.onchange=()=>{includeInterest=t.checked;refreshPoster()};
 }
 function refreshPoster(){
  shareBlob=null;share.disabled=true;
  const updated=poster(report,theme,includeInterest,mascotArt);canvas.replaceWith(updated);canvas=updated;
  updated.toBlob(blob=>{if(canvas===updated&&updated.isConnected){shareBlob=blob;share.disabled=!blob}},'image/png');
 }
 refreshPoster();
}
function show(){
 const c=report.cards[index],[bg,accent,fg]=palettes[index%palettes.length];
 result.replaceChildren();
 const card=put('article','',result);card.className=c.summary?'summary-card':'chapter-card action-'+(index%4);
 card.style.setProperty('--bg',bg);card.style.setProperty('--accent',accent);card.style.setProperty('--fg',fg);
 const ribbon=put('div','',card);ribbon.className='progress';
 for(let i=0;i<report.cards.length;i++){const jump=button('',()=>{index=i;show()},ribbon);jump.setAttribute('aria-label','Card '+(i+1));if(i<=index)jump.className='read';if(i===index)jump.setAttribute('aria-current','step')}
 put('small','INTEREST WRAPPED · '+(index+1)+' / '+report.cards.length,card);
 const body=put('div','',card);body.className='card-body';
 const guide=put('aside','',card);const mascot=put('img','',guide);mascot.src='bookmark.svg';mascot.alt='';put('span',reactions[c.title]||'Here’s another thing I noticed.',guide);
 if(c.summary){sharePanel(body)}else{
 put('p',c.title,body).className='label';put('h2',c.hero.replace(/ x /g,' × '),body);put('p',c.sub,body);
 for(const [key,val] of c.list.slice(0,3))put('p',key+' · '+val,body).className='line';
 if(c.details.length||c.list.length>3)button(c.details.length?'Peek at your saves':'Explore the breakdown',()=>openDetails(c),body);
 }
 const controls=put('nav','',result);
 const back=button('← Back',()=>move(-1),controls);back.disabled=index===0;
 if(index<report.cards.length-1)button('Next →',()=>move(1),controls);
 else button('Replay',()=>{index=0;show()},controls);
 button('Start over',()=>{report=null;document.body.classList.remove('story-mode');result.replaceChildren();result.hidden=true;entry.hidden=false;form.reset();form.querySelector('input').focus()},controls);
 let start=null;card.addEventListener('touchstart',e=>{start=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
 card.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);start=null},{passive:true});
 result.focus({preventScroll:true});
}
function move(step){if(report&&index+step>=0&&index+step<report.cards.length){index+=step;show()}}
document.addEventListener('keydown',e=>{if(!report||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)});
async function count(id){
 const payload=JSON.stringify({id});
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:payload,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4000)});
   if(response.ok){updateDisplay(await response.json());return}if(response.status<500)return;
  }catch{}
 }
}
function generate(rows){
 report=chapters(rows,'All time',true);
 if(!report.cards.length)throw Error('No dated messages to recap.');
 index=0;theme=0;includeInterest=false;document.body.classList.add('story-mode');result.hidden=false;entry.hidden=true;show();form.reset();status.textContent='';
 const id=browserId();if(id)void count(id);
}
const review=document.createElement('fieldset');review.hidden=true;form.append(review);
const clearReview=()=>{review.replaceChildren();review.hidden=true};
form.addEventListener('change',e=>{if(!review.contains(e.target))clearReview()});
function selectSenders(rows,names){
 clearReview();review.hidden=false;put('legend','Which sender labels are yours?',review);
 put('p','Choose only your name, number or aliases. Messages under other labels will be left out.',review);
 const choices=[];
 for(const name of names){
 const label=put('label','',review);label.className='check';
 const checkbox=document.createElement('input');checkbox.type='checkbox';label.append(checkbox,document.createTextNode(' '+name));choices.push([name,checkbox]);
 }
 const go=button('Generate from selected senders',()=>{const selected=new Set(choices.filter(([,box])=>box.checked).map(([name])=>name));if(!selected.size){status.textContent='Select at least one label.';return}
 try{generate(rows.filter(row=>selected.has(row.sender)));clearReview()}catch(e){status.textContent=e.message}},review);go.type='button';
 choices[0][1].focus();
}
let selectionVersion=0;
form.addEventListener('change',e=>{if(!review.contains(e.target))selectionVersion++});
async function analyse(entry,version,order){
 const rows=parseChat(await entry.read(),order,true).rows;
 if(version!==selectionVersion)return;
 const names=[...new Set(rows.map(r=>r.sender))];
 if(names.length>1){status.textContent='';selectSenders(rows,names);return}
 clearReview();generate(rows);
}
function chooseChat(files,version,order){
 clearReview();review.hidden=false;
 put('legend','Choose the chat inside your ZIP',review);
 const label=put('label','Chat text file',review),select=put('select','',label);
 put('option','Select a file',select).value='';
 for(const [i,file] of files.entries())put('option',file.name,select).value=String(i);
 const next=button('Continue',async()=>{
   if(select.value===''){status.textContent='Choose a chat TXT file to continue.';return}
   next.disabled=true;status.textContent='Reading your chat locally.';
   try{await analyse(files[Number(select.value)],version,order)}
   catch(error){if(version===selectionVersion)status.textContent=error.message}
   finally{next.disabled=false}
 },review);next.type='button';select.focus();
}
form.onsubmit=async e=>{
 e.preventDefault();const version=++selectionVersion;clearReview();const submit=form.querySelector('button');submit.disabled=true;status.textContent='Reading your export locally…';
 try{
  const file=form.querySelector('input[type=file]').files[0];
  if(!/\.(txt|zip)$/i.test(file.name))throw Error('Choose a TXT or ZIP export.');
  const order=form.querySelector('select').value;
  const files=await openExport(file);
  if(version!==selectionVersion)return;
  if(files.length>1){status.textContent='';chooseChat(files,version,order);return}
  await analyse(files[0],version,order);
 }catch(err){report=null;document.body.classList.remove('story-mode');result.hidden=true;entry.hidden=false;status.textContent=err.message}
 finally{submit.disabled=false}
};

function browserId(){
 try{
  const key='revisit-wrapped-id';
  if(!localStorage.getItem(key))localStorage.setItem(key,crypto.randomUUID());
  return localStorage.getItem(key);
 }catch{return null}
}
function updateDisplay(data){
 if(Number.isSafeInteger(data.total))document.querySelector('#live-count').textContent=new Intl.NumberFormat().format(data.total);
}
async function refreshCount(){
 try{const r=await fetch(endpoint,{cache:'no-store'});if(r.ok)updateDisplay(await r.json())}catch{}
}
void refreshCount();setInterval(refreshCount,30000);
const signup=document.querySelector('#signup');
signup.onsubmit=async e=>{
 e.preventDefault();const button=signup.querySelector('button'),feedback=document.querySelector('#signup-status');button.disabled=true;
 try{
  const res=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:signup.querySelector('input[type=email]').value,consent:signup.querySelector('input[type=checkbox]').checked})});
  const data=await res.json();if(!res.ok)throw Error(data.error||'Signup unavailable.');
  feedback.textContent='You’re on the Revisit updates list.';signup.reset();
 }catch(error){feedback.textContent=error.message}
 finally{button.disabled=false}
};
