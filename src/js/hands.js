'use strict';

// The packaged page stores the runtime and the model as inert, compressed data.
// Blob URLs keep all video frames and inference local even on a file: page.
async function createHandTracker(){
  const blobs=[];
  async function read(name){
    const node=document.getElementById(name);
    if(!node){
      const file=await fetch('vendor/mediapipe/'+name);
      if(!file.ok)throw Error('Missing hand tracker files');
      return new Uint8Array(await file.arrayBuffer());
    }
    const zip=atob(node.textContent);
    const bytes=new Uint8Array(zip.length);
    for(let i=0;i<zip.length;i++)bytes[i]=zip.charCodeAt(i);
    const decoded=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(decoded).arrayBuffer());
  }
  async function objectURL(name,type='text/javascript'){
    const url=URL.createObjectURL(new Blob([await read(name)],{type}));
    blobs.push(url);
    return url;
  }
  try{
    const {HandLandmarker}=await import(await objectURL('vision_bundle.mjs'));
    const wasmLoaderPath=await objectURL('vision_wasm_internal.js');
    const wasmBinaryPath=await objectURL('vision_wasm_internal.wasm','application/wasm');
    return await HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
      baseOptions:{modelAssetBuffer:await read('hand_landmarker.task'),delegate:'CPU'},
      numHands:1,runningMode:'VIDEO',minHandDetectionConfidence:.55,
      minHandPresenceConfidence:.52,minTrackingConfidence:.55
    });
  }finally{
    for(const url of blobs)URL.revokeObjectURL(url);
    for(const node of document.querySelectorAll('script[src]'))if(blobs.includes(node.src))node.remove();
  }
}

// Finger geometry is measured in units of palm length, independent of image scale.
function readPalm(p,aspect,wasPinching=false){
  const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y);
  const scale=(dist(0,9)+dist(5,17)+dist(0,5)+dist(0,13))/4;
  if(!Number.isFinite(scale)||scale<.035)return null;
  const fingers=[8,12,16,20].map(tip=>{
    const base=tip-3,pip=tip-2;
    const longer=dist(tip,0)>dist(pip,0)+scale*.125;
    const straight=dist(base,tip)>.79*(dist(base,pip)+dist(pip,tip));
    return longer&&straight;
  });
  const [index,middle,ring,pinky]=fingers;
  const gap=dist(4,8)/scale;
  const pinch=gap<(wasPinching?.46:.30)&&(fingers.some(Boolean)||dist(8,0)>scale*1.23);
  let pose='move';
  if(pinch)pose='pinch';
  else if(index&&middle&&ring&&pinky)pose='open';
  else if(!fingers.some(Boolean))pose='fist';
  else if(index&&!pinky&&(!ring||middle))pose=ring?'3':middle?'2':'1';
  const center=axis=>[0,5,9,13,17].reduce((v,i)=>v+p[i][axis],0)/5;
  return {pose,cx:1-center('x'),cy:center('y'),scale,
    x:1-p[8].x,y:p[8].y};
}

function gestureSequence(send){
  let candidate='',held='',since=0,lastSeen=-Infinity,next='3',expires=0;
  function reset(){
    if(next!=='3')send('clear');
    candidate=held='';lastSeen=-Infinity;next='3';expires=0;
  }
  function update(pose,now){
    if(next!=='3'&&now>expires){send('clear');next='3'}
    if(!pose){
      if(now-lastSeen>350)reset();
      return;
    }
    lastSeen=now;
    if(pose!==candidate){candidate=pose;since=now;return}
    const duration=pose==='pinch'?90:pose==='move'?130:pose==='open'||pose==='fist'?280:175;
    if(held===pose||now-since<duration)return;
    held=pose;
    if(pose===next){
      send(pose);
      expires=now+2700;
      next=pose==='3'?'2':pose==='2'?'1':'3';
      if(pose==='1')send('fireworks');
      return;
    }
    if(pose==='pinch'||pose==='open'||pose==='fist'){
      if(next!=='3')send('clear');
      next='3';send(pose);
    }
  }
  return {update,reset};
}

function installHands({stage,select,grab,notice}){
  const by=id=>document.getElementById(id);
  const button=by('gestures'),guide=by('guide'),start=by('enable'),monitor=by('monitor');
  const cursor=by('cursor'),video=by('camera'),count=by('countdown'),viewer=by('lightbox');
  let generation=0,mode='off',stream,tracker,frame=0,lastVideo=-1,lastRun=0;
  let filtered,baseline,lastSeen=0,wasPinching=false,clearNumber,selected,pointerX,pointerY;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const events=gestureSequence(action=>{
    if(action==='clear'){count.textContent='';return}
    if(action==='pinch'){
      if(viewer.open)viewer.close();
      else if(selected)grab(Number(selected.dataset.index));
      else if(filtered)stage.burst(pointerX,pointerY,100);
      return;
    }
    if(viewer.open)return;
    if(action==='open'||action==='fist'){
      const shape=action==='open'?2:0;
      if(shape!==stage.view.shape){select(shape);baseline={size:filtered.scale,zoom:1}}
    }else if(action==='fireworks'){
      stage.celebrate();
      clearTimeout(clearNumber);
      clearNumber=setTimeout(()=>count.textContent='',500);
    }else{
      count.textContent=action;
    }
  });
  function target(photo){
    if(selected===photo)return;
    selected?.classList.remove('targeted');
    selected=photo;
    selected?.classList.add('targeted');
  }
  function release(){
    filtered=baseline=null;
    lastSeen=0;wasPinching=false;
    events.reset();target(null);
    cursor.hidden=true;monitor.classList.remove('tracking');
    stage.view.tracking=false;count.textContent='';
  }
  function track(landmarks,now){
    const hand=landmarks&&readPalm(landmarks,video.videoWidth/video.videoHeight,wasPinching);
    if(!hand){
      events.update(null,now);
      if(now-lastSeen>320)release();
      return;
    }
    const {view}=stage;
    const dt=lastSeen?Math.max(1,now-lastSeen):70;
    lastSeen=now;
    wasPinching=hand.pose==='pinch';
    monitor.classList.add('tracking');
    view.tracking=true;
    const prev=filtered;
    const smooth=1-Math.exp(-dt/96);
    filtered={};
    for(const key of ['x','y','cx','cy','scale']){
      filtered[key]=prev?prev[key]+(hand[key]-prev[key])*smooth:hand[key];
    }
    const {cx,cy,scale}=filtered;
    if(!baseline)baseline={size:scale,zoom:view.zoom};
    if(!viewer.open&&prev&&!wasPinching){
      const ratio=scale/baseline.size;
      const zoom=baseline.zoom*clamp(1+(ratio-1)*.95,.68,1.55);
      const steady=d=>Math.abs(d)<.002?0:d;
      stage.steer(steady(cx-prev.cx),steady(cy-prev.cy),zoom);
    }
    const x=clamp((filtered.x-.5)*1.35+.5,.01,.99)*view.w;
    const y=clamp((filtered.y-.5)*1.35+.5,.01,.99)*view.h;
    pointerX=x;pointerY=y;
    cursor.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    cursor.hidden=viewer.open||hand.pose==='fist';
    cursor.classList.toggle('hold',wasPinching);
    const photos=by('memories').children;
    let best=null,dist=Infinity;
    if(!cursor.hidden){
      for(const el of photos){
        if(!el.pose)continue;
        const {px,py,alpha}=el.pose;
        const distance=Math.hypot(x-px,y-py)+(1-alpha)*28;
        if(distance<dist){dist=distance;best=el}
      }
    }
    if(!wasPinching||!selected)target(best);
    events.update(hand.pose,now);
  }
  function stop(){
    if(mode!=='off')by('note').classList.remove('show');
    generation++;mode='off';
    cancelAnimationFrame(frame);clearTimeout(clearNumber);
    if(stream)stream.getTracks().forEach(t=>t.stop());
    stream=null;video.srcObject=null;
    if(tracker){tracker.close();tracker=null}
    release();
    button.setAttribute('aria-pressed','false');
    button.title='手势控制';button.setAttribute('aria-label',button.title);
    monitor.hidden=true;start.disabled=false;lastVideo=-1;lastRun=0;
  }
  function loop(now){
    if(mode!=='running')return;
    const modal=document.querySelector('dialog[open]');
    if(modal&&modal!==viewer){release()}
    else if(now-lastRun>=58&&video.readyState>=2&&video.currentTime!==lastVideo){
      lastRun=now;lastVideo=video.currentTime;
      try{
        const result=tracker.detectForVideo(video,now);
        track(result.landmarks[0],now);
      }catch{
        stop();notice('手势识别已中断，请重新开启');return;
      }
    }else if(now-lastSeen>450&&filtered)release();
    frame=requestAnimationFrame(loop);
  }
  function preview(small){
    monitor.classList.toggle('mini',small);
    monitor.setAttribute('aria-label',small?'展开摄像头预览':'收起摄像头预览');
  }
  monitor.onclick=()=>preview(!monitor.classList.contains('mini'));
  async function begin(){
    if(mode!=='off')return;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
      notice('请在支持摄像头的浏览器中使用 HTTPS 或 localhost 打开');return;
    }
    if(!window.DecompressionStream||!window.WebAssembly){
      notice('请更新浏览器后再试手势控制');return;
    }
    mode='starting';start.disabled=true;
    const id=++generation;
    try{
      const media=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false
      });
      if(id!==generation){media.getTracks().forEach(t=>t.stop());return}
      stream=media;
      stream.getVideoTracks()[0].onended=()=>{if(id===generation)stop()};
      video.srcObject=stream;video.muted=true;
      guide.close();
      monitor.hidden=false;preview(innerHeight<515);
      button.setAttribute('aria-pressed','true');
      button.title='关闭手势控制';button.setAttribute('aria-label',button.title);
      notice('正在启动手势识别…');
      await video.play();
      if(id!==generation)return;
      const created=await createHandTracker();
      if(id!==generation){created.close();return}
      tracker=created;mode='running';
      notice('手势控制已开启');
      frame=requestAnimationFrame(loop);
    }catch(error){
      if(id!==generation)return;
      const denied=error.name==='NotAllowedError'||error.name==='SecurityError';
      const failed=stream?'手势识别未能启动，请更新浏览器后重试':'未能使用摄像头，请检查设备是否可用';
      stop();notice(denied?'摄像头权限未开启，可在浏览器中允许访问':failed);
    }
  }
  button.onclick=()=>{if(mode==='off')guide.showModal();else stop()};
  start.onclick=begin;
  guide.addEventListener('close',()=>{if(mode==='starting'&&!stream)stop()});
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode!=='off')stop()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&mode!=='off'&&!document.querySelector('dialog[open]'))stop();
  });
}
