'use strict';
(function(){
const $=id=>document.getElementById(id), canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false}), TAU=2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,p)=>a+(b-a)*p;
const smooth=p=>{p=clamp(p);return p*p*(3-2*p)};
const rnd=(a,b)=>mix(a,b,Math.random()),pick=a=>a[Math.floor(Math.random()*a.length)];
const save=(k,v)=>{try{localStorage.setItem('kashgar1.'+k,''+v)}catch(e){}};
const read=k=>{try{return Number(localStorage.getItem('kashgar1.'+k))||0}catch(e){return 0}};
let best=read('score'),sound=!read('muted'),skin=clamp(read('skin')|0,0,2),mode='home',modal='',w,h,scale,field,floorY,skyY,dpr,step,raf=0,now=0,last=0;
const localizedSkins=()=>[[tr('绯霞'),0,0],[tr('碧海'),360,167],[tr('月华'),850,254]];
let skins=localizedSkins();
if(best<skins[skin][1])skin=0;
const art={},music=$('music'),images={};
function load(k){
 if(images[k])return;
 const im=images[k]=new Image();
 im.onload=()=>{art[k]=im;if(k==='atlas')tint();};
 im.src='art/'+k+'.webp';
}
function measure(){
 w=canvas.clientWidth;h=canvas.clientHeight;
 dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2400000/(w*h||1)));
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 field=Math.min(w,h*1.15,1100);step=field*.192;
 scale=Math.min(field/390,1.48);
 floorY=h*.739;skyY=Math.max(72,h*.138);
 load(w/h>.90?'wide':'dusk');
}
function surface(width,height){let c=document.createElement('canvas');c.width=width;c.height=height;return c}
const variants=[];
function tint(){
 variants[0]=art.atlas;
 for(let i=1;i<=2;i++){
  if(i!==skin && modal!=='skins')continue;
  if(variants[i])continue;
  const im=art.atlas, a=surface(im.width,im.height),c=a.getContext('2d');
  c.drawImage(im,0,0);
  let img=c.getImageData(0,0,a.width,a.height),pix=img.data;
  for(let n=0;n<pix.length;n+=4){
   if(!pix[n+3])continue;
   const r=pix[n],g=pix[n+1],b=pix[n+2];
   if(r>g*1.36 && r>b*.93){
    if(i===1){pix[n]=g*.77;pix[n+1]=.87*r;pix[n+2]=r}
    else {pix[n]=r*.74+g*.22;pix[n+1]=r*.43+g*.3;pix[n+2]=r*1.26}
   }
  }c.putImageData(img,0,0);variants[i]=a;
 }
 if(modal==='skins')previews();
}
measure();load('atlas');window.addEventListener('resize',measure);
const localizedStages=()=>[tr('晨光屋顶'),tr('花影小巷'),tr('暮色归途')];
let stages=localizedStages();
const frames=['dawn','lane'];
function preload(){['dawn','lane','reunion'].forEach(load)}
let ac;
function startAudio(rewind){
 if(rewind){try{music.currentTime=0}catch(e){}}
 if(!sound)return;
 try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}
 if(mode==='play'||mode==='win'){music.volume=.74;let p=music.play();if(p)p.catch(()=>{})}
}
function tone(freq,amp=.062,len=.29,delay=0,type='sine',to=0){
 if(!sound||!ac||ac.state!=='running')return;
 let t=ac.currentTime+delay,osc=ac.createOscillator(),gain=ac.createGain();
 osc.type=type;osc.frequency.value=freq;
 if(to)osc.frequency.exponentialRampToValueAtTime(to,t+len*.85);
 osc.connect(gain);gain.connect(ac.destination);
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(amp,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.start(t);osc.stop(t+len+.03);
}
function melody(notes){notes.forEach((n,i)=>tone(n,.073,.55,i*.1))}
function soundState(){
 $('audio').setAttribute('aria-label',sound?tr('关闭声音'):tr('打开声音'));$('audio').innerHTML='<svg><use href="#'+(sound?'sound':'mute')+'"/></svg>';
}
$('audio').onclick=()=>{sound=!sound;save('muted',+!sound);soundState();if(!sound)music.pause();else{startAudio();tone(656)}};
soundState();
const aims=[0,-1,1,-2,2], colors=['#fffad5','#ffde6c','#fca83a','#a8ebeb'];
let game=null,pressed=0,pointer=null,trail=[],motes=[],popups=[],messageTimer;
const sparks=Array.from({length:72},()=>[Math.random(),Math.random(),rnd(.38,1.6),rnd(.5,1.7),rnd(0,TAU)]);
function route(){
 // Time is in seconds until contact. Every row leaves the flower's lane clear.
 let items=[],lane=0,idx=0;
 for(let t=2.38;t<44.55;idx++){
  let stage=Math.floor(t/15),hold=[3,2,2][stage],previous=lane;
  if(idx&&idx%hold===0){
   if(idx===3)lane=-1;
   else{let choices=aims.filter(l=>l!==lane&&Math.abs(l-lane)<=(stage===0?1:2));lane=pick(choices)}
  }
  const slot=(type,pos)=>items.push({type,pos,time:t,lead:2.46-stage*.29,spin:rnd(0,TAU),done:false});
  slot('flower',lane);
  if(idx>=3){
   let free=aims.filter(l=>l!==lane && (lane===previous||l!==previous||idx===3));
   let danger=stage===2?2+(idx%4===1?1:0):stage===1||idx%4===0?2:1;
   if(idx===3 || (lane!==0 && idx%5===3 && free.includes(0))){slot('thorn',0);free=free.filter(l=>l!==0);danger--}
   if(idx===3)danger=0;
   while(danger--&&free.length){let n=pick(free);slot('thorn',n);free=free.filter(l=>l!==n)}
  }
  t+=[.895,.772,.67][stage];
 }
 return items;
}
function show(k,on){$(k).hidden=!on}
let arcade=null;
const hearts=$('lives').innerHTML;
function ui(){
 show('arcade',!!arcade && ['play','pause'].includes(mode));
 $('stage').classList.toggle('challenge',!!arcade);
 ['home','best','guide','language'].forEach(k=>show(k,mode==='home'));
 ['hud','status','hold'].forEach(k=>show(k,mode==='play'||mode==='pause'));
 if(arcade)show('hud',false);
 show('top',mode!=='win'&&mode!=='fail'&&mode!=='arrive');
 let expert=$('expert');
 if(expert)expert.remove();
 if(mode==='home'&&read('cleared')){expert=document.createElement('button');expert.id='expert';expert.className='link';expert.textContent=tr('极夜挑战');expert.onclick=()=>challenge(true);$('classic').after(expert)}
 $('record').textContent=best;$('owned').textContent=skins.filter(s=>best>=s[1]).length+' / 3';
}
function home(){
 arcade=null;$('lives').innerHTML=hearts;
 music.pause();mode='home';game=null;modal='';motes=[];trail=[];popups=[];pointer=null;pressed=0;
 ui();show('cover',false);show('notice',false);
}
function begin(){
 arcade=null;$('lives').innerHTML=hearts;
 mode='play';modal='';show('cover',false);show('notice',false);preload();startAudio(true);
 game={t:0,x:0,aim:0,v:0,stage:0,items:route(),hp:3,score:0,chain:0,streak:0,bestChain:0,flowers:0,fever:0,grace:0,hurt:0,finish:0,boosts:0};
 last=performance.now();pressed=0;pointer=null;trail=[];motes=[];popups=[];
 ui();display();cue(tr('左右滑动，接住金花'),2.55);melody([440,587,880])
}
function cue(s,d){$('cue').textContent=s;$('cue').style.opacity='1';game.cue=game.t+d}
function notice(s){
 clearTimeout(messageTimer);$('notice').textContent=s;show('notice',true);
 messageTimer=setTimeout(()=>show('notice',false),1450);
}
function display(){
 const g=game;
 $('score').textContent=g.score;
 Array.from($('lives').children).forEach((n,j)=>n.classList.toggle('lost',g.hp<=j));
 $('lives').setAttribute('aria-label',tr('剩余 {0} 颗心',g.hp));$('place').textContent=stages[g.stage];
 $('chain').classList.toggle('active',g.fever>0);
 $('chainTxt').textContent=g.fever>0?tr('金翼无敌 · 双倍'):tr('连采 {0} / 7',g.chain);
}
function meters(){
 let g=game;
 const sec=tr('{0} 秒',Math.ceil(45-g.t));if($('timer').textContent!==sec)$('timer').textContent=sec;
 $('distance').style.transform='scaleX('+clamp(g.t/45)+')';
 $('charge').style.transform='scaleX('+clamp(g.fever>0?g.fever/4.2:g.chain/7)+')';
 if(g.t>g.cue)$('cue').style.opacity='0';
}
function pop(x,y,s,good){
 popups.push({x,y,s,life:.76,good})
}
function burst(x,y,N,type){
 for(let i=0;i<N;i++){let a=rnd(0,TAU),d=rnd(32,176)*scale;
  motes.push({x,y,u:Math.cos(a)*d,v:Math.sin(a)*d-40,life:rnd(.34,.72),c:type===0?pick(colors):pick(['#ff89a0','#ff533f','#cc7af8']),r:rnd(1,4)*scale})}
}
function check(item){
 const g=game,x=w*.5+g.x*step,hit=Math.abs(g.x-item.pos)<(item.type==='flower'?.73:.555);
 item.consumed=hit||g.fever>0;
 if(item.type==='flower'){
  if(!hit&&g.fever<=0){g.chain=0;g.streak=0;display();return}
  let bonus=g.fever>0?2:1;
  g.flowers++;g.streak++;g.bestChain=Math.max(g.streak,g.bestChain);
  if(!g.fever)g.chain++;
  let pts=(10+2*Math.min(g.streak-1,5))*bonus;g.score+=pts;
  let hz=[587.33,659.26,698.46,880,932.33,1046.5,1174.66][(g.streak-1)%7];
  tone(hz);tone(hz*1.5,.021,.19,.045);
  pop(x,floorY-30*scale,'+'+pts,true);burst(x,floorY,17,0);
  if(g.chain===7){
   g.fever=4.2;g.boosts++;g.chain=0;burst(x,floorY,38,0);cue(tr('金翼觉醒 · 无敌吸蜜'),1.68);melody([587,698,880,1175])
  }
 }else if(hit){
  if(g.fever>0){burst(x,floorY,12,0)}
  else if(g.grace<=0){
   g.hp--;g.hurt=.35;g.grace=1.44;g.chain=0;g.streak=0;
   burst(x,floorY,22,1);tone(185,.10,.34,0,'triangle',56);pop(x,floorY-35*scale,'−1 ♥',false);
   if(g.hp===0){display();finish(false);return}
   cue(tr('避开紫色荆棘'),.90);
  }
 }
 display();
}
function update(dt){
 let g=game;if(!g)return;
 if(mode==='arrive'){g.finish+=dt;if(g.finish>=1.42)finish(true);return}
 if(mode!=='play')return;
 g.t+=dt;
 const next=Math.min(2,Math.floor(g.t/15));
 if(g.stage!==next){g.stage=next;display();cue(tr('{0} · 加速',stages[next]),1.32);melody([440,554,659])}
 g.grace=Math.max(g.grace-dt,0);g.hurt=Math.max(0,g.hurt-dt);
 if(g.fever>0){g.fever=Math.max(0,g.fever-dt);if(!g.fever)display()}
 if(pressed)g.aim=clamp(g.aim+dt*5.3*pressed,-2.18,2.18);
 let old=g.x;
 g.x+=clamp((g.aim-g.x)*(1-Math.exp(-16*dt)),-dt*9.3,dt*9.3);
 g.v=mix(g.v,(g.x-old)/(dt||1),1-Math.exp(-11*dt));
 for(let item of g.items){
  if(item.time>g.t)break;
  if(!item.done){item.done=true;check(item);if(mode!=='play')return}
 }
 meters();
 if(g.t>=45){mode='arrive';g.finish=0;ui();melody([523,659,784,1047]);burst(w*.5,floorY,43,0)}
}
function challenge(hard=false){
 mode='play';modal='';pressed=0;pointer=null;trail=[];motes=[];popups=[];last=performance.now();
 show('cover',false);show('notice',false);preload();startAudio(true);
 game={t:0,x:0};$('lives').innerHTML=hearts+hearts.slice(0,hearts.indexOf('</svg>')+6);
 arcade=window.silkRun({$,ctx,canvas,art,icons,wing,disc,grad,star,clamp,smooth,pick,rnd,mix,tone,melody,skin,
  screen:()=>({w,h,now}),end:challengeResult,practiced:read("flashOK"),markPracticed:()=>save("flashOK",1)},hard);
 ui();melody([440,554,880])
}
function challengeResult(st,won){
 mode=won?'win':'fail';pointer=null;pressed=0;music.pause();ui();
 let prev=best,record=read('dashScore'),combo=read('dashCombo');
 best=Math.max(best,st.score);save('score',best);save('dashScore',Math.max(st.score,record));save('dashCombo',Math.max(combo,st.max));
 if(won)save('cleared',1);
 const grade=won?(st.max>=60&&st.perfect>=4?'S+':st.max>=36||st.perfect>=6?'S':st.max>=20?'A':'B'):(st.max>=18?'B':'C');
 const prize=skins.filter(s=>s[1]>prev&&s[1]<=best).map(s=>s[0]);
 let tip=won?(st.hard?tr('极夜通关 · 再试无伤？'):tr('已解锁更快的极夜挑战')):[tr('贴着紫弹飞，也能续连击'),tr('红线亮起时走出标记区，或闪过光柱'),tr('弹幕快碰到光心时松手，能快速恢复瞬闪')][st.phase];
 let title=won?(st.hard?tr('驭风破夜'):tr('穿过夜幕')):tr('止步 · {0}',st.zone);
 let caption=prize.length?tr('解锁蝶翼 · {0}',prize.join(tr('、'))):st.max>combo?tr('刷新连击纪录！'):st.score>record?tr('挑战新纪录！'):tr('坚持了 {0} 秒',Math.floor(st.t));
 melody(won?[523,659,784,1047]:[392,330,261]);
 let result='<div class="resultScore"><b>'+grade+'</b>'+st.score+'<small>'+tr('分')+'</small></div><p class="achieve">'+caption+'</p><div class="stats">'+[[tr('最高连击'),st.max],[tr('擦弹'),st.graze],[tr('完美闪避'),st.perfect]].map(([t,v])=>'<div><strong>'+v+'</strong>'+t+'</div>').join('')+'</div><p class="meta">'+tr('历史最高 {0} 连击 · 挑战最佳 {1} 分',Math.max(combo,st.max),Math.max(st.score,record))+'</p><p class="meta">'+tip+'</p>';
 panel('result',title,result,won&&!st.hard?tr('挑战极夜'):tr('再战一局'),()=>challenge(st.hard||won),tr('回到首页'),home);
 if(won&&!st.hard){let retry=document.createElement('button');retry.className='link';retry.textContent=tr('再战普通');retry.onclick=()=>challenge(false);$('options').insertBefore(retry,$('options').lastChild)}
}
function pause(){
 if(mode!=='play')return;
 mode='pause';pressed=0;pointer=null;music.pause();
 if(arcade){
  arcade.release();const st=arcade.state;
  panel('pause',tr('暂停挑战'),'<p>'+st.zone+' · '+(st.hard?tr('极夜'):tr('普通'))+' · '+tr('已飞 {0} 秒',Math.floor(st.t))+'</p><p>'+tr('金花、擦弹和完美闪避都能续连击。')+'<br>'+tr('只有蝶身中央的光点会受伤。')+'</p><p class="meta">'+tr('拖动飞行，松手瞬闪。键盘用方向键和空格。')+'</p>',tr('继续挑战'),resume,tr('回到首页'),home);return
 }
 panel('pause',tr('暂停飞行'),'<p>'+stages[game.stage]+' · '+tr('还剩 {0} 秒',Math.ceil(45-game.t))+'</p><p>'+tr('已采到 {0} 朵花，得分 {1}',game.flowers,game.score)+'</p>',tr('继续飞行'),resume,tr('回到首页'),home);
}
function resume(){mode='play';modal='';show('cover',false);last=performance.now();startAudio()}
function panel(id,title,content,main,fn,extra,more){
 modal=id;$('dialogTitle').textContent=title;$('content').innerHTML=content;
 $('options').textContent='';
 function button(label,style,cb){let b=document.createElement('button');b.textContent=label;b.className=style;b.onclick=cb;$('options').appendChild(b)}
 button(main,'gold',fn);if(extra)button(extra,'link',more);
 show('cover',true);document.querySelector('.panel').scrollTop=0;
 $('options').firstChild.focus({preventScroll:true})
}
function closePanel(){if(mode==='pause')resume();else home()}
function finish(ok){
 const g=game,prev=best;best=Math.max(best,g.score);save('score',best);
 mode=ok?'win':'fail';ui();music.pause();if(!ok){melody([349,293,220])}else melody([587,740,880,1175]);
 const unlocked=skins.filter(s=>s[1]>prev&&s[1]<=best);
 let msg=unlocked.length?tr('解锁新蝶翼 · {0}',unlocked.map(s=>s[0]).join(tr('、'))):best>prev?tr('刷新最高分！'):tr('最高分 {0}',best);
 let intro=ok?'<img class="story" src="art/reunion.webp" alt="'+tr('母女在窗前重逢')+'">':'<p>'+tr('还差 {0} 秒到家。跟着金花飞，连采 7 朵就能穿过荆棘。',Math.ceil(45-g.t))+'</p>';
 panel('result',ok?tr('飞回家了'):tr('在花间歇一歇'),intro+'<p class="points">'+g.score+'</p><p class="achieve">'+msg+'</p><p class="meta">'+tr('花蜜 {0} · 最高连采 {1} · 金翼 {2} 次',g.flowers,g.bestChain,g.boosts)+'</p>',tr('再飞一次'),begin,tr('回到首页'),home);
}
function guide(){
 startAudio();tone(587);
 panel('help',tr('极限闪避'),'<p>'+tr('坚持 60 秒，闯过夜蛾王的弹幕。')+'</p><div class="line"><canvas id="sampleA"></canvas><span>'+tr('拖动蝴蝶自由飞行，采金花续连击。断连前尽快接下一朵。')+'</span></div><div class="line"><canvas id="sampleB"></canvas><span>'+tr('只有蝶身光心会受伤。让紫弹擦过翅膀，能加分并延长连击。')+'</span></div><div class="line"><canvas id="sampleC"></canvas><span>'+tr('松手可短暂无敌。即将中弹时闪过，连击加 3、冷却变短。每 3 次完美闪避回一颗心。')+'</span></div><p class="meta">'+tr('电脑用鼠标或方向键，空格瞬闪，P 暂停。')+'</p>',tr('开始挑战'),()=>challenge(false),tr('休闲采蜜'),help);
 ['flower','thorn','gold'].forEach((k,i)=>{
  const el=$('sample'+'ABC'[i]);el.width=el.height=108;const a=el.getContext('2d');
  if(i===1){
   a.translate(54,54);disc(a,0,0,31,'#420e57');disc(a,0,0,28,'#ffdaff');disc(a,0,0,24,grad(a,24,['#fff2fe','#d246fe','#760a82']));disc(a,-3,-6,7,'white')
  }else a.drawImage(icons[k],0,0,108,108)
 });
}
function help(){
 startAudio();tone(523);
 panel('help',tr('飞行指南'),'<p>'+tr('45 秒，穿过屋顶和小巷，飞回家。')+'</p><div class="line"><canvas id="sampleA"></canvas><span>'+tr('左右滑动或点按位置，接住金花。连续采集，得分更高。')+'</span></div><div class="line"><canvas id="sampleB"></canvas><span>'+tr('躲开紫色荆棘。撞到一次会失去一颗心，共有三颗心。')+'</span></div><div class="line"><canvas id="sampleC"></canvas><span>'+tr('连采 7 朵激活金翼，短暂无敌，自动吸入花蜜并双倍得分。')+'</span></div><p class="meta">'+tr('电脑可用鼠标或方向键，空格暂停。')+'</p>',tr('开始飞行'),begin);
 ['flower','thorn','gold'].forEach((k,i)=>{
  const el=$('sample'+'ABC'[i]);el.width=el.height=108;el.getContext('2d').drawImage(icons[k],0,0,108,108);
 })
}
function previews(){
 document.querySelectorAll('.rack canvas').forEach((el,i)=>{let c=el.getContext('2d');c.clearRect(0,0,el.width,el.height);wing(c,100,86,184,.04,-.13,i,0)})
}
function skinsList(){
 let s=skins.map((it,i)=>'<button class="'+(i===skin?'selected':'')+'"><canvas width="200" height="160"></canvas>'+it[0]+'<small>'+(i===skin?tr('使用中'):best>=it[1]?tr('点击换上'):tr('{0} 分解锁',it[1]))+'</small></button>').join('');
 panel('skins',tr('蝶翼图鉴'),'<div class="rack">'+s+'</div><p>'+tr('最高分 {0}',best)+'</p><p class="meta">'+tr('单局达到指定分数即可解锁新蝶翼。')+'</p>',tr('换好啦'),home);
 document.querySelectorAll('.rack button').forEach((b,i)=>b.onclick=()=>{
  if(best<skins[i][1]){notice(tr('还差 {0} 分解锁',skins[i][1]-best));return}
  skin=i;save('skin',i);startAudio();melody([554,880]);skinsList();
 });if(art.atlas)tint();previews()
}
$('dressUp').onclick=skinsList;$('start').onclick=()=>challenge(false);$('classic').onclick=begin;$('guide').onclick=guide;
$('blink').onclick=()=>{if(arcade&&mode==='play')arcade.flash()};$('hold').onclick=pause;$('close').onclick=closePanel;
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();music.pause()}});window.addEventListener('pagehide',pause);window.addEventListener('blur',pause);
function move(x,y,start=false,touch=false){if(mode!=='play')return;if(arcade){arcade.aim(x,y,start,touch);return}game.aim=clamp((x-w*.5)/step,-2.18,2.18)}
if(window.PointerEvent){
 canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||pointer!==null)return;pointer=e.pointerId;move(e.clientX,e.clientY,true,e.pointerType!=='mouse');try{canvas.setPointerCapture(pointer)}catch(ignore){}});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer||e.pointerType==='mouse')move(e.clientX,e.clientY,false,e.pointerType!=='mouse')});
 ['pointerup','pointercancel','lostpointercapture'].forEach(k=>canvas.addEventListener(k,e=>{if(e.pointerId===pointer){pointer=null;if(arcade&&mode==='play'){arcade.release();if(k==='pointerup')arcade.flash()}}}));
}else{
 ['touchstart','touchmove'].forEach(k=>canvas.addEventListener(k,e=>{e.preventDefault();move(e.touches[0].clientX,e.touches[0].clientY,k==='touchstart',true)},{passive:false}));
 canvas.addEventListener('touchend',()=>{if(arcade&&mode==='play'){arcade.release();arcade.flash()}});canvas.addEventListener('mousemove',e=>move(e.clientX,e.clientY));
}
window.addEventListener('keydown',e=>{
 if(e.target===$('language')&&e.code==='Space')return;
 if(e.key==='Escape'){if(modal)closePanel();else pause();return}
 if(arcade&&mode==='play'){
  if(e.code==='KeyP'){pause();return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)arcade.flash();return}
  if(arcade.key(e.code,true)){e.preventDefault();return}
 }
 if(e.code==='Space'&&!e.repeat&&(mode==='play'||mode==='pause'||!modal)){e.preventDefault();if(mode==='play')pause();else if(mode==='pause')resume();else if(mode==='home')challenge(false)}
 if(mode==='play'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='a'||e.key==='d')){
  e.preventDefault();pressed=e.key==='ArrowLeft'||e.key==='a'?-1:1;
  if(!e.repeat)game.aim=clamp(Math.round(game.x)+pressed,-2,2)
 }
});
window.addEventListener('keyup',e=>{if(arcade)arcade.key(e.code,false);if(['a','d','ArrowLeft','ArrowRight'].includes(e.key))pressed=0});
function disc(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function grad(c,r,colors){
 const g=c.createRadialGradient(0,0,0,0,0,r);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function star(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.moveTo(x,y-r*1.43);
 for(let i=1;i<8;i++){let a=i*TAU/8,k=i%2?.24:1;c.lineTo(x+r*Math.sin(a)*k,y-r*Math.cos(a)*k*1.43)}
 c.closePath();c.fill();
}
function makeIcon(kind){
 const s=surface(176,176),c=s.getContext('2d');c.translate(88,88);
 let bad=kind==='thorn';
 disc(c,0,0,88,grad(c,88,bad?['#2b005b','#501774cf','#5a115200']:['#ffefa6','#ff9807ba','#ffab0800']));
 if(bad){
  c.lineJoin='round';c.strokeStyle='#f0baff';c.lineWidth=4;c.fillStyle=grad(c,68,['#8d2cb2','#350c62','#14032c']);
  c.beginPath();
  for(let i=0;i<18;i++){let a=i*TAU/18,r=i%2?39:71;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
  c.closePath();c.stroke();c.fill();
  disc(c,0,0,35,grad(c,36,['#92239a','#270743']));c.shadowBlur=10;c.shadowColor='#ff0055';
  for(let i of [-1,1]){c.save();c.rotate(-.43*i);c.beginPath();c.ellipse(i*16,5,11,5,0,0,TAU);c.fillStyle='#ff77ab';c.fill();c.restore()}
 }else if(kind==='gold'){
  for(let i of [-1,1]){c.save();c.scale(i,1);
   c.fillStyle='#ffcf46';c.strokeStyle='#fffacc';c.lineWidth=4;c.beginPath();
   c.moveTo(2,39);c.lineTo(10,-22);c.lineTo(72,-58);c.quadraticCurveTo(75,-19,41,-7);c.lineTo(60,-8);c.quadraticCurveTo(51,13,24,17);c.lineTo(38,16);c.quadraticCurveTo(28,39,2,39);c.fill();c.stroke();c.restore()}
  star(c,0,0,21,'white')
 }else{
  disc(c,0,0,53,'#a8490d');c.lineWidth=3.7;c.strokeStyle='#fff7bd';
  for(let k=0;k<8;k++){
   c.rotate(TAU/8);c.beginPath();c.ellipse(0,-32,17,27,0,0,TAU);
   c.fillStyle=grad(c,57,['#b93e0a','#ffa70a','#ffe74c']);c.fill();c.stroke();
  }
  disc(c,0,0,28,'#fff9c1');disc(c,0,0,24,grad(c,24,['#ffd158','#f2670f','#ce4600']));star(c,0,0,16,'#fffdca')
 }
 return s;
}
const icons={flower:makeIcon('flower'),thorn:makeIcon('thorn'),gold:makeIcon('gold')};
function wing(c,x,y,size,fold,tilt,index,lean){
 const atlas=variants[index]||art.atlas;c.save();c.translate(x,y);c.rotate(tilt);c.scale(1-.10*Math.abs(lean),1);
 if(atlas){
  let f=Math.round(19*clamp(fold)),width=size*1.56;
  c.drawImage(atlas,(f%5)*380,Math.floor(f/5)*312,380,312,-width/2,-width*156/380,width,width*312/380)
 }else{
  for(let side of [-1,1]){c.save();c.scale(side*(1-fold*.58),1);c.strokeStyle='#fff0b9';c.lineWidth=2;
   c.beginPath();c.ellipse(size*.226,-size*.086,size*.27,size*.121,-.55,0,TAU);c.fillStyle='#e45227';c.fill();c.stroke();
   disc(c,.159*size,size*.122,size*.13,'#ffb946');disc(c,.32*size,-.135*size,size*.054,'#0d4375');c.restore()}
  disc(c,0,0,size*.05,'#37212b')
 }
 c.restore()
}
function drawPhoto(im,zoom,px,py,opacity){
 if(!im||!opacity)return;
 let k=Math.max(w/im.width,h/im.height)*zoom,W=im.width*k,H=im.height*k;
 ctx.globalAlpha=opacity;ctx.drawImage(im,(w-W)*px,(h-H)*py,W,H);ctx.globalAlpha=1;
}
function sky(){
 const g=game,home=mode==='home',plate=w/h>.90?art.wide:art.dusk;
 ctx.fillStyle='#172944';ctx.fillRect(0,0,w,h);
 if(home){
  drawPhoto(plate,1.019+.009*Math.sin(now*.35),.5+.04*Math.cos(now*.45),.48,1);
 }else{
  const n=g.t,pan=.5+.045*g.x+.055*Math.sin(n*.45);
  const f=smooth((n-14.2)/1.65),b=smooth((n-29.18)/1.65);
  if(f<1)drawPhoto(art.dawn||plate,1+.21*clamp(n/16),pan,.31,1);
  if(b<1)drawPhoto(art.lane||plate,1+.53*clamp((n-14.2)/16),pan,.515,f);
  drawPhoto(plate,1+.33*clamp((n-29)/16),pan,.53,b);
 }
 let shade=ctx.createLinearGradient(0,0,0,h);
 (home?[[0,'#020e2030'],[.30,'#00051300'],[.52,'#03091700'],[.74,'#09071e5e'],[1,'#09081ac0']]:
 [[0,'#000b20ec'],[.23,'#0216327e'],[.50,'#05123362'],[1,'#081433e3']]).forEach(v=>shade.addColorStop(v[0],v[1]));
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 if(!home&&w>field*1.15){
  let sides=ctx.createLinearGradient(0,0,w,0);
  sides.addColorStop(0,'#020e20a4');sides.addColorStop(.5,'#020e2000');sides.addColorStop(1,'#020e20a4');ctx.fillStyle=sides;ctx.fillRect(0,0,w,h);
 }
 for(let [x,y,r,s,i] of sparks){
  let X=w*x+14*Math.sin(now*.51+i),Y=h*((1+y-now*s*.012%1)%1),q=(1+Math.sin(now*1.72*s+i))*.5;
  ctx.globalAlpha=q*(home?.84:.49);
  if(r>1.36)star(ctx,X,Y,r*scale*1.95,'#fffad8');else disc(ctx,X,Y,r*scale,'#ffdc89')
 }
 ctx.globalAlpha=1;
}
function hero(){
 let flat=h<520&&w>h;
 let X=w*.5+Math.sin(now*1.23)*Math.min(w*.039,29);
 let Y=h*(flat?.44:.487)+h*.021*Math.sin(now*1.83);
 let size=Math.min(w*.545,h*(flat?.262:.293),317);
 ctx.save();ctx.translate(X,Y);
 disc(ctx,0,0,size*.76,grad(ctx,size*.76,['#fff4aa91','#ffbf4233','#fc723a00']));
 ctx.rotate(-.18);
 for(let k=0;k<2;k++){
  ctx.beginPath();
  for(let j=0;j<116;j++){
   const p=j/115,phase=5.8*p+.5*Math.cos(now*1.04)+k*.27;
   const x=Math.sin(phase)*size*.70*p;
   const y=(-.01+.064*p+.67*p*p+.047*Math.cos(phase))*size;
   ctx.lineTo(x,y);
  }
  ctx.strokeStyle=k?'#ffefb452':'#ffe198bf';ctx.lineWidth=k?.95:1.4;ctx.shadowColor='#ff932f';ctx.shadowBlur=7;ctx.stroke()
 }
 for(let [x,y,r,s,i] of sparks){
  let p=(x+now*.28)%1,phase=5.8*p+.5*Math.cos(now*1.04)+y*.47;
  let sx=Math.sin(phase)*size*.70*p,sy=(-.01+.066*p+.67*p*p+.047*Math.cos(phase))*size+size*.075*Math.sin(i+now*2);
  ctx.globalAlpha=(1-p**3)*(.55+.45*Math.sin(i+now*4));star(ctx,sx,sy,r*2*scale,'#fffbc7')
 }
 ctx.restore();ctx.save();
 ctx.shadowColor='#ffdb77cf';ctx.shadowBlur=14;
 let fold=(.5-.5*Math.cos(now*4.53+.28*Math.sin(now*3.1)))**1.36;
 wing(ctx,X,Y,size,.025+fold*.69,-.125+.18*Math.sin(now*1.23+.8),skin,0);
 ctx.restore()
}
function flight(){
 const g=game;
 const travel=g.finish? smooth(g.finish/1.42):0;
 const x=w*.5+g.x*step*(1-travel),y=floorY+3*Math.sin(now*5)-h*.42*travel;
 const width=scale*68*(1-.81*travel),power=g.fever>0;
 // Lines converge above the playfield. Collision positions exactly match the lane geometry.
 const halo=ctx.createLinearGradient(0,skyY,0,h*.91);
 halo.addColorStop(0,'#fff9c900');halo.addColorStop(.77,'#ffe9aa3b');halo.addColorStop(1,'#ffe9aa00');
 ctx.lineWidth=1.15;ctx.strokeStyle=halo;
 for(let lane=-2.5;lane<=2.5;lane++){
  ctx.beginPath();ctx.moveTo(w*.5+lane*step*.49,skyY);ctx.lineTo(w*.5+lane*step*1.16,h*.936);ctx.stroke()
 }
 for(let i=0;i<30;i++){
  let p=(sparks[i][0]+now*(power?.88:.44))%1;
  let xx=w*.5+(sparks[i][1]-.5)*field*(.48+p*.89),yy=skyY+p*(h-skyY);
  ctx.strokeStyle=power?'#ffdd806e':'#ffefcb36';ctx.lineWidth=1.5*p;ctx.beginPath();ctx.moveTo(xx,yy);
  ctx.lineTo(xx+(xx-w*.5)*.036*p,yy+mix(8,power?68:26,p*p));ctx.stroke()
 }
 ctx.save();ctx.translate(x,y);ctx.scale(1,.16);
 disc(ctx,0,0,scale*60,grad(ctx,scale*60,[power?'#ffe87c':'#ecfffebd','#f8fce900']));ctx.restore();
 for(let i=g.items.length-1;i>=0;i--){
  let it=g.items[i],diff=it.time-g.t;
  if(diff>it.lead||diff<-.51)continue;
  let p=1-diff/it.lead,q=.65*p+.35*p*p;
  const isFlower=it.type==='flower';
  if(it.consumed)continue;
  let xx=w*.5+it.pos*step*(.49+.51*q),yy=skyY+(floorY-skyY)*q;
  if(power&&isFlower){let r=smooth((p-.68)/.32);xx=mix(xx,x,r)}
  let sz=(isFlower?68:76)*scale*(.51+.49*q);
  ctx.globalAlpha=smooth(p*9)*smooth((diff+.51)/.40);
  ctx.save();ctx.translate(xx,yy);ctx.rotate(it.spin+(isFlower?.58:-1.2)*now);
  ctx.drawImage(icons[it.type],-sz*.5,-sz*.5,sz,sz);
  ctx.restore();ctx.globalAlpha=1
 }
 for(let z of trail){
  ctx.globalAlpha=clamp(z.life/.5);disc(ctx,z.x,z.y,z.r*z.life*2,power?'#ffe685':'#fff6ba')
 }
 ctx.globalAlpha=1;
 if(power||g.grace){
  ctx.save();ctx.translate(x,y);let r=width*.76;
  disc(ctx,0,0,r,grad(ctx,r,power?['#ffed69d9','#f9b41751','#fffbc482']:['#66d3ff20','#7cf1ff4f']));
  ctx.strokeStyle=power?'#ffeba3':'#aefaff';ctx.lineWidth=1.85;
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  for(let j=0;j<6;j++){let a=now*4+j*TAU/6;star(ctx,r*Math.cos(a),r*Math.sin(a),4,'#fff7b2')}
  ctx.restore()
 }
 ctx.save();
 ctx.shadowColor=power?'#ffb809':'#030719';ctx.shadowBlur=power?17:5;
 if(g.grace&&Math.sin(now*35)<0)ctx.globalAlpha=.53;
 let f=.5+.5*Math.sin(now*(power?20:13.67));
 wing(ctx,x,y,width,.02+f*.71,.058*g.v,skin,clamp(g.v/7,-1,1));
 ctx.restore();
 if(mode==='play'||mode==='arrive'){
  const n=power?6:2;
  for(let i=0;i<n;i++)trail.push({x:x+rnd(-.25,.25)*width,y:y+width*.21,life:rnd(.25,.5),r:rnd(1,power?3.6:2.4)*scale});
 }
 if(g.hurt){ctx.fillStyle='rgba(210,22,53,'+g.hurt*.7+')';ctx.fillRect(0,0,w,h)}
 if(travel){ctx.fillStyle='rgba(255,233,185,'+travel*.66+')';ctx.fillRect(0,0,w,h)}
}
function effects(dt){
 trail=trail.filter(m=>{m.y+=230*scale*dt;m.life-=dt;return m.life>0});
 motes=motes.filter(m=>{
  m.x+=m.u*dt;m.y+=m.v*dt;m.v+=130*dt;m.life-=dt;
  ctx.globalAlpha=clamp(m.life*3);star(ctx,m.x,m.y,m.r,m.c);return m.life>0
 });
 ctx.font='bold '+Math.floor(23*scale)+'px Georgia,serif';ctx.lineWidth=4;ctx.textAlign='center';ctx.strokeStyle='#171332d0';
 popups=popups.filter(p=>{
  p.y-=Math.min(76*scale,h*.10)*dt;p.life-=dt;ctx.globalAlpha=clamp(p.life*4);ctx.fillStyle=p.good?'#fff598':'#ff8e9e';
  ctx.strokeText(p.s,p.x,p.y);ctx.fillText(p.s,p.x,p.y);return p.life>0
 });ctx.globalAlpha=1;
}
function loop(ts){
 raf=requestAnimationFrame(loop);
 let dt=last?clamp((ts-last)/1000,0,.075):0;last=ts;
 if(document.hidden)return;
 if(arcade){
  if(mode!=='play')return;
  now+=dt;arcade.update(dt);
  game.t=arcade.state.t*.75;game.x=(arcade.state.x-200)/90;
  sky();arcade.draw();return;
 }
 if(mode==='pause'||mode==='fail'||mode==='win'){
  if(raf%15===0){sky();flight()}return
 }
 now+=dt;
 update(dt);sky();if(mode==='home')hero();else flight();effects(dt);
}
$('language').onclick=()=>{
 if(mode!=='home'||modal)return;
 gameLang.toggle();
 skins=localizedSkins();stages=localizedStages();
 soundState();ui();
};
ui();requestAnimationFrame(loop);
})();
