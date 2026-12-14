const $=id=>document.getElementById(id),canvas=$('town'),g=canvas.getContext('2d'),ink='#141329',aqua='#68ffeb',gold='#ffcb71',pink='#ff719e',lav='#bfa2ff',white='#fff6cf';
let ac,playing=false,active,serial=0,cache={},bars=0;
function info(){
 $('sound').textContent=playing?'♫ Mute':'♫ Play';
 $('tune').innerHTML=(playing?'<i>♫ '+(stage===1?'Last train':stage===2?'Fourth light':'Rainline')+'</i><br>'+(stage===2?'Of Assembly · Components':'Theme from Modification'):'Drag to turn · Tap to visit<br>↑ Walk · ↓ Back')
}
function chime(notes){
 if(!playing)return;
 notes.forEach((n,j)=>{let o=ac.createOscillator(),v=ac.createGain(),at=ac.currentTime+j*.115;o.type='triangle';o.frequency.value=440*2**((n-69)/12);v.gain.setValueAtTime(.16,at);v.gain.exponentialRampToValueAtTime(.0001,at+.65);o.connect(v);v.connect(ac.destination);o.start(at);o.stop(at+.68)})
}
async function music(){
 info();let seq=++serial,k=stage===1?'rush':stage===2?'reply':'rain';
 try{
 if(playing&&!cache[k]){let r=await fetch(k+'.mp3');if(!r.ok)throw Error();cache[k]=await ac.decodeAudioData(await r.arrayBuffer())}
 if(seq!==serial)return;
 let now=ac.currentTime,at=now+.02;
 if(playing&&active)at+=Math.min(.33,(active.beat-(at-active.start)%active.beat)%active.beat);
 if(active){let v=active.v.gain;v.cancelScheduledValues(now);v.setTargetAtTime(0,at,.064);active.s.stop(at+.4);active=null}
 if(!playing)return;
 let s=ac.createBufferSource(),v=ac.createGain();s.buffer=cache[k];s.loop=true;s.connect(v);v.connect(ac.destination);v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.46,at+.22);s.start(at);
 active={s,v,start:at,beat:60/(k==='rush'?156:120)}
 }catch{if(seq===serial){playing=false;music();$('tune').textContent='Audio unavailable. Tap Play to retry.'}}
}
$('sound').onclick=()=>{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume();playing=!playing;music()};
document.addEventListener('visibilitychange',()=>{if(ac&&playing)document.hidden?ac.suspend():ac.resume()})
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function text(s,x,y,c,size=8){g.font='bold '+size+'px monospace';g.textAlign='center';g.fillStyle=ink;g.fillText(s,x+1,y+1);g.fillStyle=c;g.fillText(s,x,y)}
const saveKey='rainline-2',fresh={seen:[],book:[],wide:false,clean:false,trained:false,power:false,garden:false,heard:false,log:[],distance:0};
let S=fresh;
try{S={...fresh,...JSON.parse(localStorage.getItem(saveKey))}}catch{}
let W,H,F,sky,X=0,Z=2,yaw=0,T=0,step=0,dir='',target=null,selected=null,engine=null,stage=S.heard?0:S.power?2:S.trained?1:0,saveFail=false,depart=-50,button=null,moving=false;
const places=[],hits=[],clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const add=(id,x,z,name,kind,color,tip)=>places.push({id,x,z,name,kind,color,tip});
add('ira',-2.8,10,'Ira','npc',pink,'When the blue lamp shines, trains go. Watch the red lamp too.');
add('blue',4.4,13,'Blue lamp','lamp',aqua,'Blue lamp → go. Teach NEIL what you saw at the crossing.');
add('red',-4,19,'Red lamp','lamp',pink,'Red lamp → wait. The word before “lamp” changes the answer.');
add('tea',-8,9,'TEA','shop',gold,'The kettle whistles three times for one pot. Repeated sounds can describe one event.');
add('radio',8,20,'RADIO','shop',aqua,'The radio repeats the red lamp report. Is that another witness or just an echo?');
add('ren',2.7,24,'Ren','npc',lav,'I sent the radio that report. Both copies came from me. Count the first one once.');
add('bench',-3.3,28,'Word bench','box',gold,'Make a guess from the words you collected. Change how far NEIL looks back.');
add('archive',-8,29,'ARCHIVE','shop',lav,'A notebook holds past examples. The words NEIL can see right now are a separate choice.');
add('gate',1,36,'Train gate','box',pink,'A new train needs two checks. Blue must say go. Red must say wait.');
add('arcade',8,39,'ARCADE','shop',pink,'Try a colour you never taught NEIL. A useful machine can say it doesn’t know.');
add('market',-8,48,'MARKET','shop',aqua,'A parcel needs a new skill. Learn which seeds need water, then try the planter.');
add('farmer',3,53,'Mira','npc',gold,'Dry soil needs water. Wet soil needs rest. Keep both examples for the garden.');
add('pot',-2.8,61,'Planter','pot',aqua,'Check a fresh patch of soil before watering it. Look at both words.');
add('mill',8,60,'SOUND','shop',gold,'One high note and one low note make different patterns. Listen for their order.');
add('tower',0,70,'Relay tower','box',lav,'Send the three notes from the train. Listen for what comes back.');
add('station',0,42,'Rainline','train',aqua,'The train moves only when NEIL can tell both lamp colours apart.');
add('light',-5,66,'Fourth light','lamp',lav,'An answer in reverse order is a clue. Try the same call twice before deciding who sent it.');
const by=id=>places.find(p=>p.id===id),visible=p=>(p.z<45||S.power)&&(p.id!=='light'||S.heard);
const examples=[[1,2,1],[2,2,2],[2,2,2],[3,3,3],[4,3,4]],words=['','go','wait','water','rest'];
function train(){if(!engine)return;engine.clear_book();for(let i of S.book){if(i===2&&S.clean)continue;let [a,b,c]=examples[i];engine.example(S.wide?a:0,b,c)}}
function predict(a,b=2){
 let counts=[1,2,3,4].map(c=>engine.votes(S.wide?a:0,b,c)),max=Math.max(...counts);
 return !max?'unknown':counts.filter(n=>n===max).length>1?'tie':words[1+counts.indexOf(max)]
}
function save(){try{localStorage.setItem(saveKey,JSON.stringify(S))}catch{saveFail=true}}
function log(fact,lesson){S.location=[X,Z,yaw];S.log.unshift({fact,lesson});save();if(!$('log').hidden)journal()}
function journal(){
 $('log').replaceChildren();for(let entry of S.log){let p=document.createElement('p');p.textContent='TOJ · '+entry.fact+' — NJ · '+entry.lesson;$('log').append(p)}
 if(!S.log.length)$('log').textContent='Visit a lamp to start your notes.'
}
$('journal').onclick=()=>{$('log').hidden=!$('log').hidden;if(!$('log').hidden){journal();$('log').scrollIntoView({block:'nearest'})}else scrollTo(0,0)}
function next(){
 if(!S.book.includes(0))return 'blue';
 if(!S.book.includes(1))return 'red';
 if(!S.trained||!S.wide)return 'bench';
 if(!S.power)return 'gate';
 if(!S.book.includes(3))return 'farmer';
 if(!S.garden)return 'pot';
 if(!S.heard)return 'tower';
 return places.find(p=>visible(p)&&!S.seen.includes(p.id))?.id||'archive'
}
function hud(name,msg,choices=[],primary){
 $('line').replaceChildren();let label=document.createElement('i');label.textContent=name+'  ';$('line').append(label,msg);
 $('stat').textContent=S.seen.length+' / '+places.length+' found';
 $('place').textContent=(Z<42?'RAINLINE':'ECHO GARDENS')+'  /  '+(saveFail?'SAVE FAILED':(S.book.length-(S.clean&&S.book.includes(2)?1:0))+' EXAMPLES');
 let p=by(next());button=primary||['Find '+p.name,()=>go(p)];$('use').textContent=button[0];
 $('actions').replaceChildren();
 for(let [title,fn] of choices){let b=document.createElement('button');b.textContent=title;b.onclick=fn;$('actions').append(b)}
 if(!choices.length)$('actions').append(make('Nearby',nearby),make('My model',inspect))
}
function make(s,fn){let b=document.createElement('button');b.textContent=s;b.onclick=fn;return b}
$('use').onclick=()=>button?.[1]();
function inspect(){if(!engine)return;hud('NEIL','I see '+(S.wide?'two words':'one word')+'. Blue lamp → '+predict(1)+'. Red lamp → '+predict(2)+'. Dry soil → '+predict(3,3)+'.',[['Word bench',()=>go(by('bench'))],['Nearby',nearby]])}
function distance(p){return Math.hypot(p.x-X,p.z-Z)}
function nearby(){
 let group=places.filter(visible).sort((a,b)=>distance(a)-distance(b)).slice(0,5);
 hud('Explore','Pick a place to walk there.',group.map(p=>[p.name,()=>go(p)]))
}
function go(p){lastNear='';
 if(!engine||!visible(p))return;
 dir='';target=p;selected=null;
 if(distance(p)<3.2)return visit(p);
 hud('Walking','Heading to '+p.name+'. Drag or move to stop.',[['Stop',stop]],['Walking…',()=>{}])
}
function stop(){target=null;dir='';hud('NEIL','Tap a glowing sign, person or machine. I’ll keep what we learn.')}
function teach(ids,p){for(let i of ids)if(!S.book.includes(i))S.book.push(i);train();chime([66,69,74]);log(p.name,'Added an example to the local word book.');visit(p)}
function change(n){if(stage===n)return;stage=n;if(ac)music();else info()}
function visit(p){
 if(!engine)return;
 target=null;selected=p;let id=p.id,answer=p.tip,opts=[],first=!S.seen.includes(id);
 if(first){S.seen.push(id);log('Found '+p.name,p.tip);chime([71,76])}
 function more(text,fn){opts.push([text,fn])}
 if(id==='blue'||id==='red'){
 let k=id==='blue'?0:1;
 if(!S.book.includes(k))more('Teach this signal',()=>teach([k],p));
 else answer+=' Saved. My guess is '+predict(k+1)+'.'
 }else if(id==='bench'){
 let result='Blue lamp → '+predict(1)+'. Red lamp → '+predict(2)+'. ';
 answer=result+(S.wide?'I can see the colour and the word lamp.':'I only see “lamp”. Both clues look the same.');
 more(S.wide?'Use one word':'Use two words',()=>{S.wide=!S.wide;S.trained=true;train();log(result,'Changed the clue to '+(S.wide?'two words.':'one word.'));if(!S.power)change(1);visit(p)});
 more('Test a new colour',()=>go(by('arcade')))
 }else if(id==='gate'||id==='station'){
 if(S.power)answer='The train brought seeds. The path beyond the rails is open.';
 else more('Run both tests',()=>{
 let a=predict(1),b=predict(2),ok=a==='go'&&b==='wait';
 if(ok){S.power=true;depart=T;change(2);chime([77,75,70]);setTimeout(()=>chime([68]),980)}
 let result='Blue → '+a+'. Red → '+b+'.';log(result,ok?'Both checks passed. The train left.':'The gate stayed shut. Check the examples and the clue length.');
 hud('Train gate',result+(ok?' The last train is moving! Follow the tracks to the new garden.':' The train stays here. Check my book.'),[['My model',inspect]])})
 }else if(id==='radio'||id==='ren'){
 if(!S.book.includes(2)&&!S.clean)more('Keep the replay',()=>teach([2],p));
 if(!S.clean)more('Ignore the copy',()=>{S.clean=true;train();log('Removed Ren’s replay.','One report needs one vote.');visit(p)});
 if(S.clean)answer='The duplicate is out. One witness now has one vote.';
 else if(S.book.includes(2))answer='Red now has an extra vote. Try one word at the bench to see what changes.'
 }else if(id==='arcade'){
 let a=predict(5);answer='Green lamp → '+a+'. '+(a==='unknown'?'I haven’t seen green before.':'I missed the colour. I only saw the word lamp.');
 more('Compare at bench',()=>go(by('bench')))
 }else if(id==='market'||id==='farmer'){
 if(!S.book.includes(3)){answer=by('farmer').tip;more('Teach both clues',()=>teach([3,4],p))}
 else answer='Dry soil → '+predict(3,3)+'. Wet soil → '+predict(4,3)+'. Check the planter.'
 }else if(id==='pot'){
 if(S.garden)answer='The garden is growing. I tested both wet and dry soil before watering.';
 else more('Check the soil',()=>{let a=predict(3,3),b=predict(4,3);S.garden=a==='water'&&b==='rest';let report='Dry → '+a+'. Wet → '+b+'.';log(report,S.garden?'The garden bloomed.':'Try two different soil examples.');if(S.garden)chime([64,67,71,76]);hud('Planter',report+(S.garden?' Look around. Flowers are opening along the street.':' I need both examples and both words.'))})
 }else if(id==='tower'||id==='light'||id==='mill'){
 more('Send three notes',()=>{chime([77,75,70]);setTimeout(()=>chime([70,75,77]),950);if(S.power){S.heard=true;change(0)}log('Sent high, middle, low.','The reply came backwards. Order carries information.');hud('NEIL','Low, middle, high. It answered backwards. A fourth light has appeared beside the tower.',[['Trace it',()=>go(by('light'))]])})
 }else if(id==='tea'){more('Follow the echo',()=>go(by('radio')))}
 else if(id==='archive')more('Read my notes',()=>$('journal').click());
 else if(id==='ira')more('Show me',()=>go(by('blue')));
 if(!opts.length)more('My model',inspect);
 more('Nearby',nearby);
 let primary=id===next()&&opts.length>1?opts.shift():null;hud(p.name,answer,opts,primary)
}
if(S.location)[X,Z,yaw]=S.location;
window.addEventListener('pagehide',()=>{S.location=[X,Z,yaw];save()});
function size(){
 W=canvas.width=innerWidth<660?300:520;
 H=canvas.height=W===300?clamp(Math.round(300*(innerHeight-262)/(innerWidth-18)),252,408):294;
 F=Math.min(W*.86,H*1.12);sky=H*.355;g.imageSmoothingEnabled=false
}
size();onresize=size;
let sn=0,cs=1,camx,camz;
function point(x,z,y=0){
 let dx=x-camx,dz=z-camz,d=dx*sn+dz*cs,k=F/Math.max(.1,d);
 return [W/2+(dx*cs-dz*sn)*k,sky+(3.15-y)*k,d,k]
}
function line(a,b,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
function glow(u,v,c,r){if(r<=0)return;let q=g.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,c+'87');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)}
function tile(x,z,x2,z2,c,y=0){
 let a=[point(x,z,y),point(x2,z,y),point(x2,z2,y),point(x,z2,y)];
 if(a.some(p=>p[2]<.25))return;
 g.beginPath();for(let p of a)g.lineTo(p[0],p[1]);g.fillStyle=c;g.fill()
}
const hash=i=>Math.abs(Math.sin(i*37.24)*2345)%1;
function background(){
 let q=g.createLinearGradient(0,0,0,sky);q.addColorStop(0,'#241e51');q.addColorStop(.64,'#99557e');q.addColorStop(1,'#ffb379');g.fillStyle=q;g.fillRect(0,0,W,H);
 for(let j=0;j<60;j++)rect(hash(j)*W,hash(j+66)*sky,1,1,white)
 let mx=W*.64-Math.sin(yaw)*W*.35;for(let j=-17;j<=17;j++){let s=Math.round(Math.sqrt(300-j*j));rect(mx-s,sky*.32+j,s*2,1,j>6?'#ffac87':'#ffe6c2')}
 for(let layer=0;layer<2;layer++)for(let j=-2;j<W/17+3;j++){
 let pos=yaw*(layer+1)*5,i=j+Math.floor(pos),x=j*17-(pos-Math.floor(pos))*17,h=sky*(.14+hash(i+layer*111)*.61)-layer*12;
 rect(x,sky-h,18,h+1,layer?'#292646':'#55416d');rect(x+4,sky-h-4,6,5,'#413358');
 for(let k=3;k<h;k+=5)for(let m=2;m<15;m+=5)if(hash(i+k*m)>.56)rect(x+m,sky-h+k,2,2,layer?'#9a82ae':'#ed98ac')
 }
 rect(0,sky,W,H,'#383350');
 for(let j=Math.floor(Z/2)*2-42;j<Z+46;j+=2){
 if(j<-4||j>76)continue;
 tile(-3.5,j,3.5,j+2,'#25253f');tile(-.09,j,.09,j+.85,'#c09276');
 for(let s of [-1,1]){
 tile(s*3.45,j,s*3.62,j+2,'#ad85a2');tile(s*3.7,j,s*7.9,j+1.91,'#49415e');
 if(j%4===0)tile(s*3.8,j,s*4.8,j+.19,aqua);
 let x=s*(.6+hash(j)*5);tile(x,j,x+.72,j+.12,'#aa7fbb88')
 }}
 for(let a of [41,41.6,42.5,43.1])tile(-25,a,25,a+.14,'#aea2c2');
 for(let j=0;j<8;j++)tile(-3.3+j*.87,34,-2.8+j*.87,37,'#aca2be');
}
function building(p){
 let {x,z,color:c,name}=p,s=Math.sign(x),w=8.8,h=6+hash(z)*2.5;
 let u=point(x,z),a=z-w/2,b=z+w/2;
 function wall(x1,z1,x2,z2,y,height,col){
 let q=point(x1,z1,y),r=point(x2,z2,y);
 if(q[2]<.3||r[2]<.3)return;
 g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(r[0],r[1]);g.lineTo(r[0],r[1]-height*r[3]);g.lineTo(q[0],q[1]-height*q[3]);g.fillStyle=col;g.fill()
 }
 function stripe(a,b,y,h,col){wall(x,a,x,b,y,h,col)}
 let edge=camz<z?a:b;
 wall(x,edge,x+6*s,edge,0,h,'#29233f');wall(x,edge,x+6*s,edge,h-.3,.15,c);
 stripe(a,b,0,h,'#453a60');stripe(a,b,h-.38,.26,c);
 for(let j=0;j<6;j++)stripe(a+.4+j*1.37,a+1.46+j*1.37,4.94,.75,j%3===0?'#211f37':c)
 stripe(a+.2,b-.2,0,4.5,ink);
 for(let j of [-1,1]){
 let v=z+j*2.5;stripe(v-1.27,v+1.27,.5,2.24,c);stripe(v-1.16,v+1.16,.68,1.92,'#8b6081');
 for(let k=0;k<5;k++)stripe(v-1+k*.44,v-.75+k*.44,.68,.24+hash(k+z),gold);
 stripe(v-.06,v+.06,.5,2.24,ink);stripe(v-1.27,v+1.27,1.29,.12,ink)}
 stripe(z-.97,z+.97,0,2.77,c);stripe(z-.84,z+.84,0,2.67,'#25233e');stripe(z-.7,z+.7,1,1.45,'#546397');
 stripe(a,b,2.94,.27,c);stripe(a,b,4.3,.07,c);
 for(let j=0;j<13;j++)stripe(a+j*.67,a+j*.67+.36,2.64,.3,c)
 let [cx,cy,d,k]=point(x-s*.42,z,3.8);
 if(d>2){glow(cx,cy,c,k*1.8);let sz=clamp(k*.58,7,21);rect(cx-sz*name.length*.34,cy-sz*.7,sz*name.length*.68,sz*1.45,ink);text(name,cx,cy+sz*.35,c,sz);hit(p,cx,cy,Math.max(18,sz*name.length*.4),Math.max(24,k*3))}
}
function hit(p,x,y,w,h){hits.push({p,x,y,w,h})}
function hero(x,y,k,c,back){
 g.save();g.translate(Math.round(x),Math.round(y));let r=k/22;g.scale(r,r);
 let bob=moving&&back?Math.round(Math.sin(step)*2):0;
 rect(-10,-2,21,3,'#100b27ac');
 for(let s of [-1,1]){let off=bob*s;rect(s*4-3,-10+off,7,10,ink);rect(s*4-2,-9+off,5,5,'#585079');rect(s*4-2,-3+off,5,2,white)}
 g.translate(0,-Math.abs(bob));rect(-9,-23,19,16,ink);rect(-8,-22,17,13,c);rect(-11,-19,4,10,ink);rect(8,-19,4,10,ink);rect(-10,-18,3,6,c);rect(8,-18,3,6,c);
 rect(-9,-34,19,14,ink);rect(-11,-32,23,9,ink);rect(-8,-32,17,10,back?'#513653':'#ffb783');
 if(!back){for(let s of [-1,1])rect(s*4,-28,2,4,ink);rect(-1,-23,4,1,'#983951')}
 rect(-10,-36,21,7,ink);rect(-7,-39,15,4,ink);rect(-6,-38,13,5,c);rect(-9,-35,19,5,c);rect(-5,-37,8,2,white);rect(-10,-31,21,2,back?'#993c57':gold);
 rect(-8,-22,17,3,gold);rect(-11,-21,5,3,gold);
 if(back){rect(-6,-19,13,12,ink);rect(-5,-18,11,10,'#96503e');rect(-5,-17,11,3,'#f49852');rect(-3,-13,7,3,'#64354c');rect(-1,-15,3,3,aqua);rect(-3,-32,7,2,ink)}
 g.restore()
}
function item(p){
 if(p.kind==='shop')return building(p);
 let [x,y,d,k]=point(p.x,p.z),c=p.color;
 if(d<2||x<-100||x>W+100)return;
 let h=p.kind==='lamp'?3:1.85;
 if(p.kind==='train'){
 if(S.power&&T-depart>6){
 let [a,b,l,r]=point(-4.7,42);if(l<2)return;
 rect(a-r*.06,b-2*r,r*.12,2*r,ink);rect(a-r*1.15,b-r*2.4,2.3*r,.7*r,ink);
 text('RAIL',a,b-r*1.9,aqua,clamp(r*.38,7,18));hit(p,a,b-r*1.7,r*1.2,r);return
 }
 let off=S.power?Math.max(0,T-depart-.8)**2*2:0;
 for(let j=-3;j<4;j++){let [a,b,l,r]=point(j*6.1+off,42);if(l<2)continue;
 rect(a-3*r,b-3*r,6*r,2.9*r,'#bebad4');rect(a-3*r,b-.78*r,6*r,.4*r,pink);
 for(let u=0;u<4;u++)rect(a+(-2.7+u*1.42)*r,b-2.65*r,1.14*r,1.58*r,S.power?gold:'#333252')}
 hit(p,x,y-1.5*k,k*11,k*1.5);return
 }
 if(p.kind==='npc')hero(x,y,k,c,false);
 else if(p.kind==='lamp'){
 rect(x-.12*k,y-3*k,k*.24,k,ink);rect(x-.07*k,y-k*2.6,.14*k,2.6*k,ink);rect(x-.38*k,y-3.4*k,k*.76,k*1.26,ink);rect(x-.26*k,y-3.24*k,k*.52,k*.76,c);glow(x,y-k*2.8,c,k*1.42)
 }else{
 rect(x-k*.69,y-k*1.6,1.38*k,k*1.61,ink);rect(x-k*.59,y-k*1.48,k*1.18,1.33*k,'#685c87');rect(x-k*.5,y-k*1.33,k,.66*k,c);rect(x-.35*k,y-k*.43,.7*k,.13*k,ink);glow(x,y-k,c,k*.74)
 }
 let a=y-(h+.4)*k,sz=clamp(k*.49,8,13),b=p.name.length*sz*.34+4;
 if(d<30||p.id===next()){rect(x-b,a-sz,2*b,sz+4,ink);text(p.name,x,a,c,sz);if(p.id===next())text('▼',x,a-sz-4+Math.sin(4*T)*2,gold,11)}
 hit(p,x,y-h*k*.5,Math.max(15,k*.83,b),Math.max(20,h*k*.72+10))
}
function paint(){
 sn=Math.sin(yaw);cs=Math.cos(yaw);camx=X-sn*6;camz=Z-cs*6;
 hits.length=0;background();
 let draw=places.filter(p=>visible(p)&&point(p.x,p.z)[2]>1).sort((a,b)=>point(b.x,b.z)[2]-point(a.x,a.z)[2]);
 for(let p of draw)item(p);
 if(S.garden)for(let i=0;i<36;i++){
 let [x,y,d,k]=point((i%2?1:-1)*(4.3+hash(i)*2),47+i*.7);
 if(d>3){rect(x,y-k*.5,k*.1,k*.5,'#50ae90');rect(x-.13*k,y-.66*k,k*.35,k*.29,[pink,aqua,gold][i%3])}}
 let h=H*.835,k=H*.145;
 hero(W/2,h,k,'#ff5c64',true);
 let x=W/2+k*.88,y=h-k*(1.15+.085*Math.sin(T*4)),r=k*.027;
 glow(x,y,aqua,k*.83);rect(x-9*r,y-6*r,r*18,r*12,ink);rect(x-8*r,y-5*r,16*r,10*r,aqua);rect(x-6*r,y-3*r,r*12,r*6,ink);
 for(let j of [-1,1]){rect(x+j*6*r-r,y-10*r,2*r,6*r,aqua);rect(x+j*3*r-r,y-2*r,2*r,3*r,white)}
 for(let j=1;j<70;j++)rect((hash(j)*W+W-T*9%W)%W,(hash(j+8)*H+T*102)%H,1,4,'#ddd6ff44')
 let p=target||by(next()),delta=Math.atan2(p.x-X,p.z-Z)-yaw;
 text((Math.cos(delta)<.25?(Math.sin(delta)>0?'→ ':'← '):'↑ ')+p.name+' · '+Math.ceil(distance(p))+' m',W/2,H-9,gold,11)
}
let start=null,previous=0;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY,yaw};if(target)stop()};
canvas.onpointermove=e=>{if(start)yaw=start.yaw+(start.x-e.clientX)*.009};
canvas.onpointerup=e=>{
 if(!start)return;let moved=Math.hypot(start.x-e.clientX,start.y-e.clientY);start=null;
 if(moved>7)return;
 let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
 if(Math.hypot(x-W/2-H*.128,y-H*.66)<H*.06)return inspect();
 let v=[...hits].reverse().find(q=>Math.abs(x-q.x)<q.w&&Math.abs(y-q.y)<q.h);
 if(v)return go(v.p);
 let angle=Math.atan2(x-W/2,F)+yaw;
 let closest=places.filter(p=>visible(p)&&Math.cos(Math.atan2(p.x-X,p.z-Z)-angle)>.82).sort((a,b)=>distance(a)-distance(b))[0];
 if(y<sky*.68){hud('Skyline','Faraway lights look alike. A small picture loses detail but uses less space. Compare the signs as you get closer.',[['Look closer',()=>go(by('tea'))],['Nearby',nearby]]);return}
 if(S.garden&&Z>42&&y>sky&&Math.abs(x-W/2)>W*.23){go(by('pot'));return}
 if(closest)go(closest);else hud('Street','The arrow points to the next clue. A map helps me choose a path. A word book helps me choose a word.',[['Nearby',nearby],['My model',inspect]])
};
canvas.onpointercancel=()=>start=null;
const keys=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'];
function steer(k){dir=k;target=null;selected=null}
document.querySelectorAll('#pad button').forEach((b,i)=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer(keys[i])};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>dir=''})
onkeydown=e=>{let k=({a:keys[0],w:keys[1],s:keys[2],d:keys[3]})[e.key]||e.key;if(keys.includes(k)){e.preventDefault();steer(k)}else if(e.key===' '&&!e.repeat){e.preventDefault();button?.[1]()}}
onkeyup=onblur=()=>dir='';
let lastNear='';
function loop(ms){
 let dt=Math.min(.23,(ms-previous)*.001);T+=dt;previous=ms;
 let x=X,z=Z;if(S.power&&T-depart>6)by('station').x=-4.7;
 if(target){
 let dx=target.x-X,dz=target.z-Z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-yaw;
 yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*8);
 if(d<3.15){yaw=Math.atan2(dx,dz);visit(target)}
 else if(Math.cos(a)>.55){X+=dx/d*dt*8;Z+=dz/d*dt*8}
 }else{
 if(dir===keys[0])yaw-=dt*2;if(dir===keys[3])yaw+=dt*2;
 let f=(dir===keys[1]?1:dir===keys[2]?-1:0)*dt*6;
 X+=Math.sin(yaw)*f;Z+=Math.cos(yaw)*f
 }
 X=clamp(X,-5.6,5.6);Z=clamp(Z,0,S.power?73:39.7);
 moving=Math.hypot(x-X,z-Z)>.001;if(moving)step+=dt*13;
 if(!target&&dir){
 let n=places.filter(visible).filter(p=>distance(p)<4).sort((a,b)=>distance(a)-distance(b))[0];
 if((n?.id||'-')!==lastNear){lastNear=n?.id||'-';if(n)hud(n.name,'Close enough to investigate.',[['Inspect',()=>visit(n)],['Nearby',nearby]],['Visit',()=>visit(n)]);else stopHud()}
 }
 paint();requestAnimationFrame(loop)
}
function stopHud(){hud('NEIL','Find a clue. Tap a sign or use the arrows to walk.')}
async function boot(){
 try{let res=await fetch('grove.wasm');engine=(await WebAssembly.instantiate(await res.arrayBuffer())).instance.exports;train();
 hud('NEIL',S.seen.length?'I kept our examples. Let’s see what changed.':'The train has stopped. Teach me what the blue and red lamps mean.');
 info();requestAnimationFrame(loop)
 }catch{hud('NEIL','Couldn’t load the word book.',[],['Retry',boot])}
}
boot()
