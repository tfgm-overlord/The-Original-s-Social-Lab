let pets=[],pick=0,chapter=0;
const shelf='grove-pals-1',pal=()=>pets[pick],words=t=>t.toLowerCase().match(/[\p{L}\p{M}\p{N}’']+/gu)||[];
try{let old=JSON.parse(localStorage.getItem(shelf));if(old){pets=old.pets;pick=old.pick;chapter=old.chapter}}catch{}
function keep(){try{localStorage.setItem(shelf,JSON.stringify({pets,pick,chapter}));return true}catch{warn('No space left. Save a copy of your pal before leaving.');return false}}
const extras=['Sound','Voice','Pictures','Movies','Code','Tools'];
function home(){
 let p=pal();$('who').textContent=p?'My word pal • '+p.name:'Pip • Lost words';
 $('say').textContent=p?'Teach me a sentence or give me a new skill.':'A puppy and a kitten lost their sounds. Can you help me put them back?';
 $('next').textContent=p?'Play together →':chapter?'Keep playing →':'Help Pip →';$('next').onclick=()=>p?play():start(chapter);
 $('badges').textContent=p?'★ '+p.skills.length+' / 6 skills':'★ '+chapter+' / 3 clues';
 $('book').textContent='Pals · '+pets.length;$('school').textContent='Skills';$('chip').textContent='More';
 tags.forEach((e,i)=>{e.textContent=['Word Hut','Sound Mill','Art Lodge','Tool Pool'][i];e.classList.toggle('active',p?false:i===0)})
}
function start(n=0){
 if(!core)return;
 chapter=n;keep();hud();
 show('Help Pip','<div class=row><canvas id=pip width=24 height=24></canvas><small>Clue '+(n+1)+' of 3</small></div><div id=scene></div><p role=status class=coin id=tip></p><button hidden id=onward class=go>Next →</button>');
 c=$('pip').getContext('2d');spirit(12,20,0);c=ctx;
 let s=$('scene'),tip=$('tip');
 function pass(t){logPair('Lesson',['Picked woof for the puppy.','Revealed the word kitten.','Turned the page and found yip.'][n],t,'Try another line with your word pal.');tip.textContent=t;$('onward').hidden=false;$('onward').onclick=()=>n===2?createPal():start(n+1)}
 if(n===0){
 s.innerHTML='<h1>Who made that sound?</h1><div class=bubble>🐶 Puppy says woof.<br>🐱 Kitten says meow.</div><p>My last word fell off! Tap the word that fits.</p><div class=bubble>🐶 Puppy says <b>___</b></div><div class=row><button id=cat>Meow</button><button id=dog>Woof</button></div>';
 $('cat').onclick=()=>{logPair('Lesson','Picked meow for the puppy.','Meow followed kitten in this story.','Look at the first word.');tip.textContent='The kitten says that. Check the puppy’s line.';$('onward').hidden=true};$('dog').onclick=()=>pass('Woof! You used the first word to help you.')
 }else if(n===1){
 s.innerHTML='<h1>Let Pip peek</h1><p>Pip saw both lines. Now Pip can see only the last word before the gap.</p><div class=bubble id=peek>▧ says ___</div><p id=guess>“Says” fits both. Woof or meow?</p><button id=peekBtn>Show one more word</button>';
 $('peekBtn').onclick=()=>{$('peek').textContent='🐱 Kitten says ___';$('guess').textContent='Pip picks meow!';$('peekBtn').hidden=true;pass('The words Pip can see are called context. One more word helped.')}
 }else{
 s.innerHTML='<h1>Can Pip be wrong?</h1><p>So far, every puppy in our book says woof. Pip bets on woof again.</p><button id=flip>Turn the page →</button>';
 $('flip').onclick=()=>{$('flip').hidden=true;s.insertAdjacentHTML('beforeend','<div class=bubble>🐶 Puppy says yip!</div>');pass('A good guess can still miss. Try a new example before you trust a guess. Ready to teach your own pal?');$('onward').textContent='Make my pal →'}
 }}
function createPal(){
 show('Make a word pal','<p>Pick a name. Give your pal a few lines to learn from. Keep private things out.</p><label>Name<input id=pn maxlength=24 value="Pip"></label><label>My little book<textarea id=lines rows=4 maxlength=5000>Puppy says woof\nKitten says meow\nPuppy likes bones\nKitten likes yarn</textarea></label><label>How much can my pal see?<select id=windowSize><option value=2>Two words</option><option value=1>One word</option></select></label><p id=err class=coin></p><button class=go id=hatch>Teach my pal</button>');
 $('hatch').onclick=()=>{let lines=$('lines').value.split('\n').map(words).filter(l=>l.length>=2);
 if(!lines.length)return $('err').textContent='Try two or more words on a line.';
 pets.push({name:$('pn').value.trim()||'Pip',lines,width:+$('windowSize').value,skills:[],samples:{},mission:'Finish my sentences',where:'On my device'});pick=pets.length-1;logPair('Model','Made '+pal().name+' with '+lines.length+' lines.','The examples set the choices this pal can make.','Try hiding the first word.');unlocked=true;keep();hud();play()}
}
function trainPal(p){
 core.clear_book();let vocab=[...new Set(p.lines.flat())],ids=new Map(vocab.map((w,i)=>[w,i+1]));
 for(let line of p.lines)for(let i=1;i<line.length;i++)core.example(p.width===2&&i>1?ids.get(line[i-2]):0,ids.get(line[i-1]),ids.get(line[i]));
 return phrase=>{let q=words(phrase),b=ids.get(q.at(-1)),a=p.width===2&&q.length>1?ids.get(q.at(-2)):0;
 if(!b||a===undefined)return [];
 return vocab.map(w=>[w,core.votes(a,b,ids.get(w))]).filter(v=>v[1]).sort((a,b)=>b[1]-a[1])}
}
function play(){
 let p=pal();if(!p)return start(chapter);
 let guess=trainPal(p);
 show(p.name,'<small>Word Hut • plays on this device</small><p>Give me the start of a line. I’ll look for a word that came next in my book.</p><input aria-label="Start of my line" id=prompt maxlength=200><div class=row><button class=go id=ask>Guess a word</button><button id=width></button></div><div class=bubble id=answer role=status></div><details><summary>Read or add a line</summary><p id=library></p><input id=extra placeholder="Puppy says yip" maxlength=180><button id=add>Teach this line</button></details><p class=muted>I count what follows the last one or two words. This tiny language model runs here. A large language model (LLM) learns far more patterns from much more text.</p><div class=row><button class=go onclick="skills()">Add skills</button><button onclick="plan()">My LLM plan</button><button onclick="roster()">My pals</button></div>');
 $('prompt').value=p.lines[0].slice(0,-1).join(' ');
 $('library').textContent=p.lines.map(l=>l.join(' ')).join(' • ');
 function ask(){let result=guess($('prompt').value);
 $('width').textContent='Peek at '+p.width+(p.width===1?' word':' words')+' ⇄';
 $('answer').textContent=!result.length?'I haven’t seen that clue. Teach me a line!':(result.length>1&&result[0][1]===result[1][1]?'A tie! ':'My guess • '+result[0][0]+'\n')+result.slice(0,5).map(([w,n])=>w+' × '+n).join(' · ')}
 function traceGuess(){logPair('Test',p.name+' • '+p.width+' word clue • '+$('answer').textContent,'A guess follows the examples in this book.','Change the clue length and compare.')}$('ask').onclick=()=>{ask();traceGuess()};$('width').onclick=()=>{p.width=3-p.width;guess=trainPal(p);keep();ask();traceGuess()};
 $('add').onclick=()=>{let l=words($('extra').value);if(l.length<2)return $('answer').textContent='Give me at least two words.';p.lines.push(l);logPair('Training',p.name+' learned one line. '+p.lines.length+' lines in the book.','A new example can change a guess.','Ask for the last word again.');keep();play();$('prompt').value=l.slice(0,-1).join(' ');ask()};ask()
}
function roster(){
 show('My pals','<button class=go id=another>New pal +</button><p>Tap a name to play. These pals live in this browser. Use My LLM plan to save a copy.</p><div class=list id=all></div><p></p><button onclick="oldRoster()">Older games & companions</button>');
 $('another').onclick=()=>pets.length?createPal():start(chapter);
 pets.forEach((p,i)=>{let b=document.createElement('button');b.textContent=p.name+' · '+p.lines.length+' lines';b.onclick=()=>{pick=i;logPair('Team','Selected '+p.name+'.');keep();hud();play()};$('all').prepend(b)})
}
function plan(){
 let p=pal();show('My LLM plan','<p>What job would you give a bigger helper? This is a plan. Your little pal still plays the word game.</p><label>Its job<input id=job maxlength=120></label><label>Where will it run?<select id=where><option>On my device</option><option>On my laptop</option></select></label><label>How will I check its work?<input id=check maxlength=150 placeholder="Try five lines it never saw"></label><p id=gear></p><p>For a bigger helper you still need a trained model that fits, a program to run it and fresh examples to test. Try a small one first.</p><div class=row><button id=savePlan class=go>Save plan</button><button id=download>Save a copy</button><button onclick="play()">Back</button></div><p id=ok role=status></p>');
 $('job').value=p.mission;$('where').value=p.where;$('check').value=p.check||'';$('gear').textContent='Skills • '+(p.skills.map(i=>extras[i]).join(', ')||'Words only');
 $('savePlan').onclick=()=>{p.mission=$('job').value;p.where=$('where').value;p.check=$('check').value;logPair('Plan','Updated the plan for '+p.name+'.','A plan is a starting point.','Test one requirement.');$('ok').textContent=keep()?'Saved here.':'Use Save a copy.'};
 $('download').onclick=()=>{$('savePlan').click();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...p,skills:p.skills.map(i=>extras[i]),engine:'Rust word counts',format:1},null,2)],{type:'application/json'}));a.download='my-pal.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
}
function skills(group=-1){
 let p=pal();if(!p)return start(chapter);
 show('Skill bag','<p>Pick what your pal needs. Tap + to add a skill. You can take it off later.</p><div id=bag class=list></div><p></p><button onclick="play()">← My pal</button> <button onclick="skills()">All skills</button>');
 extras.forEach((label,i)=>{if(group>=0&&Math.floor(i/2)!==group)return;
 let row=document.createElement('div');row.className='row';let b=document.createElement('button'),off=document.createElement('button'),has=p.skills.includes(i);
 b.className='grow';b.textContent=(has?'★ ':'+ ')+label+' · '+['Match a noise','Match a voice clip','Compare colours','Compare movement','Write a path','Ask a tool'][i];b.onclick=()=>{if(!has){p.skills.push(i);logPair('Skill','Added '+extras[i]+' to '+p.name+'.','Adding a skill makes it available for practice.','Try the first example.');keep();hud()}if(i<4)media(i);else if(i===4)codeGame();else toolGame()};
 row.append(b);if(has){off.textContent='Remove';off.onclick=()=>{p.skills=p.skills.filter(v=>v!==i);logPair('Skill','Removed '+extras[i]+'.');keep();hud();skills(group)};row.append(off)}$('bag').append(row)})
}
function media(i){
 let p=pal(),samples=p.samples[i]??=[],type=['audio','audio','image','video'][i];
 show(extras[i],'<p>'+['Try a clap and a hum. I compare loudness and how quickly the sound changes.','Try a short “ah” and a long “oo”. I compare sound patterns. I can’t tell who spoke or what they said.','Try a red picture and a blue one. I compare the colours.','Try a still scene and a moving scene. I check how much the picture changes.'][i]+'</p><div class=panel id=slots></div><p>Pick two examples, then try a third. Use a small file you can share. It stays here. I save only eight numbers from each example.</p><input id=sample type=file accept="'+type+'/*"><p id=reply class=coin role=status></p><div class=row><button onclick="skills()">← Skills</button><button id=clear>Forget examples</button></div>');
 const slots=$('slots'),out=$('reply'),file=$('sample');
 function paint(){slots.textContent=['1 • Teach me example A','2 • Teach me example B','3 • Test me with a new file'][samples.length]}
 paint();$('clear').onclick=()=>{samples.length=0;logPair('Skill',extras[i]+' examples cleared.');keep();paint();out.textContent='Examples removed.'};
 file.onchange=async()=>{let f=file.files[0];if(!f)return;file.disabled=true;out.textContent='Looking for clues…';
 try{
 if(f.size>12*1024*1024)throw Error();
 let v=await features(f,i);
 if(!file.isConnected)return;
 if(samples.length<2){samples.push(v);logPair('Training',extras[i]+' • example '+samples.length+' saved.','Only a small set of measurements was kept.','Compare a fresh file.');keep();out.textContent='Learned '+(samples.length===1?'A':'B')+'.';paint()}
 else{let d=samples.map((sample,j)=>{sample.forEach((v,k)=>core.teach_feature(i,j,k,v));return v.reduce((a,x,k)=>a+core.distance(i,j,k,x),0)});
 out.textContent=Math.abs(d[0]-d[1])<0.00001?'Both examples fit equally well.':'Closer to '+(d[0]<d[1]?'A':'B')+'. Two examples can fool me. Try another!'}
 }catch{out.textContent='Try a smaller file under 12 MB. For sound or movies, try a short clip.'}finally{if(out.textContent&&!out.textContent.startsWith('Learned'))logPair('Test',extras[i]+' • '+out.textContent,'A comparison can miss details.','Try a different file.');file.disabled=false;file.value=''}}
}
async function features(f,i){
 if(i<2){
 let a=new AudioContext();
 try{let buf=await a.decodeAudioData(await f.arrayBuffer()),w=buf.getChannelData(0),v=[];
 for(let k=0;k<4;k++){let lo=Math.floor(k*w.length/4),hi=Math.floor((k+1)*w.length/4),energy=0,flips=0;
 for(let j=lo+1;j<hi;j++){energy+=w[j]*w[j];if(w[j]*w[j-1]<0)flips++}
 v.push(Math.min(1,Math.sqrt(energy/Math.max(1,hi-lo))*4),Math.min(1,flips*buf.sampleRate/Math.max(1,hi-lo)/5000))}
 return v}finally{a.close()}
 }
 let url=URL.createObjectURL(f),el=document.createElement(i===2?'img':'video'),cv=document.createElement('canvas');cv.width=cv.height=16;let g=cv.getContext('2d',{willReadFrequently:true});
 function waitFor(event){return new Promise((yes,no)=>{let t=setTimeout(no,9000);el['on'+event]=()=>{clearTimeout(t);yes()};el.onerror=no})}
 function frame(){g.drawImage(el,0,0,16,16);return g.getImageData(0,0,16,16).data}
 try{
 let ready=waitFor(i===2?'load':'loadeddata');el.muted=true;el.playsInline=true;el.preload='auto';el.src=url;await ready;
 let data=frame(),v=Array(8).fill(0);
 if(i===2){for(let k=0;k<data.length;k+=4)v[(data[k]>>7)*4+(data[k+1]>>7)*2+(data[k+2]>>7)]+=1/256}
 else{if(!Number.isFinite(el.duration)||el.duration<=0)throw Error();
 for(let j=0;j<8;j++){let ready=waitFor('seeked');el.currentTime=el.duration*(j+1)/9;await ready;let next=frame();for(let k=0;k<data.length;k++)v[j]+=Math.abs(next[k]-data[k])/(256*3*255);data=next}}
 return v
 }finally{URL.revokeObjectURL(url)}
}
function codeGame(){
 show('Cross the river','<p>Choose how far away the star is. My little code helper tries different plans to find the fewest moves. A step goes one space. A jump goes two.</p><label>Spaces<select id=goalN><option>5</option><option>6</option><option>7</option><option>8</option></select></label><div id=path class=bubble></div><div class=row><button id=write>Write moves</button><button class=go id=run hidden>Run moves</button></div><p id=win></p><button onclick="skills()">← Skills</button>');
 let moves=[],track=$('path'),win=$('win');function reset(){track.textContent='🌱 '+ '· '.repeat(+$('goalN').value-1)+'★';$('run').hidden=true;win.textContent=''}
 reset();$('goalN').onchange=reset;
 $('write').onclick=()=>{reset();let v=core.program(+$('goalN').value);moves=[];while(v>1){moves.push((v&1)+1);v>>=1}win.textContent=moves.map(v=>v===2?'jump()':'step()').join(' → ');$('run').hidden=false};
 $('run').onclick=async()=>{let n=+$('goalN').value,x=0;$('run').hidden=true;$('write').disabled=$('goalN').disabled=true;
 for(let m of moves){x+=m;track.textContent='· '.repeat(x)+(x===n?'🌟':'🌱 '+'· '.repeat(n-x-1)+'★');await new Promise(r=>setTimeout(r,300))}
 win.textContent+=' • '+x+' spaces!';logPair('Lesson','Code puzzle • '+moves.join(' + ')+' = '+x,'The moves add up to the distance.','Change the target.');if(track.isConnected)$('write').disabled=$('goalN').disabled=false}
}
function toolGame(){
 show('Borrow a tool','<p>How many lines are in your book right now? I can guess, or I can ask a counter. It gets the number only.</p><div class=row><button class=go id=allow>Allow once</button><button onclick="declineTool()">No thanks</button></div><p id=count role=status></p><details><summary>How tools talk • MCP</summary><p>Model Context Protocol is a way for programs to find tools and ask them for help. Both sides of this practice chat run inside the game.</p><pre id=chat></pre></details>');
 $('allow').onclick=()=>{let log=[],state=0,id=0;
 function server(q){
 let result;
 if(q.method==='initialize'&&state===0){state++;result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'Book',version:'1'}}}
 else if(q.method==='notifications/initialized'&&state===1){state++;return}
 else if(q.method==='tools/list'&&state===2)result={tools:[{name:'count_lines',description:'Count book lines',inputSchema:{type:'object',properties:{},additionalProperties:false}}]};
 else if(q.method==='tools/call'&&state===2&&q.params.name==='count_lines'){state++;result={content:[{type:'text',text:String(pal().lines.length)}]}}
 else throw Error();
 return {jsonrpc:'2.0',id:q.id,result}}
 function call(method,params){let q={jsonrpc:'2.0',method,params};if(!method.startsWith('notifications/'))q.id=++id;let r=server(q);log.push(q);if(r)log.push(r);return r?.result}
 call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'Pip',version:'1'}});call('notifications/initialized',{});
 let t=call('tools/list',{}).tools[0];$('count').textContent='The counter found '+call('tools/call',{name:t.name,arguments:{}}).content[0].text+' lines. Permission ended.';$('chat').textContent=JSON.stringify(log,null,2);logPair('Tool',$('count').textContent,'One request used one permission.','Check the count against the book.');$('allow').disabled=true}
}
function more(){show('More adventures','<div class=list><button onclick="start(0)">Play the lost words again</button><button onclick="advanced()">Explore the bigger words</button><button id=old>Play the number games</button><button id=testMachine>Check this device</button></div>');$('old').onclick=()=>{unlocked=true;lab()};$('testMachine').onclick=()=>{unlocked=true;scan()}}
function advanced(){page=0;enter()}

function declineTool(){logPair('Tool','Declined the line counter.','The counter did not run.','Count by hand or grant access for one request.');skills()}
