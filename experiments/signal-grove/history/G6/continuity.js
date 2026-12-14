// Each event is an independent insert. Both views share one atomic storage value.
const ledgerKey='sg-pair-1:', entries=[], localDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
let memoryOnly=false, openMatch=null;
try{
 for(let i=0;i<localStorage.length;i++){let k=localStorage.key(i);if(k?.startsWith(ledgerKey)){let v=JSON.parse(localStorage.getItem(k));if(v?.toj&&v?.nj)entries.push(v)}}
 entries.sort((a,b)=>a.seq-b.seq)
}catch{memoryOnly=true}
function countEntries(){
 $('diary').textContent='Journals · '+entries.length;
 $('saveProblem').hidden=!memoryOnly
}
function logPair(kind,fact,lesson,test,parent=null,info={}){
 const id=Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('-'),now=Date.now();
 const e={id,seq:(entries.at(-1)?.seq||0)+1,time:new Date(now).toISOString(),day:localDay(now),place:zones[S.z],kind,parent,
 toj:{source:kind==='My note'?'The Original':'Game observation',fact,...info},
 nj:{source:'Neil • game rules',evidence:id,reading:lesson||'The result is still open.',next:test||'Look for one more clue before deciding.'}};
 entries.push(e);
 try{localStorage.setItem(ledgerKey+id,JSON.stringify(e))}catch{memoryOnly=true}
 countEntries();return e
}
function journals(id,mode='TOJ',day='',type=''){
 let filtered=entries.filter(e=>(!day||e.day===day)&&(!type||e.kind===type)),e=filtered.find(v=>v.id===id)||filtered.at(-1);
 show('The two journals','<div class=row><button id=tojTab>TOJ · My story</button><button id=njTab>NJ · Neil</button></div><p class=muted>Saved in this browser from this update onward. Dates follow India time. Export includes your notes.</p><div class=row><select aria-label="Day" id=days class=grow></select><select id=types aria-label="Experience" class=grow></select></div><select id=events aria-label="Entry"></select><div class=panel id=paper></div><div class=row><button id=older>← Older</button><button id=newer>Newer →</button><button id=source>Source</button></div><p></p><details><summary>Add my own words</summary><p>What did you notice, feel or change your mind about? A new entry keeps the first one intact.</p><textarea id=thought rows=3 maxlength=2400></textarea><button id=append>Keep this note</button></details><p></p><div class=row><button id=downloadJ>Export both</button><button onclick="threshold()">The Threshold</button></div>');
 let tab=m=>journals(e?.id,m,day,type);
 $('tojTab').onclick=()=>tab('TOJ');$('njTab').onclick=()=>tab('NJ');$(mode==='TOJ'?'tojTab':'njTab').className='go';
 for(let [el,field,all,val] of [['days','day','All dates',day],['types','kind','All events',type]]){
 $(el).add(new Option(all,''));for(let v of new Set(entries.map(e=>e[field]).reverse()))$(el).add(new Option(v,v));$(el).value=val;
 $(el).onchange=()=>journals(null,mode,$('days').value,$('types').value)}
 for(let v of [...filtered].reverse())$('events').add(new Option('#'+v.seq+' · '+v.kind+' · '+v.place,v.id));
 $('events').onchange=()=>journals($('events').value,mode,day,type);
 $('paper').style.whiteSpace='pre-line';$('paper').textContent='No entries here yet. Talk to a neighbour or add your own note.';
 let at=filtered.indexOf(e);
 $('older').disabled=at<=0;$('newer').disabled=at<0||at===filtered.length-1;
 $('older').onclick=()=>journals(filtered[at-1].id,mode,day,type);$('newer').onclick=()=>journals(filtered[at+1].id,mode,day,type);
 $('source').hidden=!e||(!e.parent&&mode==='TOJ');
 if(e){
 $('events').value=e.id;
 let stamp=e.day+' · '+new Date(e.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})+' IST';
 $('paper').textContent=stamp+'\n\n'+(mode==='TOJ'?'The Original’s Journal\n'+e.toj.source+'\n\n'+e.toj.fact+(e.toj.moves?'\n'+e.toj.moves.join(' → '):''):'Neil Journal · from #'+e.seq+'\nA possible lesson\n'+e.nj.reading+'\n\nTry next\n'+e.nj.next+'\n\nWritten by game rules.') ;
 $('source').textContent=mode==='NJ'?'See TOJ #'+e.seq:'Earlier event';$('source').onclick=()=>journals(mode==='NJ'?e.id:e.parent)
 }
 $('append').onclick=()=>{let t=$('thought').value.trim();if(t){let note=logPair('My note',t,'You added your own account. Its meaning is yours to decide.','Compare the note with what happens next.',e?.id);journals(note.id)}};
 $('downloadJ').onclick=()=>{let blob=new Blob([JSON.stringify({version:1,timezone:'Asia/Kolkata',entries},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Signal-Grove-TOJ-NJ.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
}
const cases=[
 ['Fog','Thea','A lamp went out','“The whole village probably lost power.”','Another lamp is still glowing.','Ren saw the wick get wet.','Dry the wick and try one lamp.','The lamp lights again.'],
 ['Noise','Ren','Eight warnings','“Eight people sent the same warning. That’s plenty.”','Each note has the same spelling mistake.','Thea saw one child make eight copies.','Find the first note.','One report was copied eight times.'],
 ['Verdict','Calder','The bridge shook','“The bridge shook once. Close it for good.”','Only the bell rope moves when the wind blows.','Ren tied the rope to a loose sign. Calder has a test cart.','Ask Calder to send the empty cart first.','The cart crosses. Calder fastens the sign and opens the bridge.'],
 ['Echo','Thea','Yesterday’s mistake','The mirror replays yesterday’s wrong guess. No one speaks.','The new book has two extra lines.','Ren changed the clue from one word to two.','Try the same question again.','The new guess is different this time.'],
 ['Fear','Ren','The dark path','“There could be a hole. Let’s never go there.”','A shadow moves when the lantern sways.','Calder can shine a light from the gate.','Light up just the first step.','The first step is clear. The bend is still out of sight.'],
 ['Mask','Calder','The perfect score','“Everyone thinks I’m good at this. Let’s show only the wins.”','Two unfinished tries sit under the scorecard.','Thea remembers a hint that helped on the third try.','Put all three tries on the board.','The board shows where the hint helped.'],
 ['Limbo','Thea','One more book','“Read one more book before trying the first line.”','A short practice line is already on the desk.','Ren can check a guess without changing the original.','Try one line on a spare page.','The practice page gives the team something to check.']
];
const crew=['Thea','Ren','Calder'];
const T=S.threshold??={trust:[0,0,0],solved:[],signs:[0,0,0,0],cracks:0,clues:{},last:null};
function recommend(){
 const bias=[[2,5],[4,0],[1,3],[6,0]],high=Math.max(...T.signs);
 let order=high?[...bias[T.signs.indexOf(high)],0,1,2,3,4,5,6]:[0,1,2,3,4,5,6];
 return order.find(k=>!T.solved.includes(k))??0
}
// Each incident has a place, a visible clue and a witness. Only player proximity
// and time in the active game count as observing a clue.
const sites=[
 [0,9,5,7,5], [1,17,5,16,6], [0,13,8,12,6],
 [2,9,6,7,6], [3,14,5,16,6], [4,8,6,10,6], [5,9,9,8,10]
];
const props=['lamp','notices','rope','mirror','shadow','scores','books'];
const doNames=['Dry the wick','Check the first note','Send the cart','Try two words','Shine a light','Show all tries','Try a line'];
const sounds=[
 ['The lamp sputters.','The light goes out.','The lamp across the path stays lit.'],
 ['Ren pins up a warning.','More copies land on the board.','The same red mark appears on every copy.'],
 ['A gust rattles the crossing.','The bell rope swings.','The planks stay still.'],
 ['The mirror plays yesterday’s guess.','Two fresh lines appear.','The old guess keeps playing.'],
 ['A long shadow crosses the path.','The lantern swings.','The shadow moves with it.'],
 ['A gold star covers the board.','A corner lifts in the breeze.','Two earlier tries peek out underneath.'],
 ['Thea opens a book.','Another book lands on the pile.','A blank practice sheet waits beside it.']
];
const learnings=['One dark lamp did not tell us about every lamp.','Eight copies gave us one source.','One cart crossed. That tells us about this crossing, not every future crossing.','An old result did not predict the new guess.','Checking one step left the rest of the path unknown.','The earlier tries showed where the hint helped.','A small test gave us new information.'];
let talking=null,activeScene=-1,watchMs=0,fieldTime=0,previousTick=null,lastBeat='',pendingTest=null,fieldMessage='',messageEnd=0;
const localScenes=()=>sites.map((v,k)=>k).filter(k=>sites[k][0]===S.z);
const clue=k=>T.clues[k]??={seen:false,asked:false};
const finished=k=>T.solved.includes(k);
const distanceTo=(a,b)=>Math.abs(a-S.x)+Math.abs(b-S.y);
function nearProp(k){let [,a,b]=sites[k];return distanceTo(a,b)<=2||(k===2&&S.x===15&&S.y===8)}
function nearFriend(k){let [,,,a,b]=sites[k];return distanceTo(a,b)<=1}
function liveNear(){return localScenes().find(k=>nearProp(k)||nearFriend(k))??-1}
function resetField(){
 if(pendingTest&&sites[pendingTest.k][0]!==S.z){
   track(pendingTest.k,'Left','Left before the test ended.','The result is unknown.','Go back and watch the test.');
   pendingTest=null
 }
 talking=null;activeScene=-1;watchMs=0;fieldMessage='';lastBeat='';
 for(let k of localScenes()){let [,a,b]=sites[k];if(k!==2&&!blocks.has(key(a,b)))solid(a,b)}
}
function track(k,action,fact,reading,next,kind='Choice'){
 let p=clue(k),e=logPair(kind,cases[k][0]+' · '+fact,reading,next,p.lastId||null,{scene:cases[k][0],action,friend:cases[k][1],location:zones[sites[k][0]],cracks:T.cracks});
 p.lastId=e.id;storeTrip()
}
function hint(s,duration=4000){fieldMessage=s;messageEnd=fieldTime+duration;refresh()}
function focusField(k){
 if(!localScenes().includes(k))return;
 talking=null;
 if(activeScene!==k){activeScene=k;watchMs=0;fieldMessage='';lastBeat='';
 if(!finished(k)&&!clue(k).noticed){clue(k).noticed=true;track(k,'Encounter',cases[k][2]+'. '+cases[k][3],'Someone offered a view of the scene. The cause is still open.','Stay close and watch what moves.','PremConX')}}
 refresh()
}
function approach(k,witness=false){
 let [,a,b,u,v]=sites[k];if(witness){let o=objects.find(o=>o.type==='npc'&&o.data[4]===10+k);if(o)walkTo(u,v,o);return}
 if(nearProp(k)){focusField(k);return}
 walkTo(a,b,{a,b,type:'incident',data:k,wall:true})
}
function tickField(t){
 let dt=previousTick===null?0:Math.min(200,Math.max(0,t-previousTick));previousTick=t;
 if(document.hidden||dlg.open)return;
 fieldTime+=dt;
 if(pendingTest&&fieldTime-pendingTest.start>=2600)completeTest();
 let k=liveNear();
 if(k!==activeScene){
 if(k<0){activeScene=-1;watchMs=0;fieldMessage='';refresh()}
 else focusField(k)
 }
 if(fieldMessage&&fieldTime>=messageEnd){fieldMessage='';refresh()}
 if(k<0||talking||finished(k))return;
 let p=clue(k);
 if(!nearProp(k)||inMotion||route.length)watchMs=0;
 else if(!p.seen){
 watchMs+=dt;
 if(watchMs>=3300){
 p.seen=true;track(k,'Observe',cases[k][4],'You saw a detail before deciding.','Compare it with a witness’s account.');hint(cases[k][4],3800)
 }}
 let beat=Math.floor(fieldTime/2400);
 if(beat!==lastBeat){lastBeat=beat;refresh()}
}
function askLocal(k){
 focusField(k);let p=clue(k),[who,friend,,,seen,asked]=cases[k];
 if(finished(k)){hint(friend+' • '+cases[k][7]);track(k,'Revisit','Spoke with '+friend+' again.','The scene has already changed.','Check another story.','Encounter');return}
 if(p.asked&&T.last==='Ask')pressure(3);
 p.asked=true;T.last='Ask';track(k,'Ask',friend+' said “'+asked+'”','A witness gives a second view.','Look at the scene too.','Encounter');hint(friend+' • '+asked,6500)
}
function pressure(n){T.signs[n]++;T.cracks=Math.min(6,T.cracks+1)}
function fieldChoice(k,name){
 if(activeScene!==k||finished(k)||pendingTest)return;
 let p=clue(k),text='',reading='The question stays open.',next='Watch and ask before deciding.';
 if(name==='Act'){
 if(!nearProp(k))return approach(k);
 if(!p.seen||!p.asked){pressure(p.seen||p.asked?0:2);text=!p.seen?'Something is moving. Stay here and watch for a moment.':'Ask '+cases[k][1]+' what happened first.';reading='There was still a missing clue.'}
 else{pendingTest={k,start:fieldTime};text=cases[k][6];reading='The test has started. Its result is still unknown.';next='Watch what changes.'}
 }else if(name==='Wait'){if(T.last==='Wait')pressure(1);text='You give it a moment. The scene keeps moving.'}
 else if(name==='Reflect'){T.cracks=Math.max(0,T.cracks-1);text=p.seen&&p.asked?'The clues fit. '+cases[k][6]:'What did you see? What did someone tell you?'}
 else{S.team.forEach(i=>S.hp[i]=maxHP(i));text='Your team rested. All hearts are full.'}
 T.last=name;track(k,name,name+' • '+text,reading,next);hint(text)
}
function completeTest(){
 let {k}=pendingTest;pendingTest=null;
 if(finished(k))return;
 let j=crew.indexOf(cases[k][1]);T.solved.push(k);T.trust[j]++;T.cracks=Math.max(0,T.cracks-1);
 let result=cases[k][7]+' '+crew[j]+(T.trust[j]===1?' joined you!':' trusts you more.');
 track(k,'Result',result,learnings[k],'What could change on the next try?','Bond');
 if(activeScene===k)hint(result,6500);else refresh()
}
function threshold(){
 if(dlg.open)dlg.close();talking=null;
 let choices=localScenes().filter(k=>!finished(k)),k=choices.includes(recommend())?recommend():choices[0];
 if(k!==undefined){approach(k);return}
 let other=sites.findIndex((v,i)=>!finished(i));say(other<0?'All seven stories checked. See your journals.':'Look around '+zones[sites[other][0]]+' for the next clue.')
}
function fieldHud(){
 let box=$('fieldActions');box.replaceChildren();box.hidden=true;
 $('quest').textContent='Look around · '+T.solved.length+'/7';
 function main(text,fn){$('next').textContent=text;$('next').onclick=fn}
 function extra(name,fn){let b=document.createElement('button');b.textContent=name;b.onclick=fn;box.append(b);box.hidden=false}
 if(talking){let a=talking;$('who').textContent=a.name;$('say').textContent=a.line;
 main(a.action,a.fn);if(a.action!=='See you!')extra('Walk on',()=>{talking=null;refresh()});
 if(a.n){c=$('face').getContext('2d');c.clearRect(0,0,24,24);villager(12,23,a.n,0);c=ctx}return}
 let k=activeScene;if(k<0||!localScenes().includes(k))return;
 let [who,friend,title,claim,seen,asked]=cases[k],p=clue(k),beat=Math.floor(fieldTime/2400)%4;
 $('who').textContent=title+(finished(k)?' · ✓':'');
 if(finished(k)){
 $('say').textContent=fieldMessage||cases[k][7];main('Keep exploring',()=>{activeScene=-1;talking={name:zones[S.z],line:'Follow a path or tap a neighbour.',action:'Map & team',fn:atlas};refresh()});return
 }
 $('say').textContent=fieldMessage||(beat===3?claim:sounds[k][beat]);
 if(pendingTest?.k===k){main('Watching…',()=>{});return}
 if(!p.seen&&!nearProp(k))main('Find the '+props[k],()=>approach(k));
 else if(!p.seen)main('Watch here',()=>{route=[];pending=null;hold=-1;hint('Stay close for a few seconds. Look at the '+props[k]+'.',1800)});
 else if(!p.asked)main('Ask '+friend,()=>nearFriend(k)?askLocal(k):approach(k,true));
 else main(doNames[k],()=>fieldChoice(k,'Act'));
 if(!p.asked&&!p.seen)extra('Ask '+friend,()=>nearFriend(k)?askLocal(k):approach(k,true));
 if(!p.asked||!p.seen)extra('Act now',()=>fieldChoice(k,'Act'));
 for(let a of ['Wait','Reflect','Rest'])extra(a,()=>fieldChoice(k,a));
 if(p.seen&&p.asked)extra('Clues',()=>hint(seen+' '+asked,7500));
 crew.forEach((n,j)=>{if(T.trust[j]&&n!==friend)extra('Ask '+n,()=>{let line=n==='Ren'&&k===2?'I tied the rope. Check what actually moved.':n==='Calder'&&friend==='Ren'?'Can we trace Ren’s clue to its source?':n==='Thea'?'Let’s separate what we heard from what we saw.':p.seen?'Compare that with what '+friend+' said.':'Look at the '+props[k]+' first.';track(k,'Ask party',n+' said “'+line+'”','A suggestion still needs checking.','Look for the clue.','Encounter');hint(n+' • '+line)})})
}
function offerMatch(i){
 route=[];hold=-1;pending=null;let name=kinds[i];logPair('Encounter','Spotted '+name+' in the grass.','A wild pal came close.','Choose whether to meet it.');
 talking={name:'Wild '+name,line:'A rustle in the leaves. '+name+' is watching you.',action:'Challenge',fn:()=>battle(i,false)};refresh()
}
function drawIncidents(t){
 for(let k of localScenes()){
 let [,a,b]=sites[k],x=tx(a),y=ty(b),done=finished(k),u=fieldTime/1000,s=Math.sin(u*3),swing=Math.round(6*s),phase=(u%9.6),trial=pendingTest?.k===k?Math.min(1,(fieldTime-pendingTest.start)/2600):0;
 function sheet(X,Y){r(X-1,Y-1,10,12,ink);r(X,Y,8,10,cream);r(X+1,Y+2,5,1,'#796459');r(X+1,Y+4,6,1,'#796459');r(X+3,Y+6,2,2,red)}
 function lamp(X,Y,lit){r(X-2,Y-23,4,23,ink);r(X-6,Y-26,12,14,ink);r(X-4,Y-24,8,10,lit?gold:'#495966');r(X-2,Y-22,4,6,lit?cream:ink);if(lit)oval(X,Y-19,10,10,'#ffeb722e')}
 function desk(){r(x-12,y-4,24,5,'#754839');r(x-14,y-9,28,7,ink);r(x-13,y-8,26,3,'#efb764')}
 if(k===0){
 lamp(x,y,done||trial>.55||phase<1.4&&s>0);
 if(!done&&!trial)for(let i=0;i<4;i++)r(x-5+i*3,y-35+(u*12+i*5)%15,1,3,'#83eaff')
 }
 if(k===1){
 post(x,y);let n=done?1:trial?Math.ceil(8*(1-trial)):Math.min(8,1+Math.floor(phase*2));
 for(let i=0;i<n;i++)sheet(x-11+(i%4)*6+(i>0?s:0),y-22+Math.floor(i/4)*9)
 }
 if(k===2){
 r(205,104,3,17,ink);r(205,103,16,3,ink);
 let shift=done?0:swing;
 for(let j=0;j<12;j++)r(218+shift*j/12,105+j,2,1,'#6d4333');
 r(216+shift,115,6,5,ink);r(217+shift,115,4,4,gold);r(215+shift,119,8,2,ink);
 if(!done&&!trial){for(let j=0;j<3;j++)r(180+((u*32+j*12)%65),100+j*5,9,1,'#fff6d897')}
 let cart=done?247:trial?195+trial*52:193;
 r(cart-8,130,16,7,ink);r(cart-7,131,14,4,'#ef9953');for(let j of [-5,5]){oval(cart+j,138,3,3,ink);r(cart+j-1,137,2,2,cream)}
 }
 if(k===3){
 desk();oval(x,y-18,10,13,ink);oval(x,y-18,8,11,'#79b5d3');r(x-4,y-24,3,7,cream);
 let yes=done||trial>.6;r(x-4,y-17,9,6,ink);r(x-3,y-16,7,3,yes?mint:red);
 if(phase>2||done){sheet(x+6,y-13);r(x+7,y-7,6,1,leaf);r(x+7,y-5,6,1,leaf)}
 }
 if(k===4){
 let dx=done?0:swing;
 for(let j=0;j<13;j++)r(x-3+dx*j/6,y-5+j,7,1,'#23384d93');
 r(x-9,y-26,3,26,ink);r(x-9,y-26,12,3,ink);
 for(let j=0;j<8;j++)r(x+dx*j/8,y-24+j,1,1,ink);
 r(x+dx-4,y-17,9,9,ink);r(x+dx-3,y-16,7,7,gold);
 if(done||trial)oval(x,y,13,7,'#fff297a1')
 }
 if(k===5){
 desk();sheet(x-13,y-18);sheet(x+4,y-18);
 let offset=done?14:trial?14*trial:Math.max(0,s*7);
 r(x-13,y-20-offset,26,14,ink);r(x-11,y-19-offset,22,11,'#755084');r(x-1,y-18-offset,3,9,gold);r(x-4,y-15-offset,9,3,gold)
 }
 if(k===6){
 desk();let n=done?2:Math.min(5,2+Math.floor(phase));
 for(let j=0;j<n;j++){r(x-12,y-12-j*4,14,4,ink);r(x-11,y-11-j*4,12,2,[red,mint,gold][j%3])}
 sheet(x+4,y-17);r(x+4,y-17,8,10,cream);if(done||trial)r(x+5,y-14,done?6:Math.ceil(6*trial),2,ink)
 }
 if(!done&&activeScene===k&&!clue(k).seen&&nearProp(k)){
 let Y=y+(k===2?13:4);r(x-10,Y,21,3,ink);r(x-9,Y+1,Math.round(19*watchMs/3300),1,gold)
 }
 }
}

function finishMatch(outcome,detail){
 if(!openMatch)return;
 const m=openMatch;openMatch=null;score.sync();
 logPair('Battle',m.name+' • '+outcome+'. '+detail+' '+kinds[m.f]+' has '+S.hp[m.f]+' hearts.',m.moves.includes('Guard')?'Guard blocked a hit during this match. One result does not tell us which move always works.':'This result belongs to one match with these moves.','Check the size of the next hit before you choose.',m.id,{moves:m.moves.slice(),outcome,startedWith:m.hp})
}
$('diary').onclick=()=>journals();$('quest').onclick=threshold;countEntries();
dlg.addEventListener('close',()=>{if(!dlg.open)finishMatch('Left','No win or loss recorded.')});

window.addEventListener('pagehide',()=>{if(openMatch){finishMatch('Interrupted','The page closed before a result.');dlg.close()}});

// Only decode a cue once the player has turned on the soundtrack.
const score=(()=>{
 const music=$('music'),panel=$('playing'),song=$('song'),volume=$('volume');
 const routes=['willow','wood','bay','pass','peak','study','rest','peak','bay','pass','study'];
 const titles={willow:'Modification',wood:'Of Change',bay:'The Gods come Running',pass:'Of Assembly – Complex',peak:'Transcription – Signal (Transmission)',study:'Transcription – Signal (Interpretation)',rest:'Modification',wild:'Modification',keeper:'The Gods come Running',sol:'Modification'};
 let ac,bus,current,wanted='',enabled=false,version=0;
 const recent=new Map();
 try{volume.value=localStorage.getItem('grove-volume')??48}catch{}
 volume.oninput=()=>{
   if(bus)bus.gain.setTargetAtTime(volume.value/100,ac.currentTime,.025);
   try{localStorage.setItem('grove-volume',volume.value)}catch{}
 };
 function fadeOut(seconds){
   if(!current)return;
   const {node,level}=current,t=ac.currentTime;
   level.gain.cancelScheduledValues(t);
   level.gain.setTargetAtTime(0,t,seconds/5);
   node.stop(t+seconds);
   current=null
 }
 function stop(failed=false){
   enabled=false;wanted='';version++;fadeOut(.16);
   music.setAttribute('aria-pressed','false');music.textContent=failed?'♫ Retry':'♫ Music';
   panel.hidden=!failed;
   if(failed)song.textContent='Couldn’t play music. Tap Retry.'
 }
 async function sync(){
   if(!enabled)return;
   const key=openMatch?(openMatch.boss?(S.z===4?'sol':'keeper'):'wild'):routes[S.z];
   if(key===wanted)return;
   wanted=key;
   const request=++version;
   song.textContent='Loading music…';
   try{
     let buffer=recent.get(key);
     if(!buffer){
       const res=await fetch('music/'+key+'.mp3');
       if(!res.ok)throw Error('audio');
       buffer=await ac.decodeAudioData(await res.arrayBuffer())
     }
     if(request!==version)return;
     recent.delete(key);recent.set(key,buffer);
     if(recent.size>3)recent.delete(recent.keys().next().value);
     const node=ac.createBufferSource(),level=ac.createGain();
     node.buffer=buffer;node.loop=true;
     node.connect(level);level.connect(bus);
     node.onended=()=>{node.disconnect();level.disconnect()};
     const t=ac.currentTime;
     fadeOut(.55);
     level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(1,t+.42);
     node.start();current={node,level};
     song.textContent='♫ '+titles[key]+' · '+(openMatch?(openMatch.boss?'Keeper battle':'Wild battle'):zones[S.z])
   }catch{if(request===version)stop(true)}
 }
 music.onclick=()=>{
   if(enabled){stop();return}
   try{
     if(!ac){
       ac=new (window.AudioContext||window.webkitAudioContext)();
       bus=ac.createGain();bus.connect(ac.destination)
     }
     bus.gain.value=volume.value/100;
     enabled=true;panel.hidden=false;
     music.setAttribute('aria-pressed','true');music.textContent='♫ Mute';
     ac.resume().catch(()=>stop(true));sync()
   }catch{stop(true)}
 };
 window.addEventListener('visibilitychange',()=>{
   if(!ac)return;
   if(document.hidden)ac.suspend().catch(()=>{});
   else if(enabled)ac.resume().catch(()=>stop(true))
 });
 return {sync}
})();
