// The encounter uses a 400 x 620 arena; collision timing is independent of display refresh.
window.silkRun=function(env,hard){
'use strict';
const {$,ctx:c,canvas,icons,wing,disc,grad,star,clamp,smooth,mix,pick,rnd,tone,melody,skin,screen,end}=env;
const TAU=Math.PI*2, zones=[tr('屋顶追光'),tr('窄巷穿梭'),tr('夜蛾王')], ramp=hard?1.18:1;
const g={hard,t:0,phase:0,zone:zones[0],x:200,y:492,vx:0,vy:0,hp:4,score:0,chain:0,max:0,graze:0,perfect:0,
 comboTime:0,cd:0,guard:0,precision:0,hot:0,slow:0,shock:0,hurt:0,ring:0,ringX:0,ringY:0,done:false};
let aimX=200,aimY=492,drag=null,keys={},objects=[],lasers=[],particles=[],labels=[],tail=[],tipEnd=0,tip='',touchSeen=false;
let taught=hard||!!env.practiced,teaching=0,book=[],serial=0,variant=pick([-1,1]),prevX=200,prevY=492,dtPart=0;
let W,H,w,h,ox,oy,sx,sy,s,boardEnd;
const X=x=>ox+x*sx,Y=y=>oy+y*sy,space=()=>g.phase===2?158:43;
function coords(){
 ({w,h}=screen());
 const pad=$('dashbar').getBoundingClientRect().top;
 const top=$('top').getBoundingClientRect().bottom;
 oy=Math.round(top+7);H=Math.max(132,pad-oy-5);W=Math.min(w,H*1.09,670);
 ox=(w-W)/2;sx=W/400;sy=H/620;s=Math.min(sx,sy*1.24);boardEnd=oy+H
}
coords();
function aim(x,y,first,touch){
 if(touch){
  touchSeen=true;
  if(first||!drag){drag={x,y};aimX=g.x;aimY=g.y;return}
  aimX+=(x-drag.x)*1.28/sx;aimY+=(y-drag.y)*1.28/sy;
  drag={x,y};
 }else {aimX=(x-ox)/sx;aimY=(y-oy)/sy}
 aimX=clamp(aimX,15,385);aimY=clamp(aimY,space(),584)
}
function key(code,on){
 const k={KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d',ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r'}[code];
 if(!k)return false;keys[k]=on;return true
}
function release(){drag=null;keys={}}
function signal(txt,l){
 tip=txt;tipEnd=g.t+l;
}
signal(tr('拖动采花　让紫弹擦过翅膀'),2.65);
const push=(at,fn)=>book.push({at,fn});
function pellet(x,y,vx,vy,kind=0,r=8){
 objects.push({x,y,vx,vy,r,kind,spin:rnd(0,TAU),grazed:false,dead:false,t:0})
}
function flower(x,y,vy){pellet(x,y,0,vy,1,15)}
function wave(x,y,n,center,spread,speed,r=8){
 for(let i=0;i<n;i++){
  let a=center+spread*(i/(n-1)-.5);
  pellet(x,y,Math.sin(a)*speed,Math.cos(a)*speed,0,r)
 }
}
function volley(x,y,v,spread=.54,n=3){
 const a=Math.atan2(g.x-x,g.y-y);
 wave(x,y,n,a,spread,v)
}
function column(x,width=39,time=.93){
 lasers.push({x:clamp(x,15,385),width,wait:time,duration:.29,cleared:false,grazed:false});
 tone(275,.027,.18,0,'triangle',470)
}
function wall(gap,speed,n=10,r=10){
 const dx=400/n;
 for(let i=0;i<n;i++){
  let x=dx*(i+.5);if(Math.abs(x-gap)<39)continue;
  pellet(x,-15,0,speed,0,r)
 }
 flower(gap,-15,speed)
}
function bossX(time){return 200+Math.sin((time-40)*1.04)*110*variant}
function bossY(time){return 72+Math.sin(time*2.52)*15}
// Four short patterns per stage. Timings are rehearsable; mirrored variants change the route.
function chart(){
 const mir=x=>variant===1?x:400-x;
 const weave=(t,x,v)=>push(t,()=>flower(mir(x),-8,v));
 [235,120,5].forEach((y,i)=>flower(mir(200-i*36),y,182));
 pellet(mir(225),198,0,181,0,9);
 for(let i=0;i<3;i++)pellet(mir(325-i*58),136-i*65,0,180,0,9);
 for(let i=0;i<20;i++){
  let x=200-118*Math.cos(i*.86);
  weave(.62+i*.83,x,185*ramp);
 }
 push(2.35,()=>wall(mir(176),192*ramp,8));
 push(2.92,()=>signal(tr('快碰到光心时松手 · 完美闪避'),2.27));
 for(let i=0;i<5;i++)push(3.78+i*1.13,()=>volley(mir(i%2?285:109),-6,178*ramp,.58,3));
 for(let i=0;i<4;i++)push(9.4+i*1.88,()=>wall(mir([305,180,77,205][i]),207*ramp,9,10));
 for(let i=0;i<5;i++)push(10.15+i*1.52,()=>volley(mir(i%2?35:365),20,180*ramp,.68,3));
 push(16.71,()=>signal(tr('红线蓄力　避开或瞬闪穿过光柱'),2.44));
 for(let i=0;i<25;i++)weave(17.3+i*.795,200+124*Math.sin(.8*i+.8),213*ramp);
 for(let i=0;i<9;i++)push(19+i*2.23,()=>{
  let gap=g.x>200?1:-1;
  column(g.x,hard?56:44,hard?.82:1.04);
  if(i%3!==0)column(g.x-gap*134,42,.99);
 });
 for(let i=0;i<8;i++)push(18.3+i*2.31,()=>{
  let from=mir(i%2?65:335);
  for(let j=0;j<(hard?8:6);j++)pellet(from,-8,mir(65)===from?variant*77:-variant*77,171+j*19,0,8);
  if(i%2===0)volley(200,5,218,.88,4)
 });
 for(let i=0;i<5;i++)push(19.63+i*3.62,()=>wall(mir([115,285,200,105,320][i]),224*ramp,9,9));
 push(38.46,()=>signal(tr('夜蛾王来袭　坚持到天亮'),1.85));
 for(let i=0;i<26;i++)push(40.14+i*.715,()=>{
  let x=bossX(g.t),y=bossY(g.t);
  if(i%2===0)wave(x,y,hard?11:9,.195*Math.sin(g.t*3),2.45,171*ramp+(i>13?30:0),8);
  else volley(x,y,224*ramp,.44,i>11?3:2);
  if(i%3===1)flower(clamp(g.x+Math.sin(g.t*1.5)*96,42,358),y,192*ramp)
 });
 for(let i=0;i<18;i++)weave(38.69+i*1.04,200+Math.sin(i*.82)*115,197*ramp);
 for(let i=0;i<5;i++)push(44.1+i*3.32,()=>{
  const x=g.x;
  column(x,hard?61:46,hard?.82:1.08);
  if(i>1)column(x>200?87:313,50,1.1)
 });
 push(49.19,()=>signal(tr('夜蛾王 · 狂舞'),1.28));
 for(let i=0;i<6;i++)push(50.1+i*1.35,()=>{
  const x=bossX(g.t),y=bossY(g.t);
  for(let j=0;j<8;j++){let a=i*.52+TAU*j/8;pellet(x,y,Math.sin(a)*128,Math.cos(a)*128+48,0,6)}
 });
 if(hard)for(let i=0;i<19;i++)push(3.2+i*2.88,()=>volley(g.x,-7,252,.42,3));
 book.sort((a,b)=>a.at-b.at)
}
chart();
function spark(x,y,count,cols,d=125){
 for(let i=0;i<count&&particles.length<230;i++){
  let a=rnd(0,TAU),v=rnd(22,d),life=rnd(.25,.58);
  particles.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a),life,ttl:life,col:pick(cols),r:rnd(1,3.55)})
 }
}
function word(x,y,txt,col,large=false){
 labels.push({x,y,txt,col,large,life:large?1.02:.61})
}
const yellow=['#ffce55','#fff3a7','#fff9db'],blue=['#75ffe8','#bcfdff','#fcffff'];
function multiplier(){return Math.min(5,1+Math.floor(g.chain/8))}
function reward(type,x,y){
 let p=type==='perfect',graze=type==='edge';
 g.chain+=p?3:1;
 g.max=Math.max(g.max,g.chain);g.comboTime=2.64;
 let amount=(p?60:graze?16:10)*multiplier();
 g.score+=amount;
 if(p){
  g.perfect++;g.cd=.42;g.guard=.68;g.hot=.71;g.precision=0;g.slow=.23;g.shock=.135;
  g.ring=.51;g.ringX=g.x;g.ringY=g.y;
  for(let b of objects)if(!b.kind&&Math.hypot(g.x-b.x,g.y-b.y)<99)b.dead=true;
  if(g.perfect%3===0&&g.hp<4){
   g.hp++;signal(tr('三次完美闪避　恢复一颗心'),1.24)
  }else if(g.perfect===1){signal(tr('完美闪避　连击 +3'),1.21);env.markPracticed()}
  word(g.x,g.y-46,tr('完美闪避  +{0}',amount),'#9fffee',true);
  spark(g.x,g.y,42,blue,253);melody([698,1047,1397])
 }else if(graze){
  g.graze++;g.cd=Math.max(0,g.cd-.11);
  spark(x,y,8,blue);word(g.x,g.y-31,tr('擦弹 +{0}',amount),'#91fff5');tone(987,.044,.17,0,'sine',1380)
 }else{
  spark(x,y,13,yellow);word(x,y-25,'+'+amount,'#fff092');
  tone([523,659,784,880,1047,1175][g.chain%6],.067,.34)
 }
 if(g.chain>=8&&g.chain%8===0&&g.chain<33){signal(tr('连击加成　× {0}',multiplier()),.8);melody([784,988])}
}
function flash(){
 if(g.cd>0||g.done)return;
 teaching=0;
 g.guard=.42;g.precision=.205;g.cd=1.53;g.ring=.34;g.ringX=g.x;g.ringY=g.y;
 spark(g.x,g.y,16,blue);tone(540,.065,.24,0,'sine',1140)
}
function contact(x,y){
 if(g.precision>0){reward('perfect',x,y);return}
 if(g.guard>0)return;
 g.hp--;g.guard=1.68;g.hurt=.32;g.shock=.18;g.chain=0;g.comboTime=0;
 spark(g.x,g.y,27,['#ff6797','#ffbb78']);word(g.x,g.y-28,'−1 ♥','#ff9b9c',true);
 tone(220,.12,.36,0,'triangle',58);
 if(!g.hp)g.done=true
}
function frame(dt){
 g.t+=dt;
 const stage=Math.min(2,Math.floor(g.t/20));
 if(g.phase!==stage){
  g.phase=stage;g.zone=zones[stage];melody([392,523,659]);
  aimY=Math.max(aimY,space());g.y=Math.max(space(),g.y)
 }
 for(const k of ['cd','guard','precision','hot','shock','hurt','ring','comboTime'])g[k]=Math.max(0,g[k]-dt);
 if(!g.comboTime)g.chain=0;
 const ax=(keys.r?1:0)-(keys.l?1:0),ay=(keys.d?1:0)-(keys.u?1:0);
 if(ax)aimX=clamp(aimX+ax*dt*337,15,385);
 if(ay)aimY=clamp(aimY+ay*dt*360,space(),584);
 prevX=g.x;prevY=g.y;
 let ease=Math.min(1-Math.exp(-27*dt),dt*1170/(Math.hypot(g.x-aimX,g.y-aimY)||1));
 g.x+=(aimX-g.x)*ease;g.y+=(aimY-g.y)*ease;
 g.vx=mix(g.vx,(g.x-prevX)/dt,dt*13);g.vy=mix(g.vy,(g.y-prevY)/dt,dt*13);
 while(serial<book.length&&book[serial].at<=g.t)book[serial++].fn();
 for(let b of objects){
  if(b.dead)continue;
  b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
  const d=Math.hypot(g.x-b.x,g.y-b.y);
  if(b.kind){
   if(d<29){b.dead=true;reward('gold',b.x,b.y)}
  }else{
   const edge=b.r+5;
   if(!taught&&!g.guard&&!g.cd&&d>edge&&d<edge+43
      &&Math.hypot(g.x-(b.x+b.vx*.154),g.y-(b.y+b.vy*.154))<edge){
    teaching=.77;taught=true;
    signal(touchSeen||navigator.maxTouchPoints?tr('此刻松手或轻点 · 瞬闪！'):tr('此刻按空格 · 瞬闪！'),.34);
    tone(784,.075,.38)
   }
   if(d<edge){b.dead=true;contact(b.x,b.y)}
   else if(d<edge+19&&!b.grazed){
    // Award once on the way OUT of a close pass, never on a direct hit.
    if(b.near&&d>b.near+.001&&g.guard<=0){b.grazed=true;reward('edge',b.x,b.y)}
    b.near=d
   }else b.near=0;
  }
  if(b.y>651||b.x<-40||b.x>440||b.y< -50)b.dead=true;
  if(g.done)break
 }
 objects=objects.filter(b=>!b.dead);
 for(let l of lasers){
  const prev=l.wait;l.wait-=dt;
  if(prev>0&&l.wait<=0){tone(320,.068,.26,0,'triangle',64)}
  if(l.wait<=0&&!l.cleared&&!g.done){
   const d=Math.abs(g.x-l.x)-l.width/2;
   if(d<4){l.cleared=true;contact(l.x,g.y)}
   else if(!l.grazed&&d<23&&g.guard<=0){l.grazed=true;reward('edge',l.x,g.y)}
  }
 }
 lasers=lasers.filter(l=>l.wait> -l.duration);
 for(let m of particles){m.life-=dt;m.x+=dt*m.vx;m.y+=dt*(m.vy+18)}
 particles=particles.filter(m=>m.life>0);
 for(let p of labels){p.life-=dt;p.y-=dt*48}
 labels=labels.filter(p=>p.life>0);
 dtPart+=dt;
 if(dtPart>.017){tail.push({x:g.x,y:g.y,t:g.t});dtPart-=.017}
 tail=tail.filter(p=>g.t-p.t<.24);
 if(g.t>=60){g.done=true;g.t=60;g.score+=g.hp*80+(hard?500:200)}
}
function hud(){
 const put=(name,text)=>{let el=$(name);if(el.textContent!==String(text))el.textContent=text};
 put('score',g.score);put('zone',hard?tr('极夜{0}',g.zone):g.zone);put('remain',tr('{0}s',Math.ceil(60-g.t)));
 $('runway').style.transform='scaleX('+g.t/60+')';
 const hearts=$('lives');if(hearts.dataset.life!==String(g.hp)){
  hearts.dataset.life=String(g.hp);hearts.setAttribute('aria-label',tr('剩余 {0} 颗心',g.hp));
  Array.from(hearts.children).forEach((n,j)=>n.classList.toggle('lost',g.hp<=j))
 }
 put('links',g.chain);put('mult','×'+multiplier());$('combo').classList.toggle('hot',g.chain>=8);
 $('flow').style.transform='scaleX('+clamp(g.comboTime/2.64)+')';
 $('blink').classList.toggle('waiting',g.cd>0);
 put('blinkText',g.cd>0?tr('冷却 {0}s',(Math.ceil(g.cd*10)/10).toFixed(1)):(touchSeen||navigator.maxTouchPoints)?tr('松手瞬闪'):tr('空格瞬闪'));
 put('threat',tip);$('threat').style.opacity=g.t<tipEnd?'1':'0';
}
function update(dt){
 if(g.done)return;
 coords();g.slow=Math.max(0,g.slow-dt);
 teaching=Math.max(0,teaching-dt);
 let left=dt*(teaching>0?.155:g.slow>0?.39:1);
 while(left>1e-7&&!g.done){let d=Math.min(1/120,left);frame(d);left-=d}
 hud();
 if(g.done)end(g,g.hp>0)
}
function moth(x,y,t,anger){
 c.save();c.translate(X(x),Y(y));c.scale(s,s);
 const main=anger?'#ed3439':'#a643d8',pale=anger?'#ffdd77':'#f1b4ff';
 function shape(d,fill,line,l=1){
  let p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=l;c.stroke(p)}
 }
 c.lineJoin='round';
 disc(c,0,0,94,grad(c,94,[main+'ac',main+'56',main+'00']));
 for(let k of [-1,1]){
  c.save();c.scale(k,1);
  const a=t*(anger?11.8:6.7);
  c.save();c.rotate(.1*Math.cos(a));c.scale(.9+.10*Math.sin(a),1);
  shape('M6 -3 Q59 -4 61 19 Q39 15 40 54 L27 43 Q3 45 6 -3','#2b114c',pale,2);
  shape('M9 3 Q40 0 50 16 L36 14 32 40Z',main,'#ffae7a');
  shape('M5 -4 Q26 -39 87 -53 Q84 -22 73 -12 L80 -10 Q59 4 49 4 L56 10 Q26 17 5 2Z','#1a123a',pale,2);
  shape('M8 -3 Q28 -34 80 -46 Q59 0 10 2Z',main,'#ffbf76');
  shape('M17 -7 Q37 -29 73 -38 Q55 -14 17 -7','#17142c','#ffc58a');
  shape('M6 -5 Q52 -3 67 -12 Q42 10 6 1',pale);
  disc(c,47,-22,9,'#eeac78');disc(c,47,-22,6.9,'#291440');star(c,47,-22,4.1,'#f5c4ff');
  for(let j=0;j<4;j++)disc(c,23+j*6,7-.042*j*j*8,1.7,'#ffdeaa');
  disc(c,30,23,5,'#fff59f');disc(c,30,23,3,'#250c2f');
  c.restore();
  shape('M0 -5 Q17 -43 36 -37 Q44 -30 33 -28',null,'#fcc479',2);
  c.restore()
 }
 shape('M0 34 Q-17 22 -17 -3 L-24 -24 -11 -17 0 -36 11 -17 24 -24 17 -3 Q17 22 0 34','#151133','#ffcd78',2);
 shape('M-15 -10 L-21 -20 -9 -14 0 -28 9 -14 21 -20 15 -10 0 -3Z',main,'#ffb979');
 for(let k of [-1,1]){
  c.save();c.scale(k,1);
  shape('M3 4 Q16 -6 14 -1 Q12 10 3 4','#ff446b','#ff9780');
  disc(c,9,3,1.7,'white');c.restore()
 }
 star(c,0,17,5.8,'#ffd881');star(c,0,-15,4.5,'#ffe698');
 c.restore()
}
function bullet(b){
 let x=X(b.x),y=Y(b.y),r=b.r*s;
 c.save();c.translate(x,y);
 if(b.kind){
  let width=(55+3*Math.cos(b.t*6))*s;
  c.rotate(b.spin+b.t*.87);c.drawImage(icons.flower,-width/2,-width/2,width,width)
 }else{
  let k=clamp((Math.hypot(b.x-g.x,b.y-g.y)-13)/47);
  let ang=Math.atan2(b.vy*sy,b.vx*sx);
  c.rotate(ang);
  const paint=c.createLinearGradient(-r*3.6,0,0,0);paint.addColorStop(0,'#f626ae00');paint.addColorStop(1,'#c139ffbc');
  c.beginPath();c.moveTo(-r*3.6,0);c.lineTo(0,r*.85);c.lineTo(0,-r*.85);c.fillStyle=paint;c.fill();
  disc(c,0,0,r+2.4*s,'#42134b');
  disc(c,0,0,r+1.45*s,k<.25?'#fffacc':'#ffd0f1');
  disc(c,0,0,r,grad(c,r,['#fff2fe','#d246fe','#760a82']));
  disc(c,-r*.12,-r*.2,r*.31,'#fff6d7')
 }
 c.restore()
}
function beam(l){
 c.save();
 const left=X(l.x-l.width*.5),a=l.width*sx,active=l.wait<=0,mid=X(l.x);
 let v=active?1:.15+.52*clamp(1-l.wait);
 let gradient=c.createLinearGradient(left,0,left+a,0);
 gradient.addColorStop(0,active?'#ef2356':'#ff155300');gradient.addColorStop(.5,active?'#fff9e0':'#f73376ae');gradient.addColorStop(1,active?'#ef2356':'#ff155300');
 c.globalAlpha=v;c.fillStyle=gradient;c.fillRect(left,oy,a,H);
 c.globalAlpha=active?.95:.86;
 c.strokeStyle=active?'#fff7ee':'#ff657e';c.lineWidth=active?3:1.6;
 if(!active)c.setLineDash([5,5]);
 c.beginPath();c.moveTo(left,oy);c.lineTo(left,boardEnd);c.moveTo(left+a,oy);c.lineTo(left+a,boardEnd);c.stroke();
 c.setLineDash([]);
 if(!active){
  disc(c,mid,oy+18,13,'#7a1939');c.strokeStyle='#ffdc8f';c.lineWidth=2.4;
  c.beginPath();c.arc(mid,oy+18,12,-1.571,-1.571+TAU*clamp(1-l.wait));c.stroke();
  c.fillStyle='white';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('!',mid,oy+24);
  c.fillStyle='#ffecdc';c.globalAlpha=.82;
  for(let i=0;i<4;i++){
   let y=oy+((i/4+g.t*.35)%1)*H;
   c.beginPath();c.moveTo(mid-7,y-6);c.lineTo(mid,y);c.lineTo(mid+7,y-6);c.lineTo(mid,y+6);c.fill()
  }
 }
 c.restore()
}
function draw(){
 const t=g.t;
 c.save();
 if(g.shock>0)c.translate(rnd(-1,1)*g.shock*19,rnd(-1,1)*g.shock*20);
 c.fillStyle=g.phase===2?'#04091f73':'#0b092741';c.fillRect(-6,-6,w+12,h+12);
 const shade=c.createLinearGradient(0,oy,0,boardEnd);
 shade.addColorStop(0,'#9edbf600');shade.addColorStop(.32,'#a2d4f43f');shade.addColorStop(.88,'#b1dbfa67');shade.addColorStop(1,'#f5d78300');
 if(ox>6){
  c.fillStyle='#06112653';c.fillRect(0,0,ox,h);c.fillRect(w-ox,0,ox,h);c.fillStyle=shade;
  c.fillRect(ox,oy,2,H);c.fillRect(w-ox,oy,2,H)
 }
 c.save();c.beginPath();c.rect(ox-2,oy,W+4,H);c.clip();
 for(let i=0;i<11;i++){
  let lane=((i*87.33)%400),v=Y(((i*73+t*(99+31*(i%3)))%660)-30);
  c.fillStyle='#f3e68e37';c.fillRect(X(lane),v,1.4,21*sy)
 }
 if(t>=39.12)moth(bossX(t),bossY(t)-140*(1-smooth((t-39.12)/.88)),t,t>=49);
 for(const l of lasers)beam(l);
 for(const b of objects)if(b.kind)bullet(b);
 for(const m of particles){c.globalAlpha=m.life/m.ttl;star(c,X(m.x),Y(m.y),m.r*s,m.col)}
 c.globalAlpha=1;
 for(const d of tail){
  let k=1-(g.t-d.t)/.24;
  c.globalAlpha=.72*k;disc(c,X(d.x),Y(d.y)+11*s,6*s*k,g.hot?'#60fff2':'#ffe68a')
 }
 c.globalAlpha=1;
 const x=X(g.x),y=Y(g.y),size=61*s;
 if(teaching){
  c.beginPath();c.arc(x,y,s*(20+teaching*52),0,TAU);
  c.strokeStyle='#8efffd';c.lineWidth=2.5;c.stroke()
 }
 if(g.ring>0){
  let k=g.ring/(g.hot?.51:.34);
  c.strokeStyle=g.hot?'#79fff5':'#fff5b1';c.lineWidth=1+3.3*k;c.globalAlpha=clamp(k);
  c.beginPath();c.arc(X(g.ringX),Y(g.ringY),(1-k*.88)*s*(g.hot?123:79),0,TAU);c.stroke();c.globalAlpha=1
 }
 c.save();c.translate(x,y);
 if(g.guard>0){
  let r=size*.65;
  disc(c,0,0,r,grad(c,r,['#50fcf411','#6eeaff26',g.hurt>0?'#ff758596':'#68f6ffac']));
  c.strokeStyle='#c3ffff';c.lineWidth=1.7;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
 }
 if(g.chain>=8){
  for(let i=0;i<4;i++)star(c,Math.sin(t*4+i*1.57)*size*.60,Math.cos(t*4+i*1.57)*size*.50,2.6*s,'#ffe694')
 }
 c.restore();
 c.save();c.shadowBlur=8;c.shadowColor='#00123b';
 wing(c,x,y,size,.32+.305*Math.sin(t*15),clamp(g.vx/1530,-.5,.5),skin,0);c.restore();
 for(const b of objects)if(!b.kind)bullet(b);
 disc(c,x,y,7.5*s,'#132341');disc(c,x,y,5.5*s,g.guard?'#9df5ff':'#ffffe0');disc(c,x,y,3*s,g.guard?'#028de6':'#ffc540');
 c.restore();
 if(g.hurt>0){c.fillStyle='rgba(227,20,65,'+g.hurt*.58+')';c.fillRect(0,0,w,h)}
 c.textAlign='center';c.lineJoin='round';c.lineWidth=3.6;c.strokeStyle='#12132f';
 for(let b of labels){
  c.fillStyle=b.col;c.globalAlpha=clamp(b.life*3);
  c.font='bold '+Math.round((b.large?21:15)*clamp(s,.89,1.22))+(gameLang.ug?'px Naskh, sans-serif':'px sans-serif');
  let wd=c.measureText(b.txt).width*.5+4,lx=clamp(X(b.x),wd,w-wd),ly=clamp(Y(b.y),oy+42,boardEnd);
  c.strokeText(b.txt,lx,ly);c.fillText(b.txt,lx,ly)
 }
 c.restore()
}
hud();
return {state:g,aim,flash,release,key,update,draw}
};
