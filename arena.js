import {clamp,releaseTime,maxCharge} from './sim.js?v=levels1'
const {sin,cos,PI,hypot,abs,max,min,round,floor}=Math,TAU=2*PI
const lerp=(a,b,t)=>a+(b-a)*t
const colors=new Map()
function lit(hex,f){
 let i=round(f*14),key=hex+i
 if(!colors.has(key)){
  const n=parseInt(hex.slice(1),16)
  colors.set(key,'rgb('+[n>>16,n>>8&255,n&255].map(c=>clamp(c*i/14|0,0,255)).join(',')+')')
 }
 return colors.get(key)
}
const V=(x,y,z)=>({x,y,z})
const mid=(a,b,t=.5)=>V(lerp(a.x,b.x,t),lerp(a.y,b.y,t),lerp(a.z,b.z,t))
const point=(a,x,y,z)=>V(a.x+x,a.y+y,a.z+z)
const unit=a=>{let d=hypot(a.x,a.y,a.z)||1;return V(a.x/d,a.y/d,a.z/d)}
const cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)
function paint(c,f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function poly(c,points,f,s,w){c.beginPath();for(let p of points)c.lineTo(p.x,p.y);c.closePath();paint(c,f,s,w)}
function oval(c,x,y,w,h,f,s,line){c.beginPath();c.ellipse(x,y,max(.01,w),max(.01,h),0,0,TAU);paint(c,f,s,line)}
function label(c,s,x,y,sz,color,font='Barlow',stroke=0){
 c.textAlign='center';c.textBaseline='middle';c.font=(font==='Barlow'?'700 ':'')+sz+'px '+font+',sans-serif'
 if(stroke){c.lineWidth=stroke;c.strokeStyle='#050924';c.strokeText(s,x,y)}
 c.fillStyle=color;c.fillText(s,x,y)
}
function line(c,a,b,col,w=1){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);paint(c,null,col,w)}
export class Arena{
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.resize()
 }
 resize(){
  let w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight
  const portrait=w/h<1.05
  const ratio=clamp(min(1370/w,1050/h),.52,Math.min(devicePixelRatio||1.5,2.5))
  this.scale=ratio
  this.w=this.canvas.width=round(w*ratio);this.h=this.canvas.height=round(h*ratio);this.tall=portrait
  this.c.imageSmoothingEnabled=false
  this.cz=portrait?16:18;this.cy=portrait?14:9.2
  let a=Math.atan2(this.cy-1,this.cz-5);this.si=sin(a);this.co=cos(a)
  let top=portrait?.208:.174,bottom=portrait?.735:.919
  let v=(y,z)=>((this.cy-y)*this.co-(this.cz-z)*this.si)/((this.cz-z)*this.co+(this.cy-y)*this.si)
  this.f=this.h*(bottom-top)/(v(0,10.35)-v(4.56,1))
  this.center=this.h*top-this.f*v(4.56,1)
  this.cx=this.w/2;this.extra=round(max(this.w*.22,this.f*.51))
  this.scenery=document.createElement('canvas');this.scenery.width=this.w+2*this.extra;this.scenery.height=this.h+round(this.h*.15)
  this.picking=[];this.camX=this.shift=0;this.zoom=1;this.build()
 }
 // Perspective projection in world meters with a pitching camera
 project(x,y,z){
  let d=(this.cz-z)*this.co+(this.cy-y)*this.si,k=this.f/max(1,d)
  return {x:this.cx+x*k,y:this.center+((this.cy-y)*this.co-(this.cz-z)*this.si)*k,k,d}
 }
 P(a){return this.project(a.x,a.y,a.z)}
 circle(c,x,z,r,start,end,f,s,w=1,y=0){
  c.beginPath();let n=r<1?28:92
  for(let i=0;i<=n;i++){let b=lerp(start,end,i/n),p=this.project(x+cos(b)*r,y,z+sin(b)*r);c.lineTo(p.x,p.y)}
  paint(c,f,s,w)
 }
 build(){
  let seed=7831
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  let c=this.scenery.getContext('2d'),W=this.scenery.width,H=this.h
  this.cx=W*.5
  const R=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(round(x),round(y),Math.ceil(w),Math.ceil(h))}
  let base=this.project(0,0,-1.78),board=this.project(0,.86,-1.78)
  const floorY=base.y,sky=c.createLinearGradient(0,0,0,floorY)
  sky.addColorStop(0,'#040722');sky.addColorStop(.51,'#0d1737');sky.addColorStop(1,'#141d40')
  R(0,0,W,this.scenery.height,sky)
  for(let j=18;j>=0;j--){
   let s=board.k*.23*(1-j*.024),y=base.y-board.k*(1.04+j*.37)
   if(y< -s*3)continue
   R(0,y+s*.4,W,s*.46,j%2?'#172147':'#252950')
   let pal=['#f03739','#ffeae3','#ae242f','#ff472e','#d2293e','#efebef','#2c355c','#751c31','#730f20','#d23a39']
   for(let i=-floor(W/(2*s*1.75))-3;i<W/(2*s*1.75)+3;i++){
    let x=W/2+(i+(j%2)*.54)*s*1.75
    if(abs(i)%19<2){R(x,y,s*1.83,s*.2,'#585974');continue}
    let color=i<0?pal[floor(rnd()*pal.length)]:['#fabe2e','#ffe768','#ffaf16','#3952a9','#3e4996','#e4ba4d','#e8e6d7','#daa225','#374896'][floor(rnd()*9)]
    let skin=['#eaad85','#a8694e','#db9671','#fac997','#b87355'][floor(rnd()*5)]
    let yy=y-rnd()*.4*s
    c.globalAlpha=clamp(.93-j*.065,.18,.83)
    R(x,yy,1.4*s,s*1.15,color);R(x+.2*s,yy-.71*s,s*.87,s*.85,skin);R(x+.15*s,yy-.87*s,s*.96,.34*s,'#191324')
    if(rnd()<.25)R(x,yy-.87*s,s*1.35,s*.29,color)
    if(rnd()<.23){R(x-.15*s,yy-.97*s,.28*s,s*1.46,skin);R(x+s*1.35,yy-.89*s,.24*s,s*1.4,skin)}
    if(rnd()<.3)R(x+s*.43,yy+.27*s,s*.45,s*.37,'#fff')
    R(x+s*1.16,yy,s*.25,s,'#060e3899')
   }
   c.globalAlpha=1
   if(j===5||j===11){R(0,y-s*1.6,W,s*.98,'#080d28');R(0,y-s*1.14,W,s*.18,'#55639a')}
  }
  for(let i=0;i<40;i++){let x=rnd()*W,y=rnd()*board.y;R(x,y,2,2,'#fff8c4');R(x-2,y,7,1,'#bac8ff90')}
  for(let side of [-1,1]){
   let k=board.k,tx=board.x+side*k*5.8,ty=board.y-k*1.62
   c.save();c.translate(tx,ty);c.rotate(side*.028)
   R(-k*2.5,-k*.45,k*5,k*.83,side===1?'#eaae0b':'#ba1532')
   label(c,side===1?'M A C C A B I':'H A P O E L',0,0,k*.55,side===1?'#112468':'#fff','Anton')
   c.restore()
  }
  R(0,floorY-3,W,this.scenery.height,'#122e68')
  const g=(a,f,s,w)=>poly(c,a.map(([x,z])=>this.project(x,0,z)),f,s,w)
  const quad=(l,r,t,b,f)=>g([[l,t],[r,t],[r,b],[l,b]],f)
  quad(-9.4,9.4,-1.79,14.2,'#123e83');quad(-8.25,8.25,-1.32,13.3,'#123776')
  let woods=['#de9954','#f2b865','#e9ad63','#f3bd76','#eda85c','#efb168','#e7a25a','#f5c480','#f3b26c']
  c.save()
  const field=[[-7.5,0],[7.5,0],[7.5,13],[-7.5,13]]
  g(field,'#e7ad6d');c.clip()
  for(let j=0;j<60;j++){
    let z=j*.22
    for(let x=-10+rnd()*1.7;x<7.6;){
      let r=x+1.1+rnd()*1.45
      quad(x,r,z,z+.225,woods[floor(rnd()*woods.length)])
      quad(x,x+.015,z,z+.221,'#bb763e8a')
      for(let k=0;k<3;k++){
       let l=lerp(x,r,rnd()*.7),t=z+rnd()*.21
       quad(l,lerp(l,r,rnd()),t,t+.014,rnd()>.4?'#ffdd9c89':'#8c52253d')
      }
      x=r
    }
  }
  let sheen=c.createLinearGradient(0,floorY,0,H)
  sheen.addColorStop(0,'#fffbe02c');sheen.addColorStop(.54,'#ffe9a852');sheen.addColorStop(1,'#ce702e35')
  R(0,0,W,this.scenery.height,sheen)
  let white='#fffbea',lw=max(2,base.k*.061)
  g([[-3,0],[-1.8,5.8],[1.8,5.8],[3,0]],'#1751a8ee',white,lw)
  g([[-2.85,.1],[-1.7,5.72],[1.7,5.72],[2.85,.1]],'#164392b0')
  this.circle(c,0,5.8,1.8,0,PI,'#fbc4814a',white,lw)
  c.setLineDash([.32*base.k,.21*base.k]);this.circle(c,0,5.8,1.8,PI,TAU,null,white,lw);c.setLineDash([])
  for(let s of [-1,1])for(let z of [1.3,2.25,3.25,4.31]){
   let x=s*(3-1.2*z/5.8);line(c,this.project(x,0,z),this.project(x+s*.26,0,z),white,lw)
  }
  for(let x of [-6.25,6.25])line(c,this.project(x,0,0),this.project(x,0,1.55),white,lw)
  this.circle(c,0,1.55,6.25,0,PI,null,white,lw)
  for(let side of [-1,1]){
    const o=this.project(5*side,0,7.48);c.save();c.translate(o.x,o.y);c.transform(1,0,.22*side,.64,0,0);c.globalAlpha=.67
    label(c,'★  3 ON 3  ★',0,0,o.k*.47,'#a1572c','Anton');c.restore()
  }
  let mc=this.project(0,0,10.24)
  c.save();c.translate(mc.x,mc.y);c.transform(1,0,-.18,.68,0,0)
  c.globalAlpha=.56;label(c,"CUP FINAL ’96",0,0,mc.k*.86,'#9f582d','Anton');c.restore()
  for(let x of [-6.6,-4.3,3.89,6.4])for(let i=0;i<80;i++){
    let z=rnd()*12,l=x+rnd()*.95
    quad(l,l+rnd()*.86,z,z+.03+rnd()*.19,'#fffbd325')
  }
  c.restore();g(field,null,white,lw*1.2)
  for(let side of [-1,1]){
   let o=this.project(4.73*side,0,-.82);c.save();c.translate(o.x,o.y);c.transform(1,0,side*.15,.56,0,0)
   label(c,'Y A D   E L I Y A H U',0,0,o.k*.61,'#f1f2ff','Anton');c.restore()
  }
  for(let i=-8;i<8;i++){
    let x=board.x+board.k*4.82*i,y=board.y+board.k*.025
    R(x,y,board.k*4.82,base.y-y,['#ce2140','#fff3ce','#112452','#efba18'][((i%4)+4)%4])
    let headline=['JERUSALEM','CUP FINAL  ’96','★  3 ON 3  ★','TEL AVIV'][((i%4)+4)%4]
    label(c,headline,x+board.k*2.41,y+board.k*.412,board.k*.532,i%2?'#17265b':'#fff','Anton')
    R(x,y,.04*board.k,base.y-y,'#080e26')
  }
  R(0,board.y-1,W,2,'#c7cde0')
  this.cx=this.w/2
 }
 hoop(c,g){
  let p=this.project(0,3.05,1.55),k=p.k
  const at=(x,y,z)=>this.project(x,y,z)
  let foot=at(0,0,-.72),pole=at(0,3.15,-.72),front=at(0,3.16,1.08)
  line(c,foot,pole,'#0a122e',k*.49);line(c,pole,front,'#b9c9d9',k*.29)
  line(c,foot,at(0,2.05,-.72),'#0a2159',k*.87)
  line(c,at(-.36,.14,-.72),at(-.36,2,-.72),'#395799',k*.13)
  let pc=at(0,1,-.57);label(c,'96',pc.x,pc.y,k*.46,'#dce1f2','Anton')
  for(let i of [-1,1])line(c,at(i*.18,2.2,-.72),at(i*.74,3.28,1.08),'#bcd5df',k*.085)
  let timer=at(0,4.49,1.07)
  c.fillStyle='#111426';c.fillRect(timer.x-k*.53,timer.y-k*.29,k*1.06,k*.6)
  label(c,g.challenge&&!g.ot?g.time.toFixed(1):max(0,Math.ceil(g.clock)),timer.x,timer.y,k*(g.challenge&&!g.ot?.39:.52),'#ff5025','Anton')
  const rect=(w,top,bottom,fill,col,lw)=>poly(c,[at(-w,top,1.1),at(w,top,1.1),at(w,bottom,1.1),at(-w,bottom,1.1)],fill,col,lw*k)
  rect(1.05,4.14,2.9,'#d4eeff70','#142345',.138);rect(1.05,4.14,2.9,null,'#f6fbff',.069)
  rect(.337,3.57,3.066,'#d2eeff20','#fafaff',.055)
  line(c,at(-1.06,2.87,1.1),at(1.06,2.87,1.1),'#143779',k*.09)
  line(c,at(0,3.05,1.08),at(0,3.05,1.42),'#c63713',k*.125)
  let tug=sin(g.netTime/.47*PI)
  for(let i=0;i<12;i++)for(let s of [-1,1]){
    let ang=i*TAU/12
    line(c,at(.305*cos(ang),3.05,1.55+.305*sin(ang)),at(.197*cos(ang+s*.95),2.55-.24*tug,1.55+.19*sin(ang+s*.95)+.14*tug),'#f4f8ffd4',k*.019)
  }
  this.circle(c,0,1.55+.14*tug,.2,0,TAU,null,'#fff',.028*k,2.55-.24*tug)
  this.circle(c,0,1.55,.32,0,TAU,null,'#882810',.092*k,3.05)
  this.circle(c,0,1.55,.32,0,TAU,null,'#ff5b08',.057*k,3.065)
 }

 // Tapered limb meshes built around an arbitrary 3D axis. Sort the visible faces
 // from back to front. Shared flat lighting keeps the arcade silhouettes legible.
 tube(c,a,b,ra,rb,color,aspect=1){
  let n=unit(V(b.x-a.x,b.y-a.y,b.z-a.z)),u=unit(cross(n,abs(n.z)>.91?V(0,1,0):V(0,0,1))),v=cross(n,u)
  let A=[],B=[],shade=[],steps=8
  const camera=unit(V(-a.x,this.cy-a.y,this.cz-a.z))
  for(let i=0;i<steps;i++){
    let t=TAU*i/steps,X=cos(t),Y=sin(t)
    let x=u.x*X+v.x*Y*aspect,y=u.y*X+v.y*Y*aspect,z=u.z*X+v.z*Y*aspect
    A.push(this.P(point(a,x*ra,y*ra,z*ra)));B.push(this.P(point(b,x*rb,y*rb,z*rb)))
    let m=cos(t+PI/steps),l=sin(t+PI/steps)
    x=u.x*m+v.x*l;y=u.y*m+v.y*l;z=u.z*m+v.z*l
    shade.push({light:clamp(.83-x*.29+y*.31+z*.2,.47,1.29),visible:x*camera.x+y*camera.y+z*camera.z>-.17})
  }
  let top=(a.y-b.y)*camera.y+(a.z-b.z)*camera.z+(a.x-b.x)*camera.x>0
  poly(c,top?B:A,lit(color,.8))
  for(let i=0;i<steps;i++){
   if(!shade[i].visible)continue
   let j=(i+1)%steps,col=lit(color,shade[i].light)
   poly(c,[A[i],B[i],B[j],A[j]],col,col,.53)
  }
  poly(c,top?A:B,lit(color,1.03))
 }
 player(c,p,g){
  const guard=p.pos.includes('G'),big=p.pos==='C'||p.pos==='PF'||p.pos==='F',width=p.pos==='C'?1.16:big?1.06:guard?.94:1
  const shirt=p.team?'#ffce21':'#eb193c',shorts=p.team?'#ffc219':'#d51130',trim=p.team?'#143997':'#fff6ee'
  const skin=['#d69160','#975034','#80442f','#be7149','#edb182','#e3a376','#c98255','#f2b584','#daa078','#ce8759'][p.id]
  const hair=['#2a1820','#281f24','#261c1e','#2a1a17','#5f3927','#241a21','#3b241f','#9a532b','#271a24','#503529'][p.id]
  const running=clamp(hypot(p.vx,p.vz)/3.3,0,1),stride=sin(p.phase)*running
  const a=p.face,C=cos(a),S=sin(a),focus=p===g.focus,def=p.team!==g.side
  const load=p===g.owner&&g.charge>=0?clamp(g.charge/.21,0,1):0
  const lift=p.jump,scale=p.cm/195*1.084
  const bend=(.07+.09*def+.07*running+.12*load)*(1-min(1,lift*4))
  const sy=(abs(cos(p.phase))*.064*running+.009*sin(g.t*4+p.id))-bend
  const Q=(x,y,z)=>V(p.x+scale*(C*x*width+S*z),scale*y+lift,p.z+scale*(C*z-S*x*width))
  let list=[]
  const add=(at,draw,adjust=0)=>{list.push({depth:this.P(at).d+adjust,draw})}
  const limb=(a,b,r,s,col,offset=0,ratio=1)=>add(mid(a,b),()=>this.tube(c,a,b,r*scale,s*scale,col,ratio),offset)
  const dot=(a,r,h,col,offset=0)=>add(a,()=>{
    let t=this.P(a),k=t.k*scale
    oval(c,t.x,t.y,r*k,h*k,lit(col,.81));oval(c,t.x-r*k*.14,t.y-h*k*.14,r*k*.79,h*k*.82,col)
  },offset)
  let lean=def?.155:.055+.12*running,up=1.55+sy
  const waist=Q(0,1.04+sy,0),chest=Q(0,up,lean)
  // Each leg bends through hip, knee and ankle to keep the planted shoe at court level.
  for(let side of [-1,1]){
    const s=side,phase=sin(p.phase+s*PI*.5),legUp=running*max(0,phase)*.245
    let hip=Q(s*.133,.945+sy,0)
    let ankle=Q(s*(.16+.105*def+.052*running),.114+legUp,-s*.355*stride-.04+lift*s*.19)
    let knee=Q(s*(.17+.13*def),.518+sy*.47+legUp*.5,.071+.75*bend-.14*s*stride+lift*.25)
    let toe=point(ankle,C*s*.057+S*.215,-.049,-S*s*.057+C*.215)
    limb(hip,knee,.152,.095,skin)
    limb(knee,mid(knee,ankle,.49),.091,.085,skin)
    limb(mid(knee,ankle,.46),ankle,.089,.061,'#fff7e7')
    limb(mid(knee,ankle,.53),mid(knee,ankle,.59),.091,.09,trim,-.01)
    dot(knee,.099,.094,skin)
    if(big&&s===-1)limb(mid(hip,knee,.82),mid(knee,ankle,.22),.104,.101,'#19213a',-.021)
    let hem=mid(hip,knee,.645)
    limb(point(hip,0,.05,0),hem,.166,.146,shorts,-.05)
    limb(mid(hip,knee,.55),hem,.153,.147,trim,-.085)
    const shoe=p.id%3===1?'#212541':'#fffaf2'
    limb(point(ankle,0,-.037,0),point(toe,0,-.018,0),.098,.089,'#172041')
    limb(ankle,toe,.106,.091,shoe,-.045)
    limb(mid(ankle,toe,.26),mid(ankle,toe,.42),.112,.106,trim,-.075)
  }
  limb(Q(0,.87+sy,0),waist,.246*width,.219*width,shorts,.012,.76)
  limb(waist,chest,.215*width,.323*width,shirt,0,.66)
  limb(Q(0,1.03+sy,0),Q(0,1.075+sy,.012),.22*width,.221*width,trim,-.03,.7)
  let neck=Q(0,up+.11,lean+.026)
  limb(chest,neck,.108,.094,skin,-.015)
  limb(Q(0,up-.026,lean),Q(0,up+.027,lean),.149,.118,trim,-.032)
  // Jersey surface, piping and facing-dependent number
  let facing=C>0?1:-1
  for(let side of [-1,1]){
    let a=Q(side*.2,1.06+sy,0),b=Q(side*.292,up,lean)
    limb(a,b,.023,.027,trim,-.012)
  }
  add(Q(0,up-.218,lean*.58+facing*.166),()=>{
    let a=this.P(Q(0,up-.2,lean*.62+facing*.188)),k=a.k*scale
    c.save();c.translate(a.x,a.y);c.transform(max(.3,abs(C)),S*facing*.24,0,1,0,0)
    label(c,p.no,0,0,k*.245,trim,'Anton',.014*k)
    c.restore()
  },-.065)
  const head=Q(0,up+.235,lean+.05)
  add(head,()=>{
    let f=this.P(head),k=f.k*scale,w=k*.15,h=k*.187
    oval(c,f.x,f.y,w,h,lit(skin,.71));oval(c,f.x-w*.08,f.y-h*.05,w*.92,h*.94,skin)
    if(C>-.33){
     oval(c,f.x+S*w*.79,f.y+h*.17,.039*k,.041*k,lit(skin,1.08))
     for(let side of [-1,1]){
      let pos=this.P(point(head,C*.056*side+S*.132,.028,-S*.056*side+C*.132))
      if(C>.54||side*S<0)line(c,{x:pos.x-k*.023,y:pos.y},{x:pos.x+k*.024,y:pos.y},'#3a2324',max(1,k*.02))
     }
     if(C>.18){let mouth=this.P(point(head,S*.126,-.072,C*.126));line(c,{x:mouth.x-k*.039,y:mouth.y},{x:mouth.x+k*.04,y:mouth.y},'#8f4535',1)}
    }
    let hpos=point(head,-S*.034,.092,-C*.034)
    let hs=this.P(hpos)
    oval(c,hs.x,hs.y,w*1.04,h*(C<0?.86:.64),hair)
    oval(c,hs.x-w*.12,hs.y-h*.25,w*.81,h*.4,lit(hair,1.36))
    if(guard){let pt=this.P(point(head,0,.103,0));oval(c,pt.x,pt.y,k*.157,k*.036,trim)}
  },-.046)
  for(let s of [-1,1]){
    let shoulder=Q(s*.282,up-.016,lean),elbow=Q(s*(.35+def*.11),up-.27,lean+.19*s*stride-.056)
    let wrist=Q(s*(.38+def*.27),up-(def?.23:.43)+s*stride*.118,lean+.18+s*stride*.29)
    let reach=p.reach
    if(g.owner===p){
     if(s===p.hand){
       let hand=point(g.ball,0,.13,0)
       hand.y=max(hand.y,.65+sy);wrist=mid(hand,Q(s*.105,up+.39,lean+.32),load)
       elbow=point(mid(wrist,shoulder),C*s*.165,.055,-S*s*.165)
     }else if(load){wrist=mid(wrist,Q(s*.178,up+.3,lean+.29),load);elbow=mid(elbow,Q(s*.33,up-.05,lean+.25),load)}
    }
    if(p.action==='block'||p.action==='board'||p.action==='shot'||((p.action==='layup'||p.action==='dunk')&&s===1)){
      let shoot=p.action==='shot'||p.action==='layup'||p.action==='dunk'
      wrist=mid(wrist,Q(s*(shoot?.12:.29),up+.684,lean+(shoot?.32:.19)),reach)
      elbow=mid(elbow,Q(s*(shoot?.22:.32),up+.253,lean+(shoot?.33:.11)),reach)
    }
    if(['pass','steal'].includes(p.action)){
      wrist=mid(wrist,Q(s*.165,up-.1,lean+.7),reach);elbow=mid(elbow,Q(s*.324,up-.13,lean+.38),reach)
    }
    dot(shoulder,.119,.117,skin)
    limb(shoulder,elbow,.105,.082,skin);dot(elbow,.086,.082,skin)
    limb(elbow,wrist,.087,.055,skin)
    if(s===1)limb(mid(elbow,wrist,.68),mid(elbow,wrist,.87),.075,.067,'#fff6e3',-.04)
    dot(wrist,.075,.09,skin,-.025)
  }
  list.sort((a,b)=>b.depth-a.depth)
  for(let o of list)o.draw()
  let top=this.P(point(head,0,.25,0)),bottom=this.project(p.x,0,p.z)
  this.picking.push({p,x:(bottom.x+top.x)/2,y:(bottom.y+top.y)/2,r:(bottom.y-top.y)*.74})
  if(focus)this.indicator={top,bottom,p}
 }
 ball(c,g){
  let b=g.ball,o=this.P(b),r=o.k*.191
  c.save();c.translate(o.x,o.y);c.rotate(g.t*(g.state==='shot'?10:4))
  let gradient=c.createRadialGradient(-r*.4,-r*.45,1,0,0,r)
  gradient.addColorStop(0,'#ffcd69');gradient.addColorStop(.54,'#ff731b');gradient.addColorStop(1,'#bf3e0e')
  let ink='#361624',lw=max(.9,r*.111)
  oval(c,0,0,r,r,gradient,ink,lw*1.25);c.clip()
  c.beginPath();c.moveTo(0,-r);c.lineTo(0,r);c.moveTo(-r,0);c.lineTo(r,0)
  for(let i of [-1,1]){c.moveTo(-r,i*.3*r);c.quadraticCurveTo(0,i*r,r,i*.3*r)}
  c.strokeStyle=ink;c.lineWidth=lw;c.stroke();c.restore()
  if(abs(b.x)<.34&&abs(b.z-1.55)<.35&&abs(b.y-3.05)<.3)this.circle(c,0,1.55,.32,0,PI,null,'#ff5315',o.k*.065,3.05)
 }
 overlays(c,g){
  let {top,bottom,p}=this.indicator,k=top.k,size=clamp(this.scale*(this.tall?13:16),13,26)/this.zoom
  let y=top.y-size*.63
  poly(c,[{x:top.x,y:y+size*.43},{x:top.x-size*.49,y:y-size*.27},{x:top.x+size*.49,y:y-size*.27}],'#4ff6fc','#0a1631',1.7)
  label(c,p.last.toUpperCase(),bottom.x,bottom.y+size*.98,size,'#fff','Barlow',max(3,size*.24))
  if(g.charge>=0){
   let w=max(80,k*1.72),h=w*.124,x=top.x-w*.5,t=y-h*2.15
   c.fillStyle='#050820';c.fillRect(x-3,t-3,w+6,h+6)
   c.fillStyle='#d44e32';c.fillRect(x,t,w,h)
   c.fillStyle='#ffc038';c.fillRect(x+w*.27,t,w*.51,h)
   const green=g.level.green
   c.fillStyle='#16ed84';c.fillRect(x+w*(releaseTime-green)/maxCharge,t,w*green*2/maxCharge,h)
   c.fillStyle='white';c.fillRect(x+w*clamp(g.charge/maxCharge,0,1)-2,t-3,4,h+6)
  }
  if(g.clear&&g.side===g.user){
   let x=clamp(p.x,-5.4,5.4),z=1.55+Math.sqrt(6.25**2-x**2)
   let a=this.project(x,0,z+.57);label(c,'CLEAR',a.x,a.y,size,'#58fffc','Barlow',3)
  }
 }
 pick(x,y,game){
  let pin=this.edges?.find(t=>hypot(t.x/this.scale-x,t.y/this.scale-y)<29)
  if(pin)return pin.p
  let X=(x*this.scale-this.w/2)/this.zoom+this.w/2+this.camX,Y=(y*this.scale-this.h/2)/this.zoom+this.h/2+this.shift
  return this.picking.map(o=>({...o,d:hypot(X-o.x,Y-o.y)})).filter(o=>o.p.team===game.user&&o.p!==game.owner&&o.d<o.r).sort((a,b)=>a.d-b.d)[0]?.p
 }
 render(g,dt=.016){
   const c=this.c,W=this.w,H=this.h,b=g.ball,focus=g.focus
   let to=this.project(b.x,b.y,b.z),pos=this.project(focus.x,0,focus.z)
   let desired=(pos.x-W/2)*.58+(to.x-W/2)*.42,lim=this.extra-2
   const cam=this.tall?.87:clamp((1.8-W/H)*1.26,.2,.94)
   let tgt=clamp(desired*cam,-lim,lim)
   
   let tz=(this.tall?1.0:1+clamp((W/H-1.55)*.19,0,.115))+clamp((8-b.z)*.019,0,.135)+g.shake*.12
   if(this.tall&&g.state==='play'&&g.side===g.user&&Math.abs(g.owner.x)<2.8)tz-=.04
   if(this.tall){let edge=max(W*.33,abs(pos.x-W/2)-W*.29);tgt=clamp(tgt,-edge,edge)}
   this.camX=lerp(this.camX,tgt,min(1,dt*7.8))
   this.zoom=lerp(this.zoom,tz,min(1,dt*3.8))
   this.shift=lerp(this.shift,clamp((pos.y-H*.6)*.23,-H*.063,H*.052),min(1,dt*4))
   c.save();c.translate(W/2,H/2+(g.shake?sin(g.t*90)*g.shake*10:0));c.scale(this.zoom,this.zoom);c.translate(-W/2-this.camX,-H/2-this.shift)
   c.fillStyle='#060823';c.fillRect(-this.extra,-H*.3,W+2*this.extra,H*1.7)
   c.drawImage(this.scenery,-this.extra,0)
   this.hoop(c,g)
   this.picking=[]
   for(let p of g.all){
    this.circle(c,p.x,p.z,.52,0,TAU,'#4c201e44')
    this.circle(c,p.x,p.z,.34,0,TAU,'#2a121e3c')
    if(p===focus){
      this.circle(c,p.x,p.z,.62,0,TAU,'#4afcfd40','#092044',4.7)
      this.circle(c,p.x,p.z,.62,0,TAU,null,'#38f5ff',2.8)
    }else if(p.team===g.user&&g.side===g.user)this.circle(c,p.x,p.z,.48,0,TAU,null,'#fffedfd9',1.65)
   }
   this.circle(c,b.x,b.z,.177,0,TAU,'#34101762')
   const order=[...g.all].sort((a,b)=>a.z-b.z)
   for(let p of order)this.player(c,p,g)
   this.ball(c,g)
   this.overlays(c,g)
   c.restore()
   this.edges=[]
   if(g.side===g.user&&g.state==='play'){
    let margin=21*this.scale,prev={}
    for(let item of this.picking){
     if(item.p.team!==g.user||item.p===g.owner)continue
     let x=(item.x-W/2-this.camX)*this.zoom+W/2,y=(item.y-H/2-this.shift)*this.zoom+H/2
     if(x>margin*.55&&x<W-margin*.55)continue
     let dir=x<margin?-1:1
     x=dir===-1?margin:W-margin
     if(prev[dir]&&abs(prev[dir]-y)<margin*2)y+=margin*2.1
     prev[dir]=y
     this.edges.push({x,y,p:item.p})
     oval(c,x,y,margin*.82,margin*.82,g.user?'#ffdb15':'#d72a35','#fff',1.5*this.scale)
     label(c,item.p.no,x,y,margin*.85,g.user?'#11194a':'#fff','Anton')
    }
   }
 }
}

