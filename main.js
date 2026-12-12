import {Match,roster,clamp,levels} from './sim.js?v=levels1'
import {Arena} from './arena.js?v=levels1'
const $=id=>document.getElementById(id),icon=s=>'<svg><use href="#'+s+'"/></svg>'
const $$=s=>[...document.querySelectorAll(s)]
const sides=['Hapoel Jerusalem','Maccabi Tel Aviv']
const lineups=[[0,1,2,3,4],[5,6,7,8,9]]
const portrait=p=>{
 const tile=[0,1,-1,2,3,-1,0,-1,1,2][p.id]
 if(tile===-1)return 'background-position:'+((p.id%5)*25)+'% '+(p.team?100:0)+'%'
 return p.team?'background-image:url(tel-aviv.webp);background-size:300% 100%;background-position:'+tile*50+'% 0':
 'background-image:url(jerusalem.webp);background-size:200% 200%;background-position:'+(tile%2)*100+'% '+(tile>1?100:0)+'%'
}
const tips=[
 'Draw the defense and kick out to a shooter. Save the last shot for Gordon.',
 'Attack the paint from the wing. Get close enough and Coleman will dunk.',
 'Protect the rim on defense and chase misses for an easy putback.',
 'Pressure the ball, time your steal and use his speed to clear the arc.',
 'Find him on the perimeter. Shoot as soon as he catches the pass.',
 'Change direction at the top of the key and slip past your defender for a layup.',
 'Set up just outside the arc. A quick shot off the catch gives him an edge.',
 'Cut toward the rim and go up strong for a dunk. Crash the boards after a miss.',
 'Get the ball to him on the low block. Finish close and stay for the rebound.',
 'Stay between the ball and the basket. Steal when the dribbler gets close.'
]
function album(first){
 const previous=mode
 mode='album'
 const card=id=>{
  const p=roster[id]
  dialog('<div class="album"><div class="bigface"><span class="portrait" role="img" aria-label="'+p.name+'" style="'+portrait(p)+'"></span><b>'+p.no+'</b></div>'+
   '<div class="bio"><div class="boxhead"><div class="kicker">'+sides[p.team]+'</div><button id="endcard" aria-label="Close player cards" class="square">'+icon('close')+'</button></div>'+
   '<h2>'+p.name+'</h2><div class="role">'+p.pos+' · '+p.cm+' cm &nbsp; / &nbsp; '+p.style+'</div>'+
   '<div class="season">1995/96 · REGULAR SEASON</div><div class="tally">'+p.stats.map((v,i)=>'<span>'+v.toFixed(1)+(i===3?'%':'')+' <small>'+['PTS','REB','AST','3PT'][i]+'</small></span>').join('')+'</div>'+
   '<p>'+tips[id]+'</p><div class="paging"><button id="prevcard" class="square" aria-label="Previous player">Prev</button><span>'+String(id+1).padStart(2,'0')+' / 10</span><button id="nextcard" class="square" aria-label="Next player">Next</button></div></div></div>')
  $('prevcard').onclick=()=>card((id+9)%10)
  $('nextcard').onclick=()=>card((id+1)%10)
  $('endcard').onclick=()=>{mode=previous;show('lineup');$('album').focus({preventScroll:true})}
 }
 card(first)
}
const teamBtns=$$('.team')
const levelButtons=$$('[data-level]'),difficultyKey='cup96.difficulty'
let difficulty='normal'
function selectLevel(value){
 difficulty=Object.hasOwn(levels,value)?value:'normal'
 for(const button of levelButtons)button.setAttribute('aria-pressed',button.dataset.level===difficulty)
}
try{selectLevel(localStorage.getItem(difficultyKey))}catch{}
for(const button of levelButtons)button.onclick=()=>{
 selectLevel(button.dataset.level)
 try{localStorage.setItem(difficultyKey,difficulty)}catch{}
}
let user=0,challenge=false,match=null,arena=null,page='home',last=0,selected=0,paused=true,muted=false,ac,noise,beat=0,mode='home',activeId=-1
function select(i){
 user=i
 teamBtns.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
teamBtns.forEach((b,i)=>{
 const color=i?'#ffd422':'#fb2d3f',ink=i?'#153999':'#fff9e8'
 b.querySelector('i').innerHTML=''
 b.querySelector('.jersey').innerHTML='<svg viewBox="0 0 46 51" aria-hidden="true"><path fill="'+color+'" stroke="#050924" stroke-width="2" d="M6 5L16 2Q23 16 30 2L40 5Q37 17 44 20V49H2V20Q9 17 6 5Z"/><path fill="none" stroke="'+ink+'" stroke-width="2.5" d="M9 6Q12 17 4 22M37 6Q34 17 42 22M14 4Q23 20 32 4M4 45H42"/><text text-anchor="middle" x="23" y="37" font-family="Anton" font-size="22" fill="'+ink+'">'+(i?10:9)+'</text></svg>'
 b.onclick=()=>select(i)
})
function initSound(){
 try{
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
    let s=noise.getChannelData(0);for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1}
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
function tone(hz,end,dur,vol,type='triangle',offset=0){
 if(muted||!ac)return
 let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+offset
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+dur)
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur)
 o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+dur)
}
function rush(hz,dur,vol){
 if(!ac||muted)return
 let n=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),t=ac.currentTime
 n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=.86;v.gain.setValueAtTime(.001,t)
 v.gain.linearRampToValueAtTime(vol,t+dur*.19);v.gain.exponentialRampToValueAtTime(.001,t+dur)
 n.connect(f);f.connect(v);v.connect(ac.destination);n.start(t);n.stop(t+dur)
}
function sound(key){
 if(muted||!ac)return
 switch(key){
 case 'bounce':tone(172,47,.18,.31,'sine');rush(500,.08,.084);break
 case 'over':case 'swish':case 'dunk':
  if(key==='dunk'){tone(245,85,.25,.45);tone(98,35,.43,.46)}
  rush(3750,.37,.2);rush(1080,1.82,.26)
  ;(key==='over'?[330,415,494,659,831,988]:[470,705]).forEach((n,i)=>tone(n,n,.24,.075,'square',i*.093));break
 case 'rim':tone(460,423,.26,.19);tone(100,50,.2,.28);break
 case 'steal':case 'block':tone(212,109,.28,.23,'square');rush(1550,.38,.18);break
 case 'tick':tone(792,790,.1,.044,'square');break
 case 'buzzer':tone(92,93,.64,.18,'sawtooth');break
 case 'pass':case 'swipe':case 'shot':rush(1200,.18,.12);break
 case 'catch':tone(145,70,.11,.26);break
 case 'start':[196,294,392,587].forEach((n,i)=>tone(n,n,.22,.067,'square',.075*i));break
 default:tone(542,754,.089,.08,'square')
 }
}
document.addEventListener('pointerdown',e=>{if(e.target.closest('button')){initSound();if(!e.target.closest('.ctrl'))sound('select')}},{capture:true})
function audioControls(){
 $$('.audio').forEach(b=>{b.innerHTML=icon(muted?'silent':'volume');b.setAttribute('aria-label',muted?'Turn sound on':'Mute sound');b.onclick=()=>{muted=!muted;audioControls();if(!muted)sound('select')}})
}
audioControls()
function show(s){
 page=s
 for(let id of ['home','lineup','match','dialog'])$(id).hidden=id!==s
 $('cover').hidden=s==='match'
}
function home(){
 paused=true;match=null;mode='home';show('home')
}
function dialog(content){
 $('dialog').innerHTML='<div class="box">'+content+'</div>'
 if(page!=='match')show('dialog')
 else $('dialog').hidden=false
}
function help(from='home'){
 mode='help'
 dialog('<div class="boxhead"><h2>How to play</h2><button class="square" aria-label="Close" id="closeHelp">'+icon('close')+'</button></div>'+
 '<div class="howbody"><p>First to <b>21</b> wins. Baskets count for two points inside the arc and three outside. You have 18 seconds to shoot.</p>'+
 '<p class="levelhelp"><b>Difficulty</b> · Easy gives you a wider green zone and more space. Normal is the classic game. Hard tightens your timing and the defense.</p>'+
 '<dl><dt>Move</dt><dd>Drag the left stick. Hold <b>Turbo</b> to sprint. The cyan ring marks your player.</dd>'+
 '<dt>Shoot</dt><dd>Hold and release in the green zone. Tap for a quick shot. Get close for layups and dunks.</dd>'+
 '<dt>Pass</dt><dd>Tap a teammate or their number at the screen edge, or aim the stick and press <b>Pass</b>.</dd>'+
 '<dt>Defend</dt><dd>Switching is automatic. Stay close to steal or block as the shooter jumps.</dd>'+
 '<dt>Clear</dt><dd>After a steal or defensive rebound, get the ball outside the arc before shooting.</dd>'+
 '<dt>Subs</dt><dd>Tap '+icon('swap')+' to swap a starter and a reserve. Resting restores energy.</dd></dl>'+
 '<p class="keyboard">Keyboard · WASD or arrows to move, Space to shoot or block, X to pass or steal, Shift for turbo, P to pause.</p></div>'+
 '<button class="primary wide" id="gotit">Got it</button>')
 $('gotit').onclick=$('closeHelp').onclick=()=>from==='home'?home():pause()
}
$$('.help')[0].onclick=()=>help()
function lineup(subs=false){
 paused=true;mode=subs?'subs':'lineup'
 const order=subs?match.order[user]:lineups[user]
 show('lineup');selected=0
 function paint(){
  let d=roster[order[selected]],stats=d.stats
  const card=(id,i)=>{
   let p=roster[id],energy=subs?Math.round(match.players[id].energy):100
   return '<button data-pos="'+i+'" class="card '+(p.team?'yellow':'red')+'" aria-pressed="'+(i===selected)+'"><span class="portrait" style="'+portrait(p)+'"></span><em>'+p.no+'</em><span class="playername">'+p.last+'</span><small>'+(subs?energy+'% energy':p.pos+' · '+p.cm+' cm')+'</small></button>'
  }
  let head=(challenge?'Final seconds':'Play to 21')+' · '+levels[difficulty].name
  $('lineup').innerHTML='<div class="sheet"><div class="boxhead"><div><div class="kicker">'+(subs?'Substitutions':head)+'</div><h2>'+sides[user]+'</h2></div><button id="album" aria-label="Player cards" title="Player cards"><svg viewBox="0 0 24 24"><rect x="7" y="3" width="14" height="17" rx="2"/><path d="M3 7v12q0 3 3 3h9M10 16q4-6 8 0"/><circle cx="14" cy="9" r="2.4"/></svg><span>Cards</span></button><button id="back" class="square" aria-label="'+(subs?'Return to game':'Back to menu')+'">'+icon('close')+'</button></div>'+
  (challenge&&!subs?'<div class="story"><b>65 – 65 &nbsp; · &nbsp; 25.3s</b><span>Jerusalem ball. '+(user?'Stop the drive and win the cup.':'Gordon called for the last shot. Make it yours.')+'</span></div>':'')+
  '<div class="squad"><div class="starters"><h3>On court</h3><div>'+order.slice(0,3).map(card).join('')+'</div></div><div class="reserves"><h3>Bench</h3><div>'+order.slice(3).map((id,i)=>card(id,i+3)).join('')+'</div></div></div>'+
  '<div class="profile"><span class="portrait" style="'+portrait(d)+'"></span><div class="identity"><strong>'+d.name+'</strong><small>'+d.style+'</small></div><div class="figures"><small>95/96 · REGULAR SEASON</small><div>'+stats.map((n,j)=>'<span>'+n.toFixed(1)+(j===3?'%':'')+'<i>'+['PTS','REB','AST','3PT'][j]+'</i></span>').join('')+'</div></div></div>'+
  '<p class="hint">'+icon('swap')+' Tap a starter, then a reserve to swap.</p>'+
  '<button class="primary wide" id="tip">'+(subs?'Resume game':challenge?'Start challenge':'Tip off')+'</button></div>'
  $('album').onclick=()=>album(d.id)
  document.querySelector('.profile').onclick=()=>album(d.id)
  $('back').onclick=()=>subs?resume():home()
  $('tip').onclick=()=>subs?resume():start()
  $$('.card').forEach(btn=>btn.onclick=()=>{
   const i=+btn.dataset.pos
   if(i===selected){album(d.id);return}
   if(i>=3&&selected<3||selected>=3&&i<3){
     let a=Math.min(i,selected),b=Math.max(i,selected)
     if(subs)match.sub(a,b)
     else [order[a],order[b]]=[order[b],order[a]]
     selected=a
   }else selected=i
   paint()
  })
 }
 paint()
}
$('play').onclick=()=>{challenge=false;lineup()}
$('last').onclick=()=>{challenge=true;lineup()}
function start(){
 match=new Match(user,challenge,lineups,sound,difficulty)
 activeId=-1;beat=0;show('match');mode='ready';paused=true
 if(!arena)arena=new Arena($('court'));else arena.resize()
 document.fonts.ready.then(()=>{if(page==='match'&&paused){arena.build();arena.render(match)}})
 const prompt=$('startprompt');prompt.hidden=false
 prompt.innerHTML='<small class="kicker">'+match.level.name+'</small><div>'+(challenge?'65 – 65 &nbsp; • &nbsp; 25.3 SECONDS':'FIRST TO 21')+'</div><span>'+(match.side===user?'Hold Shoot and release in the green':'Guard the ball · Switching is automatic')+'</span><button class="primary" id="go">'+(challenge?'Play':'Check ball')+'</button>'
 $('go').onclick=()=>{sound('start');resume()}
 draw(0)
}
function resume(){
 show('match');$('startprompt').hidden=true
 if(arena.canvas.clientWidth!==Math.round(arena.w/arena.scale)||arena.canvas.clientHeight!==Math.round(arena.h/arena.scale))arena.resize()
 mode='match';paused=false;last=performance.now()
}
function pause(){
 if(!match||match.done)return
 resetInput();paused=true;mode='pause';show('match')
 dialog('<div class="boxhead"><h2>Time out</h2><span class="levelname">'+match.level.name+'</span><button class="audio square"></button></div>'+
 '<div class="pauseScore">HAPOEL &nbsp; '+match.score.join(' – ')+' &nbsp; MACCABI</div>'+
 '<button class="primary wide" id="resume">Resume</button><button class="smallbtn wide" id="change">'+icon('swap')+' Substitutions</button><div class="minor"><button id="guide">How to play</button><button id="leave">Main menu</button></div>')
 audioControls()
 $('resume').onclick=resume;$('change').onclick=()=>lineup(true);$('guide').onclick=()=>help('pause');$('leave').onclick=home
}
function finish(){
 paused=true;mode='done';resetInput()
 const win=match.score[user]>match.score[1-user],best=match.players.filter(p=>p.team===(win?user:1-user)).sort((a,b)=>b.points-a.points||b.boards-a.boards)[0]
 dialog('<div class="result"><div class="kicker">'+(challenge?'Final seconds':'First to 21')+' · '+match.level.name+'</div><h2>'+(win?'You win the cup!':'Final score')+'</h2>'+
 '<div class="pauseScore">HAPOEL &nbsp; '+match.score.join(' – ')+' &nbsp; MACCABI</div>'+
 '<span class="portrait" style="'+portrait(best)+'"></span><h3>'+best.name+'</h3><p>'+best.points+' PTS &nbsp; · &nbsp; '+best.boards+' REB &nbsp; · &nbsp; '+best.steals+' STL</p>'+
 '<button class="primary wide" id="again">Rematch</button><button class="smallbtn wide" id="leave">Main menu</button></div>')
 $('again').onclick=start;$('leave').onclick=home
}
$('pausebtn').onclick=pause
$('bench').onclick=()=>{if(!paused){resetInput();lineup(true)}}
function set(id,t){let el=$(id);if(el.textContent!==String(t))el.textContent=t}
function draw(dt){
 let g=match,p=g.focus
 set('s0',g.score[0]);set('s1',g.score[1])
 let offense=g.side===user,isTime=g.challenge&&!g.ot
 set('time',isTime?g.time.toFixed(1):Math.max(0,Math.ceil(g.clock)))
 let small=$('clock').querySelector('small'),tag=isTime?'FINAL':g.ot?'OT':'SHOT';if(small.textContent!==tag)small.textContent=tag
 $('clock').classList.toggle('urgent',(isTime?g.time:g.clock)<5)
 $('leftscore').classList.toggle('pos',g.side===0);$('rightscore').classList.toggle('pos',g.side===1)
 set('pass',offense?'Pass':'Steal');set('shoot',offense?'Shoot':'Block')
 if(activeId!==p.id){
  activeId=p.id;$('focus').querySelector('.portrait').style.cssText=portrait(p)
  $('focus').querySelector('b').textContent=p.last
 }
 let bar=$('focus').querySelector('i');bar.style.transform='scaleX('+p.energy/100+')';bar.style.backgroundColor=p.energy>24?'#68f9bb':'#ff6938'
 let message=g.until>g.t?g.banner:g.clear&&offense?'Clear behind the arc':''
 set('message',message);$('message').hidden=!message
 if(g.owner&&Math.floor(g.t*7.1/Math.PI)!==beat&&g.charge<0){sound('bounce');beat=Math.floor(g.t*7.1/Math.PI)}
 arena.render(g,dt)
}
let keys=new Set(),stickId=null,stickX=0,stickZ=0,turbo=false
function move(){
 if(!match)return
 let x=stickX+(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0)
 let z=stickZ+(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0)
 match.input={x,z,turbo:turbo||keys.has('ShiftLeft')||keys.has('ShiftRight')}
 $('nub').style.transform='translate('+x*72+'%,'+z*72+'%)'
}
function resetInput(){keys.clear();turbo=false;stickId=null;stickX=stickZ=0;if(match)match.charge=-1;move();$$('.ctrl').forEach(b=>b.classList.remove('pressed'))}
function useStick(e){
 if(e.pointerId!==stickId||paused)return
 let r=$('stick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
 let d=Math.max(r.width*.31,Math.hypot(dx,dy))
 stickX=dx/d;stickZ=dy/d
 if(Math.hypot(stickX,stickZ)<.15)stickX=stickZ=0
 move()
}
$('pad').onpointerdown=e=>{if(paused)return;stickId=e.pointerId;$('pad').setPointerCapture(stickId);useStick(e)}
$('pad').onpointermove=useStick
$('pad').onlostpointercapture=$('pad').onpointerup=$('pad').onpointercancel=e=>{if(e.pointerId===stickId){stickId=null;stickX=stickZ=0;move()}}
function action(id,down){
 if(paused||!match)return
 $(id).classList.toggle('pressed',down)
 if(id==='turbo'){turbo=down;move()}
 if(id==='shoot'){if(down)match.shootDown();else match.shootUp()}
 if(down&&id==='pass')match.passInput()
}
for(let id of ['pass','shoot','turbo']){
 let b=$(id),held=null
 b.onpointerdown=e=>{if(paused)return;e.preventDefault();held=e.pointerId;b.setPointerCapture(held);action(id,true)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(held===e.pointerId){held=null;action(id,false)}}
}
$('court').onpointerdown=e=>{
 if(paused||match.side!==user)return
 let p=arena.pick(e.clientX,e.clientY,match);if(p)match.passInput(p)
}
const mapping={KeyX:'pass',Space:'shoot',ShiftLeft:'turbo',ShiftRight:'turbo'}
window.onkeydown=e=>{
 if(e.repeat)return
 let k=e.code
 if(mode==='album'){
  if(k==='Escape')$('endcard').click()
  if(k==='ArrowLeft')$('prevcard').click()
  if(k==='ArrowRight')$('nextcard').click()
  return
 }
 if(k==='Escape'||k==='KeyP'){
  if(mode==='match')pause();else if(mode==='pause'||mode==='subs')resume();else if(mode==='help')$('closeHelp').click();else if(mode==='lineup')home()
  return
 }
 if(k==='Enter'&&mode==='ready'){$('go').click();return}
 if(paused)return
 if(k==='KeyB'){resetInput();lineup(true);return}
 e.preventDefault();keys.add(k);if(mapping[k])action(mapping[k],true);move()
}
window.onkeyup=e=>{keys.delete(e.code);if(mapping[e.code])action(mapping[e.code],false);move()}
window.onresize=()=>{if(arena&&page==='match'){arena.resize();draw(0)}}
document.onvisibilitychange=()=>{if(document.hidden&&!paused)pause()}
window.onblur=()=>{if(!paused)pause()}
window.addEventListener('contextmenu',e=>e.preventDefault())
function frame(now){
 requestAnimationFrame(frame)
 if(paused||!match)return
 let dt=clamp((now-last)/1000,0,.105);last=now
 let n=Math.max(1,Math.ceil(dt*60))
 for(let i=0;i<n;i++)match.update(dt/n)
 draw(dt);if(match.done)finish()
}
requestAnimationFrame(frame)

