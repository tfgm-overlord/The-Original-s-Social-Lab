// Coordinates are 16-pixel tiles. Exits and doorways are walkable.
const zones=['Willow Town','Bramble Wood','Lantern Bay','Amber Pass','Starfall Peak','Word House','The Rest Stop','Sound Mill','Glass Studio','Gear Hall','Sky Library'];
const links=[[3,1,2,-1],[-1,-1,0,-1],[-1,0,-1,-1],[4,-1,-1,0],[-1,-1,-1,3]];
const gates=[[12,0],[0,8],[23,8],[12,15]],delta=[[0,-1],[-1,0],[1,0],[0,1]],opposite=[3,2,1,0];
const cabins=[[[5,5,5],[18,5,6]],[[5,5,7]],[[17,5,8]],[[6,5,9]],[[17,5,10]]];
const people=[
 [[9,8,'Ira','I found a little green pal under the bridge. Want to help it find the missing words?',0],[16,10,'Nila','Three keepers carry bells. Look for their orange scarves in the wood, the bay and the pass. Ring all three to challenge Sol.',1],[4,11,'Bo','My satchel tore! Find a blue parcel by the water in Lantern Bay. Bring it back and I’ll share my star cakes.',2]],
 [[8,6,'Fern','My moth hears the quietest steps. Can your team match its rhythm?',3],[15,11,'Tavi','Walk among the tall leaves. A wild pal might peek out. Win a match to bring it along.',4]],
 [[14,7,'Coral','The tide changes every turn. Watch my next move and guard when the big wave comes.',3],[5,10,'Uma','I paint the sea with three shades of blue. Inside the studio you can teach a pal to compare pictures.',4]],
 [[8,7,'Ash','My ram saves its strength for one big leap. You can do that too.',3],[16,10,'Rin','The path north leads to the peak. Sol will ask to hear three bells.',4]],
 [[12,6,'Sol','The sky is listening. Bring the three bells, then meet my comet fox.',3],[6,10,'Luz','Your pal can learn one more line. Will it change the next word it picks?',0]],
 [[12,7,'Ira','Every line you write gives your pal another clue. Let’s open its book.',0]],
 [[12,7,'Dev','Warm soup for everyone. I’ll refill your team’s hearts and pack two cakes for the road.',5]],
 [[12,7,'Tavi','Can your pal tell two sounds apart? Try a clap and a hum.',6]],
 [[12,7,'Uma','Use pictures or short movies to teach your pal about colour and movement.',7]],
 [[12,7,'Rin','Give your pal a path to write, or let it ask a counting tool for help.',8]],
 [[12,7,'Luz','The upper shelves hold the harder lessons. You can always come back later.',9]]
];
const kinds=['Budlet','Velvetwing','Ripplefin','Cinderhorn','Cometkit'],hues=['#8dda61','#d092ec','#59dfd5','#ff9353','#b6baff'];
const defaults={z:0,x:11,y:9,bells:[],team:[0],lead:0,xp:[0,0,0,0,0],hp:[18,18,18,18,18],cakes:2,parcel:0,taken:[],seen:[0],crown:false};
let S=defaults;try{S=JSON.parse(localStorage.getItem('grove-routes-1'))||defaults}catch{}
const storeTrip=()=>{try{localStorage.setItem('grove-routes-1',JSON.stringify(S))}catch{warn('Your browser could not save this trip.')}};
const level=i=>1+Math.min(9,Math.floor(S.xp[i]/3)),maxHP=i=>16+2*level(i);
let objects=[],blocks=new Set(),grass=new Set(),water=[],lights=[],back,hold=-1,pending=null,prev=0,from=[S.x,S.y],facing=3,follow=null,notice='',until=0;
const key=(a,b)=>a+24*b,solid=(a,b)=>blocks.add(key(a,b)),tx=a=>a*16+8,ty=b=>b*16+14;
function item(a,b,type,data,wall=true){objects.push({a,b,type,data,wall});if(wall)solid(a,b)}
function exitList(){return S.z<5?links[S.z]:[-1,-1,-1,cabins.findIndex(v=>v.some(a=>a[2]===S.z))]}
function label(o){return o.type==='npc'?o.data[2]:o.type==='door'||o.type==='exit'?zones[o.data]:o.type==='chest'?'Open satchel':o.type==='wild'?kinds[o.data]:'Read sign'}
function say(s){notice=s;until=performance.now()+3200;refresh()}
function nearby(){return objects.find(o=>o.a===S.x+delta[facing][0]&&o.b===S.y+delta[facing][1])||objects.find(o=>Math.abs(o.a-S.x)+Math.abs(o.b-S.y)<=1)}
function refresh(){
 if(!back)return;
 let o=nearby(),step=S.parcel===2?'Take the parcel back to Bo in Willow Town.':S.crown?'Valley champion! Find all five pals.':S.bells.length===3?'Head north through Amber Pass. Challenge Sol.':!pal()?'Meet Ira by the bridge to make a word pal.':S.z>4?'Talk to the host. Walk south to leave.':S.bells.includes(S.z)?'Bell earned! Head back to Willow Town or explore.':S.z===0?'Visit the keepers west, east and north.':'Tap the keeper in the orange scarf or explore the tall grass.';
 $('zone').textContent=zones[S.z];$('badges').textContent='◆ '+S.bells.length+'/3  ♥ '+S.hp[S.lead];
 $('who').textContent=kinds[S.lead]+' · Lv '+level(S.lead);$('say').textContent=performance.now()<until?notice:step;
 $('next').textContent=o?label(o)+' →':!pal()?'Find Ira →':'Open trail map';$('next').onclick=o?()=>walkTo(o.a,o.b,o):!pal()?()=>guide(0):atlas;
 $('book').textContent='Pals · '+pets.length;$('school').textContent='Skills';$('chip').textContent='More';
 c=$('face').getContext('2d');c.clearRect(0,0,24,24);beast(12,20,S.lead);c=ctx;fieldHud();score.sync()
}
function beast(X,Y,i){
 if(!i){spirit(X,Y,0);return}
 let k=hues[i];oval(X,Y,8,2,'#24485965');
 if(i===1)for(let s of [-1,1]){oval(X+6*s,Y-9,5,6,ink);oval(X+6*s,Y-10,4,4,k);oval(X+7*s,Y-11,2,2,gold);r(X+3*s,Y-16,1,6,ink)}
 if(i===2){oval(X+7,Y-6,4,3,ink);r(X+7,Y-9,4,5,k);r(X-1,Y-15,4,6,ink);r(X,Y-14,2,5,cream)}
 if(i>=3)for(let s of [-1,1]){for(let j=0;j<8;j++){r(X+s*5-1,Y-17+j,2+Math.floor(j/2),1,ink);if(j>1)r(X+s*5,Y-17+j,Math.floor(j/2),1,i===3?gold:'#f0a8ce')}}
 oval(X,Y-6,7,6,ink);oval(X,Y-6,6,5,k);oval(X,Y-3,4,2,cream);
 for(let s of [-1,1]){r(X+3*s-1,Y-8,2,3,ink);r(X+3*s-1,Y-8,1,1,cream);r(X+4*s-1,Y-1,3,2,ink)}
 r(X-1,Y-5,2,1,ink);if(i===4){r(X-2,Y-10,5,1,cream);r(X,Y-12,1,5,cream)}
}
function villager(X,Y,n,bob){
 let boss=n[4]===3,v=n[2].charCodeAt(0),hair=['#5b3543','#854544','#ede0bd','#423551'][v%4],coat=boss?'#9d4551':['#498ec2','#af5394','#389669'][v%3];
 oval(X,Y,7,2,'#26364355');r(X-5,Y-8,10,9,ink);r(X-4,Y-8,8,6,coat);r(X-1,Y-7,2,6,cream);r(X-6,Y-7,12,2,boss?'#ff742d':gold);r(X-1,Y-2,2,3,'#344556');oval(X,Y-14,7,6,ink);oval(X,Y-14,6,5,hair);r(X-4,Y-15,9,7,v%2?'#edac77':'#ffd19e');r(X-3,Y-14,2,3,ink);r(X+2,Y-14,2,3,ink);r(X-5,Y-17,7,3,hair);
 if(boss){r(X-6,Y-18,13,2,'#ff8b38');r(X+5,Y-20,4,3,gold)}else if(v%2)oval(X-4,Y-20,3,3,hair);else r(X-7,Y-17,15,2,coat);
 let u=Y-31+bob;oval(X,u,5,5,ink);oval(X,u,4,4,boss?gold:cream);r(X-1,u-3,2,4,ink);r(X-1,u+2,2,1,ink)
}
function pine(X,Y,z){
 if(z===0)return tree(X,Y);
 oval(X,Y,11,3,'#23485855');r(X-3,Y-13,6,14,'#604045');r(X-1,Y-11,2,11,'#af6850');
 let a=['','#18645a','#39815a','#ab4943','#58538d'][z],b=['','#49a95d','#8bc455','#ffac49','#aaa3ee'][z];
 for(let j=0;j<3;j++){let h=Y-10-j*7,w=12-2*j;oval(X,h,w,8,ink);oval(X,h-2,w-1,7,a);oval(X-2,h-5,w-4,4,b);r(X-4,h-8,4,2,z===4?cream:'#ffe787');r(X+4,h-4,3,2,b)}
}
function post(X,Y){r(X-2,Y-15,4,16,ink);r(X-9,Y-17,18,11,ink);r(X-8,Y-16,16,8,'#ca834b');r(X-7,Y-15,14,2,'#ffdc82');r(X-5,Y-11,10,1,ink)}
function pond(a,b){
 let X=a*16,Y=b*16;solid(a,b);water.push([X,Y]);r(X,Y,16,16,S.z===4?'#454989':'#3297b6');r(X,Y+rand(12),10,2,'#50b8ca');r(X+rand(11),Y+rand(15),5,1,'#86ded7')
}
function grow(a,b){let X=a*16,Y=b*16;grass.add(key(a,b));r(X,Y,16,16,'#418758');for(let j=0;j<12;j++){let u=X+rand(13),v=Y+rand(12);r(u,v,3,5,'#206657');r(u-1,v-1,2,4,mint);r(u+2,v,2,3,'#80be52')}}
function room(z){
 r(0,0,384,256,'#151f30');r(42,18,300,211,'#643c42');r(46,22,292,201,'#e7ad6c');
 for(let j=0;j<11;j++)for(let i=0;i<18;i++){r(48+i*16,48+j*16,15,15,(i+j)%2?'#c78359':'#d9945e');r(50+i*16,54+j*16,8,1,'#efad71')}
 for(let a=0;a<24;a++)for(let b=0;b<16;b++)if((a<3||a>20||b<4||b>13)&&!(a===12&&b>=14))solid(a,b);
 r(182,214,36,42,'#74444c');r(188,220,24,36,'#dba862');
 let k=['#558699','#c25255','#258177','#9c638a','#486089','#6556a4'][z-5];
 for(let X of [64,144,224,288]){r(X,28,27,32,ink);r(X+2,30,23,26,'#93ded7');r(X+12,28,3,32,cream);r(X,41,27,3,cream);r(X-2,26,31,5,k)}
 r(132,90,135,110,cream);r(135,93,129,104,k);r(140,98,119,94,'#f5c376');r(143,101,113,88,k);oval(200,145,27,21,'#ffffff22');oval(200,145,20,15,k);
 for(let a of [4,17])for(let b of [5,10]){let X=a*16,Y=b*16;r(X,Y-12,48,34,ink);r(X+2,Y-10,44,28,'#7f473a');for(let i=0;i<10;i++){let h=7+rand(8);r(X+4+i*4,Y+6-h,3,h,[cream,red,k,gold][rand(4)])}r(X+1,Y+6,46,3,'#e8a462');for(let i=0;i<3;i++)for(let j=0;j<2;j++)solid(a+i,b+j)}
 // The rug shows each host's craft.
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
 let glyph=['','', '', '', '', '▤','♥','♫','✿','⚙','★'][z];
 c.font='bold 22px monospace';c.textAlign='center';c.fillStyle=u||v?ink:gold;c.fillText(glyph,200+u,154+v)
 }
 for(let X of [152,248]){oval(X,79,8,6,ink);r(X-6,76,12,11,'#a95f45');oval(X,71,10,8,leaf);oval(X-3,67,6,6,mint)}
}
function makeWorld(){
 let z=S.z;seed=101+z*19;objects=[];blocks.clear();grass.clear();water=[];lights=[];follow=null;route=[];pending=null;hold=-1;from=[S.x,S.y];until=0;notice='';
 if(z>=5)room(z);else{
 let grassColor=['#91ca65','#65b071','#f5d98d','#d8a95b','#8783bf'][z],pathColor=['#f3ce85','#d5b077','#ffecae','#f7cf89','#c4c2ec'][z];
 r(0,0,384,256,grassColor);
 for(let i=0;i<1700;i++){let X=rand(384),Y=rand(256);r(X,Y,3,2,'#23384822');r(X+3,Y-1,1,2,'#ffffff66')}
 function road(a,b,w,h){r(a-2,b-2,w+4,h+4,'#82544744');r(a,b,w,h,pathColor);for(let i=0;i<w*h/55;i++)r(a+rand(w),b+rand(h),rand(4)+1,1,'#b7735144')}
 road(0,120,384,32);road(185,0,30,256);
 for(let [a,b] of cabins[z])road(a*16-4,b*16,24,54);
 for(let a=0;a<24;a++)for(let b=0;b<16;b++){
 if(z===2&&b>=12||z===4&&a<3||z===1&&a===11&&b<7||z===0&&(a===13||a===14)&&b!==8)pond(a,b)
 }
 if(!z){for(let i=0;i<10;i++){r(204+4*i,120,4,32,'#7e4840');r(204+4*i,121,3,30,'#db965c')}for(let j of [120,151]){r(201,j,46,3,ink);r(201,j-1,46,2,gold)}}
 if(z===2){for(let j=0;j<11;j++){r(176,188+j*6,36,6,ink);r(177,188+j*6,34,5,'#c68655')}for(let a of [11,12])for(let b=12;b<15;b++)blocks.delete(key(a,b))}
 if(z!==0)for(let [a,b] of [[3,9],[16,9],[8,3]])for(let j=b;j<b+3;j++)for(let i=a;i<a+4;i++)if(!blocks.has(key(i,j)))grow(i,j);
 for(let i=0;i<100;i++){let a=rand(22)+1,b=rand(13)+1;if(blocks.has(key(a,b))||grass.has(key(a,b))||b===8||b===7||a===12)continue;let X=a*16+rand(12),Y=b*16+rand(10);r(X,Y,2,5,leaf);r(X-2,Y,6,2,[cream,gold,'#fa7293'][rand(3)]);r(X,Y-1,2,3,cream)}
 for(let b=0;b<16;b++)for(let a=0;a<24;a++){
 let edge=a===0||a===23||b===0||b===15;
 let opening=(a<=1&&b===8&&links[z][1]>=0)||(a>=22&&b===8&&links[z][2]>=0)||(a===12&&((b<=2&&links[z][0]>=0)||(b>=14&&links[z][3]>=0)));
 if(opening)continue;
 if(edge||b===1||b===2&&a%2===0||a===1&&b%2||a===22&&b%2||b===14&&a%2===0){
 if(!blocks.has(key(a,b))){solid(a,b);if((a<=1||a>=22)&&b===9&&links[z][a<=1?1:2]>=0)continue;pine(tx(a),ty(b)+4,z)}}
 }
 for(let [a,b,d] of cabins[z]){house(tx(a),ty(b)-5,(d-5)%3);for(let i=a-1;i<=a+1;i++)for(let j=b-2;j<=b;j++)if(i!==a||j!==b)solid(i,j);item(a,b,'door',d,false);lights.push([tx(a),ty(b)-14])}
 for(let [a,b] of [[3,6],[19,12],[7,12],[15,4],[20,6],[15,6]]){
 if(blocks.has(key(a,b)))continue;
 let X=tx(a),Y=ty(b);
 if((a+z)%2){r(X-2,Y-21,4,22,ink);r(X-5,Y-25,10,13,ink);r(X-3,Y-23,6,8,gold);r(X-1,Y-21,2,4,cream);lights.push([X,Y-19])}
 else pine(X,Y,z);solid(a,b)
 }
 if(!z){for(let a of [3,6,15,19])for(let i=0;i<2;i++){let X=(a+i)*16;r(X,108,16,4,'#783e38');r(X+1,103,5,12,ink);r(X+2,103,3,10,'#ffbd73');solid(a+i,6)}}
 if(z===3||z===4){for(let a of [3,5,17,19,21]){let X=tx(a),Y=ty(12);for(let j=0;j<22;j++)r(X-Math.floor(j/2),Y-22+j,j+1,1,j<7?cream:'#6e5a78');r(X-4,Y-5,5,4,'#a58596');solid(a,12)}}
 item(10,11,'sign',z);post(tx(10),ty(11));
 if(z>0){item(z===2?18:5,10,'wild',z);item(9,4,'wild',z)}
 if(!S.taken.includes(z))item(z===2?13:8,z===2?12:11,'chest',z)
 }
 resetField();people[z].forEach(n=>item(n[0],n[1],'npc',n));
 exitList().forEach((d,i)=>{if(d>=0){let [a,b]=gates[i];blocks.delete(key(a,b));item(a,b,'exit',d,false)}});
 back=ctx.getImageData(0,0,384,256);storeTrip();refresh()
}
function gotoZone(z){
 let old=S.z,d=exitList().indexOf(z);S.z=z;
 if(z>=5){S.x=12;S.y=12}
 else if(old>=5){let [a,b]=cabins[z].find(v=>v[2]===old);S.x=a;S.y=b+1}
 else{let [a,b]=gates[opposite[d]];S.x=a+delta[d][0]*2;S.y=b+delta[d][1]*2}
 if(!S.seen.includes(z))S.seen.push(z);logPair('Travel','Walked from '+zones[old]+' to '+zones[z]+'.','This path connects two places.','Ask a local what changed.');makeWorld();say('Welcome to '+zones[z]+'!')
}
function pathTo(a,b,near=false){
 let todo=[[S.x,S.y,[]]],seen=new Set();
 for(let [u,v,p] of todo){
 if(Math.abs(u-a)+Math.abs(v-b)<=(near?1:0))return p;
 for(let [dx,dy] of delta){let i=u+dx,j=v+dy,k=key(i,j);if(i<0||i>=24||j<0||j>=16||blocks.has(k)||seen.has(k))continue;
 if((i!==a||j!==b)&&objects.some(o=>!o.wall&&o.a===i&&o.b===j))continue;
 seen.add(k);todo.push([i,j,p.concat([[i,j]])])}}
 return null
}
function walkTo(a,b,o){
 if(!core)return;
 let p=pathTo(a,b,!!o?.wall);if(!p){say('That spot is blocked. Try the path nearby.');return}
 route=p;pending=o||null;hold=-1;if(!route.length&&o){pending=null;interact(o)}
}
function guide(z){if(S.z===z){let o=objects.find(o=>o.type==='npc');walkTo(o.a,o.b,o)}else{let d=S.z>=5?3:S.z===4?3:S.z===3&&z!==4?3:S.z===0?links[0].indexOf(z===4?3:z):exitList().findIndex(k=>k>=0);let o=objects.find(o=>o.type==='exit'&&o.data===exitList()[d]);if(o)walkTo(o.a,o.b,o)}}
function step(t){
 if(dlg.open||!core)return;
 let dest=route.shift();
 if(!dest&&hold>=0){facing=hold;dest=[S.x+delta[hold][0],S.y+delta[hold][1]]}
 if(!dest)return;
 let [a,b]=dest;if(a<0||a>=24||b<0||b>=16||blocks.has(key(a,b))){refresh();return}
 if(S.z===0&&b===8&&(a===13||a===14)&&!T.solved.includes(2)){route=[];pending=null;hold=-1;focusField(2);return}
 talking=null;
 from=[S.x,S.y];follow=from;facing=delta.findIndex(([i,j])=>i===a-S.x&&j===b-S.y);S.x=a;S.y=b;prev=t;storeTrip();refresh()
}
function arrive(){
 let o=objects.find(o=>!o.wall&&o.a===S.x&&o.b===S.y);
 if(o){pending=null;return interact(o)}
 if(!route.length&&pending){o=pending;pending=null;return interact(o)}
 if(!pending&&grass.has(key(S.x,S.y))&&Math.random()<.16)offerMatch(S.z)
}
function act(){if(talking||liveNear()!==-1)return $('next').onclick();let o=nearby();if(o)walkTo(o.a,o.b,o);else if(grass.has(key(S.x,S.y)))offerMatch(S.z);else threshold()}
function interact(o){
 route=[];hold=-1;pending=null;
 if(o.type==='exit'||o.type==='door')return gotoZone(o.data);
 if(o.type==='wild')return offerMatch(o.data);
 if(o.type==='incident')return focusField(o.data);
 if(o.type==='sign'){logPair('Encounter','Read the trail sign in '+zones[S.z]+'.','The sign points to nearby paths.','Follow a path to check it.');return threshold()}
 if(o.type==='chest'){
 logPair('Discovery',S.z===2?'Found the blue parcel and a cake.':'Found a star cake.',S.z===2?'This may be the missing parcel.':'A cake can restore up to eight hearts. ',S.z===2?'Check with Bo.':'Try one when hearts run low.');S.taken.push(S.z);S.cakes++;if(S.z===2)S.parcel=2;storeTrip();makeWorld();return say(S.z===2?'Bo’s blue parcel! Bring it to Willow Town.':'You found a star cake. It restores 8 hearts in a match.')}
 let [,,name,line,role]=o.data,action='See you!',fn=()=>dlg.close();
 if(role>=10)return askLocal(role-10);
 if(role===0){action=pal()?'Open my book':'Help Pip';fn=()=>pal()?play():start(chapter)}
 if(role===1||role===4){action='Show map';fn=atlas}
 if(role===2){if(S.parcel===2){line='My lost parcel! I baked three cakes for you. Thank you!';S.parcel=3;S.cakes+=3}else if(S.parcel===3)line='The bay is bright again. I’m keeping my satchel stitched up this time.';else{S.parcel=1;action='Show map';fn=atlas}}
 if(role===3){if(S.z===4&&S.bells.length<3){action='Find the bells';fn=atlas}
 else{if(S.z!==4&&S.bells.includes(S.z)||S.z===4&&S.crown)line='You won our last match. Ready for another?';action='Challenge';fn=()=>battle(S.z,true)}}
 if(role===5){S.team.forEach(i=>S.hp[i]=maxHP(i));S.cakes=Math.max(2,S.cakes)}
 if(role>=6){action=role===9?'Open lessons':'Try it';fn=()=>role===9?advanced():skills(role-6)}
 storeTrip();refresh();
 const encounter=logPair('Encounter',name+' said “'+line+'”',role===5?'The team rested here.':'This is what '+name+' reported.',role===3?'Compare this clue with the next match.':'What can you check for yourself?');
 talking={name,line,action,fn:action==='See you!'?()=>{talking=null;refresh()}:fn,n:o.data};refresh()
}
function atlas(){

 show('Trail map','<div class=panel style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;text-align:center;font:13px monospace" id=chart></div><div id=journal class=list></div><div class=panel id=mission></div><div class=row><h2 class=grow>My team</h2><button id=rest>Rest here</button></div><p id=food></p><div id=squad class=list></div><p></p><button onclick="roster()">Word pals</button> <button onclick="more()">Lessons</button>');
 let list=$('journal');
 let area=S.z>=5?exitList()[3]:S.z;
 for(let i of [4,3,1,0,2]){let e=document.createElement('span');if(i>=3)e.style.gridColumn='2';if(i===1)e.style.gridColumn='1';e.textContent=(area===i?'● ':'')+zones[i]+(i>2?' ↓':'');e.style.color=area===i?gold:S.seen.includes(i)?cream:'#93b8bc';$('chart').append(e)}
 function button(box,s,fn){let b=document.createElement('button');b.textContent=s;b.onclick=fn;box.append(b)}
 objects.filter(o=>o.type==='door'||o.type==='exit'||o.type==='npc').forEach(o=>{
 let title=o.type==='exit'?['↑ North','← West','East →','↓ South'][exitList().indexOf(o.data)]:o.type==='door'?'⌂ Enter':'Talk to';
 button(list,title+' · '+label(o),()=>{dlg.close();walkTo(o.a,o.b,o)})});
 $('mission').textContent=(S.crown?'★ Valley champion':('Ring three bells, then meet Sol at Starfall Peak. From Willow Town go west for Fern, east for Coral and north for Ash. Keep going north for Sol.'))+' '+[1,2,3].map(i=>(S.bells.includes(i)?'◆ ':'◇ ')+zones[i]).join(' · ')+(S.parcel===1?' | Find Bo’s parcel by the pier.':S.parcel===2?' | Bring the parcel to Bo.':S.parcel===3?' | Parcel delivered!':'');
 $('food').textContent=S.cakes+' cakes • '+S.seen.length+' / 11 places visited. Tap a pal to lead.';
 S.team.forEach(i=>button($('squad'),(S.lead===i?'★ ':'')+kinds[i]+' · Lv '+level(i)+' · ♥ '+S.hp[i]+'/'+maxHP(i),()=>{S.lead=i;logPair('Team',kinds[i]+' took the lead.','A different lead changes the hearts available.','Check the next matchup.');storeTrip();refresh();dlg.close()}));
 $('rest').onclick=()=>{logPair('Rest','Rested the whole team.','Rest restored each pal to full hearts.','Try again with a fresh team.');S.team.forEach(i=>S.hp[i]=maxHP(i));storeTrip();dlg.close();say('Your pals rested. All hearts are full.')}
}
function battle(i,boss){
 let f=S.lead,enemy=(boss?16:9)+2*i,h=enemy,round=0,power=0,done=false;
 if(!S.hp[f])return atlas();
 const name=boss?people[S.z].find(n=>n[4]===3)[2]+' & '+kinds[i]:'Wild '+kinds[i];
 const found=logPair('Encounter','Met '+name+' with '+kinds[f]+'.','The result is still open.','Watch the next hit.');
 openMatch={name,f,hp:S.hp[f],moves:[],id:found.id,boss};score.sync();
 talking=null;show(name,'<div class=fight><div class=hp><b>'+kinds[i]+'</b><meter id=enemy></meter></div><canvas id=arena width=160 height=68></canvas><div class=hp><b>'+kinds[f]+' Lv '+level(f)+'</b><meter id=mine></meter></div></div><p id=line role=status></p><div class=moves id=actions></div><p class=muted id=advice>Guard stops a hit and boosts your next strike. Win to earn a friend or a bell.</p>');
 let zone=S.z;
 function powerHit(){return [2,6,3][round%3]+(boss?1:0)+(boss&&i===4?1:0)}
 function paint(msg){
 let next=powerHit();$('line').textContent=msg+' '+(done?'':kinds[i]+' will hit for '+next+'.');
 c=$('arena').getContext('2d');r(0,0,160,68,['','#65ab84','#6ccccc','#e9ae65','#8879c4'][zone]);for(let j=0;j<10;j++){oval(j*18,37,16,12+j%3*6,'#26485e66')}r(0,39,160,30,'#24485966');oval(124,33,32,7,'#fff3b0');oval(35,61,34,6,'#b9db80');c.save();c.scale(2,2);beast(17,30,f);beast(62,16,i);c.restore();c=ctx;
 for(let [id,v,m] of [['enemy',h,enemy],['mine',S.hp[f],maxHP(f)]]){let el=$(id);el.max=m;el.value=Math.max(0,v);el.previousSibling.textContent=(id==='mine'?kinds[f]:kinds[i])+' ♥ '+Math.max(0,v)}
 $('actions').replaceChildren();
 function add(s,fn){let b=document.createElement('button');b.textContent=s;b.onclick=fn;$('actions').append(b)}
 if(done){$('advice').textContent='';add('Back to trail',()=>dlg.close());add('My team',atlas);let eventID=entries.at(-1).id;add('TOJ & NJ',()=>journals(eventID));add('Look around',threshold);return}
 add('Strike · '+(4+level(f)+power),()=>turn(0));add('Guard +4',()=>turn(1));add('Cake × '+S.cakes,()=>turn(2));add('Leave',()=>dlg.close())
 }
 function turn(move){
 let hit=powerHit(),msg='';
 if(move!==2||S.cakes)openMatch.moves.push(['Strike','Guard','Cake'][move]);
 if(move===0){h-=4+level(f)+power;power=0;msg='You struck first.'}
 if(move===1){hit=0;power=Math.min(8,power+4);msg='Blocked!'}
 if(move===2){if(!S.cakes)return paint('No cakes left.');S.cakes--;S.hp[f]=Math.min(maxHP(f),S.hp[f]+8);msg='You ate a cake.'}
 if(h<=0){
 done=true;let before=level(f);S.xp[f]+=boss?3:1;msg='You won! ';
 if(level(f)>before)msg+=kinds[f]+' grew to level '+level(f)+'! ';
 if(!boss&&!S.team.includes(i)){S.team.push(i);msg+=kinds[i]+' joined your team!'}
 else if(boss&&i!==4&&!S.bells.includes(i)){S.bells.push(i);msg+='Bell '+S.bells.length+' of 3 earned!'}
 else if(boss&&i===4){S.crown=true;msg+='You are the valley champion!'}
 else{S.cakes++;msg+='You found a cake.'}
 }else{S.hp[f]=Math.max(0,S.hp[f]-hit);round++;if(!S.hp[f]){done=true;msg='Out of hearts. Your pal rested. Try guarding the big hit.';S.hp[f]=maxHP(f)}}
 if(done)finishMatch(h<=0?'Won':'Lost',msg);
 storeTrip();refresh();paint(msg)
 }
 paint('Your turn.')
}
function render(t){
 requestAnimationFrame(render);if(!back)return;tickField(t);if(dlg.open&&!dlg.hasAttribute('data-docked'))return;
 for(let frames=0;frames<5&&t-prev>=112;frames++){
 let tick=inMotion?Math.max(t-448,prev+112):t;
 if(inMotion){inMotion=false;arrive();if(dlg.open)return}
 if(hold<0&&!route.length)break;
 step(tick);inMotion=prev===tick;if(!inMotion)break
 }
 if(until&&t>until){until=0;refresh()}
 ctx.putImageData(back,0,0);
 for(let [X,Y] of water)if((X+Y)%48===0)r(X+4+Math.sin(t/530+Y)*3,Y+7,6,1,'#caf9ef');
 for(let [X,Y] of lights)oval(X,Y,5+Math.round(Math.sin(t/350)),5,'#ffe07944');
 if(S.z===0&&!T.solved.includes(2)){r(220,119,5,36,ink);for(let j=0;j<6;j++)r(221,120+j*6,3,3,gold)}
 for(let i=0;i<T.cracks;i++)for(let j=0;j<18;j++)r(38+i*54+Math.sin(j*.89)*2,130+j,2,1,'#674154');
 drawIncidents(t);let bob=Math.round(Math.sin(t/320)*1.4);
 for(let o of objects){
 let X=tx(o.a),Y=ty(o.b);
 if(o.type==='npc')villager(X,Y,o.data,o.data[4]>=10?bob+1:bob);
 if(o.type==='wild')beast(X,Y+bob,o.data);
 if(o.type==='chest'){r(X-7,Y-11,15,12,ink);r(X-6,Y-10,13,9,o.data===2?'#559cff':'#cd6443');r(X-6,Y-7,13,2,gold);r(X-1,Y-8,3,5,gold);r(X+4,Y-15+bob,1,5,cream);r(X+2,Y-13+bob,5,1,cream)}
 if(o.type==='exit'||o.type==='door'){
 let d=o.type==='door'?3:exitList().indexOf(o.data),[dx,dy]=delta[d];Y-=o.type==='door'?21:6;
 oval(X,Y+bob,7,7,ink);for(let j=0;j<5;j++)r(X+dx*(3-j)-Math.abs(dy)*j,Y+bob+dy*(3-j)-Math.abs(dx)*j,1+Math.abs(dy)*j*2,1+Math.abs(dx)*j*2,gold)}
 }
 let u=Math.min(1,(t-prev)/112),X=tx(from[0]+u*(S.x-from[0])),Y=ty(from[1]+u*(S.y-from[1]));
 if(follow)beast(tx(follow[0]),ty(follow[1])+bob,S.lead);else beast(X-16,Y+bob,S.lead);
 hero(X,Y-(u<1?Math.round(Math.sin(u*Math.PI)*2):0));
 if(facing===0){r(X-5,Y-12,11,5,'#543b40');r(X-4,Y-6,9,5,'#994f35');r(X-3,Y-5,7,2,gold)}
 if(facing===1||facing===2)r(X+(facing===1?-9:3),Y-14,7,2,gold);
 if(route.length){let [a,b]=route[route.length-1];r(tx(a)-3,ty(b)-3,7,2,cream)}
 for(let j=0;j<14;j++){let X=(j*73+t/80)%384,Y=(j*47+Math.sin(t/960+j)*7)%256;r(X,Y,2,2,j%2?cream:gold)}
}
let inMotion=false;
$('world').onclick=e=>{
 let rect=e.target.getBoundingClientRect(),a=Math.floor((e.clientX-rect.left)*24/rect.width),b=Math.floor((e.clientY-rect.top)*16/rect.height);
 if(dlg.open)return;
 let scene=localScenes().find(k=>{let [,u,v]=sites[k];return a===u&&(b===v||b===v-1)||(k===2&&b===8&&(a===13||a===14))});
 if(scene!==undefined&&!objects.some(o=>o.type==='npc'&&o.a===a&&o.b===b))return approach(scene);
 let o=objects.find(o=>o.a===a&&o.b===b)||objects.find(o=>o.type==='npc'&&o.a===a&&o.b===b+1)||objects.find(o=>o.type==='door'&&Math.abs(o.a-a)<=1&&b<o.b&&b>=o.b-3);
 if(o)walkTo(o.a,o.b,o);else walkTo(a,b)
};
function move(d){if(dlg.open)return;hold=d;pending=null;route=[];if(!inMotion){let now=performance.now();step(now);inMotion=prev===now}}
for(let b of document.querySelectorAll('[data-dir]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);move(+b.dataset.dir)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>hold=-1
}
$('talk').onclick=act;$('team').onclick=$('atlas').onclick=atlas;
let controls={ArrowUp:0,ArrowLeft:1,ArrowRight:2,ArrowDown:3,w:0,a:1,d:2,s:3};
onkeydown=e=>{if(dlg.open||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key in controls){e.preventDefault();if(!e.repeat)move(controls[e.key])}else if(e.key==='m')atlas();else if(e.key===' '||e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();act()}};
onkeyup=e=>{if(controls[e.key]===hold)hold=-1};onblur=()=>hold=-1;
dlg.addEventListener('close',()=>{if(!dlg.open){dlg.removeAttribute('data-docked');talking=null}refresh();document.activeElement.blur()});
/*CONTINUITY*/
for(let [i,[z,a,b,x,y]] of sites.entries()){
 let j=crew.indexOf(cases[i][1]);people[z].push([x,y,crew[j],'',10+i])
}
makeWorld();requestAnimationFrame(render);
