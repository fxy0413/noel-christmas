'use strict';

// All positions use one tree-height as a unit. Each point carries a destination
// for all three arrangements, so transitions can reverse at any time.
function particleField(canvas, themes) {
  const {sin,cos,PI,sqrt,pow,abs,max,min} = Math, tau=2*PI;
  let seed=5794;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const bell=()=>rand()+rand()+rand()-1.5;
  const data=[];
  const stride=13;
  // Sample one side by distance along the curve. This avoids concentrating
  // light at the notch and at the tip, where the tangents change direction.
  const contour=[[0,.255,0]];
  let length=0;
  function arc(b,c,d) {
    const a=contour.at(-1);
    for(let i=1;i<=144;i++){
      const t=i/144, u=1-t;
      const at=k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k];
      const x=at(0),y=at(1),prev=contour.at(-1);
      length+=Math.hypot(x-prev[0],y-prev[1]);
      contour.push([x,y,length]);
    }
  }
  arc([.028,.255],[.081,.394],[.247,.394]);
  arc([.398,.394],[.494,.273],[.494,.131]);
  arc([.494,-.068],[.298,-.236],[.041,-.435]);
  arc([.025,-.448],[.012,-.455],[0,-.455]);
  const samples=[];
  for(let k=0,j=1;k<2048;k++){
    const dist=k*length/2048;
    while(contour[j][2]<dist)j++;
    const a=contour[j-1],b=contour[j],f=(dist-a[2])/(b[2]-a[2]);
    samples.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
  }
  function heartPoint(kind){
    const side=rand()>.5?1:-1,u=rand();
    const [x,y]=samples[Math.floor(2048*u)];
    const s=rand(),v=rand();
    // Bright, braided rim, a rounded inner surface and a little loose stardust.
    let f;
    if(s<.12)f=.983+.012*sin(12*PI*u+side*PI)+bell()*.006;
    else if(s<.29)f=.945+bell()*.047;
    else if(s<.345)f=1.01+bell()*.095;
    else f=sqrt(v);
    const edge=sqrt(max(0,1-f*f));
    const depth=(rand()<.5?-1:1)*edge*(.11+.074*sin(PI*u))*(.9+.1*bell());
    const flow=kind===1?.011:.004;
    return [x*f*side+bell()*flow,.025+(y-.025)*f+bell()*flow,depth];
  }
  // Type 0 is fine dust, 1 a light, 2 a diffraction glint, 3 a glass ornament.
  function point(x,y,z,size,intensity,tone,kind=0) {
    const [hx,hy,hz]=heartPoint(kind);
    // A loose volume of stars and a much denser, turbulent sheet of dust.
    // Retain depth so close lights move faster than the veils behind them.
    const a=rand()*tau, r=Math.sqrt(rand())*1.34;
    const dx=r*sin(a), dz=r*cos(a);
    const layer=bell();
    const dy=bell()*(.072+.43*layer*layer)+(layer>.4?.20:layer<-.4?-.16:0);
    data.push(x,y,z,hx,hy,hz,dx,dy,dz,size,intensity,tone,kind);
  }
  function polar(a,r,y,...props){point(sin(a)*r,y,cos(a)*r,...props)}
  // Branches fork in pairs and curve up near the outside of each bough.
  for(let layer=0;layer<14;layer++){
    const f=(layer+1)/14, n=Math.round(7+f*17);
    for(let branch=0;branch<n;branch++){
      const angle=(branch+rand()*.64)*tau/n+layer*2.4;
      const length=(.016+.36*pow(f,1.075))*(.86+.17*rand());
      const lean=bell()*.35, base=.475-.93*f+bell()*.034;
      const density=90+f*290;
      for(let j=0;j<density;j++){
        const t=sqrt(rand()), tip=rand();
        const side=(j%2===0?1:-1)*tip*(1-t*.84);
        const r=length*(.1+.9*t)+bell()*.009;
        const a=angle+lean*(1-t)+side*.46+bell()*.037;
        const y=base+(.062+.088*f)*(1-t)**1.75+.023*t**6+side*side*.06+bell()*(.01+.026*(1-t));
        const k=rand();
        const shade=k<.43?4:k<.72?0:k<.92?1:2;
        polar(a,r,y,.55+2.8*rand()**2,(.30+.56*rand())*(.45+.55*t),shade);
      }
    }
  }
  // Pin lights along the boughs. Wider, softer sprites create scattered bloom.
  for(let i=0;i<1840;i++){
    const d=sqrt(rand()), r=(.012+.35*d)*(.50+rand()*.55);
    const a=rand()*tau, y=.469-.916*d+bell()*.028;
    const t=rand(), shade=t<.23?0:t<.52?1:t<.83?2:3;
    const big=rand()<.24;
    polar(a,r,y,big?14+rand()*25:5+rand()*12,.55+rand()*.66,shade,1);
    if(big&&rand()<.26)polar(a,r,y,17+rand()*36,.3+.6*rand(),2,2);
  }
  // Woven helices: individual filaments, dense folds, and the dust around them.
  for(let strand=0;strand<10;strand++){
    const count=strand<3?2900:1450;
    for(let j=0;j<count;j++){
      const d=.012+.985*(j+.8*rand())/count;
      const a=d*25.5-1.68;
      const width=.36+.76*d;
      const v=strand<3?(strand-1)*.005:bell()*.02;
      const spread=strand<3?.0014:.012;
      const y=.467-.935*d+width*(v*cos(a*1.45)+bell()*spread+.019*sin(a+.25));
      const r=.008+(.386+.028*d)*d+width*(v*sin(a*1.45)+bell()*spread);
      const kind=rand()<.016?1:0;
      polar(a,r,y,kind?10+rand()*16:.65+1.63*rand(),(strand<3?.56:.44)*min(1,(1-d)*20),rand()<.22?2:rand()<.70?1:0,kind);
    }
  }
  // A very fine outer spiral dissolves into a floating wreath.
  for(let j=0;j<6800;j++){
    const d=rand()**.7, a=d*15+1.2, fuzz=.002+rand()**3*.059;
    const r=.034+d*.45+fuzz*bell();
    polar(a,r,.444-.954*d+.03*sin(a)+fuzz*bell(),.85+rand()*1.85,.24+.48*rand(),rand()<.37?2:1);
  }
  for(let i=0;i<4800;i++){
    const d=rand(),r=(.07+.44*d)*(.63+.58*rand());
    polar(tau*rand(),r,.52-d*1.04+bell()*.085,rand()**6*3.3+.7,.12+.59*rand(),i%3);
  }
  for(let i=0;i<5400;i++){
    const a=rand()*tau,r=.38+bell()*.15;
    polar(a,r,-.522+bell()*.018,.4+rand()*2.3,.15+rand()*.34,i%3);
  }
  const dustCount=data.length/stride;
  for(let i=0;i<128;i++){
    let d=Math.sqrt((i+.5)/128);
    polar(i*2.39996+rand()*.27,.014+.34*d*(.85+.17*rand()),.45-.884*d,
      (7+rand()**1.5*14)*(.5+.65*d),1, i%5===0?2:i%3===0?1:3,3);
  }
  const vertices=new Float32Array(data);
  const vert=`
    attribute vec3 tree,heart,nebula;
    attribute vec4 specs;
    uniform vec2 viewport,center;
    uniform vec3 weights;
    uniform float scale,angle,tilt,time,light,zoom,pixel;
    uniform vec2 spread;
    uniform vec4 caption;
    uniform vec3 colors[5];
    varying vec3 tint;
    varying float power,kind;

    vec3 turn(vec3 p,float a,float b) {
      float x=p.x*cos(a)+p.z*sin(a), z=p.z*cos(a)-p.x*sin(a);
      return vec3(x,p.y*cos(b)-z*sin(b),z*cos(b)+p.y*sin(b));
    }
    // Bend a rotating volume into wispy, uneven ridges of interstellar dust.
    vec3 drift(vec3 v,float seed){
      vec3 f=turn(v,angle,tilt-.085);
      float x=f.x,z=f.z;
      float noise=sin(8.4*x+2.8*z+time*.10)*.071
                 +cos(16.*x-3.*z+8.*v.y-time*.13)*.032
                 +sin(35.*x+9.*z+21.*v.y+time*.22)*.013;
      f.y+=.235*sin(3.8*x+.55*z-.21)+.22*x+noise;
      f.x+=.074*sin(f.y*12.+z*1.8+time*.12);
      f.xy+=.012*vec2(cos(time*.43+seed*1.3),sin(time*.31+seed));
      f.xy*=spread*zoom/scale;
      return f;
    }
    void main(){
      float seed=nebula.x*810.0+heart.y*351.1;
      float phase=seed+time*(1.4+fract(seed)*2.8);
      float sparkle=0.5+0.5*sin(phase);
      kind=specs.w;
      float beat=pow(.5+.5*sin(time*3.1),4.);
      vec3 p=turn(tree,angle,tilt)*weights.x
           +turn(heart,angle,tilt)*weights.y*(1.0+.027*beat);
      float mixing=1.0-dot(weights,weights);
      float g=weights.z;
      if(g>.0001){
        // Stagger the flight so distant stars and nearby sparks part in waves.
        float lead=1.55*(fract(seed*17.)-.5)*g*(1.-g);
        vec3 target=drift(nebula,seed);
        p=p*(1.-lead/max(.0001,1.-g))+target*(g+lead);
        float flight=g*(1.-g);
        float twist=flight*(.45+1.34*fract(seed*4.47));
        p.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xy;
      }
      p+=mixing*vec3(sin(seed),cos(0.83*seed),sin(0.57*seed))*.45;
      float k=1.0/(1.0-.285*p.z);
      float size=specs.x*k*scale/500.0;
      float depth=smoothstep(-.24,.28,p.z);
      float front=.21+.84*depth;
      if(kind>2.5)front=smoothstep(-.055,.09,p.z);
      if(kind==2.0)front*=pow(sparkle,6.0);
      float t=specs.z;
      tint=t<.5?colors[0]:t<1.5?colors[1]:t<2.5?colors[2]:t<3.5?colors[3]:colors[4];
      vec2 xy=p.xy*k;
      vec2 screen=center+xy*scale;
      if(kind<2.5) {
        front*=1.0+.52*weights.y;
        if(kind==1.0)front*=1.0+.23*weights.y;
        if(g>.0001){
          float nearStar=smoothstep(-1.,1.35,p.z);
          vec2 dist=(screen-caption.xy)/caption.zw;
          float mask=.068+.932*smoothstep(.82,1.75,length(dist));
          float density=clamp(sqrt(viewport.x*viewport.y)/pixel/1030.,.45,1.35);
          float bright=mix(.22,1.24,nearStar);
          float diameter=specs.x*pixel*k*sqrt(zoom);
          if(kind==0.0){
            bright*=.7*sqrt(density);
            diameter*=.64*sqrt(density);
            if(fract(seed*7.21)>.985){
              kind=-g;
              diameter=mix(diameter,79.*pixel*k*density,g*g);
              front*=pow(1.-g,4.);
              bright*=.13*g*g;
            }
          }else if(kind==1.0){
            bright*=1.28;
            diameter*=1.65*sqrt(density);
          }else{
            diameter*=1.32;
            bright*=pow(sparkle,6.);
          }
          vec3 dust=mix(colors[4],colors[0],smoothstep(-.4,.15,nebula.y+.22*p.z));
          tint=mix(tint,mix(dust,colors[2],.7*fract(seed)),g*.54);
          front=mix(front,bright*mask,g);
          size=mix(size,diameter,g);
        }
      }else{
        front*=weights.x;
      }
      power=specs.y*light*front*(.63+.52*sparkle);
      if(size<1.0)power*=size;
      gl_PointSize=max(1.0,size);
      gl_Position=vec4(2.0*screen/viewport-1.0,0.,1.);
      if(power<.012)gl_Position.x=-4.0;
    }`;
  const frag=`
    precision highp float;
    varying vec3 tint;
    varying float power,kind;
    void main(){
      vec2 v=2.0*gl_PointCoord-1.0;
      float r=length(v);
      if(r>1.)discard;
      vec3 c=tint;
      float a=power;
      if(kind<.5){
        a*=mix(1.-smoothstep(.23,1.,r),exp(-6.8*r*r),max(0.,-kind));
      }else if(kind<1.5){
        c+=vec3(.62,.61,.53)*(1.-smoothstep(.01,.135,r));
        a*=(1.-smoothstep(.035,.16,r))+.56*exp(-r*5.3)+.063*(1.-r);
      }else if(kind<2.5){
        a*=(1.-r)*(exp(-abs(v.x)*47.)+exp(-abs(v.y)*48.)+.29*exp(-abs(abs(v.x)-abs(v.y))*55.));
      }else{
        vec3 n=vec3(v,sqrt(max(0.,1.-r*r)));
        float diffuse=.3+.54*max(dot(n,vec3(-.5,-.73,.43)),0.);
        float rim=pow(r,7.0);
        float spot=pow(max(dot(n,normalize(vec3(-.32,-.49,.81))),0.),55.);
        float fill=pow(max(dot(n,normalize(vec3(.38,.72,.46))),0.),9.);
        c=c*(diffuse+.58*rim+.68*fill)+vec3(1.,.95,.84)*spot+vec3(.28,.24,.2)*rim;
        a=smoothstep(0.,.35,a)*(1.-smoothstep(.83,1.,r));
      }
      gl_FragColor=vec4(c,clamp(a,0.,1.));
    }`;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl)return fallback();
  // Only the lower portion of the particle image is needed for the lake.
  // Keep it on the GPU so the ripples also follow rotation and zoom.
  const waterVert=`
    attribute vec2 corner;
    void main(){gl_Position=vec4(corner,0.,1.);}
  `;
  const waterFrag=`
    precision highp float;
    uniform sampler2D surface;
    uniform vec2 bounds;
    uniform float level,time,pixel,strength;
    float random(vec2 q){
      vec3 v=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float waves(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f*=f*(3.-2.*f);
      return mix(mix(random(i),random(i+vec2(1.,0.)),f.x),
                 mix(random(i+vec2(0.,1.)),random(i+vec2(1.,1.)),f.x),f.y)-.5;
    }
    void main(){
      vec2 p=gl_FragCoord.xy;
      float depth=clamp(1.-p.y/level,0.,1.);
      vec2 uv=vec2(p.x*.026,p.y*.36)/pixel;
      float small=waves(uv*2.4+vec2(time*.56,time*.85));
      float swell=waves(uv+vec2(time*.31,-time*.41));
      float ripple=swell+.53*small;
      vec2 sampleAt=vec2(p.x,level+(level-p.y)*1.24);
      sampleAt+=pixel*(.26+depth)*vec2(34.*ripple,54.*ripple);
      vec2 st=sampleAt/bounds;
      vec2 stepX=vec2(pixel*(1.2+depth*3.)/bounds.x,0.);
      vec4 color=texture2D(surface,st)*.32;
      color+=.22*(texture2D(surface,st-stepX)+texture2D(surface,st+stepX));
      color+=.12*(texture2D(surface,st-2.*stepX)+texture2D(surface,st+2.*stepX));
      float shine=(.73+.52*small-.29*swell)*(1.-.89*depth);
      gl_FragColor=color*vec4(.86,.93,1.,.77)*strength*shine;
    }`;
  let program,mirror,texture,textureW,textureH,U={},M={};
  function link(vert,frag,attributes){
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    for(const [name,id] of Object.entries(attributes))gl.bindAttribLocation(program,id,name);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  function init(){
    program=link(vert,frag,{tree:0,heart:1,nebula:2,specs:3});
    mirror=link(waterVert,waterFrag,{corner:4});
    for(const key of ['level','time','pixel','bounds','strength'])
      M[key]=gl.getUniformLocation(mirror,key);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.vertexAttribPointer(4,2,gl.FLOAT,false,0,0);
    texture=gl.createTexture();
    textureW=textureH=0;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.useProgram(program);gl.enable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    ['tree','heart','nebula','specs'].forEach((key,i)=>{
      const id=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,i===3?4:3,gl.FLOAT,false,4*stride,12*i);
    });
    for(const key of ['viewport','center','angle','tilt','scale','time','light','spread','zoom','pixel','caption','weights','colors[0]'])
      U[key]=gl.getUniformLocation(program,key);
  }
  function lakeReflection(view){
    const {width:w,height:h}=canvas,level=(view.h-view.waterline)*view.dpr;
    const visible=1-view.weights[2];
    if(level<1||visible<.02)return;
    const band=Math.min(h,Math.ceil(h*.53));
    if(w!==textureW||band!==textureH){
      textureW=w;textureH=band;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,band,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,band);
    gl.useProgram(mirror);
    gl.uniform2f(M.bounds,w,band);
    gl.uniform1f(M.level,level);gl.uniform1f(M.pixel,view.dpr);
    gl.uniform1f(M.time,view.time);gl.uniform1f(M.strength,.82*visible*visible);
    gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,Math.floor(level));
    gl.enableVertexAttribArray(4);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disableVertexAttribArray(4);gl.disable(gl.SCISSOR_TEST);
    gl.useProgram(program);
  }
  init();
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',init);
  return function draw(view){
    const {w,h,x,y,dpr,scale,weights,angle,tilt,time,light,theme}=view;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.viewport,w*dpr,h*dpr);
    gl.uniform2f(U.center,x*dpr,(h-y)*dpr);
    gl.uniform3fv(U['colors[0]'],themes[theme].rgb);
    gl.uniform3fv(U.weights,weights);
    gl.uniform1f(U.scale,scale*dpr);
    gl.uniform1f(U.angle,angle);gl.uniform1f(U.tilt,tilt);
    gl.uniform1f(U.time,time);gl.uniform1f(U.light,light);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(U.spread,view.fieldW*dpr,view.fieldH*dpr);
    gl.uniform1f(U.zoom,view.zoom);
    gl.uniform1f(U.pixel,dpr);
    if(view.quiet)gl.uniform4f(U.caption,-10,-10,1,1);
    else gl.uniform4fv(U.caption,view.caption);
    gl.drawArrays(gl.POINTS,0,dustCount);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,dustCount,vertices.length/stride-dustCount);
    lakeReflection(view);
  };

  // Smaller CPU renderer for browsers without hardware acceleration.
  function fallback(){
    const ctx=canvas.getContext('2d');
    return ({x,y,w,h,dpr,scale,weights,angle,tilt,time,light,theme,fieldW,fieldH,zoom,caption,quiet})=>{
      ctx.setTransform(dpr,0,0,dpr,x*dpr,y*dpr);
      ctx.clearRect(-x,-y,w,h);ctx.globalCompositeOperation='lighter';
      const [t,b,g]=weights,ca=cos(angle),sa=sin(angle),ct=cos(tilt),st=sin(tilt);
      const colors=themes[theme].colors;
      for(let i=0;i<vertices.length;i+=stride*3){
        const vx=t*vertices[i]+b*vertices[i+3], vy=t*vertices[i+1]+b*vertices[i+4];
        const vz=t*vertices[i+2]+b*vertices[i+5];
        let z=vz*ca-vx*sa;
        let px=(vx*ca+vz*sa)*scale,py=(z*st-vy*ct)*scale,fade=1;
        if(g>0){
          const q=vertices[i+6]*ca+vertices[i+8]*sa,v=vertices[i+8]*ca-vertices[i+6]*sa;
          const u=vertices[i+7]+.235*sin(3.8*q+.55*v-.21)+.22*q+.071*sin(8.4*q+2.8*v+time*.1);
          px+=g*fieldW*zoom*(q+.074*sin(12*u+v*1.8+time*.12));
          py-=g*fieldH*zoom*(u-(tilt-.085)*v);
          z+=v*g;
        }
        px/=1-.285*z;py/=1-.285*z;
        if(g>0&&!quiet){
          const d=Math.hypot(((px+x)*dpr-caption[0])/caption[2],((h-py-y)*dpr-caption[1])/caption[3]);
          fade=1-g*max(0,min(.91,1.75-d));
        }
        const s=max(.65,vertices[i+9]*scale/(vertices[i+12]>0?2700:500));
        ctx.fillStyle=colors[vertices[i+11]];
        ctx.globalAlpha=min(1,fade*light*(z<0?.23:.85)*vertices[i+10]*(.8+.2*sin(i+time*2)));
        ctx.fillRect(px,py,s,s);
      }
    };
  }
}
