// Weather, window light and reflections share the landscape’s 1672 × 941 coordinates.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('atmosphere');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) return;
  const {sin, cos, PI} = Math;
  const random = Math.random;
  const points = Array.from({length:190}, () => ({
    x:random()*1672, y:random()*941, phase:random()*2*PI, size:.25+random()*.75
  }));
  let active = false, frame, previous = 0;
  let pan = 0, target = 0;
  function resize() {
    const {clientWidth:w,clientHeight:h} = hero;
    const scale = Math.max(w/1672,h/941);
    const [x,y] = getComputedStyle(hero.querySelector('img')).objectPosition.split(' ').map(parseFloat);
    const dpr = Math.min(1.25,window.devicePixelRatio);
    canvas.width = w*dpr;
    canvas.height = h*dpr;
    ctx.setTransform(scale*dpr,0,0,scale*dpr,(w-1672*scale)*x*dpr/100,(h-941*scale)*y*dpr/100);
  }
  function glow(x,y,radius,rgb,strength) {
    const light = ctx.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0,'rgba('+rgb+','+strength+')');
    light.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle = light;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function tick(ms) {
    frame = requestAnimationFrame(tick);
    if (ms-previous<1000/30-1) return;
    previous = ms;
    const time = ms/1000;
    const scene = Number(hero.dataset.scene || 0);
    pan += (target-pan)*.05;
    ctx.clearRect(0,0,1672,941);
    ctx.globalCompositeOperation = 'lighter';
    glow(1290,508,95,'255,124,35',.06+.018*sin(time*5)+.01*cos(time*11));
    glow(1160,522,44,'255,138,47',.09+.035*cos(time*4.2));
    for (let i=0;i<points.length;i++) {
      const {x,y,phase,size} = points[i];
      const pulse = .5+.5*sin(phase+time*(size+.65));
      if (i<75 && scene!==2 && y/7 < 75+x*.04) {
        ctx.fillStyle = 'rgba(230,239,255,'+(.55*pulse)+')';
        ctx.beginPath();ctx.arc(x,y/7,size*1.15,0,2*PI);ctx.fill();
      }
      if (i<70) {
        const wave = (y/941);
        const center = (i%2 ? 1285 : 1165);
        ctx.fillStyle = 'rgba(255,171,66,'+(.27*pulse)+')';
        ctx.fillRect(center+(x-836)*(.034+wave*.035)+6*sin(2*time+phase),660+wave*175,2+size*pulse*20,1.15);
      }
      if (scene===1) {
        const dx = (x + pan*size*35 + 30*sin(time*.56+phase)+time*8)%1732-30;
        const dy = (y+time*(20+size*41))%969-10;
        ctx.fillStyle = 'rgba(224,245,255,'+(.5*size)+')';
        ctx.beginPath();ctx.arc(dx,dy,2*size,0,PI*2);ctx.fill();
      } else if (i<46) {
        const dx = x+24*sin(.38*time+phase)+pan*size*42;
        const dy = 941-y*.32-30*sin(size*time+phase);
        glow(dx,dy,13*size,'255,134,27',pulse*.32);
        glow(dx,dy,3.3*size,'255,205,92',pulse*.94);
      }
    }
    const moment = (time+2)%14;
    if (scene===0 && moment<1.25) {
      const x = 920-moment*245, y = 12+moment*102;
      const tail = ctx.createLinearGradient(x,y,x+89,y-37);
      tail.addColorStop(0,'rgba(250,247,226,'+(.84*sin(moment*PI/1.25))+')');
      tail.addColorStop(1,'rgba(242,239,222,0)');
      ctx.strokeStyle = tail;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+89,y-37);ctx.stroke();
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    if (active && !document.hidden && !reduced.matches && !document.querySelector('dialog[open]')) {
      frame = requestAnimationFrame(tick);
    } else ctx.clearRect(0,0,1672,941);
  }
  hero.addEventListener('pointermove', e => {target = e.clientX/hero.clientWidth-.5;});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {active = entry.isIntersecting;update();}).observe(hero);
  new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
})();
