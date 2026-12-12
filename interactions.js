'use strict';

// Dialog, FAQ and navigation lifecycle
(() => {
 const dialogs=[...document.querySelectorAll('dialog')];
 const syncModal=()=>{document.body.classList.toggle('modal-open',dialogs.some(d=>d.open));if(!document.documentElement.classList.contains('hafara-menu-open'))$('menuToggle').setAttribute('aria-expanded',String(menu.open));};syncModal();
 const watch=new MutationObserver(syncModal);
 for(const d of dialogs){watch.observe(d,{attributes:true,attributeFilter:['open']});d.addEventListener('close',syncModal);}
 for(const [img,step] of [[viewerImage,n=>{viewerIndex+=n;updateViewer();}],[photoImage,stepPhoto]]){
  let start=null;
  img.addEventListener('touchstart',e=>{start=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
  img.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  img.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;start=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.35)step(dx<0?1:-1);},{passive:true});
 }
 // V21: answer height and indicator share a single reversible transition.
 const faqAnimations=new WeakMap();
 root.addEventListener('click',e=>{
  const summary=e.target.closest('.faq-list summary');if(!summary||reduced.matches)return;
  const d=summary.parentElement,answer=d.querySelector(':scope > div');if(!answer||!answer.animate)return;
  e.preventDefault();const previous=faqAnimations.get(d),closing=previous?!previous.closing:d.open;
  const start=d.open?answer.getBoundingClientRect().height:0;
  const startOpacity=d.open?Number(getComputedStyle(answer).opacity):0;
  if(previous)previous.animation.cancel();
  if(!d.open)d.open=true;
  const end=closing?0:answer.scrollHeight;
  // Update target at the same instant as the answer animation, not on its finish.
  d.toggleAttribute('data-faq-closing',closing);
  const animation=answer.animate([{height:start+'px',opacity:startOpacity},{height:end+'px',opacity:closing?0:1}],{duration:230,easing:'cubic-bezier(.2,.7,.2,1)',fill:'both'});
  const token={animation,closing};faqAnimations.set(d,token);answer.style.overflow='hidden';
  animation.onfinish=()=>{if(faqAnimations.get(d)!==token)return;if(closing)d.open=false;d.removeAttribute('data-faq-closing');answer.style.removeProperty('overflow');faqAnimations.delete(d);animation.cancel();};
 });
 let mediaObserver;
 const watchMedia=()=>{if(mediaObserver)mediaObserver.disconnect();if(!('IntersectionObserver' in window))return;mediaObserver=new IntersectionObserver(entries=>{for(const e of entries)if(!e.isIntersecting)e.target.pause();},{threshold:0});root.querySelectorAll('video').forEach(v=>mediaObserver.observe(v));};
 const routeWatch=new MutationObserver(watchMedia);routeWatch.observe(root,{childList:true});watchMedia();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)root.querySelectorAll('video').forEach(v=>v.pause());});
 let lastSave=0,saveRAF=0;
 window.addEventListener('scroll',()=>{if(saveRAF)return;saveRAF=requestAnimationFrame(()=>{saveRAF=0;const now=performance.now();if(now-lastSave>240){lastSave=now;savePosition();}});},{passive:true});
 root.addEventListener('change',savePosition);root.addEventListener('input',e=>{if(e.target.id==='catalogSearch')savePosition();});
 root.addEventListener('click',e=>{if(e.target.closest('[data-category]'))queueMicrotask(savePosition);});
})();


// V18: Pamasidi-style anchored navigation panel; header remains interactive.
(()=>{
 const panel=document.getElementById('mobileMenu'),toggle=document.getElementById('menuToggle'),header=document.querySelector('.nav');
 const compact=matchMedia('(max-width:1024px), (max-width:1366px) and (hover:none) and (pointer:coarse)');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const inertBefore=new Map(); let motion=null,closing=false;
 const nativeClose=panel.close.bind(panel);
 function geometry(){const r=header.getBoundingClientRect();panel.style.setProperty('--panel-left',r.left+'px');panel.style.setProperty('--panel-right',Math.max(0,innerWidth-r.right)+'px');panel.style.setProperty('--panel-top',Math.ceil(r.bottom+8)+'px');}
 function lock(){for(const el of document.querySelectorAll('main,footer')){if(!inertBefore.has(el))inertBefore.set(el,el.inert);el.inert=true;}document.documentElement.classList.add('hafara-menu-open');}
 function unlock(){for(const [el,value] of inertBefore)el.inert=value;inertBefore.clear();document.documentElement.classList.remove('hafara-menu-open');}
 function setToggle(on){toggle.setAttribute('aria-expanded',String(on));toggle.setAttribute('aria-label',on?'Tutup menu navigasi':'Buka menu navigasi');}
 function stop(){if(motion){motion.cancel();motion=null;}for(const a of panel.querySelectorAll('a'))a.getAnimations().forEach(x=>x.cancel());}
 function finish(focus=true){stop();closing=false;if(panel.open)nativeClose();unlock();setToggle(false);if(focus&&compact.matches)toggle.focus({preventScroll:true});}
 // Route changes and native callers must unlock synchronously, without stale inert state.
 panel.close=function(){finish(false);};
 function open(){if(!compact.matches)return;const wasOpen=panel.open;const current=wasOpen?getComputedStyle(panel):null;const start=wasOpen?{opacity:current.opacity,transform:current.transform}:{opacity:0,transform:'translateY(-8px) scale(.992)'};stop();closing=false;geometry();if(!wasOpen){panel.show();panel.scrollTop=0;}lock();setToggle(true);panel.querySelector('a')?.focus({preventScroll:true});if(!reduce.matches&&panel.animate){motion=panel.animate([start,{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.25,.68,.25,1)',fill:'backwards'});if(!wasOpen)panel.querySelectorAll('a').forEach((a,i)=>a.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:700,delay:120+Math.min(i,4)*25,easing:'cubic-bezier(.25,.68,.25,1)',fill:'backwards'}));}}
 function close(){if(!panel.open||closing)return;if(reduce.matches||!panel.animate){finish();return;}const c=getComputedStyle(panel),start={opacity:c.opacity,transform:c.transform};stop();closing=true;setToggle(false);toggle.focus({preventScroll:true});motion=panel.animate([start,{opacity:0,transform:'translateY(-8px) scale(.992)'}],{duration:480,easing:'cubic-bezier(.42,0,.58,1)',fill:'forwards'});const token=motion;token.onfinish=()=>{if(motion===token)finish();};}
 toggle.onclick=()=>{if(panel.open&&!closing)close();else open();};
 document.getElementById('menuClose').onclick=close;
 panel.addEventListener('close',()=>{if(!panel.open){unlock();setToggle(false);}});
 panel.addEventListener('cancel',e=>{e.preventDefault();close();});
 document.addEventListener('keydown',e=>{if(!panel.open)return;if(e.key==='Escape'){e.preventDefault();close();}else if(e.key==='Tab'){const nodes=[toggle,...panel.querySelectorAll('a')];let i=nodes.indexOf(document.activeElement);e.preventDefault();nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length].focus({preventScroll:true});}});
 document.addEventListener('pointerdown',e=>{if(panel.open&&!closing&&!panel.contains(e.target)&&!header.contains(e.target))close();});
 window.addEventListener('resize',()=>{if(panel.open){if(!compact.matches)finish(false);else geometry();}},{passive:true});
 compact.addEventListener('change',()=>{if(!compact.matches&&panel.open)finish(false);});
 reduce.addEventListener('change',()=>{if(reduce.matches&&closing)finish();});
})();


// Home navigation and community carousel
// V17: independent presentation layer. The 720p timeline and seeking engine are untouched.
(()=>{
 const bar=document.querySelector('.nav'), hero=document.getElementById('journey'), home=document.getElementById('top'), stage=document.getElementById('stage');
 let scheduled=0;
 const update=()=>{scheduled=0;const beyond=!home.hidden&&hero.getBoundingClientRect().bottom<stage.offsetHeight-1;document.body.classList.toggle('nav-over-editorial',beyond);};
 const request=()=>{if(!scheduled)scheduled=requestAnimationFrame(update);};
 window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});window.addEventListener('pageshow',request);new MutationObserver(request).observe(home,{attributes:true,attributeFilter:['hidden']});update();
 // Approved reviews may be added here with actual quote, consented display name and source.
 // Never substitute fabricated quotes or stars. Empty dataset uses labeled documentary cards.
 const verifiedTestimonials=[];
 const documentation=[['workshops-doc-04.webp','Proses belajar','Dokumentasi pelatihan menjahit'],['workshops-doc-06.webp','Kreativitas dalam proses','Dokumentasi pengerjaan'],['workshops-doc-08.webp','Belajar bersama','Dokumentasi kegiatan'],['products-collection-original.webp','Karya bermotif','Foto koleksi asli']];
 const viewport=document.getElementById('communityViewport'),track=document.getElementById('communityTrack');
 const group=document.createElement('div');group.className='community-group';group.setAttribute('role','list');
 const add=(title,subtitle,src,quote)=>{const card=document.createElement('article');card.className='community-card';card.setAttribute('role','listitem');if(src){const img=new Image();img.src=asset+src;img.alt='';img.loading='lazy';img.decoding='async';card.append(img);}const text=document.createElement('div');const label=document.createElement('small');label.textContent=quote?'TESTIMONI TERVERIFIKASI':'DOKUMENTASI ASLI';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=subtitle;text.append(label,h,p);card.append(text);group.append(card);};
 if(verifiedTestimonials.length){for(const item of verifiedTestimonials)add(item.name,item.quote,null,true);}else{for(const [src,title,subtitle] of documentation)add(title,subtitle,src,false);}
 track.append(group);const duplicate=group.cloneNode(true);duplicate.setAttribute('aria-hidden','true');duplicate.inert=true;track.append(duplicate);
 let inView=false;const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const sync=()=>{viewport.classList.toggle('offscreen',!inView||home.hidden||document.hidden);};
 if('IntersectionObserver' in window){const obs=new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync();},{threshold:0});obs.observe(viewport);}else inView=true;
 document.addEventListener('visibilitychange',sync);new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden']});reducedMotion.addEventListener('change',sync);sync();
})();


// Dropdown and contextual pointer
/* V20: accessible dropdown enhancement and non-blocking contextual pointer. */
(()=>{'use strict';
 const root=document.getElementById('pageRoot'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let controls=[],active=null,serial=0;
 function close(restore=false){if(!active)return;const c=active;active=null;c.trigger.setAttribute('aria-expanded','false');c.menu.hidden=true;c.animation?.cancel();c.animation=null;if(restore&&c.trigger.isConnected)c.trigger.focus({preventScroll:true});}
 function sync(c){c.label.textContent=c.select.selectedOptions[0]?.textContent||'';c.trigger.disabled=c.select.disabled;c.options.forEach((el,i)=>{el.setAttribute('aria-selected',String(c.select.selectedIndex===i));el.setAttribute('aria-disabled',String(c.select.options[i].disabled));});}
 function position(c){const r=c.trigger.getBoundingClientRect(),margin=12,below=innerHeight-r.bottom-margin-7,above=r.top-margin-7,up=below<Math.min(c.options.length*52+12,250)&&above>below,max=Math.max(40,Math.min(320,up?above:below)),width=Math.min(innerWidth-margin*2,Math.max(r.width,Math.min(228,innerWidth-margin*2)));c.menu.style.width=width+'px';c.menu.style.left=Math.min(innerWidth-margin-width,Math.max(margin,r.left))+'px';c.menu.style.maxHeight=max+'px';c.menu.style.top=up?'auto':r.bottom+7+'px';c.menu.style.bottom=up?innerHeight-r.top+7+'px':'auto';c.menu.style.transformOrigin=up?'bottom center':'top center';}
 function enabled(c){return c.options.map((el,j)=>el.getAttribute('aria-disabled')==='true'?-1:j).filter(j=>j>=0);}
 function focusOption(c,i){const indices=enabled(c);if(!indices.length)return;const j=indices.includes(i)?i:indices[0];c.index=j;c.options[j].focus({preventScroll:true});const r=c.options[j].getBoundingClientRect(),m=c.menu.getBoundingClientRect();if(r.bottom>m.bottom)c.menu.scrollTop+=r.bottom-m.bottom+6;else if(r.top<m.top)c.menu.scrollTop-=m.top-r.top+6;}
 function open(c){if(c.select.disabled)return;if(active===c){close(true);return;}close();sync(c);active=c;c.menu.hidden=false;c.trigger.setAttribute('aria-expanded','true');position(c);focusOption(c,c.select.selectedIndex);if(!reduce.matches&&c.menu.animate)c.animation=c.menu.animate([{opacity:0,transform:'translateY(4px) scale(.98)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.75,.22,1)'});}
 function pick(c,i){if(!c.select.options[i]||c.select.options[i].disabled)return;if(c.select.selectedIndex!==i){c.select.selectedIndex=i;c.select.dispatchEvent(new Event('input',{bubbles:true}));c.select.dispatchEvent(new Event('change',{bubbles:true}));}sync(c);close(true);}
 function enhance(select){if(!select.id||select.multiple||select.size>1||select.dataset.v20)return;const parent=select.closest('label');if(!parent)return;const title=Array.from(parent.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),id='v20-options-'+(++serial),field=document.createElement('div'),label=document.createElement('label'),wrap=document.createElement('div'),trigger=document.createElement('button'),value=document.createElement('span'),chevron=document.createElement('span'),menu=document.createElement('div');field.className='v20-field';label.textContent=title;label.htmlFor=id+'-trigger';wrap.className='v20-select';trigger.type='button';trigger.className='v20-select-trigger';trigger.id=id+'-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',id);label.id=id+'-label';value.id=id+'-value';trigger.setAttribute('aria-labelledby',label.id+' '+value.id);chevron.className='v20-chevron';chevron.setAttribute('aria-hidden','true');trigger.append(value,chevron);menu.id=id;menu.className='v20-options';menu.setAttribute('role','listbox');menu.setAttribute('aria-labelledby',label.id);menu.hidden=true;const options=Array.from(select.options,opt=>{const el=document.createElement('div'),txt=document.createElement('span'),check=document.createElement('span');el.className='v20-option';el.setAttribute('role','option');el.tabIndex=-1;txt.textContent=opt.textContent;check.textContent='✓';check.className='v20-check';check.setAttribute('aria-hidden','true');el.append(txt,check);menu.append(el);return el;});
 const c={select,trigger,label:value,menu,options,index:0,animation:null};controls.push(c);select.dataset.v20='true';select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.classList.add('v20-native');parent.replaceWith(field);wrap.append(select,trigger);field.append(label,wrap);document.body.append(menu);sync(c);
 trigger.addEventListener('click',()=>open(c));trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();open(c);if(e.key==='Home'||e.key==='End')focusOption(c,e.key==='Home'?enabled(c)[0]:enabled(c).at(-1));}});select.addEventListener('change',()=>sync(c));menu.addEventListener('click',e=>{const i=options.indexOf(e.target.closest('[role=option]'));if(i>=0)pick(c,i);});menu.addEventListener('keydown',e=>{const indices=enabled(c),k=indices.indexOf(c.index);if(e.key==='Escape'){e.preventDefault();close(true);}else if(e.key==='Tab'){close(true);}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();focusOption(c,e.key==='Home'?indices[0]:e.key==='End'?indices.at(-1):indices[(k+(e.key==='ArrowDown'?1:-1)+indices.length)%indices.length]);}else if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(c,c.index);}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){const hit=indices.find(i=>options[i].textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));if(hit!==undefined)focusOption(c,hit);}});
 }
 function rebuild(){close();controls=controls.filter(c=>{if(c.select.isConnected)return true;c.menu.remove();return false;});root.querySelectorAll('select').forEach(enhance);controls.forEach(sync);}
 new MutationObserver(rebuild).observe(root,{childList:true});rebuild();
 document.addEventListener('pointerdown',e=>{if(active&&!active.menu.contains(e.target)&&!active.trigger.contains(e.target))close();},true);document.addEventListener('focusin',e=>{if(active&&!active.menu.contains(e.target)&&!active.trigger.contains(e.target))close();});window.addEventListener('resize',()=>{if(active)position(active);},{passive:true});window.addEventListener('scroll',e=>{if(active&&!active.menu.contains(e.target))close();},{passive:true,capture:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
 // The CSS diamond is the actual cursor/hotspot; the contextual label never captures events.
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),p=document.createElement('div'),tag=document.createElement('span');p.id='hafaraPointer';p.setAttribute('aria-hidden','true');tag.className='pointer-label';p.append(tag);document.body.append(p);let raf=0,x=0,y=0,last='',visible=false;
 function hide(){visible=false;p.classList.remove('visible','pressed','context');last='';if(raf){cancelAnimationFrame(raf);raf=0;}}
 function context(el){if(el.closest('input,textarea,select,[contenteditable],video,dialog[open]'))return null;const target=el.closest('a[href],button,summary,[role=option]');if(!target||target.disabled||target.getAttribute('aria-disabled')==='true')return '';if(target.matches('[data-photo]'))return 'LIHAT';if(target.matches('.catalog-card,[data-product]'))return 'DETAIL';if(target.matches('.v20-select-trigger,[role=option],.tabs button,.swatch'))return 'PILIH';if(target.matches('.hamburger'))return 'MENU';if(target.matches('a[href]'))return 'JELAJAHI';return 'BUKA';}
 function draw(){raf=0;if(!visible)return;const flip=x>innerWidth-135;p.classList.toggle('flip',flip);const left=flip?Math.max(4,x-p.offsetWidth-15):Math.min(innerWidth-12,x+15),top=Math.min(innerHeight-32,y+18);p.style.transform=`translate3d(${left}px,${Math.max(4,top)}px,0)`;}
 document.addEventListener('pointermove',e=>{if(!fine.matches||reduce.matches||e.pointerType!=='mouse'||!(e.target instanceof Element)){hide();return;}const label=context(e.target);if(label===null){hide();return;}x=e.clientX;y=e.clientY;visible=true;if(last!==label){last=label;tag.textContent=label;p.classList.toggle('context',!!label);}p.classList.add('visible');if(!raf)raf=requestAnimationFrame(draw);},{passive:true});document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&visible)p.classList.add('pressed');else hide();},{passive:true});document.addEventListener('pointerup',()=>p.classList.remove('pressed'),{passive:true});document.addEventListener('pointercancel',hide,{passive:true});document.documentElement.addEventListener('pointerleave',hide);window.addEventListener('blur',hide);window.addEventListener('scroll',hide,{passive:true});window.addEventListener('hashchange',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});fine.addEventListener('change',hide);reduce.addEventListener('change',hide);new MutationObserver(hide).observe(root,{childList:true});
})();


// Persistent quick tools; no history entry or route change on return to top.
$('backToTop').addEventListener('click',()=>{window.scrollTo({top:0,left:0,behavior:reduced.matches?'instant':'smooth'});});

// Suppress browser callouts on non-editable UI without interfering with scroll or click.
(()=>{
 const editable='input,textarea,select,[contenteditable]:not([contenteditable="false"])';
 const isEditable=e=>e.target instanceof Element&&!!e.target.closest(editable);
 document.addEventListener('contextmenu',e=>{if(!isEditable(e))e.preventDefault();},true);
 document.addEventListener('dragstart',e=>{if(!isEditable(e)&&e.target instanceof Element&&e.target.closest('img,a,button,video'))e.preventDefault();},true);
 // Touch :active is inconsistent across browsers; mirror only the actual pressed control.
 let press=null;
 function release(){if(press){press.el.removeAttribute('data-touch-press');press=null;}}
 document.addEventListener('pointerdown',e=>{release();if(e.pointerType==='mouse'||!e.isPrimary||!(e.target instanceof Element))return;const el=e.target.closest('a[href],button,summary,[role=option]');if(!el||el.matches(':disabled,[aria-disabled=true]')||el.closest('[inert]'))return;press={el,id:e.pointerId,x:e.clientX,y:e.clientY};el.setAttribute('data-touch-press','');},{passive:true,capture:true});
 document.addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)release();},{passive:true,capture:true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(press&&e.pointerId===press.id)release();},true);
 window.addEventListener('blur',release);window.addEventListener('hashchange',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
})();
