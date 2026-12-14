const $=id=>document.getElementById(id),canvas=$('town'),g=canvas.getContext('2d'),ink='#141329',aqua='#68ffeb',gold='#ffcb71',pink='#ff719e',lav='#bfa2ff',white='#fff6cf';
let W,H,dpr,angle=-.125,targetAngle=-.125,tilt=.57,camX=0,camZ=0,X=0,Z=20,t=0,stage=0,goal=null,key='',walking=false,dir=0,cleared=[],near=-1,trainTime=0,frame=0;
const nodes=[[-119,15],[99,56],[9,-37]],huts=[[-145,-76,83,65,'TEA',pink],[-55,-76,82,77,'RADIO',aqua],[56,-76,91,66,'ARCADE',gold],[149,-76,80,88,'INN',pink],[-197,71,82,90,'MART',aqua],[198,90,90,84,'GAMES',lav]];
function resize(){W=canvas.width=innerWidth<600?288:480;H=canvas.height=innerWidth<600?Math.max(245,Math.min(370,Math.round(innerHeight*.62*W/(innerWidth-18)))):294;g.imageSmoothingEnabled=false}
resize();onresize=resize
let ac,playing=false,active,serial=0,cache={},bars=0;
function info(){
 $('sound').textContent=playing?'♫ Mute':'♫ Play';
 $('tune').innerHTML=(playing?'<i>♫ '+(stage===1?'Last train':stage===2?'Fourth light':'Rainline')+'</i><br>'+(stage===2?'Of Assembly · Components':'Theme from Modification'):'Tap the street to walk<br>Tap ♫ Play for music')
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
$('tilt').onclick=()=>{targetAngle=targetAngle<0?.245:targetAngle>0?0:-.125}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function P(x,z,y=0){x-=camX;z-=camZ;return [Math.round(W/2+x*Math.cos(angle)-z*Math.sin(angle)),Math.round(H*.57+(z*Math.cos(angle)+x*Math.sin(angle))*tilt-y*Math.sqrt(1-tilt*tilt))]}
function poly(c,...points){g.fillStyle=c;g.beginPath();for(let p of points)g.lineTo(...p);g.closePath();g.fill()}
function flat(x,z,w,d,c,h=0){poly(c,P(x,z,h),P(x+w,z,h),P(x+w,z+d,h),P(x,z+d,h))}
function face(x,z,y,w,h,c){poly(c,P(x,z,y),P(x+w,z,y),P(x+w,z,y+h),P(x,z,y+h))}
function box(x,z,w,d,h,c,top,side,y=0){
 let a=x-w/2,b=z-d/2,l=angle<0?a:a+w;
 poly(side,P(l,b,y),P(l,b+d,y),P(l,b+d,y+h),P(l,b,y+h));
 face(a,b+d,y,w,h,c);flat(a,b,w,d,top,y+h)
}
function glow(x,z,y,c,r){let [u,v]=P(x,z,y),b=g.createRadialGradient(u,v,0,u,v,r);b.addColorStop(0,c+'65');b.addColorStop(1,c+'00');g.fillStyle=b;g.fillRect(u-r,v-r,r*2,r*2)}
function text(s,x,y,c,size=8){g.font='bold '+size+'px monospace';g.textAlign='center';g.fillStyle=ink;g.fillText(s,x+1,y+1);g.fillStyle=c;g.fillText(s,x,y)}
function line(a,b,c,w=1){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function hash(n){return Math.abs(Math.sin(n*316.13)*9344)%1}
function shop(x,z,w,h,name,c){
 let a=x-w/2,b=z+24;
 flat(a-6,z-23,w+21,59,'#13102b88');
 box(x,z,w,48,h,'#453858','#69618a','#302946');
 for(let j=4;j<h-2;j+=8)face(a,b,j,w,1,'#362e50');
 box(x,z,w+4,51,5,ink,'#8679a8','#564969',h);
 box(x,z,w-3,43,2,'#463c5b','#504765','#302a4e',h+5);
 for(let i of [-1,1]){box(x+i*w*.29,z-3,16,13,8,'#89839c','#bcb1c0','#574969',h+7);for(let j=-5;j<=5;j+=3)face(x+i*w*.29+j,z+3.5,h+8,1,6,ink)}
 line(P(x+8,z-9,h+6),P(x+8,z-9,h+33),ink,2);let [rx,ry]=P(x+8,z-9,h+33);rect(rx-1,ry,3,3,pink)
 face(a+3,b,0,w-6,39,ink);
 for(let l of [-1,1]){
 let xx=x+l*(w/4+4)-10;
 face(xx,b,7,20,26,c);face(xx+1,b,10,18,22,l<0?'#ff9767':'#ae7296');
 for(let i=0;i<4;i++){face(xx+1+i*5,b,10,2,4+hash(i+x)*9,'#704165')}
 face(xx,b,17,20,2,ink);face(xx+9,b,7,2,26,ink);glow(xx+9,b,20,c,24)
 }
 face(x-9,b,0,18,30,'#825683');face(x-7,b,3,14,24,'#25233f');face(x-6,b,10,12,15,c);face(x-5,b,11,10,13,'#526092');face(x+4,b,7,2,3,gold);
 for(let j=0;j<3;j++)flat(x-12,b+j*3,24,3,j%2?'#413654':'#9487a5',3-j);
 box(x,b+3,w-2,10,6,ink,c,'#713f68',32);
 for(let i=0;i<w-6;i+=7)face(a+3+i,b+8,32,4,5,c)
 face(a+3,b,40,w-6,18,ink);face(a+4,b,41,w-8,1,c);
 let [u,v]=P(x,b,45);text(name,u,v,c,11);glow(x,b,49,c,22);
 if(h>73)for(let i=0;i<6;i++)face(a+7+i*11,b,62,7,7,i%3?lav:gold)
}
function pole(x,z){
 box(x,z,6,6,7,ink,'#77648b',ink);box(x,z,3,3,56,ink,lav,'#4e4066');box(x,z,7,6,14,gold,white,pink,42);box(x,z,11,9,3,ink,lav,ink,56);glow(x,z,49,gold,25);glow(x,z,0,gold,21)
}
function relay(i){
 let [x,z]=nodes[i],c=cleared.includes(i)?aqua:stage===1?gold:'#9687bf';
 box(x,z,13,11,19,'#1e1d36','#9c96c5','#4d4662');face(x-5,z+5.5,7,10,9,c);face(x-3,z+5.5,8,6,6,ink);face(x-2,z+5.5,10,4,2,c);glow(x,z,13,c,16);
 if(stage===1&&!cleared.includes(i)){let [u,v]=P(x,z,32+Math.sin(t*5)*2);text('▼',u,v,c,11)}
}
function person(x,z,c,move=false,back=false){
 let [u,v]=P(x,z),step=move?Math.sin(t*14):0;rect(u-8,v-3,16,4,'#13132688');v-=Math.round(Math.abs(step));
 let sprite=['....kkkkkk....','..kkcccccckk..','.kccchhhhccck.','.kccchhhccccc.','kcckkkkkkkkcck','kkkddddddddkkk','.kddssssdssdk.','.kdsks ssksdk.'.replace(' ','s'),'..ksssssssskk.','...kkggggkk...','..kccgggccck..','.kccchhhccckk.','.ksscdcdccssk.','..kkddddddkk..','...kddkkddk...'];
 let pal={k:ink,d:'#393052',s:'#ffbc93',h:white,g:gold,c};
 sprite.forEach((row,j)=>[...row].forEach((m,i)=>{if(pal[m])rect(u-10+Math.floor(i*1.5),v-24+Math.floor(j*1.5),2,2,back&&j>=6&&j<=8?'#322442':pal[m])}));
 for(let j of [-1,1]){rect(u+4*j-3,v-3+j*step*2,6,4,ink);rect(u+4*j-2,v-2+j*step*2,4,2,white)}
 if(back){rect(u-5,v-10,10,8,ink);rect(u-4,v-9,8,6,'#ca6743');rect(u-2,v-8,4,2,gold)}
}
function pal(x,z){
 let [u,v]=P(x,z);rect(u-5,v-1,11,3,'#14102d88');v-=Math.round(9+Math.sin(t*4)*2);
 for(let i of [-1,1])rect(u+5*i-1,v-10,3,8,aqua);rect(u-7,v-7,15,10,ink);rect(u-6,v-6,13,8,aqua);rect(u-4,v-4,9,5,'#204363');rect(u-2,v-3,2,2,white);rect(u+2,v-3,2,2,white);glow(x,z,12,aqua,15)
}
function train(){
 let off=stage>=2?Math.min(850,Math.max(0,t-trainTime-1.3)**2*44):0;
 for(let i=-2;i<=2;i++){
 let x=i*81+off,z=135;
 box(x,z,79,25,25,'#b7abc5','#ecded4','#6d6488',8);face(x-39,z+12.5,11,78,4,pink);
 for(let j=0;j<6;j++)face(x-35+j*12,z+12.5,19,9,10,stage>=2?gold:'#363152');
 if(i===2)glow(x+36,z,17,gold,18)
 }}
function draw(){
 rect(0,0,W,H,'#312851')
 for(let i=-15;i<16;i++){
 let x=i*31,h=36+hash(i+3)*119;
 box(x,-176,30,30,h,'#4d4074','#887eb0','#3c335e');
 for(let j=0;j<h-5;j+=8)for(let k=-10;k<11;k+=7)if(hash(k+i*j)>.45)face(x+k,-161,j,4,4,hash(j*i+k)>.6?'#c084ae':'#8280bb')
 }
 flat(-370,-147,740,330,'#393753');flat(-370,-16,740,50,'#282942');
 for(let i=-18;i<=18;i++){
 let x=20*i;for(let z=-76;z<150;z+=20){
 if(z>=-16&&z<34)continue;
 flat(x,z,19,19,hash(x+z*13)>.5?'#484665':'#434262');
 flat(x+2,z+1,15,1,'#595577')
 }
 flat(x,9,9,1,'#ac8f94');flat(x,-17,20,2,'#847893');flat(x,34,20,2,'#8b799a')
 }
 for(let j=0;j<7;j++)flat(-12,-13+j*7,24,4,'#9e91a8');
 for(let i=0;i<225;i++){let x=hash(i+7)*430-215,z=hash(i+12)*155-49;flat(x,z,hash(i)*12+2,1,['#ae75bb69','#8cfaf338','#ffa88655'][i%3])}
 
 for(let [x,z,w,h,n,c] of huts.slice(0,4))shop(x,z,w,h,n,c);
 for(let j=-3;j<=3;j++){
 let x=j*100-50;
 for(let k=0;k<10;k++){let height=k=>61-13*Math.sin(k*Math.PI/10);line(P(x+k*10,-30,height(k)),P(x+k*10+10,-30,height(k+1)),ink);if(k%2){let [a,b]=P(x+k*10,-30,height(k));rect(a-1,b,3,4,k%3?gold:pink)}}
 pole(x,-30)
 }
 let queue=[[Z,()=>person(X,Z,'#f35b63',walking,dir===1)],[Z+5,()=>pal(X-16,Z+5)]];
 for(let [x,z,c] of [[-67,-24,lav],[68,-20,gold],[131,9,pink],[-49,72,aqua]])queue.push([z,()=>person(x,z,c)]);
 nodes.forEach(([x,z],i)=>queue.push([z,()=>relay(i)]));
 for(let x of [-147,-77,70,143])queue.push([82,()=>pole(x,82)]);
 for(let h of huts.slice(4))queue.push([h[1]+20,()=>shop(...h)]);
 for(let j=-7;j<=7;j++){let x=j*20;box(x,112,19,6,11,ink,'#817aa2','#312744');face(x-8,115,6,16,2,j%2?aqua:pink)}
 for(let j of [122,145])flat(-390,j,780,4,ink,6);
 queue.push([156,train]);
 if(stage>=2&&t-trainTime>4){
 let [a,b]=P(0,113,6);
 glow(0,113,6,aqua,28+Math.sin(5*t)*9);rect(a-6,b-4,12,10,ink);rect(a-4,b-2,8,6,aqua);text('?',a,b-9,white,11)
 }
 queue.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 if(goal){let [x,y]=P(...goal);text('◇',x,y,aqua,12)}
 for(let j=0;j<100;j++){let x=(hash(j)*W+W-(t*19)%W)%W,y=(hash(j+5)*H+t*114)%H;rect(x,y,1,2+j%4,'#c5c6ff44')}
 if(stage===1)nodes.forEach(([x,z],i)=>{if(cleared.includes(i))return;let [a,b]=P(x,z,34);if(a<10||a>W-10||b<26||b>H-12)text(a<10?'◀':a>W-10?'▶':b<26?'▲':'▼',Math.max(9,Math.min(W-9,a)),Math.max(32,Math.min(H-10,b)),gold,12)})
}
function hud(){
 let prompt=stage===0?'The last train has gone dark. Can you wake the three power boxes?':stage===1?(near<0?'Follow the gold arrows. Reach a box to send a spark.':'A power box hums. Send a spark to light it up.') :stage===2?'The last train is leaving. Wait… I sent three notes. Something under the tracks played a fourth.':stage===3?'The radio has no power. But it just answered us. Should we send the notes again?':'It played them backwards. Someone is listening. Tomorrow we follow the signal to the old radio shop.';
 $('line').innerHTML='<i>NEIL</i> · '+prompt;
 $('place').textContent='RAINLINE STATION '+(stage===1?' / '+cleared.length+' OF 3':' / 23:58');
 $('use').textContent=stage===0?'Help out':stage===2?'Listen':stage===3?'Call back':stage===4?'Replay':near<0?'Guide me':'Spark!'
}
$('use').onclick=()=>{
 if(stage===0){stage=1;chime([66,69,74]);if(ac)music()}
 else if(stage===2){stage=3;chime([77,75,70,68]);if(ac)music()}
 else if(stage===3){stage=4;chime([77,75,70]);setTimeout(()=>{if(stage===4)chime([70,75,77])},1050)}
 else if(stage===4){stage=0;cleared=[];goal=null;X=0;Z=20}
 else if(near<0){let i=nodes.findIndex((n,i)=>!cleared.includes(i));goal=[nodes[i][0],nodes[i][1]+12]}
 else{cleared.push(near);goal=null;near=-1;chime([[77,75,70][cleared.length-1]]);if(cleared.length===3){stage=2;trainTime=t;if(ac)music();setTimeout(()=>{if(stage===2)chime([68])},850)}}
 hud()
};
function aim(e){
 let b=canvas.getBoundingClientRect(),u=(e.clientX-b.left)*W/b.width-W/2,v=((e.clientY-b.top)*H/b.height-H*.57)/tilt;
 goal=[camX+u*Math.cos(angle)+v*Math.sin(angle),camZ-u*Math.sin(angle)+v*Math.cos(angle)];
 if(stage===1)for(let [x,z] of nodes)if(Math.abs(goal[0]-x)<17&&Math.abs(goal[1]-z+16)<29)goal=[x,z+10]
}
canvas.onpointerdown=aim;
const arrows=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
document.querySelectorAll('#pad button').forEach((b,i)=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);key=arrows[i];goal=null};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>key=''});
onkeydown=e=>{if(arrows.includes(e.key)){key=e.key;goal=null;e.preventDefault()}else if(e.key===' '&&!e.repeat){e.preventDefault();$('use').click()}};
onblur=onkeyup=()=>key='';
let last=0;
function loop(ms){
 let dt=Math.min(.24,(ms-last)/1000);last=ms;t+=dt;
 angle+=(targetAngle-angle)*Math.min(1,dt*6);tilt+=(.57+targetAngle*.53-tilt)*Math.min(1,dt*6);
 let dx=0,dz=0;
 if(goal){dx=goal[0]-X;dz=goal[1]-Z;if(Math.hypot(dx,dz)<Math.max(2,dt*77)){goal=null;dx=dz=0}}
 else if(key){[dx,dz]=[[0,-1],[-1,0],[0,1],[1,0]][arrows.indexOf(key)]}
 walking=!!(dx||dz);
 if(walking){let n=dt*77/Math.hypot(dx,dz);X=Math.min(140,Math.max(-140,X+n*dx));Z=Math.min(91,Math.max(-41,Z+n*dz));dir=dz<0?1:0;if(goal&&(X===140||X===-140||Z===91||Z===-41))goal=null}
 let focus=stage>=2&&t-trainTime<6;
 camX+=((focus?0:X*.88)-camX)*Math.min(1,dt*5);camZ+=((focus?68:(Z-17)*.8)-camZ)*Math.min(1,dt*5);
 let ni=stage===1?nodes.findIndex(([x,z],i)=>!cleared.includes(i)&&Math.hypot(x-X,z-Z)<23):-1;
 if(ni!==near){near=ni;hud()}
 draw();requestAnimationFrame(loop)
}
info();hud();requestAnimationFrame(loop)
