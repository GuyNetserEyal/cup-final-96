// 1995–96 Israeli BSL regular season: points, rebounds, assists, 3PT.
// https://bsl.org.il/team.asp?TeamId=146 and https://bsl.org.il/team.asp?TeamId=121
// Ratings are game balance estimates. Small samples don't make a center a volume shooter.
export const roster=[
 ['Adi Gordon',9,'PG',182,'Clutch playmaker',[15.7,1.6,5.4,50],94,94,85,99,77,39,38],
 ['Norris Coleman',4,'F',202,'Power scorer',[21.9,5.9,1.7,31.3],83,62,98,65,78,87,85],
 ['Billy Thompson',14,'PF',202,'Rim protector',[15.9,9.1,1,22.2],76,41,97,58,95,99,99],
 ['Papi Turgeman',7,'SG',194,'Ball pressure',[11.7,2.4,3.8,39.5],96,81,76,87,95,56,56],
 ['Doron Shefa',8,'G-F',196,'Catch & shoot',[9.5,1.5,.6,37.5],81,87,79,66,76,48,52],
 ['Oded Kattash',10,'PG',193,'Slashing guard',[11.7,1.8,4.1,46.8],99,91,91,95,80,46,43],
 ['Doron Jamchi',12,'SG',198,'Deep shooter',[17,1.8,1.2,49.4],83,99,89,68,73,48,49],
 ['Tom Chambers',8,'PF',208,'High flyer',[17.7,6.3,2.3,22.7],80,57,98,76,80,88,90],
 ['Radisav Curcic',13,'C',206,'Low-post force',[13.5,6.9,1.5,40],62,47,96,66,85,96,94],
 ['Nadav Henefeld',4,'PF',200,'Defensive anchor',[9,4.6,2.2,33.3],82,58,86,80,99,78,81]
].map(([name,no,pos,cm,style,stats,speed,range,finish,pass,def,reb,block],id)=>({id,team:+(id>=5),name,last:name.split(' ')[1],no,pos,cm,style,stats,speed,range,finish,pass,def,reb,block}))
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lerp=(x,y,t)=>x+(y-x)*t
const rand=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot
const dist=(a,b)=>hyp(a.x-b.x,a.z-b.z),net={x:0,z:1.55},rim=p=>dist(p,net)
const nearest=(a,fn)=>a.reduce((x,y)=>fn(x)<fn(y)?x:y)
const bound=p=>{p.x=clamp(p.x,-7.02,7.02);p.z=clamp(p.z,.5,10.15)}
// The green zone is the half-width, in seconds, on either side of the ideal release.
export const releaseTime=.58, maxCharge=1.12
export const levels={
 easy:{name:'Easy',green:.135,pace:.82,gap:1.85,wait:1.29,accuracy:[.16,.66],block:.48,swipe:.38},
 normal:{name:'Normal',green:.0682,pace:1,gap:1.29,wait:1,accuracy:[.38,.86],block:1,swipe:1},
 hard:{name:'Hard',green:.047,pace:1.09,gap:.96,wait:.82,accuracy:[.57,.97],block:1.35,swipe:1.6}
}
export const shotPower=(t,level=levels.normal)=>clamp(1-Math.abs(t-releaseTime)*.11/level.green,0,1)
export class Match{
 constructor(user,challenge,order,event=()=>{},difficulty='normal'){
  this.level=Object.hasOwn(levels,difficulty)?levels[difficulty]:levels.normal
  this.user=user;this.challenge=challenge;this.order=order.map(a=>a.slice());this.event=event
  this.players=roster.map(d=>({...d,x:0,z:0,vx:0,vz:0,face:0,phase:0,jump:0,reach:0,action:'',act:0,energy:100,points:0,shots:0,made:0,steals:0,boards:0,cd:0,catchTime:-10,hand:1}))
  this.checks=0;this.t=0;this.score=challenge?[65,65]:[0,0];this.time=challenge?25.3:Infinity;this.ot=false;this.shake=0;this.netTime=0;this.clock=18;this.input={x:0,z:0,turbo:false};this.charge=-1;this.ball={x:0,y:1,z:0};this.banner='';this.until=-1;this.refresh();this.reset(challenge?0:user)
 }
 refresh(){this.teams=this.order.map(o=>o.slice(0,3).map(i=>this.players[i]));this.all=this.teams.flat()}
 reset(side){
  // Rotate both CPU reserves at dead balls, then return the starters for crunch time.
  if(!this.challenge&&this.checks>0){
   const rotation={3:[2,3],6:[1,4],9:[2,3],12:[1,4]}[this.checks]
   if(rotation){
    const [a,b]=rotation,order=this.order[1-this.user]
    ;[order[a],order[b]]=[order[b],order[a]]
    this.refresh()
   }
  }
  this.checks++

  this.side=side;this.clear=false;this.charge=-1;this.pending=null;this.state='play';this.clock=18;this.flight=null
  this.line=this.teams[side];this.defense=this.teams[1-side];this.duration=0;this.passes=0;this.pickTime=0
  let guard=nearest(this.line,p=>-p.pass);let wings=this.line.filter(p=>p!==guard)
  let set=[guard,...wings];this.set=set
  let defense=[...this.defense].sort((a,b)=>b.speed-a.speed)
  if(this.challenge&&this.t===0)defense.sort((a,b)=>(b.id===6)-(a.id===6))
  for(let i=0;i<3;i++){
   const p=set[i],d=defense[i]
   p.x=[0,-4.02,4.02][i];p.z=[8.65,4,4.6][i]
   d.x=p.x*.76;d.z=i?p.z*.8:6.55
   p.mark=d;d.mark=p
   for(let a of [p,d]){a.face=i?Math.atan2(-a.x,1.55-a.z):Math.PI;if(a===d)a.face=0;a.vx=a.vz=a.jump=a.reach=a.act=a.cd=0;a.action='';a.catchTime=-10}
  }
  this.take(guard);this.updateBall()
 }
 sub(i,j){
  let o=this.order[this.user],a=this.players[o[i]],b=this.players[o[j]]
  if(i===j||i>=3||j<3)return
  ;[o[i],o[j]]=[o[j],o[i]]
  for(let k of ['x','z','vx','vz','face','mark','act','action','cd','jump','reach','phase','hand','actMax','dunkScale','jumpX','jumpZ','feed']) b[k]=a[k]
  b.catchTime=-10;b.mark.mark=b
  this.set=this.set.map(p=>p===a?b:p)
  for(let key of ['focus','owner','target'])if(this[key]===a)this[key]=b
  if(this.flight?.to===a)this.flight.to=b
  this.refresh();this.line=this.teams[this.side];this.defense=this.teams[1-this.side]
 }
 say(s,seconds=1.05){this.banner=s;this.until=this.t+seconds}
 take(p){
  let change=this.side!==p.team
  this.owner=p;this.side=p.team;this.state='play';this.flight=null;this.charge=-1;this.hold=0;this.aiWait=rand(.9,1.65)*this.level.wait;this.juke=Math.random()<.5?-1:1
  if(change){
   this.clear=rim(p)<6.27;this.clock=18;this.duration=0;this.passes=0
   this.line=this.teams[p.team];this.defense=this.teams[1-p.team];this.set=[p,...this.line.filter(a=>p!==a)]
   this.pickTime=0
   if(this.clear&&p.team===this.user)this.say('Clear behind the arc',1.45)
  }
  this.focus=this.side===this.user?p:p.mark
  this.pickTime=this.t+.27;this.updateBall()
 }
 animate(p,a,t){p.action=a;p.act=p.actMax=t}
 shootDown(){
  if(this.state==='stop'||this.done)return
  if(this.side===this.user){
   if(!this.owner||this.state!=='play')return
   if(this.clear){this.say('Clear behind the arc');return}
   this.charge=0
  }else this.block()
 }
 shootUp(){if(this.charge<0)return;this.shoot(this.charge)}
 passInput(target){
  if(this.done||this.state==='stop')return
  if(this.side!==this.user)return this.steal()
  if(this.state!=='play')return
  let p=this.owner,others=this.line.filter(a=>a!==p)
  let {x,z}=this.input
  this.pass(others.includes(target)?target:nearest(others,a=>{
   let d=dist(p,a)
   return -((a.x-p.x)*x+(a.z-p.z)*z)*3/Math.max(.1,d)-Math.min(2,dist(a,a.mark))*.45+rim(a)*.075+(a.id===this.passer&&this.t-a.lastPass<2.7?1:0)
  }))
 }
 pass(to){
  let p=this.owner;if(!p||p===to)return
  this.charge=-1;this.state='pass';this.passes++;this.passer=p.id;p.lastPass=this.t
  this.flight={from:p,to,start:{x:p.x,z:p.z,y:1.35},t:0,len:.13+dist(p,to)/(14+p.pass*.09)}
  p.face=Math.atan2(to.x-p.x,to.z-p.z);this.animate(p,'pass',.29);this.owner=null;this.event('pass')
 }
 steal(){
  let p=this.focus,a=this.owner
  if(!a||p.cd>0||this.state!=='play')return
  this.animate(p,'steal',.38);p.cd=1.18;this.event('swipe')
  if(dist(p,a)<1.52&&Math.random()<(.28+(p.def-75)*.012+(85-a.pass)*.003)){
   p.steals++;this.say('Steal!');this.take(p);this.event('steal')
  }else if(dist(p,a)<1.8){this.say('Reach missed',.6);p.cd=1.6}
 }
 block(){
  let p=this.focus
  if(p.act>0)return
  this.animate(p,'block',.68);p.cd=.7;this.event('swipe')
  if(this.state==='shot'&&this.flight.t<.23&&dist(p,this.flight.from)<1.85)this.tryBlock(p)
 }
 tryBlock(d){
  const q=this.flight,p=q.from
  if(q.blocked)return
  const quality=Math.max(0,1.93-dist(d,p))*.48+(d.block-60)*.006+(d.cm-p.cm)*.004
  if(Math.random()<clamp(quality,.10,.86)){
    q.blocked=true;q.good=false;q.tx=p.x+rand(-1.5,1.5);q.tz=clamp(p.z+rand(.3,1.7),.8,9.8)
    q.len=.64;q.height=.78;this.say('BLOCKED!',.85);this.event('block')
  }
 }
 shoot(timing,ai=false){
  let p=this.owner;if(!p||this.clear)return
  this.charge=-1;let r=rim(p),three=r>6.25,close=r<2.52,drive=r<1.82&&p.finish>=94
  let d=nearest(this.defense,d=>dist(d,p));let closest=dist(d,p)
  let front=((d.x-p.x)*(-p.x)+(d.z-p.z)*(net.z-p.z))/(Math.max(.2,r)*Math.max(closest,.1))
  let pressure=clamp((2.1-closest)*.64,0,1)*(.46+d.def*.006)*(front<-.1?.5:1)
  let quality=ai?rand(...this.level.accuracy):timing<.13?.46:shotPower(timing,this.level)
  let skill=three?p.range:close?p.finish:(p.range*.5+p.finish*.5)
  let chance=(three?.43:close?.77:.56)+(skill-77)*.006-pressure*(three?.32:.245)+(quality-.52)*.52
  if(r>6.6)chance-=.139*(r-6.6)
  if(p.id===0&&(this.challenge||this.score[0]>=17))chance+=.095
  if(this.t-p.catchTime<1.25)chance+=(p.id===4?.16:p.id===6?.115:.035)+(p.feed-75)*.0018
  if(drive)chance+=.09
  if(p.energy<18)chance-=.085
  if(ai)chance-=.019
  let perfect=!ai&&quality>.89
  if(pressure>.43&&r>6.5)chance-=.15
  let good=perfect&&pressure<.48&&r<6.94?true:Math.random()<clamp(chance,.06,.98)
  let type=drive?'dunk':close?'layup':'shot'
  let len=drive?.57:.61+Math.min(9,r)*.068
  this.flight={from:p,t:0,len,tx:good?0:rand(-.34,.34),tz:good?1.55:1.55+rand(-.24,.36),height:drive?.43:close?.83:1.06+r*.11,good,perfect,value:three?3:2,type,start:{x:p.x,z:p.z,y:p.cm/100+.17}}
  p.jumpX=p.x;p.jumpZ=p.z;p.dunkScale=.5/Math.max(.5,r)
  this.state='shot';this.owner=null;p.shots++;this.animate(p,type,drive?.94:.77);p.face=Math.atan2(-p.x,net.z-p.z);this.event('shot')
  if(!ai)this.say(perfect?'Perfect release':timing<.13?(pressure>.68?'Contested':''):(timing<releaseTime?'Early':'Late'),.67)
  if(d.act>0&&d.action==='block'&&d.act>.13&&closest<1.8)this.tryBlock(d)
  else if(!ai&&closest<1.38&&d.cd<=0&&Math.random()<d.block*.0065*this.level.block){
   this.animate(d,'block',.61)
   if(closest<1.08&&Math.random()<(perfect?.07:.25)*this.level.block)this.tryBlock(d)
  }
 }
 updateBall(){
  let b=this.ball,p=this.owner,f=this.flight
  if(p){
   const q=Math.abs(Math.sin(this.t*7.1)),loading=this.charge>=0?clamp(this.charge*4,0,1):0
   const side=(.41-.32*loading)*p.hand,front=.29
   b.x=p.x+Math.cos(p.face)*side+Math.sin(p.face)*front
   b.z=p.z-Math.sin(p.face)*side+Math.cos(p.face)*front
   b.y=(.15+q*.96)*(1-loading)+(p.cm*.01-.07)*loading
  }else if(f){
   let t=clamp(f.t/f.len,0,1),a=f.start,end=f.to||{x:f.tx,z:f.tz,y:3.05}
   let pass=this.state==='pass',jump=this.state==='shot',bb=this.state==='bounce'
   if(jump)t=clamp((f.t-.145)/(f.len-.145),0,1)
   b.x=a.x+(end.x-a.x)*t;b.z=a.z+(end.z-a.z)*t
   b.y=a.y+((pass?1.22:bb?1.54:f.blocked?1.2:3.05)-a.y)*t+(f.height||.35)*4*t*(1-t)
   if(jump&&f.t<.145)b.y=1.28+(a.y-1.28)*f.t/.145
   if(jump&&f.type==='dunk'&&!f.blocked){
    let s=clamp(f.t/.42,0,1),t=1-(1-s)**2
    b.x=lerp(a.x,f.tx,t);b.z=lerp(a.z,f.tz,t)
    b.y=1.35+2.04*Math.sin(s*1.57)-.34*clamp((f.t-.42)/.15,0,1)
   }
   if(this.state==='stop')b.y=Math.max(.18,3.05-Math.pow(f.t-f.len,2)*7)
  }
 }
 finish(){
  if(this.score[0]===this.score[1]){this.ot=true;this.time=Infinity;this.say('Tie · Next basket wins',2);this.event('buzzer');this.reset(1-this.side);return}
  this.done=true;this.charge=-1;this.event('over')
 }
 stop(side,reason,delay=.94){
  this.clock=Math.max(0,this.clock);this.state='stop';this.resumeAt=this.t+delay;this.next=side;this.charge=-1
  if(reason)this.say(reason,delay)
 }
 flightStep(dt){
  let f=this.flight;f.t+=dt;this.updateBall()
  if(f.t<f.len)return
  if(this.state==='pass'){
    f.to.catchTime=this.t;f.to.feed=f.from.pass
    this.take(f.to)
    if(this.side!==this.user)this.aiWait=rand(.65,1.23)*this.level.wait
    this.event('catch')
  }else if(this.state==='shot'){
   if(f.good){
    let p=f.from;this.score[p.team]+=f.value;p.made++;p.points+=f.value
    this.netTime=.47;this.shake=f.type==='dunk'?.25:.075
    this.stop(1-p.team,(f.type==='dunk'?'Slam!  ':f.perfect?'Swish!  ':'')+p.last+' +'+f.value,1.28)
    this.event(f.type==='dunk'?'dunk':'swish')
   }else{
    if(!f.blocked)this.event('rim')
    if(this.time<=0){this.finish();return}
    this.state='bounce';this.flight={from:f.from,t:0,len:f.blocked?.32:.62,tx:f.tx+rand(-2,2),tz:clamp(f.tz+rand(.4,2),.9,9.8),height:f.blocked?.3:.67,start:{...this.ball}}
    boundBounce(this.flight)
   }
  }else if(this.state==='bounce'){
   const rank=this.all.map(p=>({p,w:dist(p,this.ball)-p.reb*.016-rand(0,.86)-(p.team===this.side?0:.45)})).sort((a,b)=>a.w-b.w)
   let winner=rank[0].p;winner.boards++;winner.catchTime=-9
   this.animate(winner,'board',.3)
   this.clock=18;this.say(winner.last+' rebound',.84)
   this.take(winner);this.event('catch')
  }
 }
 move(p,dx,dz,speed,dt,look){
  if(p.action==='dunk'&&p.act>0){
   let travel=clamp((p.actMax-p.act)/.45,0,1)
   let t=1-(1-travel)**2
   p.x=lerp(p.jumpX,p.jumpX*p.dunkScale,t);p.z=lerp(p.jumpZ,net.z+(p.jumpZ-net.z)*p.dunkScale,t)
   p.vx=0;p.vz=0;return
  }
  if(p.act>0&&['shot','block','pass','dunk','layup'].includes(p.action))speed*=.13
  let m=Math.max(1,hyp(dx,dz)),acc=1-Math.exp(-dt*13)
  p.vx+=(dx*speed/m-p.vx)*acc;p.vz+=(dz*speed/m-p.vz)*acc
  p.x+=dt*p.vx;p.z+=dt*p.vz;bound(p)
  let v=hyp(p.vx,p.vz);p.phase+=dt*v*3.9
  if(p.act<.05||p.action==='steal'){
   let phi=look?Math.atan2(look.x-p.x,look.z-p.z):v>.4?Math.atan2(p.vx,p.vz):p.face
   p.face+=Math.atan2(Math.sin(phi-p.face),Math.cos(phi-p.face))*Math.min(1,dt*15)
  }
 }
 think(p,dt){
  let {x,z,turbo}=this.input,control=p===this.focus
  let speed=(2.73+p.speed*.024)*(.88+Math.min(p.energy,60)*.002)
  // Only the opposing team changes pace. The user's teammates keep their normal ratings.
  const cpu=p.team!==this.user,hard=cpu&&this.level===levels.hard
  if(cpu)speed*=this.level.pace
  if(control&&(x||z)&&this.state!=='pass'&&this.state!=='stop'){
    if(turbo&&p.energy>2){speed*=1.36;p.energy=Math.max(0,p.energy-dt*14)}
    if(this.charge>=0)speed*=.35
    if(p===this.owner&&Math.abs(x)>.45)p.hand=x>0?-1:1
    this.move(p,x,z,speed,dt,p===this.owner?this.charge>=0?net:null:this.ball);return
  }
  if(this.state==='stop'){this.move(p,0,0,0,dt,net);return}
  if(this.state==='shot'||this.state==='bounce'){
    let point=this.state==='bounce'?{x:this.flight.tx,z:this.flight.tz}:net
    let push=this.state==='bounce'||p.reb>=75||p.team!==this.side
    this.move(p,point.x-p.x,point.z-p.z,push?speed*.7:1,dt,this.ball)
    return
  }
  if(control&&p.team===this.side){this.move(p,0,0,0,dt,net);return}
  let gx,gz,look=net
  if(p===this.owner){
   let r=rim(p)
   if(this.clear){gx=p.x*.92;gz=9.1}
   else if(this.challenge&&!this.ot&&p.id===0&&this.checks===1&&this.score[1]===65&&this.passes===0&&this.time>4.3){
    // Isolation: the ball handler waits outside the arc, then drives the gap.
    gx=2.7*Math.sin(this.t*1.13);gz=8.36+.22*Math.sin(this.t*1.67);speed*=.72
   }
   else{
    let finalDrive=this.challenge&&!this.ot&&p.id===0&&this.checks===1&&this.score[1]===65&&this.passes===0
    let q=finalDrive?4.95-this.time:this.hold,driving=finalDrive||p.range<78||this.aiWait>1.15*this.level.wait||r<5.7
    // On Hard, read the defense without disrupting the scripted last possession.
    if(hard&&!finalDrive&&q>.38&&this.time>1.3&&this.clock>1.3){
      const space=a=>Math.min(...this.defense.map(d=>dist(a,d)))
      if(r>6.25&&r<6.83&&p.range>=85&&space(p)>1.7){this.shoot(.55,true);return}
      if(this.passes<2&&space(p)<1.35){
       const open=this.line.filter(a=>a!==p&&space(a)>1.86&&(rim(a)<2.45||(rim(a)>6.25&&rim(a)<7.15&&a.range>=80)))
       if(open.length){this.pass(nearest(open,a=>-space(a)));return}
      }
    }
    if(q<.58||(!driving&&r>6.31)){gx=p.x+this.juke*1.6;gz=r>6.9?p.z-.88:p.z+.07}
    else {gx=this.juke*(r>3.6?1.56:.57);gz=2.28}
    if(r<1.45||q>this.aiWait+(driving?1.04:0)||this.clock<1||this.time<1.1){
     let mate=nearest(this.line.filter(a=>a!==p),a=>-dist(a,a.mark)-a.finish/80+rim(a)*.15)
     if(!finalDrive&&this.passes<2&&r>2.15&&this.clock>3&&this.time>3&&(dist(mate,mate.mark)>1.6||Math.random()<.42)){this.pass(mate);return}
     this.shoot(.55,true);return
    }
   }
   speed*=.78
  }else if(p.team===this.side){
    let a=this.owner||this.flight.to
    let sign=this.set.filter(x=>x!==a)[0]===p?-1:1
    let post=p.range<76
    let cut=post&&((this.duration+(sign===1?0:3))%6>3.15)
    gx=sign*(cut?1.62:post?4.0:5.74);gz=cut?2.5:post?4.48:4.84+Math.sin(this.duration*1.2+p.id)*.63
    if(Math.sign(a.x)===sign&&Math.abs(a.x)>2.55){
     if(a.z<5.5){gx=sign*2;gz=8.13}else{gx=sign*4.7;gz=2}
    }
    if(this.clear){
     gx=sign*3.38;gz=7.85
    }else if(this.challenge&&!this.ot&&this.checks===1&&a.id===0){
     gx=sign*4.6;gz=3.05
    }
    if(p===this.flight?.to){gx=p.x;gz=p.z}
    speed*=.75;look=a
  }else{
    let a=p.mark,r=Math.max(.1,rim(a))
    let gap=a===this.owner?(control?1.1:cpu?this.level.gap:1.29):1.56
    if(cpu&&a!==this.owner)gap+=(this.level.gap-1.29)*.6
    if(this.clear)gap=2.1
    gx=a.x*(1-gap/r);gz=a.z+(net.z-a.z)*gap/r
    if(hard&&a===this.owner&&!this.clear){
      // Defenders shade toward a drive but can still be beaten by a change of direction.
      gx+=a.vx*.105;gz+=a.vz*.105
    }
    if(a!==this.owner&&this.owner&&rim(this.owner)<2.9){gx*=.79;gz=Math.min(gz,3.2)}
    look=a;speed*=control?.91:.67+p.def*.0011
    if(p.action==='steal'&&p.cd>.68)speed*=.28
    if(a===this.owner&&!control&&dist(p,a)<1.08&&p.cd<=0&&this.hold>1.2&&this.charge<0&&Math.random()<dt*.34*(cpu?this.level.swipe:1)){
     p.cd=2.4;this.animate(p,'steal',.31)
     if(Math.random()<.16+(p.def-80)*.009){this.take(p);p.steals++;this.say(p.last+' steals');this.event('steal');return}
    }
  }
  this.move(p,(gx-p.x)*1.5,(gz-p.z)*1.5,speed,dt,look)
 }
 update(dt){
   if(this.done)return
   this.t+=dt;this.netTime=Math.max(0,this.netTime-dt);this.shake=Math.max(0,this.shake-dt)
   if(this.state==='stop'&&this.t>=this.resumeAt){
    if(this.time<=0||this.ot&&this.score[0]!==this.score[1]||!this.challenge&&Math.max(...this.score)>=21){this.finish();return}
    this.reset(this.next);return
   }
   if(this.state!=='stop'){
    const oldTime=this.time
    this.time=Math.max(0,this.time-dt)
    if(this.challenge&&!this.ot&&this.time<5&&Math.ceil(oldTime)!==Math.ceil(this.time))this.event(this.time<=0?'buzzer':'tick')
    this.hold+=dt;this.duration+=dt
    if(this.time<=0&&this.state!=='shot'){this.finish();return}
    if(this.state==='play'||this.state==='pass'){
     if(!this.challenge||this.ot)this.clock-=dt
     if(this.clock<=0&&(!this.challenge||this.ot)){this.event('buzzer');this.stop(1-this.side,'Shot clock');return}
    }
   }
   if(this.charge>=0){this.charge+=dt;if(this.charge>maxCharge)this.shoot(maxCharge)}
   if(this.owner&&this.clear&&rim(this.owner)>6.3){this.clear=false;this.say('Ball live',.62);this.hold=0}
   if(this.owner&&this.side!==this.user&&this.t>=this.pickTime&&this.focus.act<=0){
    let d=nearest(this.defense,p=>dist(p,this.owner))
    if(dist(d,this.owner)+.68<dist(this.focus,this.owner)){
      let old=this.focus,a=d.mark
      this.focus=d;d.mark=this.owner;this.owner.mark=d;old.mark=a;a.mark=old
      this.pickTime=this.t+.48
    }
   }
   for(let p of this.players){
    p.act=Math.max(0,p.act-dt);p.cd=Math.max(0,p.cd-dt)
    if(!p.act)p.action=''
    let wave=p.act>0?Math.sin(Math.PI*(1-p.act/p.actMax)):0
    p.jump=wave*({dunk:.98,layup:.64,shot:.43,block:.65,board:.28}[p.action]||0)
    p.reach=clamp(wave*2,0,1)
    if(!this.all.includes(p)){p.energy=Math.min(100,p.energy+dt*4);continue}
    let vel=hyp(p.vx,p.vz)
    p.energy=clamp(p.energy+dt*(this.state==='stop'?1.4:vel<1?1.08:vel>3.3?-1.44:-.4),0,100)
    this.think(p,dt)
   }
   for(let i=0;i<6;i++)for(let j=0;j<i;j++){
    let p=this.all[i],q=this.all[j],d=dist(p,q)
    if(d<.79){
      let k=(.79-d)*.51/Math.max(.01,d),x=(p.x-q.x)*k,z=(p.z-q.z)*k
      p.x+=x;p.z+=z;q.x-=x;q.z-=z;bound(p);bound(q)
    }
   }
   if(this.flight&&this.state!=='stop')this.flightStep(dt)
   else this.updateBall()
 }
}
function boundBounce(f){f.tx=clamp(f.tx,-6.9,6.9);f.tz=clamp(f.tz,.9,10)}
