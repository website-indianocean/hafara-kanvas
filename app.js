'use strict';
const $=id=>document.getElementById(id);
const scenes=[
 {a:0,b:10,v0:0,v1:2,head:'From fabric <em>to possibilities.</em>',tag:'THE BEGINNING',desc:'Dari selembar kain, lahir berbagai kemungkinan.',cta:'Jelajahi Hafara',next:1,x:7,y:34,w:55,crop:48},
 {a:10,b:22,v0:2,v1:5,head:'A world <em>of patterns.</em>',tag:'MATERIAL / 02',desc:'Beragam motif, tak terbatas kemungkinan.',cta:'Lihat koleksi',next:5,x:54,y:28,w:39,crop:53,style:'right'},
 {a:22,b:35,v0:5,v1:7.5,head:'From fabric <em>to form.</em>',tag:'CREATIVE PROCESS / 03',desc:'Dari material menjadi karya, satu langkah demi satu langkah.',cta:'Masuki studio',next:3,x:7,y:29,w:48,crop:50},
 {a:35,b:45,v0:7.5,v1:10,head:'Where creativity <em>takes shape.</em>',tag:'INSIDE HAFARA / 04',desc:'Ruang untuk berkreasi, belajar, dan berbagi.',cta:'Lanjutkan perjalanan',next:4,x:7,y:31,w:70,crop:50},
 {a:45,b:60,v0:10,v1:15,head:'Every stitch <em>matters.</em>',tag:'CRAFTSMANSHIP / 05',desc:'Makna dalam setiap jahitan dan setiap karya.',cta:'Jelajahi karya',next:5,x:7,y:28,w:49,crop:45},
 {a:60,b:80,v0:15,v1:20,head:'Different patterns. <em>Endless character.</em>',tag:'THE COLLECTION / 06',desc:'Koleksi motif Hafara dalam foto asli.',cta:'Kenali kegiatan',next:6,x:7,y:14,w:86,crop:55,style:'collection'},
 {a:80,b:93,v0:20,v1:24,head:'Learn. Create. <em>Grow.</em>',tag:'OUR COMMUNITY / 07',desc:'Kreativitas untuk semua. Dokumentasi kegiatan pelatihan menjahit.',cta:'Lanjutkan',next:7,x:7,y:28,w:43,crop:50,style:'gallery'},
 {a:93,b:100,v0:24,v1:27.03784,head:'Your creative <em>journey begins here.</em>',tag:'THE FINAL TOUCH / 08',desc:'Temukan berbagai kemungkinan bersama Hafara.',cta:'Kembali ke koleksi',next:5,x:7,y:28,w:75,crop:50}
];
const video=$('video'),stage=$('stage'),fallback=$('fallback'),journey=$('journey');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 1024px), (max-width: 1366px) and (hover: none) and (pointer: coarse)');
const maxTime=810/29.995, frameCount=162;
let mode='auto',renderer='poster',activeSource='',generation=0,target=0,displayed=0,progress=0,currentScene=-1,ready=false,pending=false,seekStart=0,lastSeek=0,raf=0,frameRequest='',lastError='',lastMode='',watchdog=0;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function sceneAt(p){const i=scenes.findIndex(s=>p<s.b);return i<0?7:i;}
function timeAt(p){const s=scenes[sceneAt(p)];return Math.min(maxTime,s.v0+(s.v1-s.v0)*clamp((p-s.a)/(s.b-s.a),0,1));}
function progressAt(t){const i=scenes.findIndex(s=>t<s.v1),s=scenes[i<0?7:i];return t>=maxTime-.001?100:s.a+(s.b-s.a)*clamp((t-s.v0)/(s.v1-s.v0),0,1);}
function actualMode(){return mode==='auto'?(reduced.matches?'still':'desktop'):mode;}
function diagnostics(){if($('qa').hidden)return; $('qScene').textContent=String(sceneAt(progress)+1).padStart(2,'0'); $('qTarget').textContent=target.toFixed(2)+'s'; $('qTime').textContent=displayed.toFixed(2)+'s'; $('qLag').textContent=Math.round(Math.abs(target-displayed)*1000)+' ms'; $('qRenderer').textContent=renderer;$('qSeek').textContent=lastSeek?Math.round(lastSeek)+' ms':'—';$('qStatus').textContent=lastError|| (pending?'Seeking':ready?'Ready':'Loading');$('jump').value=progress.toFixed(1);}
const asset = '';
const presentation = [
 {name:'The Beginning',head:'From fabric <em>to possibilities.</em>',cta:'Jelajahi Hafara',next:1},
 {name:'A World of Patterns',head:'A world <em>of patterns.</em>',cta:'Lihat motif',next:5,panels:[['textures-HFR-01-motif.webp','Geometris'],['textures-HFR-05-motif.webp','Abstrak'],['textures-HFR-08-motif.webp','Floral']]},
 {name:'From Fabric to Form',head:'From fabric <em>to form.</em>',cta:'Kenali proses',next:4,panels:[['textures-HFR-01-motif.webp','01 / Material'],['products-HFR-01-source-crop.webp','02 / Hasil karya']]},
 {name:'Inside Hafara',head:'Where creativity <em>takes shape.</em>',cta:'Kenali studio',next:4},
 {name:'Every Stitch Matters',head:'Every stitch <em>matters.</em>',cta:'Jelajahi karya',next:5,panels:[['workshops-doc-04.webp','Proses'],['textures-HFR-03-motif.webp','Detail motif']]},
 {name:'The Collection',head:'Different patterns. <em>Endless character.</em>',cta:'Lihat koleksi',action:'collection',panels:[['products-collection-original.webp','Dokumentasi koleksi asli']]},
 {name:'Learn. Create. Grow.',head:'Learn. Create. <em>Grow.</em>',cta:'Informasi pelatihan',action:'workshop',panels:[['workshops-doc-08.webp','Kegiatan bersama'],['workshops-doc-09.webp','Dokumentasi'],['workshops-doc-06.webp','Proses belajar']]},
 {name:'Your Creative Journey',head:'Your creative <em>journey begins here.</em>',cta:'Jelajahi koleksi',next:5}
];
const panelHost=$('sceneVisual');
const sceneGroups=presentation.map((s,i)=>{
 const group=document.createElement('div');group.className='scene-group group-'+(i+1);group.hidden=true;group.inert=true;
 for(const [file,label] of s.panels||[]){const b=document.createElement('button');b.type='button';b.className='exhibit';b.setAttribute('aria-label','Perbesar '+label);const img=new Image();img.src=asset+file;img.alt=label;img.decoding='async';const cap=document.createElement('span');cap.textContent=label;b.append(img,cap);b.addEventListener('click',()=>openViewer(i, s.panels.indexOf(s.panels.find(x=>x[0]===file))));group.append(b);}
 if(i===2){const note=document.createElement('p');note.className='process-note';note.textContent='Ilustrasi visual material dan hasil karya';group.append(note);}
 if(i===5){const depth=document.createElement('div');depth.className='product-depth';for(const id of ['01','05']){const img=new Image();img.src=asset+'products-HFR-'+id+'-spatial.webp';img.alt='';img.decoding='async';depth.append(img);}group.append(depth);}
 panelHost.append(group);return group;
});
let lastRendered = NaN, lastRenderedMode = "";
function render(p){
 if(document.body.classList.contains("subpage"))return;
 const rm=actualMode(); if(p===lastRendered && rm===lastRenderedMode)return; lastRendered=p;lastRenderedMode=rm;
 const i=sceneAt(p),s=scenes[i],v=presentation[i],l=clamp((p-s.a)/(s.b-s.a),0,1),still=actualMode()==='still';
 const enter=still||i===0?1:clamp(l/.17,0,1),exit=still||i===7?1:clamp((1-l)/.17,0,1),fade=Math.min(enter,exit);
 stage.style.setProperty('--alpha',fade.toFixed(3));stage.style.setProperty('--enter',enter.toFixed(3));stage.style.setProperty('--exit',exit.toFixed(3));stage.style.setProperty('--clip',((1-fade)*100).toFixed(2)+'%');stage.style.setProperty('--dy',((1-enter)*24-(1-exit)*24).toFixed(1)+'px');stage.style.setProperty('--crop',s.crop+'%');stage.style.setProperty('--local',l.toFixed(4));stage.style.setProperty('--drift',((l-.5)*22*(still?0:1)).toFixed(2)+'px');stage.style.setProperty('--reveal',((1-clamp((l-.12)/.42,0,1))*100*(still?0:1)).toFixed(2)+'%');stage.style.setProperty('--scale',still?'1':(.97+.03*fade).toFixed(4));stage.style.setProperty('--assembly',still?'1':clamp((l-.24)/.28,0,1).toFixed(3));
 if(i!==currentScene){currentScene=i;stage.className='stage scene-'+(i+1)+' '+(s.style||'');stage.dataset.scene='S0'+(i+1);stage.style.setProperty('--x',s.x+'%');stage.style.setProperty('--y',s.y+'%');stage.style.setProperty('--w',s.w+'%');$('eyebrow').textContent='0'+(i+1)+' / STUDIO JOURNEY';$('headline').innerHTML=v.head;$('description').textContent=s.desc;$('cta').innerHTML=v.cta+' <span aria-hidden="true">↗</span>';$('cta').dataset.next=v.next??'';sceneGroups.forEach((g,j)=>{g.hidden=j!==i;g.inert=j!==i;});$('secondary').hidden=i!==7;document.querySelectorAll('[data-nav]').forEach(el=>{const active=Number(el.dataset.nav)===i||(el.dataset.nav==='0'&&![3,5,6].includes(i));el.classList.toggle('selected',active);if(active)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current');});}
 const inactive=fade<.15;sceneGroups[i].inert=inactive;$('copy').inert=inactive;$('cta').tabIndex=inactive?-1:0;$('secondary').tabIndex=inactive||i!==7?-1:0;
 // Adaptive nav changes with scene/scroll without remounting.
 if(!document.body.classList.contains('subpage'))document.body.classList.toggle('scrolled',p>.5);
}
// Original WebP frame bytes, grouped into six-frame local script packs.
// One pack load in flight, three cached packs, latest request wins.
const framePacks=new Map();
let wantedFrame=null,packLoading=null,decodingKey='';
window.hafaraRegisterFrames=(id,frames)=>{
 if(!packLoading||packLoading.id!==id||!Array.isArray(frames)||frames.length!==6)return;
 framePacks.set(id,frames);
 while(framePacks.size>3)framePacks.delete(framePacks.keys().next().value);
};
function paintFallback(){
 const f=wantedFrame;
 if(!f||f.token!==generation||frameRequest!==f.key)return;
 const frames=f.end?null:framePacks.get(f.pack);
 if(!f.end&&!frames){
  if(packLoading)return;
  const script=document.createElement('script');
  const id=f.pack;packLoading={id,script};
  script.src='frames-pack-'+String(id).padStart(2,'0')+'.js';
  const finish=()=>{
   script.remove();packLoading=null;
   if(!framePacks.has(id)&&wantedFrame?.pack===id&&wantedFrame.token===generation&&!wantedFrame.end){lastError='Paket frame tidak dapat dibaca';diagnostics();return;}
   paintFallback();
  };
  script.onload=finish;script.onerror=finish;document.head.append(script);return;
 }
 if(!f.end){framePacks.delete(f.pack);framePacks.set(f.pack,frames);}
 const src=f.end?'final.webp':'data:image/webp;base64,'+frames[(f.n-1)%6];
 const decodeId=f.token+':'+f.key;if(decodingKey===decodeId)return;decodingKey=decodeId;
 const img=new Image();img.onload=()=>{
  if(decodingKey===decodeId)decodingKey='';
  if(f.token!==generation||frameRequest!==f.key)return;
  fallback.src=src;fallback.classList.add('ready');displayed=f.end?maxTime:(f.n-1)/6;
  renderer=f.m==='still'?'Still / reduced motion':'Frames / 6 fps';ready=true;
  render(f.m==='still'?progress:progressAt(displayed));diagnostics();
 };
 img.onerror=()=>{if(decodingKey===decodeId)decodingKey='';if(f.token===generation&&frameRequest===f.key){lastError='Frame tidak dapat dibaca';diagnostics();}};
 img.src=src;
}
function showFrame(){
 const m=actualMode(),idx=sceneAt(progress),s=scenes[idx];
 const t=m==='still'?s.v0:target,n=clamp(Math.round(t*6)+1,1,frameCount);
 const end=m!=='still'&&target>=maxTime-.02,key=end?'final':m+':'+n;
 if(frameRequest===key)return;
 frameRequest=key;wantedFrame={key,token:generation,m,n,end,pack:Math.floor((n-1)/6)+1};paintFallback();
}
function useFallback(reason){generation++;clearTimeout(watchdog);pending=false;ready=false;lastError=reason||'';activeSource='';video.pause();video.removeAttribute('src');video.load();video.classList.remove('ready');renderer='Poster';mode='frames';$('mode').value='frames';frameRequest='';showFrame();}
function seek(){if(!ready||pending||!activeSource||document.hidden)return;const dest=clamp(target,0,Math.min(maxTime,video.duration-.015));if(Math.abs(video.currentTime-dest)<.020){displayed=video.currentTime;render(progressAt(displayed));diagnostics();return;}pending=true;seekStart=performance.now();const token=generation;try{video.currentTime=dest;}catch(e){useFallback('Seek gagal; menggunakan fallback');return;}clearTimeout(watchdog);watchdog=setTimeout(()=>{if(generation===token&&pending)useFallback('Seek timeout; menggunakan fallback');},3500);diagnostics();}
video.addEventListener('loadeddata',()=>{if(!activeSource)return;clearTimeout(watchdog);ready=true;pending=false;displayed=video.currentTime;renderer='Video / 720p';video.classList.add('ready');fallback.classList.remove('ready');render(progressAt(displayed));diagnostics();seek();});
video.addEventListener('seeked',()=>{if(!activeSource||!ready)return;clearTimeout(watchdog);if(pending)lastSeek=performance.now()-seekStart;pending=false;displayed=video.currentTime;render(progressAt(displayed));diagnostics();seek();});
video.addEventListener('error',()=>{if(activeSource)useFallback('Video tidak dapat dibaca; menggunakan fallback');});
function setMode(v){if(v==='mobile')v='desktop';mode=v;$('mode').value=v;lastMode=actualMode();generation++;clearTimeout(watchdog);pending=false;ready=false;lastError='';lastSeek=0;frameRequest='';const m=actualMode();if(m==='frames'||m==='still'){activeSource='';video.pause();video.removeAttribute('src');video.load();video.classList.remove('ready');showFrame();return;}activeSource='desktop.mp4';video.classList.remove('ready');video.src=activeSource;video.load();const token=generation;watchdog=setTimeout(()=>{if(generation===token&&!ready)useFallback('Video loading timeout; menggunakan fallback');},10000);diagnostics();}
function readScroll(){raf=0;if(document.body.classList.contains("subpage"))return;const travel=journey.offsetHeight-stage.offsetHeight;const preserve=lastTravel>0&&Math.abs(travel-lastTravel)>2&&progress>0&&progress<100;lastTravel=travel;if(preserve)go(progress);progress=clamp(-journey.getBoundingClientRect().top/Math.max(1,travel)*100,0,100);target=timeAt(progress);if(actualMode()==='frames'||actualMode()==='still')showFrame();else if(ready)seek();else render(progress);diagnostics();}
function schedule(){if(document.body.classList.contains("subpage"))return;if(!raf)raf=requestAnimationFrame(readScroll);}
function go(p){const travel=journey.offsetHeight-stage.offsetHeight;window.scrollTo({top:window.scrollY+journey.getBoundingClientRect().top+travel*clamp(p,0,100)/100,behavior:'instant'});schedule();}
function goScene(i){const s=scenes[i];go(i===0?0:s.a+(s.b-s.a)*.45);}
window.addEventListener('scroll',schedule,{passive:true});let lastTravel=0, resizeFrame=0;
function rememberTravel(){if(!document.body.classList.contains('subpage'))lastTravel=journey.offsetHeight-stage.offsetHeight;}
window.addEventListener('resize',()=>{if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(document.body.classList.contains('subpage'))return;const nextTravel=journey.offsetHeight-stage.offsetHeight;const oldProgress=progress;if(mode==='auto'&&lastMode!==actualMode())setMode('auto');const preserve=lastTravel>0&&Math.abs(nextTravel-lastTravel)>2&&oldProgress>0&&oldProgress<100;lastTravel=nextTravel;if(preserve)go(oldProgress);schedule();});},{passive:true});reduced.addEventListener('change',()=>{if(!document.body.classList.contains('subpage')&&mode==='auto')setMode('auto');});document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});window.addEventListener('pageshow',schedule);
$('mode').addEventListener('change',e=>setMode(e.target.value));$('jump').addEventListener('input',e=>go(Number(e.target.value)));document.querySelectorAll('[data-scene]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();goScene(Number(el.dataset.scene));}));$('cta').addEventListener('click',()=>{const v=presentation[currentScene];if(v.action==='collection')openViewer(5,0);else if(v.action==='workshop')openViewer(6,0);else goScene(v.next);});$('secondary').addEventListener('click',()=>goScene(6));
function qa(open){$('qa').hidden=!open;if(open)diagnostics();}$('closeQA').addEventListener('click',()=>qa(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('qa').hidden)qa(false);});scenes.forEach((s,i)=>{const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','Scene '+(i+1));b.onclick=()=>goScene(i);$('sceneButtons').append(b);});
// Read-only diagnostic surface used by automated browser QA.
window.hafaraQA={state:()=>({progress,target,displayed,renderer,ready,pending,lastSeek,currentScene,mode,actualMode:actualMode(),error:lastError}),go,setMode:v=>{$('mode').value=v;setMode(v);},timeAt,progressAt};
// V9 local prototype dialogs: no fictional product data or routes.
let viewerScene=5,viewerIndex=0,oldFocus=null;
const viewer=$('viewer'), viewerImage=$('viewerImage');
function viewerItems(i){if(i===5)return [['products-collection-original.webp','Koleksi asli'],...['01','02','03','04','05'].map(id=>['products-HFR-'+id+'-source-crop.webp','HFR-'+id+' / detail foto sumber'])];if(i===6)return [...presentation[6].panels,...['01','02','03','04','05','07'].map(id=>['workshops-doc-'+id+'.webp','Dokumentasi pelatihan'])];return presentation[i].panels||[];}
function updateViewer(){const items=viewerItems(viewerScene);viewerIndex=(viewerIndex+items.length)%items.length;const [src,label]=items[viewerIndex];viewerImage.src=asset+src;viewerImage.alt=label;$('viewerCaption').textContent=label+' · '+(viewerIndex+1)+' / '+items.length;$('viewerNote').textContent=viewerScene===5?'Foto sumber; detail produk yang tertutup tidak direkonstruksi. Nama, harga dan stok belum dikonfirmasi.':viewerScene===6?'Dokumentasi kegiatan. Jadwal dan biaya belum dikonfirmasi.':'Sampel visual dari foto asli, bukan tekstur seamless.';$('viewerPrev').disabled=items.length<2;$('viewerNext').disabled=items.length<2;viewerImage.parentElement.scrollTo(0,0);}
function openViewer(i,j){viewerScene=i;viewerIndex=j;oldFocus=document.activeElement;updateViewer();if(!viewer.open){viewer.showModal();document.body.classList.add('modal-open');} $('viewerClose').focus();}
$('viewerClose').onclick=()=>viewer.close();$('viewerPrev').onclick=()=>{viewerIndex--;updateViewer();};$('viewerNext').onclick=()=>{viewerIndex++;updateViewer();};viewer.addEventListener('close',()=>{if(viewer.open)return;document.body.classList.remove('modal-open');if(oldFocus?.isConnected&&!oldFocus.closest('[inert],[hidden]'))oldFocus.focus({preventScroll:true});oldFocus=null;});viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){viewerIndex--;updateViewer();}if(e.key==='ArrowRight'){viewerIndex++;updateViewer();}});
const menu=$('mobileMenu');$('menuToggle').onclick=()=>{oldFocus=document.activeElement;menu.showModal();document.body.classList.add('modal-open');};$('menuClose').onclick=()=>menu.close();menu.addEventListener('close',()=>{if(menu.open)return;if(!viewer.open&&!$('contact').open){document.body.classList.remove('modal-open');if($('qa').hidden&&document.activeElement===document.body)$('menuToggle').focus({preventScroll:true});}});menu.querySelectorAll('[data-scene]').forEach(b=>b.addEventListener('click',()=>menu.close()));$('menuGallery').onclick=()=>{menu.close();openViewer(6,0);};$('galleryNav').onclick=()=>openViewer(6,0);function openContact(){oldFocus=document.activeElement;$('contact').showModal();document.body.classList.add('modal-open');}$('contactNav').onclick=openContact;$('menuContact').onclick=()=>{menu.close();openContact();};$('contactClose').onclick=()=> $('contact').close();$('contact').addEventListener('close',()=>{document.body.classList.remove('modal-open');(small.matches?$('menuToggle'):$('contactNav')).focus();});

render(0);setMode('auto');schedule();
