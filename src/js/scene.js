'use strict';

const palettes=[
  {gold:'#ffc1d6',pale:'#fff0eb',halo:'#c57cae',colors:['#ff7e92','#ffb1cf','#ffefdc','#ee457d','#c47dbb']},
  {gold:'#ffdc9c',pale:'#fff2d9',halo:'#eeaa69',colors:['#ff8b24','#ffca65','#fff3ce','#eb2921','#60a988']},
  {gold:'#a5dfff',pale:'#f0faff',halo:'#719fff',colors:['#468aff','#85caff','#edffff','#646be7','#5379b5']},
  {gold:'#93efd1',pale:'#ecfff5',halo:'#4ccdbf',colors:['#19d99e','#70ffd9','#ffedaf','#e6b233','#228c7f']}
];
for(const p of palettes)p.rgb=new Float32Array(p.colors.flatMap(c=>c.slice(1).match(/../g).map(v=>parseInt(v,16)/255)));

// Render the distant star field once per orientation. It stays cool and faint
// even when the foreground lamps change colour.
function highSky(canvas,portrait){
  const w=canvas.width=portrait?864:1536, h=canvas.height=portrait?1536:864;
  const pen=canvas.getContext('2d');
  let seed=724;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const table=Float32Array.from({length:65536},()=>random()-.5);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),p=(i+j*256)&65535;
    let u=x-i,v=y-j;
    u*=u*(3-2*u);v*=v*(3-2*v);
    return (1-v)*((1-u)*table[p]+u*table[(p+1)&65535])+
      v*((1-u)*table[(p+256)&65535]+u*table[(p+257)&65535]);
  }
  const arc=x=>portrait?.47-.34*x+.06*Math.sin(3*x):.11+.8*(x-.35)**2+.06*x;
  const dust=pen.createImageData(w/2,h/2),data=dust.data;
  for(let i=0;i<w/2;i++){
    const x=i*2/w,center=arc(x),brightness=portrait?1-.84*x:.55+.45*Math.sin(x*4.-1.);
    for(let j=0;j<h*.31;j++){
      const y=j*2/h,dx=i*.023,dy=j*.023;
      const field=noise(dx,dy)+noise(dx*2.3,dy*2.3)*.56+noise(dx*5,dy*5)*.32+
        noise(dx*10,dy*10)*.23+noise(dx*22,dy*22)*.16+random()*.15;
      const d=(y-center+field*.043)*(portrait?14:9);
      const haze=Math.exp(-d*d*.47), filaments=Math.exp(-d*d*4);
      const a=(haze*.085+filaments*.145)*brightness*Math.max(0,1+field*1.9)*Math.min(1,(.62-y)*10);
      const n=4*(j*w/2+i);
      data[n]=84+82*filaments;data[n+1]=112+48*filaments;data[n+2]=214;
      data[n+3]=255*a;
    }
  }
  const texture=document.createElement('canvas');
  texture.width=w/2;texture.height=h/2;
  texture.getContext('2d').putImageData(dust,0,0);
  pen.drawImage(texture,0,0,w,h);
  for(let i=0;i<11500;i++){
    const x=random(),y=arc(x)+(random()+random()+random()-1.5)*.185;
    if(y<0||y>.59)continue;
    const size=.35+1.45*random()**7;
    pen.globalAlpha=(.09+.68*random()**4)*(portrait?1-.8*x:.49+.42*Math.sin(4*x-1.));
    pen.fillStyle=i%4?'#c0ddff':'#ffdebd';
    pen.fillRect(w*x,h*y,size,size);
  }
  pen.globalAlpha=1;
  const shade=pen.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#01041230');shade.addColorStop(.21,'#02091b00');
  shade.addColorStop(.58,'#0c0c280e');shade.addColorStop(.81,'#060a1800');shade.addColorStop(1,'#01051799');
  pen.fillStyle=shade;pen.fillRect(0,0,w,h);
}

function winterScene() {
  const {sin,cos,PI,min,max,random:r,exp}=Math;
  const tau=PI*2, clamp=(v,a,b)=>min(b,max(a,v));
  const sky=document.querySelector('#air'), ctx=sky.getContext('2d');
  const lights=document.querySelector('#lights');
  const night=document.querySelector('#night');
  const render=particleField(lights,palettes);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view={x:0,y:0,w:0,h:0,dpr:1,angle:0,tilt:.085,weights:[1,0,0],theme:0,
    time:0,scale:1,spin:!reduced,snow:!reduced,zoom:1,light:1,shape:0};
  let angle=.11,pitch=.085,speed=0,zoom=1,heartYaw=0,heartTurn=0;
  const first=performance.now();
  let last=first,transition=null;
  let flakes=[],sparks=[],photos=[];
  const pointers=new Map();

  function resize(){
    const w=sky.clientWidth,h=sky.clientHeight,portrait=w<=h;
    const dpr=min(devicePixelRatio||1,2,2600/max(w,h));
    for(const c of [sky,lights]){
      c.width=Math.round(w*dpr); c.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    let base,x,y;
    if(portrait){
      const endOfWish=document.querySelector('#wish').getBoundingClientRect().bottom;
      const footer=document.querySelector('footer').getBoundingClientRect().top;
      const top=max(.238*h,endOfWish+max(12,.038*h));
      const bottom=min(.85*h,footer-max(14,.038*h));
      base=max(60,min((bottom-top)/1.205,w*1.067));
      x=w/2;
      y=(top+bottom)/2+.006*h;
    }else{
      base=min(h*.647,w*.5);
      x=w*clamp(.72-(w/h-1.15)*.085,.693,.72);y=h*.48;
    }
    const heading=document.querySelector('.greeting').getBoundingClientRect();
    const caption=new Float32Array([heading.left+heading.width/2,h-heading.top-heading.height/2,
      heading.width*.47,heading.height*.57].map(n=>n*dpr));
    const fieldW=max(.69*w,.46*h),fieldH=max(.85*h,.36*w);
    if(portrait!==view.portrait)highSky(document.querySelector('#sky'),portrait);
    Object.assign(view,{w,h,dpr,portrait,base,x,y,caption,fieldW,fieldH});
    flakes=Array.from({length:clamp(w*h/3150,135,650)},()=>({
      x:r()*w,y:r()*h,z:r()**2,phase:r()*tau,speed:7+r()*16
    }));
  }
  resize();
  addEventListener('resize',resize);
  document.fonts.ready.then(resize);
  if('ResizeObserver' in window){
    const observe=new ResizeObserver(resize);
    for(const selector of ['#night','.greeting','#wish','footer'])observe.observe(document.querySelector(selector));
  }
  const gradients=new Map();
  function glow(x,y,size,color,opacity=1,sy=size){
    if(opacity<=0)return;
    if(!gradients.has(color)){
      const pad=document.createElement('canvas');
      pad.width=pad.height=192;
      const pen=pad.getContext('2d'),g=pen.createRadialGradient(96,96,0,96,96,96);
      for(const [stop,alpha] of [[0,'ff'],[.09,'b8'],[.25,'67'],[.55,'24'],[1,'00']])g.addColorStop(stop,color+alpha);
      pen.fillStyle=g;pen.fillRect(0,0,192,192);gradients.set(color,pad);
    }
    ctx.globalAlpha=min(1,opacity);
    ctx.drawImage(gradients.get(color),x-size,y-sy,size*2,sy*2);
  }
  function diamond(x,y,a,b,col,alpha){
    ctx.globalAlpha=alpha;ctx.fillStyle=col;
    ctx.beginPath();ctx.moveTo(x-a,y);
    ctx.quadraticCurveTo(x,y,x,y-b);ctx.quadraticCurveTo(x,y,x+a,y);
    ctx.quadraticCurveTo(x,y,x,y+b);ctx.quadraticCurveTo(x,y,x-a,y);ctx.fill();
  }
  function crown(s,p) {
    const alpha=Math.pow(s.weights[0],3);if(alpha<.001)return;
    const k=s.scale/(1-.285*.538*sin(s.tilt));
    const x=s.x,y=s.y-.538*cos(s.tilt)*k;
    const pulse=.93+.07*sin(s.time*2.6),rad=.061*k;
    ctx.save();ctx.translate(x,y);
    glow(0,1,rad*5,p.colors[0],.43*alpha*pulse);
    glow(0,0,rad*2.2,p.gold,.78*alpha*pulse);
    for(let ray=0;ray<4;ray++){
      ctx.rotate(PI/4);
      const long=ray%2===1;
      glow(0,0,rad*(long?3.8:2.4),p.pale,(long?.82:.52)*pulse*alpha,rad*(long?.08:.052));
    }
    ctx.rotate(-PI);
    glow(0,0,rad*4,p.gold,.5*alpha,rad*.095);
    ctx.scale(.92+.08*cos(s.angle*2),1);
    const corners=Array.from({length:10},(_,i)=>{
      const theta=PI*i/5,rr=rad*(i%2?.43:1);
      return [sin(theta)*rr,-cos(theta)*rr];
    });
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=alpha;
    for(let j=0;j<10;j++){
      const a=corners[j],b=corners[(j+1)%10];
      const grad=ctx.createLinearGradient(0,0,...(j%2?b:a));
      grad.addColorStop(0,'#fffef5');grad.addColorStop(.38,j%2?p.gold:'#fffee9');
      grad.addColorStop(1,j%2?p.colors[0]:p.gold);
      ctx.fillStyle=grad;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(...a);ctx.lineTo(...b);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#fff6d9ab';ctx.lineWidth=.6;ctx.stroke();
    }
    ctx.globalCompositeOperation='lighter';
    glow(0,0,rad*1.35,p.gold,.24*pulse*alpha);
    glow(0,0,rad*.6,'#ffffff',.7*pulse*alpha);
    ctx.restore();
  }
  function burst(x,y,count=68){
    for(let i=0;i<count;i++){
      const a=r()*tau,v=(.06+.42*r())*view.base;
      sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v-48,life:.55+r()*1.12,size:1.3+r()*3,age:0});
    }
    if(sparks.length>620)sparks.splice(0,sparks.length-620);
  }
  // A shell rises from the shore. After the ascent the sparks decelerate,
  // with a short tail behind each ember and a slow downward drift.
  let shells=[];
  function celebrate(){
    shells=[[-.3,-.23,.22],[.32,-.16,.71],[0,-.32,1.29],
            [-.37,.05,1.97],[.4,.01,2.14],[0,-.21,2.85]].map(([dx,dy,delay],i)=>{
      const stars=Array.from({length:88},(_,j)=>{
        const a=j*2.4,b=r()*2-1;
        const v=Math.sqrt(1-b*b)*(.32+r()*.18);
        return {x:v*cos(a),y:v*sin(a),duration:.85+r()*.95,tone:Math.floor(r()*3)};
      });
      return {dx,dy,stars,age:-delay,size:i===5?1.3:1};
    });
  }
  function fireworks(dt,p){
    const {x,y,base,w,h}=view;
    shells=shells.filter(shell=>{
      const t=shell.age+=dt;
      if(t>2.45)return false;
      if(t<=0)return true;
      const cx=x+shell.dx*base,cy=y+shell.dy*base;
      const life=t-.54;
      if(life<0){
        const py=cy+(h*.81-cy)*(life/.54)**2;
        glow(cx,py,4,p.gold,.65,22);
        glow(cx,py,5,p.pale,1);
        return true;
      }
      glow(cx,cy,base*.33,p.gold,.46*exp(-9*life));
      for(const dot of shell.stars){
        if(life>=dot.duration)continue;
        const head=1-exp(-life*2.25),tail=1-exp(-max(0,life-.062)*2.25);
        const radius=shell.size*min(base,w*.86);
        const sx=cx+dot.x*radius*head,sy=cy+(dot.y*head+.16*life*life)*radius;
        const fade=(1-life/dot.duration)**1.1;
        const color=p.colors[dot.tone];
        ctx.globalAlpha=fade*.76;
        ctx.strokeStyle=color;ctx.lineWidth=1.1;
        ctx.beginPath();ctx.moveTo(sx,sy);
        ctx.lineTo(cx+dot.x*radius*tail,cy+(dot.y*tail+.16*max(0,life-.062)**2)*radius);
        ctx.stroke();
        glow(sx,sy,5,color,fade);
      }
      return true;
    });
  }
  function atmosphere(dt){
    const {x,y,scale,w,h,time:t,light,theme,weights,base}=view,p=palettes[theme];
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    glow(x,y,scale*.76,p.halo,.19*light);
    glow(x,h*.76,base*.88,p.halo,.16*light,base*.24);
    const level=view.waterline;
    if(weights[2]<.995&&level<h){
      const lightOnWater=(weights[0]+.43*weights[1])*light;
      glow(x,level,scale*.61,p.halo,.30*lightOnWater,scale*.095);
      glow(x,level,scale*.41,p.gold,.32*lightOnWater,scale*.013);
      for(let j=0;j<96;j++){
        const depth=(j/96)**1.68;
        const px=x+scale*(.41-.23*depth)*sin(j*18.24+t*.09);
        const py=level+depth*(h-level);
        const shimmer=.5+.5*cos(j*47.3+t*(1.1+j%5*.24));
        const a=shimmer**3*(1.-depth)*lightOnWater;
        glow(px,py,scale*(.018+.062*depth),p.gold,.73*a,1.4+depth*1.1);
      }
    }
    crown(view,p);
    if(view.snow){
      for(const f of flakes){
        f.y=(f.y+dt*(f.speed+f.z*20))%(h+24);
        f.x=(f.x+dt*(6+8*sin(t*.58+f.phase)+f.z*10)+w+24)%(w+24);
        const px=f.x-12,py=f.y-12,size=.42+1.3*f.z, a=(.19+.46*f.z)*(.75+.25*sin(f.phase+t));
        if(f.z>.89)glow(px,py,6+f.z*5,'#cbe6ff',a*.45);
        ctx.globalAlpha=a;ctx.fillStyle=f.phase<1.85?p.pale:'#d7ebff';
        ctx.beginPath();ctx.arc(px,py,size,0,tau);ctx.fill();
      }
    }
    for(let i=0;i<46;i++){
      const px=w*((i*.618+.054)%1),py=h*((i*.3673+.146)%.72);
      const a=(.5+.5*cos(i*453+t*(.46+i%3*.21)))**4;
      if(a>.035){
        glow(px,py,8,p.gold,.4*a);
        diamond(px,py,i%4+2,i%4+4,p.pale,a*.87);
      }
    }
    // Sparse shooting stars.
    const trail=(t+1.6)%11;
    if(!reduced&&trail<1.35){
      const px=(.48-trail*.29)*w, py=(.03+trail*.27)*h;
      const dx=w*.083,dy=h*.077;
      ctx.globalAlpha=.64*sin(PI*trail/1.35);
      const streak=ctx.createLinearGradient(px,py,px+dx,py-dy);
      streak.addColorStop(0,'#fff8e6');streak.addColorStop(1,'#f8f9ff00');
      ctx.strokeStyle=streak;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+dx,py-dy);ctx.stroke();
      glow(px,py,5,p.pale,ctx.globalAlpha);
    }
    if(shells.length)fireworks(dt,p);
    sparks=sparks.filter(s=>{
      s.age+=dt;
      if(s.age>s.life)return false;
      const d=s.age, alpha=(1-d/s.life)**1.45, dist=(1-exp(-d*2.8))*.36;
      const sx=s.x+s.vx*dist,sy=s.y+s.vy*dist+base*d*d*.105;
      glow(sx,sy,s.size*3,p.gold,alpha*.69);
      diamond(sx,sy,s.size,s.size*1.5,p.pale,alpha);
      return true;
    });
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  function photoLayout(){
    const {x,y,w,h,angle:a,scale,weights:[tree,heart,cloud],portrait}=view;
    const top=portrait?max(.35,1-(view.caption[1]-view.caption[3])/view.dpr/h+.095):.21;
    photos.forEach((el,i)=>{
      const d=[.51,.72,.31,.85,.6,.89,.41,.70][i], theta=a+i*2.4;
      const ra=(.096+.34*d)*tree+.4*heart;
      const z=ra*cos(theta),k=scale/(1-z*.285);
      // Float the photos at different depths, leaving room for the greeting.
      const phase=theta+i*.37;
      const left=portrait?.13:.53,right=portrait?.87:.91;
      const col=[.49,.08,.86,.23,.89,.02,.99,.48][i];
      const row=[.45,.09,.86,.91,.04,.52,.445,.015][i];
      const driftX=w*(left+(right-left)*col+.023*sin(phase));
      const driftY=h*(top+(.81-top)*row+.017*cos(phase*1.4));
      const px=clamp(x*(1-cloud)+sin(theta)*ra*k+cloud*driftX,38,w-38);
      const py=y*(1-cloud)+k*((d*.96-.46)*tree+.24*sin(2*theta)*heart+z*view.tilt)+cloud*driftY;
      const card=clamp(min(h*min(.147,(.81-top)*.32),w*(portrait?.185:.103))*
        (.88+.14*cos(phase))*(.72+.28*view.zoom),32,150);
      const size=(1-cloud)*clamp(k*.137,36,115)+cloud*card,rot=sin(i*83+1)*.12;
      const alpha=clamp(.76+z*1.9,.19,1)*(1-cloud)+(.91+.09*cos(phase))*cloud;
      el.style.cssText='width:'+size+'px;height:'+size+'px;transform:translate('+px+'px,'+py+'px) translate(-50%,-50%) rotate('+rot+'rad);opacity:'+alpha+';z-index:'+Math.round(50+z*50);
      el.pose={px,py,size,rot,alpha};
    });
  }
  function frame(now){
    const dt=min(.05,(now-last)/1000);last=now;
    const smooth=1-exp(-dt*8);
    const active=!document.querySelector('dialog[open]');
    if(!reduced)view.time+=dt;
    if(active&&!pointers.size&&!view.tracking){
      if(view.spin){
        heartYaw+=dt*.52;
        if(view.shape===1)angle=heartTurn+sin(heartYaw)*.32;
        else angle+=dt*(view.shape===2?.062:.092);
      }
      angle+=speed*dt;speed*=exp(-3.5*dt);
    }
    view.angle+=(angle-view.angle)*smooth;
    view.tilt+=(pitch-view.tilt)*smooth;
    view.zoom+=(zoom-view.zoom)*smooth;
    if(transition){
      transition.age+=dt;
      const u=reduced?1:min(1,transition.age/transition.duration);
      const progress=u*u*(3-2*u);
      for(let i=0;i<3;i++){
        view.weights[i]=transition.start[i]*(1-progress)+Number(i===view.shape)*progress;
      }
      if(u===1)transition=null;
    }
    // Keep the widest silhouettes inside the initial viewport, including their glow.
    const space=view.w*(view.portrait?.84:.415);
    const heart=view.weights[1];
    view.scale=view.zoom*(view.base*(1-heart)+min(view.base,space)*heart);
    view.quiet=night.classList.contains('quiet');
    if(!reduced&&now-first<1600){
      const k=Math.max(0,1-(now-first)/1600);
      view.scale*=1-.19*k**3;
    }
    view.waterline=max(view.h*.818,view.y+view.scale*(.56-.088*heart));
    render(view);atmosphere(dt);photoLayout();requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  sky.ondblclick=()=>reset();
  function reset(){
    angle=0;pitch=.085;zoom=1;speed=0;heartYaw=0;heartTurn=0;
    view.angle%=tau;
    if(view.angle>PI)view.angle-=tau;
    if(view.angle< -PI)view.angle+=tau;
  }
  function shape(i){
    if(i!==view.shape){
      transition={start:view.weights.slice(),age:0,duration:i===2||view.shape===2?1.65:1.15};
      view.shape=i;
    }
    reset();burst(view.x,view.y,120);
  }
  const distance=()=>{
    const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);
  };
  let dragged=false,previousGap=1;
  sky.onpointerdown=e=>{
    if(e.button!==0)return;
    sky.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
    speed=0;dragged=pointers.size>1;
    if(dragged)previousGap=max(1,distance());
  };
  sky.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(pointers.size>1){
      const gap=max(1,distance());
      zoom=clamp(zoom*gap/previousGap,.62,1.85);previousGap=gap;
    }else if(dragged||Math.hypot(p.x-p.startX,p.y-p.startY)>4){
      angle+=dx*4.5/view.base;
      if(view.shape===1)heartTurn=angle-sin(heartYaw)*.32;
      pitch=clamp(pitch+dy*2/view.base,-.55,.66);
      speed=clamp(dx*.15,-2,2);
      dragged=true;
    }
  };
  sky.onpointerup=e=>{
    if(!dragged&&pointers.has(e.pointerId)){
      burst(e.clientX,e.clientY);
      document.querySelector('#night').classList.remove('quiet');
    }
    pointers.delete(e.pointerId);
  };
  sky.onlostpointercapture=sky.onpointercancel=e=>pointers.delete(e.pointerId);
  sky.addEventListener('wheel',e=>{
    e.preventDefault();
    zoom=clamp(zoom*exp(-e.deltaY*.0011),.62,1.85);
  },{passive:false});
  function steer(dx,dy,factor){
    if(pointers.size)return;
    speed=0;
    angle+=clamp(dx,-.09,.09)*4.5;
    if(view.shape===1)heartTurn=angle-sin(heartYaw)*.32;
    pitch=clamp(pitch+clamp(dy,-.06,.06)*1.2,-.42,.51);
    if(Math.abs(factor-zoom)>.018)zoom=clamp(factor,.62,1.85);
  }
  return {view,burst,reset,shape,steer,celebrate,setPhotos:els=>photos=els,resize};
}
