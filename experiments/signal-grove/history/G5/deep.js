const lessons=['Read the field notes','Turn words into numbers','Train on one word','Give it more context','Test a surprise','Inside a transformer','Budget the machine','Earn your lab key'];
let page=0,unlocked=false,steps=[0,0],moon=false;
try{let progress=JSON.parse(localStorage.getItem('grove-school-v1'));if(progress){unlocked=!!progress.done;page=Math.max(0,Math.min(7,progress.page|0));steps=progress.steps.map(n=>Math.max(0,Math.min(120,n|0)))}}catch{}
function record(){try{localStorage.setItem('grove-school-v1',JSON.stringify({page,done:unlocked,steps}))}catch{}}
function enter(){if(!core)return;core.reset_words();steps.forEach((n,i)=>core.learn_words(i,n));lesson(page)}
function question(q,choices,correct,wrong,good){
 let box=$('quiz');box.innerHTML='<p><b>'+q+'</b></p><div class=list></div><p class=coin role=status></p>';
 choices.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;box.children[1].append(b);
 b.onclick=()=>{logPair('Lesson',lessons[page]+' • '+q+' → '+s+(i===correct?' • Correct.':' • Try again.'),i===correct?good:wrong[i],i===correct?'Try a different example.':'Use the hint and try again.');box.lastChild.textContent=i===correct?good:wrong[i];$('advance').hidden=i!==correct;box.lastChild.scrollIntoView({block:'nearest'})}})
}
function lesson(n){
 page=n;record();hud();
 show('Seed School','<div class="row"><small>IRA • '+(n+1)+' / 8</small><progress max=8 value='+(n+1)+'></progress></div><h1>'+lessons[n]+'</h1><section id=story></section><section id=quiz></section><div class=row><button id=prev>← Back</button><button id=advance class=go hidden>'+(n===7?'Unlock Seed Lab':'Continue →')+'</button></div>');
 $('prev').hidden=n===0;$('prev').onclick=()=>lesson(n-1);
 $('advance').onclick=()=>{if(n<7)return lesson(n+1);unlocked=true;record();hud();lab()};
 let s=$('story');
 if(n===0){
 s.innerHTML='<p>Pip found six notes. Three say <b>sun brings light</b>. Three say <b>moon brings shade</b>. One last word is missing from a new note.</p><div class=panel>sun brings <span class=coin>___</span></div><p>A language model estimates which piece of text comes next. Try it yourself. Use only the notes.</p>';
 question('Which ending fits best?',['shade','light','mist'],1,['Shade followed moon in every example. Look at the first word.','','Mist is possible in the world, but it never appears in the six notes.'],'Exactly. You used the earlier words as context. The model starts without your experience.')
 }else if(n===1){
 s.innerHTML='<p>A <b>token</b> is a piece of text. Here each word is one token. Real tokenizers can split a word into smaller pieces.</p><div class=panel>sun 0 · moon 1 · brings 2<br>light 3 · shade 4 · mist 5</div><p>These numbers identify tokens. A larger number has no extra meaning. We hide the last token so the model can practise predicting it.</p>';
 question('For “moon brings shade”, which input and target do we use?',['Input 1, 2 → target 4','Input 1, 2, 4 → target 4','Input 0, 2 → target 3'],0,['','That gives away the answer. Hide the word you want it to predict.','That encodes the sun example. Find the ID for moon.'],'Right. The target is the answer used to measure the training error.')
 }else if(n===2||n===3){
 let wide=n===3,k=+wide;
 s.innerHTML='<p>'+(wide?'Now give the model two words. It gets separate scores for the sun and moon prompts. Train it, then switch prompts.':'Our first model sees only “brings”. It starts with six equal scores. Train it on all six notes.')+'</p><div class=panel><div class=row><button id=switch></button><small id=turn></small></div><div id=bars></div><span id=loss class=muted></span></div><div class=row><button id=learn class=go>Train 40 rounds</button><button id=reset>Reset</button></div><p>'+(wide?'Inference uses the learned scores to predict. Switching prompts leaves the scores unchanged.':'Loss is a penalty. It rises sharply when the model gives the correct ending a very low probability. Each round adjusts scores to reduce average loss. Lower is better on these notes.')+'</p>';
 function bars(){
 let row=wide?(moon?2:1):0;
 $('switch').textContent=(moon?'moon':'sun')+' brings ___ ⇄';$('turn').textContent=steps[k]+' rounds';
 $('bars').innerHTML=['light','shade','mist','other 3'].map((w,i)=>{let p=i===3?[0,1,2].reduce((v,j)=>v+core.chance(row,j),0):core.chance(row,i+3);return '<div class=bar>'+w+'<meter min=0 max=1 value="'+p+'"></meter>'+(100*p).toFixed(1)+'%</div>'}).join('');
 let loss=wide?-(Math.log(core.chance(1,3))+Math.log(core.chance(2,4)))/2:-(Math.log(core.chance(0,3))+Math.log(core.chance(0,4)))/2;
 $('loss').textContent='Average training loss '+loss.toFixed(3);$('learn').disabled=steps[k]>=120;
 $('quiz').innerHTML='';$('advance').hidden=true;
 if(steps[k]){if(wide)question('What changes when you switch prompts?',['The stored scores are trained again','The model reads a different row of scores'],1,['Watch the round count. No training took place.',''],'Yes. You ran inference using the context you supplied.');
 else question('Why do light and shade tie?',['We need a faster chip','The model sees the same input for both'],1,['A faster chip can repeat the same calculation faster. It cannot recover a hidden word.',''],'Both endings follow “brings” equally often. More rounds cannot reveal the missing word.')}
 }
 $('switch').onclick=()=>{moon=!moon;bars();logPair('Test','Switched to '+(moon?'moon':'sun')+' • '+$('loss').textContent,'This changed the input without another training round.','Compare the two word scores.')};$('learn').onclick=()=>{core.learn_words(k,40);steps[k]+=40;logPair('Training',lessons[n]+' • '+steps[k]+' rounds.','Training changes scores.','Switch the first word and compare.');record();bars()};$('reset').onclick=()=>{steps[k]=0;logPair('Training','Reset '+lessons[n]+'.','The scores return to their starting values.','Compare before and after one training turn.');record();enter()};bars()
 }else if(n===4){
 let p=core.chance(1,3);
 s.innerHTML='<p>A ranger opens a sealed seventh note. We kept it out of training.</p><div class=panel>sun brings <b class=coin>mist</b><br>Model forecast for light · '+(100*p).toFixed(1)+'%<br>Model forecast for mist · '+(100*core.chance(1,5)).toFixed(1)+'%</div><p>The model learned our six examples. One surprise shows a failure. We need many representative unseen examples to measure how often this happens.</p>';
 question('What should we do before trusting it with forecasts?',['Check fresh notes from different conditions','Report training loss as proof','Train on the test note and claim a pass'],0,['','Low loss describes familiar examples. The sealed note already surprised us.','That turns the test note into training data. Keep another test set separate.'],'Yes. Check data quality, permission to use it, missing cases and performance on fresh examples.')
 }else if(n===5){
 s.innerHTML='<p>Our tiny model memorises a table. A large language model (LLM) can share learned patterns across many contexts. Explore a typical transformer graph. Each step feeds the next.</p><div class=list id=parts></div><p class=panel id=explain>Tap a step to inspect it.</p>';
 let detail=['A tokenizer maps text to IDs. An embedding table turns each ID into a list of learned numbers. Position information helps distinguish word order.','Attention combines information from earlier tokens and the current token. A causal mask hides future answers. This is more flexible than our two-word lookup.','Feed-forward layers transform the numbers for each position. Residual connections and normalization help information flow through many repeated blocks.','A final layer gives each possible token a score. Softmax converts the scores to probabilities. Choose one token, append it and repeat to generate text.','During training, compare predictions with actual next tokens. Backpropagation computes how each weight affects loss. An optimizer uses those gradients to update weights. Ordinary inference skips this update.'];
 ['1 · IDs → embeddings','2 · Causal attention','3 · Feed-forward layers','4 · Next-token probabilities','5 · Training loop'].forEach((t,i)=>{let e=document.createElement('button');e.textContent=t;$('parts').append(e);e.onclick=()=>{logPair('Lesson',t,detail[i],'Explain it in your own words.');$('explain').textContent=detail[i];$('parts').after($('explain'));$('explain').scrollIntoView({block:'nearest'})}});
 question('Which step updates learned weights?',['Generating one more word','The optimizer during training'],1,['Generating extends the input. Read step 5 to see how weights change.',''],'Correct. A longer conversation can change the answer even when weights stay fixed.')
 }else if(n===6){
 s.innerHTML='<p>Imagine a device with 6 GB available for model work. A parameter is a learned number. Try different ways to store a billion of them.</p><label>Parameters<select id=size><option>1</option><option selected>3</option><option>7</option></select> billion</label><br><label>Bits per parameter<select id=bits><option>16</option><option>8</option><option>4</option></select></label><div id=budget class=panel></div><p>Weights alone use parameters × bits ÷ 8 bytes. Smaller precision can change quality. Actual inference needs extra space for the runtime and context cache. Training also needs activations, gradients and often optimizer state.</p>';
 function budget(){let v=+$('size').value*+$('bits').value/8;$('budget').textContent=v+' GB for weights alone. '+(v>=6?'No room for runtime overhead.':(6-v)+' GB left before overhead. Fit still needs testing.')}
 $('size').onchange=$('bits').onchange=()=>{budget();logPair('Test',$('budget').textContent,'This is a weight estimate.','Check what else uses memory.')};budget();
 question('Can a speed test prove an LLM fits?',['Yes, if it is fast','No, measure memory and speed on the actual workload'],1,['Speed and memory capacity are different constraints.',''],'Right. This is a hypothetical budget. Seed Lab times a tiny CPU model only.')
 }else{
 s.innerHTML='<p>Ira wants a field assistant that can answer questions about the weather. You have six notes, a tiny predictor and a fast laptop.</p><p>Before scaling, define the task, collect permitted data, reserve tests, budget compute and check mistakes. Compare with a simple baseline. Require human review for consequential decisions.</p>';
 question('Which claim can you defend?',['More memory guarantees superintelligence','The two-word model fits these examples and missed the sealed note','A model that sounds certain knows the truth'],1,['No hardware size or training recipe guarantees artificial superintelligence (ASI).','','The sealed note showed a confident mistake.'],'You have evidence for that narrow claim. Next, the three field trials teach binary classification. They predict on or off. They do not train an LLM or establish ASI.')
 }
}
