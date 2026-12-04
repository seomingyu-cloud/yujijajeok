/* Aero 사운드: Web Audio로 즉석 생성하는 배경음 + 효과음 (파일 없음) */
(()=>{
const KEY='aero-sound';
let on=false; // 앱을 열 때는 항상 꺼진 상태로 시작
let ctx=null,master=null,musicBus=null,sfxBus=null,verb=null,delay=null,timer=null,nextT=0,step=0;
const BPM=92,SPB=60/BPM,EIGHTH=SPB/2;
const mtof=m=>440*Math.pow(2,(m-69)/12);
// 8마디 진행: 보사노바 라운지풍 (원곡 인용 없이 새로 작곡). [앞 2박, 뒤 2박]
const C=(...n)=>n;
const CH=[[C(48,52,55,59),C(48,52,55,59)],[C(40,43,47,50),C(40,44,50,53)],[C(45,48,52,55),C(45,48,52,55)],[C(43,46,50,53),C(48,52,55,58)],
          [C(41,45,48,52),C(41,45,48,52)],[C(41,44,48,50),C(41,44,48,50)],[C(40,43,47,50),C(45,49,52,55)],[C(50,53,57,60),C(43,47,50,53)]];
const MEL=[[[0,76,2],[2,79,1],[3,83,3],[7,81,1]],[[0,79,2],[2,77,1],[4,76,2],[6,74,1],[7,80,1]],
 [[0,81,3],[4,79,1],[5,76,1],[6,72,2]],[[1,74,1],[2,77,1],[3,82,2],[6,81,1],[7,79,1]],
 [[0,81,3],[4,84,1],[5,81,1],[6,77,2]],[[0,80,2],[3,77,1],[4,74,2],[6,77,1],[7,80,1]],
 [[0,79,2],[2,76,1],[3,74,1],[4,73,2],[6,76,1],[7,79,1]],[[0,77,1],[1,76,1],[2,74,2],[4,71,1],[5,74,1],[6,79,2]]];
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

function impulse(sec){const n=ctx.sampleRate*sec,b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}return b}
function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;comp.connect(master);
  verb=ctx.createConvolver();verb.buffer=impulse(3.4);const vg=ctx.createGain();vg.gain.value=.55;verb.connect(vg);vg.connect(comp);
  delay=ctx.createDelay(2);delay.delayTime.value=EIGHTH*3;const fb=ctx.createGain();fb.gain.value=.45;const dl=ctx.createBiquadFilter();dl.type='lowpass';dl.frequency.value=3200;
  delay.connect(dl);dl.connect(fb);fb.connect(delay);const dg=ctx.createGain();dg.gain.value=.35;dl.connect(dg);dg.connect(comp);dg.connect(verb);
  musicBus=ctx.createGain();musicBus.gain.value=.8;musicBus.connect(comp);
  sfxBus=ctx.createGain();sfxBus.gain.value=.9;sfxBus.connect(comp);sfxBus.connect(verb);
}
function env(g,t,a,peak,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function bell(m,t,v){ // FM 벨
  const c=ctx.createOscillator(),md=ctx.createOscillator(),mg=ctx.createGain(),g=ctx.createGain();
  c.type='sine';c.frequency.value=mtof(m);md.type='sine';md.frequency.value=mtof(m)*3.5;mg.gain.setValueAtTime(mtof(m)*1.6,t);mg.gain.exponentialRampToValueAtTime(1,t+1.2);
  md.connect(mg);mg.connect(c.frequency);env(g,t,.005,v,1.6);c.connect(g);g.connect(musicBus);g.connect(delay);
  c.start(t);md.start(t);c.stop(t+1.8);md.stop(t+1.8)}
function plip(t,v,base){ // 비눗방울 '톡'
  const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';const f=base||(700+rnd()*700);
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.6,t+.07);env(g,t,.003,v,.12);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+.2)}
let NB=null;function noise(){if(!NB){const n=ctx.sampleRate;NB=ctx.createBuffer(1,n,n);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}return NB}
function out(g,wet){g.connect(musicBus);if(wet){const s=ctx.createGain();s.gain.value=wet;g.connect(s);s.connect(verb)}}
function pluck(m,t,v){const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='triangle';o.frequency.value=mtof(m-12);
  f.type='lowpass';f.frequency.setValueAtTime(1400,t);f.frequency.exponentialRampToValueAtTime(300,t+.25);env(g,t,.005,v,.3);o.connect(f);f.connect(g);out(g,0);o.start(t);o.stop(t+.4)}
function kick(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(48,t+.12);env(g,t,.002,.32,.18);o.connect(g);out(g,0);o.start(t);o.stop(t+.25)}
function hat(t,v,dec,fq){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise();f.type='highpass';f.frequency.value=fq||7000;env(g,t,.001,v,dec);s.connect(f);f.connect(g);out(g,.05);s.start(t,Math.random()*.5);s.stop(t+dec+.05)}
// 레가토 길이: 다음 음까지 이어지게
const SEQ=[];MEL.forEach((bm,bi)=>bm.forEach(([p,m])=>SEQ.push([bi*8+p,m])));
const LEG={};SEQ.forEach(([s,m],i)=>{const nx=SEQ[(i+1)%SEQ.length][0]+(i+1===SEQ.length?64:0);LEG[s]=Math.max(1,nx-s)});
let WOB=null;function wobble(){ // 물속처럼 천천히 일렁이는 필터
  if(WOB)return WOB;WOB=ctx.createBiquadFilter();WOB.type='lowpass';WOB.frequency.value=1500;WOB.Q.value=2;
  const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=.11;lg.gain.value=700;l.connect(lg);lg.connect(WOB.frequency);l.start();
  const g=ctx.createGain();g.gain.value=1;WOB.connect(g);out(g,.35);return WOB}
let WATER=false;function water(){if(WATER)return;WATER=true; // 은은한 물소리
  const s=ctx.createBufferSource();s.buffer=noise();s.loop=true;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=500;f.Q.value=.8;
  const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=.07;lg.gain.value=300;l.connect(lg);lg.connect(f.frequency);l.start();
  const g=ctx.createGain();g.gain.value=.012;s.connect(f);f.connect(g);out(g,.4);s.start()}
function glass(m,t,dur,v){ // 울리는 유리 리드
  const f0=mtof(m),g=ctx.createGain(),vib=ctx.createOscillator(),vg=ctx.createGain();
  vib.frequency.value=4.6;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f0*.006,t+.35);vib.connect(vg);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.05);g.gain.exponentialRampToValueAtTime(v*.6,t+.45);
  g.gain.setValueAtTime(v*.6,t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+2.2);
  [[1,-6,'sine',1],[1,6,'sine',.8],[2,0,'sine',.11],[3,3,'triangle',.02]].forEach(([mul,dt,ty,a])=>{const o=ctx.createOscillator(),og=ctx.createGain();o.type=ty;o.frequency.value=f0*mul;o.detune.value=dt;vg.connect(o.frequency);og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+dur+2.4)});
  vib.start(t);vib.stop(t+dur+2.4);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=m>84?2600:3200;lp.Q.value=.4;g.connect(lp);lp.connect(musicBus);lp.connect(delay);const s=ctx.createGain();s.gain.value=.6;lp.connect(s);s.connect(verb)}
function harp(notes,t,v){const w=wobble();notes.forEach((m,i)=>{const tt=t+i*(.05+rnd()*.03),o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=mtof(m+12);
  env(g,tt,.01,v*(.7+rnd()*.5),1.6);o.connect(g);g.connect(w);o.start(tt);o.stop(tt+1.8)})}
function bassN(m,t,d,v){ // 첼로: 활로 긋는 톱니파 + 몸통 공명 + 늦게 들어오는 비브라토
  const f0=mtof(m),g=ctx.createGain(),lp=ctx.createBiquadFilter(),b1=ctx.createBiquadFilter(),b2=ctx.createBiquadFilter(),hp=ctx.createBiquadFilter();
  lp.type='lowpass';lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(950,t+.4);lp.frequency.linearRampToValueAtTime(800,t+d);lp.Q.value=.2;
  b1.type='peaking';b1.frequency.value=230;b1.gain.value=5;b1.Q.value=1.2;b2.type='peaking';b2.frequency.value=650;b2.gain.value=3;b2.Q.value=1.5;hp.type='highpass';hp.frequency.value=60;
  const vib=ctx.createOscillator(),vg=ctx.createGain();vib.frequency.value=5.3;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(0,t+.25);vg.gain.linearRampToValueAtTime(f0*.005,t+.9);vib.connect(vg);
  [[0,'sawtooth',.28],[5,'triangle',.55],[-4,'sine',.6]].forEach(([dt,ty,a])=>{const o=ctx.createOscillator(),og=ctx.createGain();o.type=ty;o.frequency.value=f0;o.detune.value=dt;vg.connect(o.frequency);og.gain.value=a;o.connect(og);og.connect(hp);o.start(t);o.stop(t+d+.6)});
  // 활 마찰음
  const s=ctx.createBufferSource();s.buffer=noise();const sf=ctx.createBiquadFilter();sf.type='bandpass';sf.frequency.value=f0*3;sf.Q.value=4;const sg=ctx.createGain();sg.gain.setValueAtTime(0,t);sg.gain.linearRampToValueAtTime(.015,t+.15);sg.gain.linearRampToValueAtTime(.004,t+.5);sg.gain.linearRampToValueAtTime(0,t+d);s.connect(sf);sf.connect(sg);sg.connect(hp);s.start(t,Math.random()*.5);s.stop(t+d+.1);
  hp.connect(b1);b1.connect(b2);b2.connect(lp);lp.connect(g);
  const vv=v*.78;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vv*.6,t+.3);g.gain.linearRampToValueAtTime(vv,t+.8);g.gain.linearRampToValueAtTime(vv*.85,t+d);g.gain.linearRampToValueAtTime(0,t+d+.7);
  vib.start(t);vib.stop(t+d+.6);out(g,.3)}
function deep(m,t,d){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=mtof(m-12);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);out(g,.2);o.start(t);o.stop(t+d+.1)}
const H=()=>(rnd()-.5)*.035; // 사람 손 같은 흔들림
function scheduleStep(t){
  water();
  const pos=step%8,bar=Math.floor(step/8)%8,pass=Math.floor(step/64)%2,ch=CH[bar][pos<4?0:1];
  // 베이스: 코드마다 근음 하나를 길게 지속 (2박씩)
  if(pos===0||pos===4){let n=ch[0];while(n<38)n+=12;while(n>52)n-=12;bassN(n,t+H()*.5,EIGHTH*4*.98,pos===0?.2:.17)}
  if(pos===0||pos===4)harp(rnd()<.5?ch.slice(1).concat(ch[0]+12):ch.slice(1).concat(ch[0]+12).reverse(),t+H(),.03);
  if(pos===6&&rnd()<.5)harp([ch[2]+12,ch[3]+12],t+H(),.02);
  const s=bar*8+pos;for(const[p,m]of MEL[bar])if(p===pos)glass(m+(pass?12:0),t+H()+(pass?.02:0),LEG[s]*EIGHTH*1.05,(pass?.07:.1)*(.85+rnd()*.3));
  if(bar===7&&pos===6)[0,1,2,3].forEach(k=>bell(84+[0,4,7,11][k],t+k*.09+H(),.02));
  if(rnd()<.09){const tt=t+rnd()*EIGHTH;plip(tt,.012+rnd()*.012,500+rnd()*900);if(rnd()<.5)plip(tt+.06+rnd()*.05,.01,700+rnd()*900)}
}
function loop(){while(nextT<ctx.currentTime+.25){scheduleStep(nextT);nextT+=EIGHTH;step++}}
function startMusic(){if(!ctx)init();if(ctx.state==='suspended')ctx.resume();
  master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(1.5,ctx.currentTime,.6);
  if(!timer){nextT=ctx.currentTime+.1;step=0;timer=setInterval(loop,60)}}
function stopMusic(){if(!ctx)return;master.gain.setTargetAtTime(0,ctx.currentTime,.4);setTimeout(()=>{if(!on){clearInterval(timer);timer=null;ctx.suspend()}},1500)}
// 효과음
function sfx(kind){if(!on||!ctx||ctx.state!=='running')return;const t=ctx.currentTime+.01;
  if(kind==='tap')plip(t,.09,900);
  else if(kind==='ok'){[72,76,79,84].forEach((m,i)=>bell(m+12,t+i*.07,.09))}
  else if(kind==='no'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(220,t+.25);env(g,t,.01,.07,.3);o.connect(g);g.connect(sfxBus);o.start(t);o.stop(t+.4)}
  else if(kind==='carve'){[0,1,2,3,4].forEach(i=>plip(t+i*.05,.06,600+i*180));bell(84,t+.3,.08)}}
// 버튼
const btn=document.createElement('button');btn.className='helpb sndb';btn.type='button';
const paint=()=>{btn.textContent=on?'♪ 켜짐':'♪ 꺼짐';btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',on?'소리 끄기':'소리 켜기')};paint();
btn.addEventListener('click',e=>{e.stopPropagation();on=!on;paint();on?startMusic():stopMusic()});
// Aero 테마가 꺼지면 소리도 끔
new MutationObserver(()=>{if(document.documentElement.dataset.skin!=='aero'&&on){on=false;paint();stopMusic()}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']});
const tr=document.querySelector('header.top .tr');if(tr)tr.insertBefore(btn,tr.querySelector('#helpb'));
// 버튼 누를 때 '톡'
addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b!==btn)sfx(/거북 등에 새기기/.test(b.textContent)?'carve':'tap')},true);
// 정답·오답 감지
new MutationObserver(ms=>{let ok=false,no=false;for(const m of ms){const el=m.target,c=el.classList,was=m.oldValue||'';if(!c)continue;
  if(c.contains('wrong')&&!/\bwrong\b/.test(was))no=true;
  else if(c.contains('right')&&!/\bright\b/.test(was))ok=true}
  if(no)sfx('no');else if(ok)sfx('ok')}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
})();
