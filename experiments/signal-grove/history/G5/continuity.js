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
function threshold(){
 show('The Threshold','<small>Restore human continuity</small><p>PremConX offers easy answers. Some sound right. Find out what happened before you decide.</p><div class=panel id=bonds></div><div class=list id=mirrors></div><p class=muted id=report></p><div class=row><button onclick="journals()">TOJ & NJ</button><button onclick="dlg.close()">Walk on</button></div>');
 $('bonds').textContent=crew.map((n,i)=>n+' '+(T.trust[i]?'♥ '+T.trust[i]:'· meet me')).join('   ')+' • '+T.cracks+' cracks';
 let first=recommend();
 let history=document.createElement('p');history.className='muted';
 let patterns=['acting with one clue','waiting twice','acting before looking','checking the same clue again'];
 let high=Math.max(...T.signs);
 history.textContent=high?'Neil noticed '+patterns[T.signs.indexOf(high)]+' '+high+' time(s) in these stories. Try '+cases[first][0]+' next. You choose.':'Try a story. Observe, ask a friend, then test the idea. Each checked story builds trust.';
 $('mirrors').before(history);
 for(let k of [first,...cases.map((_,i)=>i).filter(i=>i!==first)]){let b=document.createElement('button');b.textContent=(T.solved.includes(k)?'✓ ':k===first?'◆ ':'')+cases[k][0]+' · '+cases[k][2];b.onclick=()=>mirror(k);$('mirrors').append(b)}
 $('report').textContent=T.solved.length+' of 7 stories checked. '+T.trust.filter(Boolean).length+' friends joined. '+(T.solved.includes(2)?'The bridge is open.':'Calder is waiting at the bridge.')+(T.solved.length===7?' You checked all seven stories. Your journals show the choices you made.':'')
}
function mirror(k){
 const [who,friend,title,claim,seen,asked,tryIt,result]=cases[k],j=crew.indexOf(friend);
 let clues=T.clues[k]??={seen:false,asked:false},solved=()=>T.solved.includes(k);
 let last=logPair('PremConX',who+' • '+title+' '+claim,'This is a scene in the mirror. A claim can be partly right.','Look for a detail the story leaves out.',null,{scene:who});
 show(title,'<small id=person></small><div id=glass><canvas width=120 height=44 id=mirror></canvas><p id=claim></p></div><div class=muted id=hints></div><p id=answerP role=status></p><div class=moves id=verbs></div><p></p><div class=row><button id=readPair>Read both</button><button onclick="threshold()">All stories</button><button onclick="dlg.close()">Walk on</button></div>');
 $('person').textContent='PremConX · '+who+' with '+friend;$('claim').textContent=claim;
 let askWho=j;
 let party=document.createElement('div');party.className='row';
 $('verbs').before(party);
 let feedback=solved()?result:'What can we check?';
 function paint(){
 let canvas=$('mirror');c=canvas.getContext('2d');r(0,0,120,44,'#172b3b');oval(60,22,39,21,gold);oval(60,22,37,20,'#45647c');oval(60,22,33,19,'#25465b');
 if(who!=='Echo')villager(60,36,[0,0,who,'',1],0);else{for(let x of [51,66])oval(x,24,5,2,'#9cbccd')}
 for(let i=0;i<T.cracks;i++)for(let h=0;h<25;h++)r(33+i*10+Math.sin(h*.6+i)*2,10+h,1,1,cream);c=ctx;
 $('hints').textContent=[clues.seen?seen:'',clues.asked?asked:''].filter(Boolean).join(' ');
 $('answerP').textContent=feedback;$('verbs').replaceChildren();
 party.replaceChildren();
 if(T.trust.some(Boolean))crew.forEach((n,i)=>{if(i!==j&&!T.trust[i])return;let btn=document.createElement('button');btn.textContent=(i===askWho?'✓ ':'')+n;btn.onclick=()=>{askWho=i;paint()};party.append(btn)});
 let actions=['Observe','Ask','Act','Wait','Reflect','Rest'];
 actions.forEach((name,i)=>{let b=document.createElement('button');b.textContent=i===1?'Ask '+crew[askWho]:i===2&&clues.seen&&clues.asked?'Act · test it':name;b.onclick=()=>choose(i,name);$('verbs').append(b)});
 $('readPair').onclick=()=>journals(last.id)
 }
 function choose(i,name){
 let sign=-1,lesson='A clue can change the question.',next='Compare the two clues, then test one small step.',fresh=false;
 if(i===0){if(clues.seen&&!solved())sign=3;clues.seen=true;feedback=seen}
 if(i===1){if(clues.asked&&!solved())sign=3;clues.asked=true;let voice=crew[askWho];let lead=askWho===j?'':voice==='Ren'&&friend==='Calder'?'I tied that rope. Let’s check what actually moved. ':voice==='Calder'&&friend==='Ren'?'Let’s trace where Ren’s clue came from. ':voice==='Thea'?'I’ll help you separate the story from what we saw. ':'Let’s compare notes. ';feedback=voice+' • '+lead+asked}
 if(i===2){
 if(!clues.seen||!clues.asked){sign=clues.seen||clues.asked?0:2;feedback='The group paused. '+(!clues.seen?'Look around first.':'Ask '+friend+' what they noticed.');lesson='The team acted before collecting both clues.'}
 else{feedback=tryIt+' '+result;lesson=['One dark lamp did not tell us about every lamp.','Eight copies gave us one source.','The cart crossed once. That tells us about this crossing, not every future crossing.','An old result did not predict the new guess.','Checking one step left the rest of the path unknown.','The earlier tries showed where the hint helped.','A small test answered a question that waiting left open.'][k];next='What could still be different next time?';if(!solved()){T.solved.push(k);T.trust[j]++;T.cracks=Math.max(0,T.cracks-1);fresh=true;feedback+=' '+friend+(T.trust[j]===1?' joined you!':' trusts you more.')}}}
 if(i===3){if(T.last==='Wait')sign=1;feedback='We waited. Nothing new appeared.';lesson='Waiting left the question open.'}
 if(i===4){T.cracks=Math.max(0,T.cracks-1);feedback=clues.seen&&clues.asked?'Try this next. '+tryIt:'What did you see yourself? What did someone tell you?';lesson='Reflection leaves room to change a guess.'}
 if(i===5){S.team.forEach(f=>S.hp[f]=maxHP(f));feedback='Your pals rested. Their hearts are full.';lesson='A rest restored hearts. The evidence stayed the same.'}
 if(sign>=0&&!solved()){T.signs[sign]++;T.cracks=Math.min(6,T.cracks+1);feedback+=' A crack appeared.'}
 T.last=name;storeTrip();refresh();
 last=logPair(fresh?'Bond':'Choice',who+' · '+name+' • '+feedback,lesson,next,last.id,{friend,askedWho:i===1?crew[askWho]:null,action:name,cracks:T.cracks,trust:T.trust[j]});paint()
 }
 paint()
}
function finishMatch(outcome,detail){
 if(!openMatch)return;
 const m=openMatch;openMatch=null;
 logPair('Battle',m.name+' • '+outcome+'. '+detail+' '+kinds[m.f]+' has '+S.hp[m.f]+' hearts.',m.moves.includes('Guard')?'Guard blocked a hit during this match. One result does not tell us which move always works.':'This result belongs to one match with these moves.','Check the size of the next hit before you choose.',m.id,{moves:m.moves.slice(),outcome,startedWith:m.hp})
}
$('diary').onclick=()=>journals();$('quest').onclick=threshold;countEntries();
dlg.addEventListener('close',()=>{if(!dlg.open)finishMatch('Left','No win or loss recorded.')});

window.addEventListener('pagehide',()=>{if(openMatch){finishMatch('Interrupted','The page closed before a result.');dlg.close()}});
