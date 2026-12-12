'use strict';

/* Sequential reveal: one owner per surface; delayed entrances follow
   the viewport. Cinematic motion remains exclusively in app.js. */
(() => {
  const scopes = ['#homeEditorial','#pageRoot','#siteFooter'].map(s => document.querySelector(s)).filter(Boolean);
  const home = document.getElementById('top');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const supported = typeof IntersectionObserver === 'function' && typeof Element.prototype.animate === 'function';
  const records = new Map(), running = new Map();
  const maxRunning = 24, reentryDelay = 300;
  const shells = '.catalog-card,.photo-card,.material-tile,.contact-link,.swatch,.faq-list details,.spec-list>div,.empty,figure,.community-viewport';
  const types = [
    ['carousel','.community-viewport'],['shell',shells],
    ['field','.v20-field,.filterbar label,.inquiry label'],['headline','h1,h2,h3,h4'],
    ['label','.eyebrow,small,figcaption,dt,.marquee-tools,.footer-bottom span'],
    ['control','a,button,summary'],['media','img'],['text','p,dd,li']
  ];
  const candidates = types.map(([,s])=>s).join(',');
  const blocked = '[hidden],[aria-hidden="true"],.v20-native,.v20-options,.faq-list details>div,.community-track';
  const profiles = {
    headline:[940,54], label:[580,24], text:[760,34], media:[980,50],
    control:[690,28], field:[730,30], shell:[920,46], carousel:[900,40]
  };
  // Ashavin-inspired sequence. A bounded delay avoids a backlog when
  // several targets enter at once, while preserving a visible stagger.
  const baseDelays = {label:220, headline:320, text:420, media:400,
    control:420, field:260, shell:220, carousel:220};
  const staggerStep=75, maxDelay=725;
  let observer, scheduled=0, lastRoute=null, suppressInitial=false;
  let entrances=0,cancellations=0,skipped=0,peak=0,scans=0;
  function kind(el) {
    if(el.closest(blocked)) return null;
    if(el.parentElement?.closest(shells+',.v20-field,.filterbar label,.inquiry label,a,button,summary,li,.marquee-tools')) return null;
    for(const [k,s] of types) if(el.matches(s)) return k;
    return null;
  }
  function visible(rect) { return rect.bottom>0 && rect.top<innerHeight && rect.right>0 && rect.left<innerWidth; }
  function settle(el) {
    el.removeAttribute('data-reveal-pending');
    el.removeAttribute('data-reveal-playing');
    const a=running.get(el);
    if(a) { running.delete(el); a.cancel(); cancellations++; }
  }
  function arm(el) { el.setAttribute('data-reveal-pending',''); }
  function play(el,rec,entry,order) {
    if(!el.isConnected || el.closest('[hidden],[inert]') || el.matches(':focus-within') || running.size>=maxRunning) {
      settle(el); skipped++; return;
    }
    // Clear the pending style before reading the real opacity. WAAPI starts
    // in this same callback, so the first visible frame is the entrance.
    el.setAttribute('data-reveal-playing','');
    el.removeAttribute('data-reveal-pending');
    const style=getComputedStyle(el), opacity=Number(style.opacity);
    if(!Number.isFinite(opacity)||opacity<=0) { settle(el);return; }
    const [duration,distance]=profiles[rec.kind];
    const rect=entry.boundingClientRect;
    // A short, genuine movement, not merely a transparent overlay. Keep
    // card size, box-shadow and transform/press interactions unchanged.
    const dy=(rect.top<0?-1:1)*Math.min(distance,Math.max(22,innerHeight*.115));
    const canTranslate=style.translate==='none';
    // Monotonic two-keyframe easing: no secondary slowdown or blur layer.
    const from={opacity:0}, to={opacity};
    if(canTranslate) {
      from.translate=`0px ${dy}px`; to.translate='0px 0px';
    }
    const delay=Math.min(maxDelay,baseDelays[rec.kind]+Math.min(order,7)*staggerStep);
    const a=el.animate([from,to],{duration,delay,easing:'cubic-bezier(.22,.76,.24,1)',fill:'both'});
    running.set(el,a); entrances++; peak=Math.max(peak,running.size);
    a.onfinish=()=>{if(running.get(el)===a){running.delete(el);a.cancel();el.removeAttribute('data-reveal-playing');}};
    a.oncancel=()=>{if(running.get(el)===a)running.delete(el);};
  }
  function entriesChanged(entries) {
    if(reduce.matches||document.hidden) return;
    const jobs=[];
    for(const entry of entries) {
      const el=entry.target, rec=records.get(el);
      if(!rec||!el.isConnected||el.closest('[hidden]')) continue;
      const first=rec.first; rec.first=false;
      if(!entry.isIntersecting || entry.intersectionRatio<=0) {
        // Translation during entrance may move an observed box past the
        // viewport edge. Do not re-arm until its real geometry is outside.
        if(running.has(el)) {
          const r=el.getBoundingClientRect();
          if(r.top < innerHeight+50 && r.bottom > -50) continue;
        }
        if(rec.inView){rec.inView=false;rec.leftAt=entry.time;}
        settle(el); arm(el); continue;
      }
      if(rec.inView) continue;
      const rect=entry.boundingClientRect;
      // Start after a measurable slice enters the viewport, so slow scroll
      // doesn't consume the entire animation while only 1px is on screen.
      const pixels=entry.intersectionRect.height;
      if(pixels<Math.min(10,Math.max(2,rect.height*.025)) && !first) continue;
      rec.inView=true;rec.visits++;
      if((first && !rec.initialReveal && visible(rect)) || (!first && entry.time-rec.leftAt<reentryDelay) || el.closest('[inert]') || el.matches(':focus-within') || el.closest('.faq-list details[open]')) {
        settle(el);skipped++;continue;
      }
      jobs.push([el,rec,entry]);
    }
    jobs.sort((a,b)=>a[2].boundingClientRect.top-b[2].boundingClientRect.top||a[2].boundingClientRect.left-b[2].boundingClientRect.left);
    jobs.forEach((job,i)=>play(...job,i));
  }
  function remove(el) { observer?.unobserve(el); settle(el);records.delete(el);el.removeAttribute('data-reveal'); }
  function refresh() {
    scheduled=0;
    if(!supported||reduce.matches||document.hidden) return;
    scans++;
    const route=location.hash, changed=route!==lastRoute;
    const initialReveal=!suppressInitial&&(!changed||scrollY<32);
    lastRoute=route;suppressInitial=false;
    const next=new Map();
    for(const scope of scopes) {
      if(scope.closest('[hidden]'))continue;
      for(const el of scope.querySelectorAll(candidates)){const k=kind(el);if(k)next.set(el,k);}
    }
    for(const el of records.keys())if(!next.has(el))remove(el);
    // Read layout before setting styles.
    const fresh=[...next].filter(([el])=>!records.has(el)).map(([el,k])=>[el,k,visible(el.getBoundingClientRect())]);
    for(const [el,k,onScreen] of fresh) {
      el.dataset.reveal=k;
      records.set(el,{kind:k,first:true,initialReveal,inView:false,visits:0,leftAt:-Infinity});
      if(!onScreen||initialReveal)arm(el);
      observer.observe(el);
    }
  }
  function schedule(){if(!supported||reduce.matches||document.hidden||scheduled)return;scheduled=requestAnimationFrame(refresh);}
  function reset(){suppressInitial=true;if(scheduled){cancelAnimationFrame(scheduled);scheduled=0;}observer?.disconnect();for(const el of records.keys())remove(el);schedule();}
  function clearInteractive(e){
    if(!(e.target instanceof Element))return;
    const el=e.target.closest('[data-reveal]');if(!el)return;
    // Never move a target between pointerdown and click. Keyboard focus can
    // settle immediately; pointer focus lets an already-running entrance finish.
    if(running.has(el) && (e.type==='pointerdown'||!e.target.matches(':focus-visible')))return;
    settle(el);const r=records.get(el);if(r&&visible(el.getBoundingClientRect()))r.inView=true;
  }
  if(supported){
    observer=new IntersectionObserver(entriesChanged,{threshold:[0,.01,.04,.08,.12,.18,.25,.4,.65,1]});
    const mutations=new MutationObserver(changes=>{if(changes.some(c=>c.type==='attributes'||[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1)))schedule();});
    for(const scope of scopes)mutations.observe(scope,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
    if(home)mutations.observe(home,{attributes:true,attributeFilter:['hidden']});
    reduce.addEventListener('change',reset);document.addEventListener('visibilitychange',reset);
    document.addEventListener('focusin',clearInteractive,true);document.addEventListener('pointerdown',clearInteractive,true);
    window.addEventListener('pageshow',schedule);refresh();
  }
  window.hafaraMotion=Object.freeze({state:()=>({supported,reduced:reduce.matches,registered:records.size,running:running.size,entrances,cancellations,skipped,peak,scans,maxRunning}),inspect:el=>{const rec=records.get(el);return rec?{...rec,running:running.has(el),pending:el.hasAttribute('data-reveal-pending')}:null;}});
})();
