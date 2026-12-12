(() => {
  const pick = selector => document.querySelector(selector);
  const canvas = pick('#core'), hero = pick('.hero'), story = pick('#overview');
  const intro = pick('.hero-copy'), layers = pick('.layers'), split = pick('#split');
  const motion = pick('#motion'), dust = pick('#sparks'), pen = dust.getContext('2d');
  const small = matchMedia('(max-width:680px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const clamp = (x,a=0,b=1) => Math.max(a,Math.min(x,b));
  let core, paused = reduced.matches, active = false;
  let width, height, frame, last = 0, time = 0, progress = 0, open = false;
  let drag, spin = 0, tilt = 0, lookX = 0, lookY = 0, turn = 0, incline = 0, focus = 3;
  const particles = Array.from({length:300},()=>({
    x:Math.random(), y:Math.random(), speed:Math.random()*.75+.25, seed:Math.random()*6.28
  }));
  function init(){
    try { core = makeCore(canvas); } catch { core = null; }
    canvas.classList.toggle('static',!core);
    hero.classList.toggle('static-mode',!core);
    canvas.tabIndex=core?0:-1;
    if (!core) canvas.setAttribute('aria-label','Hearth layers');
  }
  function resize(){
    core?.resize();
    width = dust.width = hero.clientWidth;
    height = dust.height = hero.clientHeight;
    scroll();
  }
  function scatter() {
    pen.clearRect(0,0,width,height);
    for (const p of particles) {
      const t=time*p.speed;
      const x=width*((p.x+t*.007)%1) + lookX*44*p.speed;
      const y=height*((p.y+1-(t*.024)%1)%1)+Math.cos(t+p.seed)*18+lookY*40*p.speed;
      const alpha=(.35+.27*Math.sin(t*1.8+p.seed))*p.speed*clamp(x/width*1.7-.35);
      if(alpha<.03)continue;
      pen.globalAlpha=alpha;
      pen.fillStyle=p.seed>2?'#ff7a3e':'#dddde7';
      pen.fillRect(x,y,p.speed*1.55,p.speed*1.65);
    }
    pen.globalAlpha=1;
  }
  const targets=[...document.querySelectorAll('[data-level]')];
  function highlight(level){
    if(focus===level) return;
    focus=level;
    targets.forEach(a=>a.classList.toggle('highlight',Number(a.dataset.level)===level));
    queue();
  }
  function paint(ms){
    frame=0;
    if(!active || document.hidden || pick('dialog[open]')) return;
    const idle=!drag && (progress===0 || progress===1) && Math.abs(turn-spin-lookX*.21)<.01 && Math.abs(incline-tilt-lookY*.18)<.01;
    if (!paused && time>1.6 && ms-last<(idle?28:14)) { queue(); return; }
    const dt=clamp((ms-last)/1000,0,.05);
    last=ms;
    if (!paused) time+=dt;
    const factor=paused||drag?1:1-Math.exp(-dt*8);
    turn+=(spin+lookX*.21-turn)*factor;
    incline+=(tilt+lookY*.18-incline)*factor;
    const p=progress;
    const arrival=paused?0:Math.pow(1-clamp(time/1.6),4);
    const oscillation=time;
    const yaw=.515+turn+.115*Math.sin(oscillation*.51)+p*(paused?.2:Math.PI*2+.2)-arrival*.87;
    const pitch=clamp(.57+incline+.038*Math.sin(oscillation*.7)-.255*p+arrival*.31,.16,1.36);
    const roll=.065-.16*p+.028*Math.sin(oscillation*.52);
    const gap=.155+.855*p+.023*Math.sin(oscillation*1.45)+arrival*.22;
    // Keep the far bevel below the navigation as the stack tilts toward the viewer.
    const clearance = p * clamp((pitch-.32)*2.5) * .127;
    const zoom=(.96-.145*p-.13*arrival-clearance)*(1-Math.sin(p*Math.PI)*.11);
    const lift=.046+.02*Math.sin(oscillation*1.16);
    core?.render({time,yaw,pitch,roll,gap,zoom,lift,focus});
    scatter();
    if (!paused) queue();
  }
  function queue(){if(!frame) frame=requestAnimationFrame(paint);}
  function scroll(){
    const h=story.offsetHeight-height;
    const t=clamp(-story.getBoundingClientRect().top / h);
    const k=clamp(t/.83);
    progress=reduced.matches ? Number(t>.38) : k*k*(3-2*k);
    const u = reduced.matches ? progress : clamp((progress-.13)/.52);
    const base=small.matches?'0%':'-50%';
    intro.style.opacity=Number(u<=.5);
    intro.style.transform='translateY(calc('+base+' - '+u*50+'px))';
    layers.style.opacity=Number(u>.5);
    layers.style.transform='translateY(calc('+base+' + '+(1-u)*45+'px))';
    if (open!==(u>.5)){
      open=u>.5;
      intro.inert=open;
      layers.inert=!open;
      split.querySelector('span').textContent=open?'Collapse layers':'Expand layers';
      split.setAttribute('aria-expanded',String(open));
      highlight(3);
      pick('.rotate span').textContent=open?'Select a layer or drag to rotate':'Drag to rotate';
    }
    queue();
  }
  function travel(expand){
    const target = expand ? story.offsetHeight-height : 0;
    spin=tilt=0;
    window.scrollTo({top:target,behavior:reduced.matches?'instant':'smooth'});
  }
  pick('#explore').onclick=()=>travel(true);
  pick('#reassemble').onclick=()=>travel(false);
  split.onclick=()=>travel(!open);
  function toggle(pause) {
    paused=pause;
    motion.title=paused?'Resume motion':'Pause motion';
    motion.setAttribute('aria-label',motion.title);
    motion.querySelector('use').setAttribute('href',paused?'#play':'#pause');
    document.body.classList.toggle('paused',paused);
    if(paused && !time) time=2;
    queue();
  }
  motion.onclick=()=>toggle(!paused);
  reduced.addEventListener('change',()=>{toggle(reduced.matches);scroll();});
  for(const a of document.querySelectorAll('[data-level]')){
    const select=()=>highlight(Number(a.dataset.level));
    const clear=()=>highlight(3);
    a.onpointermove=a.onfocus=select;
    a.onmouseleave=a.onblur=clear;
  }
  hero.addEventListener('pointermove',e=>{
    if (drag || paused || e.pointerType!=='mouse') return;
    lookX=e.clientX/width-.5;
    lookY=e.clientY/height-.5;
  });
  hero.onpointerleave=()=>{lookX=lookY=0;};
  canvas.onpointerdown=e=>{
    if(!core || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,spin,tilt};
  };
  canvas.onpointermove=e=>{
    if(!drag){
      if(open && core) highlight(core.hit(e));
      return;
    }
    highlight(3);
    spin=drag.spin-(e.clientX-drag.x)*.009;
    tilt=clamp(drag.tilt+(e.clientY-drag.y)*.005,-.33,.7);
    queue();
  };
  canvas.onpointerup=e=>{
    if(!drag||!core||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)return;
    const level=core.hit(e);
    if(level===3)return;
    if(open)targets.find(a=>Number(a.dataset.level)===level)?.click();
    else travel(true);
  };
  canvas.onpointerleave=()=>highlight(3);
  canvas.onlostpointercapture=()=>{drag=null;};

  canvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home') spin=tilt=0;
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')spin+=e.key==='ArrowRight'?-.23:.23;
    else tilt=clamp(tilt+(e.key==='ArrowUp'?.13:-.13),-.33,.7);
    queue();
  };
  canvas.onwebglcontextlost=e=>{e.preventDefault();core=null;canvas.classList.add('static');};
  canvas.onwebglcontextrestored=()=>{init();resize();};
  init();
  toggle(paused);
  resize();
  new ResizeObserver(resize).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e])=>{active=e.isIntersecting;queue();}).observe(hero);
  new MutationObserver(queue).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('scroll',scroll,{passive:true});
  document.addEventListener('visibilitychange',queue);
})();
