'use strict';
const $=id=>document.getElementById(id);
const namespace='noel:';
const stage=winterScene(), state=stage.view;
const initial='愿你岁岁欢愉，万事胜意';
const themes=[...document.querySelectorAll('#themes button')];
const modes=[...document.querySelectorAll('.modes button')];
const score=$('score');
let noticeTimer;
function note(msg){
  const n=$('note');
  (document.querySelector('dialog[open]')||document.body).append(n);
  n.textContent=msg;n.classList.add('show');clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>n.classList.remove('show'),2400);
}
function load(key,fallback){
  try{return JSON.parse(localStorage.getItem(namespace+key))??fallback}
  catch{return fallback}
}
function store(key,value){
  try{localStorage.setItem(namespace+key,JSON.stringify(value))}
  catch{note('本机存储空间不足，本次更改只在当前页面有效')}
}
function label(id,icon,text,key){
  const el=$(id);
  el.querySelector('use').setAttribute('href','#i-'+icon);
  el.setAttribute('aria-label',text);
  el.title=text+' ('+key+')';
}
for(const dialog of document.querySelectorAll('dialog')){
  const btn=$('dismiss').content.firstElementChild.cloneNode(true);
  btn.onclick=()=>dialog.close();
  dialog.append(btn);
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  };
  dialog.onclose=()=>{
    if(dialog.contains($('note')))$('note').classList.remove('show');
  };
}

function selectTheme(i){
  state.theme=i;
  const palette=palettes[i],root=document.documentElement.style;
  root.setProperty('--gold',palette.gold);root.setProperty('--pale',palette.pale);
  themes.forEach((btn,n)=>btn.setAttribute('aria-pressed',n===i));
}
themes.forEach((el,i)=>el.onclick=()=>{
  selectTheme(i);stage.burst(state.x,state.y,45);
});
selectTheme(0);
function selectShape(i){
  stage.shape(i);
  $('night').classList.toggle('scattered',i===2);
  $('air').setAttribute('aria-label',['星光圣诞树','星光爱心','流动的星云'][i]);
  modes.forEach((btn,n)=>btn.setAttribute('aria-pressed',n===i));
}
modes.forEach((el,i)=>el.onclick=()=>selectShape(i));
$('controls').onclick=()=>$('settings').showModal();
$('rotate').checked=state.spin;
$('snow').checked=state.snow;
$('rotate').onchange=e=>state.spin=e.target.checked;
$('snow').onchange=e=>state.snow=e.target.checked;
$('brightness').oninput=e=>state.light=e.target.value/100;
$('reset').onclick=()=>{stage.reset();$('settings').close()};
score.volume=$('volume').value/100;
$('volume').oninput=e=>score.volume=e.target.value/100;
function updateMusic(){
  const on=!score.paused;
  $('music').setAttribute('aria-pressed',on);
  label('music',on?'sound':'music',on?'暂停音乐':'播放音乐','M');
}
// Some browsers require a trusted tap or key press before allowing audible playback.
const unlockEvents=['pointerdown','touchend','click','keydown'];
function endAutostart(){
  score.autoplay=false;
  for(const event of unlockEvents)document.removeEventListener(event,unlockMusic,true);
}
function unlockMusic(e){
  if(e&&($('music').contains(e.target)||e.key?.toLowerCase()==='m'||e.metaKey||e.ctrlKey||e.altKey))return;
  if(score.paused)score.play().catch(updateMusic);
}
score.onplaying=()=>{endAutostart();updateMusic()};
score.onpause=updateMusic;
for(const event of unlockEvents)document.addEventListener(event,unlockMusic,{capture:true,passive:true});
unlockMusic();
$('music').onclick=async()=>{
  endAutostart();
  if(!score.paused){score.pause();return}
  if(score.volume===0){score.volume=.55;$('volume').value=55}
  try{await score.play()}catch(e){if(e.name!=='AbortError')note('未能播放音乐，请稍后再试')}
};
const hasFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
const root=document.documentElement;
const canFull=document.fullscreenEnabled||document.webkitFullscreenEnabled;
function fullLabel(){
  label('fullscreen',hasFull()?'exit':'full',hasFull()?'退出全屏':canFull?'进入全屏':'隐藏界面','F');
}
fullLabel();
$('fullscreen').onclick=async()=>{
  if(!canFull){$('night').classList.add('quiet');note('轻点画面即可恢复界面');return}
  try{
    if(hasFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
  }catch{note('当前浏览器不支持全屏')}
};
document.addEventListener('fullscreenchange',fullLabel);
document.addEventListener('webkitfullscreenchange',fullLabel);
let greeting=load('greeting',{text:initial,from:''});
function applyGreeting(){
  $('wish').textContent=greeting.text;
  if(greeting.from){
    const by=document.createElement('em');
    by.textContent='— '+greeting.from;$('wish').append(by);
  }
  $('wish').classList.toggle('long',greeting.text.length>18);
  stage.resize();
}
applyGreeting();
$('message').oninput=()=>{
  $('message').setCustomValidity('');
  $('count').textContent=$('message').value.length+' / 36';
};
$('write').onclick=()=>{
  $('message').value=greeting.text;$('signature').value=greeting.from;
  $('message').oninput();$('editor').showModal();$('message').select();
};
$('letter').onsubmit=e=>{
  e.preventDefault();
  const text=$('message').value.trim().replace(/\s*\n\s*/g,' ');
  if(!text){$('message').setCustomValidity('写一句祝福吧');$('message').reportValidity();return}
  greeting={text,from:$('signature').value.trim()};
  $('editor').close();applyGreeting();store('greeting',greeting);
  stage.burst(state.x,state.y-state.scale*.33,140);
  setTimeout(()=>stage.burst(state.x+.24*state.scale,state.y,70),280);
  setTimeout(()=>stage.burst(state.x-.24*state.scale,state.y+.1*state.scale,70),490);
};

let photos=load('photos',[]),index=0;
function viewPhoto(i){
  index=(i+photos.length)%photos.length;
  $('picture').src=photos[index];
  $('picture').alt='圣诞照片 '+(index+1)+' / '+photos.length;
  $('previous').hidden=$('next').hidden=photos.length<2;
  if(!$('lightbox').open)$('lightbox').showModal();
}
$('next').onclick=()=>viewPhoto(index+1);
$('previous').onclick=()=>viewPhoto(index-1);
function arrange(){
  $('memories').replaceChildren();$('thumbnails').replaceChildren();
  const buttons=photos.map((src,i)=>{
    const el=document.createElement('button');
    el.className='photo';el.dataset.index=i;
    const img=new Image();
    img.alt='查看照片 '+(i+1);img.draggable=false;img.src=src;
    el.append(img);el.onclick=()=>viewPhoto(i);$('memories').append(el);
    const cell=document.createElement('div'),remove=$('dismiss').content.firstElementChild.cloneNode(true);
    remove.className='';remove.title='移除照片';remove.setAttribute('aria-label','移除照片 '+(i+1));
    remove.onclick=()=>{photos.splice(i,1);store('photos',photos);arrange()};
    const thumb=img.cloneNode();thumb.alt='';
    cell.append(thumb,remove);$('thumbnails').append(cell);
    return el;
  });
  stage.setPhotos(buttons);
  $('choose').hidden=photos.length>=8;
  $('done').hidden=!photos.length;
}
arrange();
$('album').onclick=()=>$('pictures').showModal();
$('done').onclick=()=>{$('pictures').close();stage.reset()};
$('choose').onclick=()=>$('files').click();
async function thumbnail(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const factor=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.naturalWidth*factor));c.height=Math.max(1,Math.round(img.naturalHeight*factor));
    const cx=c.getContext('2d');
    cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
    cx.drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',.83);
  }finally{URL.revokeObjectURL(url)}
}
$('files').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';
  $('choose').disabled=true;$('done').disabled=true;
  let failed=false;
  for(const f of files){
    if(photos.length===8){note('最多可以挂 8 张照片');break}
    try{photos.push(await thumbnail(f))}catch{failed=true}
  }
  if(failed)note('部分照片无法读取，请换用 JPG 或 PNG');
  $('choose').disabled=false;$('done').disabled=false;
  arrange();store('photos',photos);
};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
  if($('lightbox').open){
    if(e.key==='ArrowLeft')viewPhoto(index-1);
    if(e.key==='ArrowRight')viewPhoto(index+1);
  }
  if(document.querySelector('dialog[open]'))return;
  switch(e.key.toLowerCase()){
    case ' ':e.preventDefault();$('rotate').click();note(state.spin?'已开启旋转':'已暂停旋转');break;
    case 'r':stage.reset();break;
    case 'm':$('music').click();break;
    case 'f':$('fullscreen').click();break;
    case 'h':$('night').classList.toggle('quiet');break;
    case 'escape':$('night').classList.remove('quiet');break;
  }
});

// Draw the current scene without its controls, using the same background crop.
async function postcard(){
  const bg=$('fjord'),title=$('lettering');
  await Promise.all([bg.decode(),title.decode(),document.fonts.ready]);
  const {w,h}=state;
  const output=document.createElement('canvas'),c=output.getContext('2d');
  const ratio=Math.min(3,Math.max(1800/Math.max(w,h),state.dpr));
  output.width=Math.round(w*ratio);output.height=Math.round(h*ratio);
  c.scale(ratio,ratio);
  const crop=bg.getBoundingClientRect();
  c.drawImage(bg,crop.x,crop.y,crop.width,crop.height);
  for(const id of ['sky','lights','air'])c.drawImage($(id),0,0,w,h);
  const frames=Array.from($('memories').children).filter(el=>el.pose)
    .sort((a,b)=>a.pose.alpha-b.pose.alpha);
  for(const el of frames){
    const {px,py,size,rot,alpha}=el.pose;
    const img=el.firstChild,iw=img.naturalWidth,ih=img.naturalHeight,s=Math.min(iw,ih);
    if(!s)continue;
    c.save();c.globalAlpha=alpha;c.translate(px,py);c.rotate(rot);
    c.fillStyle='#fffaee';c.fillRect(-size/2,-size/2,size,size);
    c.drawImage(img,(iw-s)/2,(ih-s)/2,s,s,3-size/2,3-size/2,size-6,size-6);
    c.restore();
  }
  const box=title.getBoundingClientRect();
  c.shadowColor='#ffb89638';c.shadowBlur=14*ratio;
  c.drawImage(title,box.x,box.y,box.width,box.height);
  c.textAlign='center';c.textBaseline='middle';
  c.shadowColor='#10071a';c.shadowBlur=10*ratio;
  // Reuse the browser's actual line breaks, including signatures and long messages.
  function caption(el){
    const style=getComputedStyle(el),text=el.firstChild;
    if(!text)return;
    c.font=style.fontSize+' '+style.fontFamily;
    c.letterSpacing=style.letterSpacing;c.fillStyle=style.color;
    const range=document.createRange(),lines=[];
    let offset=0;
    for(const letter of text.data){
      range.setStart(text,offset);offset+=letter.length;range.setEnd(text,offset);
      const rect=range.getBoundingClientRect();
      if(!rect.height)continue;
      let line=lines.at(-1);
      if(!line||Math.abs(line.y-rect.top)>1){
        line={y:rect.top,h:rect.height,str:''};lines.push(line);
      }
      line.str+=letter;
    }
    const bounds=el.getBoundingClientRect();
    for(const line of lines)c.fillText(line.str,bounds.x+bounds.width/2,line.y+line.h/2,bounds.width);
  }
  caption($('wish'));
  if(greeting.from)caption($('wish').querySelector('em'));
  return new Promise(resolve=>output.toBlob(resolve,'image/png'));
}
function download(blob,name){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(blob);
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('save').onclick=async()=>{
  $('save').disabled=true;
  try{
    const blob=await postcard();
    if(!blob)throw Error('empty canvas');
    download(blob,'Noël-星夜圣诞.png');
    $('settings').close();
  }catch{note('未能导出，请用浏览器打开主文件 index.html')}
  finally{$('save').disabled=false}
};

installHands({stage,select:selectShape,grab:viewPhoto,notice:note});
