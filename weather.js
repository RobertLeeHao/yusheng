(() => {
  'use strict';
  const sky = document.querySelector('.sky');
  const art = sky.querySelector('img');
  const home = document.getElementById('home');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  sky.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let layers;
  // Retain the original painted window while the independent layers load.
  async function splitWindow(){
    function plane(name){
      const el=document.createElement('div'),image=new Image(),overlay=document.createElement('canvas');
      el.className='view-plane';
      image.className='panes';
      image.alt='';
      image.src='景/'+name+'.webp';
      overlay.style.cssText='position:absolute;inset:0';
      el.append(image,overlay);
      return {el,image,overlay,ink:overlay.getContext('2d')};
    }
    const city=plane('city'),north=plane('tower');
    await Promise.all([city.image.decode(),north.image.decode()]);
    canvas.before(city.el,north.el);
    canvas.className='weather-glass';
    layers={city,north};
    sky.classList.add('layered');
    sync();
    return [city.el,north.el,canvas];
  }
  function mergeWindow(){
    if(!layers)return;
    layers.city.el.remove();
    layers.north.el.remove();
    canvas.style.transform='';
    sky.classList.remove('layered');
    layers=null;
    sync();
  }
  let w, h, tall, light, panes, rain, drops, mist;
  let slot=0, weather="clear", period="night", actual, tower;
  let stage = 2, raf = 0, last = 0, time = 0, visible = true;
  let redMoon = false, moonPhoto, moon;

  // Clear sky between the painted window posts and the two edges of the tower.
  function placeMoon(at, box) {
    const skyBands = [[.318,.523,.31],[.537,.61,.345],[.624,.683,.37],
      [.75,.809,.36],[.75,.778,.51],[.822,.94,.4]];
    const obstacles = [...home.querySelectorAll('.desk-bar button:not([hidden]),.opening h1,.opening .date')]
      .map(el => el.getBoundingClientRect());
    let best, score = -Infinity;
    for (const [start,end,ceiling] of skyBands) {
      const left = Math.max(6,at(start)), right = Math.min(w-6,at(end));
      const bottom = h*ceiling;
      if (right-left < 16) continue;
      // Sample only on layout changes. Prefer the right-hand pane when both fit.
      for (let i=1;i<10;i++) for (let j=1;j<10;j++) {
        const x=left+(right-left)*i/10, y=bottom*j/10;
        let r=Math.min(x-left,right-x,y-6,bottom-y,h*.126,88);
        for (const b of obstacles) {
          const dx=Math.max(0,b.left-box.left-x,x+box.left-b.right);
          const dy=Math.max(0,b.top-box.top-y,y+box.top-b.bottom);
          r=Math.min(r,Math.hypot(dx,dy)-5);
        }
        const rank=r-.034*Math.abs(x-w*.79)-.08*Math.abs(y-h*.24);
        if (r>=7 && rank>score) {best={x,y,r};score=rank}
      }
    }
    return best;
  }

  function drawMoon(ctx) {
    if (!moon || !moonPhoto.naturalWidth) return;
    const {x,y,r}=moon;
    // S3 covers the night of October 23 through the small hours of October 24.
    const strength=(slot===3 ? .84 : .66)+(stage===2 ? .16 : stage===6 ? .08 : 0);
    const veil=({fog:.74,storm:.77,rain:.84,snow:.84,cloud:.9,drizzle:.9})[weather]??1;
    ctx.save();
    const halo=ctx.createRadialGradient(x,y,r*.88,x,y,r*2.55);
    halo.addColorStop(0,'#ff9b6ac9');
    halo.addColorStop(.1,'#ff6b4488');
    halo.addColorStop(.4,'#d843291e');
    halo.addColorStop(1,'#be361900');
    ctx.globalAlpha=strength*(1.24-veil*.58);
    ctx.fillStyle=halo;
    ctx.fillRect(x-r*2.55,y-r*2.55,r*5.1,r*5.1);
    ctx.globalAlpha=strength*veil;
    ctx.drawImage(moonPhoto,x-r,y-r,r*2,r*2);
    ctx.restore();
  }

  // A periodic bank of ragged mist, drawn once at low resolution.
  function haze() {
    const strip = document.createElement('canvas');
    strip.width = 384;
    strip.height = 80;
    const pen = strip.getContext('2d');
    const pixels = pen.createImageData(384, 80);
    const rgb = stage === 10 ? [255,219,151] : stage === 6 ? [221,132,104] : [169,217,220];
    for (let x = 0; x < 384; x++) {
      const phase = x * Math.PI / 192;
      const ridge = 40 + 9*Math.sin(phase*2) + 5*Math.cos(phase*5);
      for (let y = 0; y < 80; y++) {
        const fringe = Math.sin(phase*7 + y*.19) + Math.sin(phase*12 - y*.24);
        const a = Math.exp(-(((y-ridge) / 14) ** 2)) * (23 + 12*Math.cos(phase*3) + 5*fringe);
        pixels.data.set([...rgb, a], (y*384+x)*4);
      }
    }
    pen.putImageData(pixels, 0, 0);
    return strip;
  }

  function resize() {
    const box = sky.getBoundingClientRect();
    if (!box.width || !box.height) return;
    w = box.width;
    tall = matchMedia('(max-aspect-ratio: 1/1)').matches;
    // On a narrow screen leave a strip of sky to the right of the tower.
    art.style.left=redMoon && tall ? 'min(var(--anchor),60%)' : '';
    const windowRect = art.getBoundingClientRect();
    h = windowRect.height;
    canvas.style.height = h+'px';
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000/(w*h)));
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    // These positions belong to the full window artwork, including its cropped sides.
    const at = x => windowRect.left-box.left+x*windowRect.width;
    moon=redMoon ? placeMoon(at,box) : null;
    tower={x:at(3340/5120),scale:windowRect.width/5120};
    light = [[3592,51],[3747,43]].map(([x,y])=>[at(x/5120),y*h/776]);
    if(layers){
      const scale=tower.scale;
      function fit({image,overlay,ink},x,width){
        Object.assign(image.style,{left:at(x/5120)+'px',top:-64*scale+'px',
          width:width*scale+'px',height:904*scale+'px'});
        const start=x ? at(x/5120) : 0;
        const span=x ? width*scale : w;
        overlay.style.left=start+'px';
        overlay.style.width=span+'px';
        overlay.style.height=h+'px';
        overlay.width=Math.round(span*dpr);overlay.height=canvas.height;
        ink.setTransform(overlay.width/span,0,0,overlay.height/h,0,0);
        ink.translate(-start,0);
      }
      fit(layers.city,0,5120);
      fit(layers.north,3420,480);
      if(redMoon)drawMoon(layers.city.ink);
    }
    panes = new Path2D();
    let edge=0;
    for (const post of [.12,.31,.53,.6175,.815,.95,1.005]) {
      const left=Math.max(0,at(edge)), right=Math.min(w,at(post-.005));
      if(right>left) panes.rect(left,0,right-left,h);
      edge=post+.005;
    }
    const n = Math.min(480, Math.round(w*h/1620));
    rain = Array.from({length:n}, (_, i) => ({
      x: Math.random()*(w+80), y: Math.random()*(h+50), seed: Math.random(),
      depth: i%11 === 0 ? 2 : i%3 === 0 ? 1 : 0
    }));
    drops = Array.from({length:Math.ceil(w/90)}, () => ({
      x:Math.random()*w, y:Math.random()*h, length:28+Math.random()*80,
      speed:12+Math.random()*37, phase:Math.random()*6.28
    }));
  }

  function glassRain(dt) {
    for (const d of drops) {
      const speed = .53+.47*Math.sin(time*2.2+d.phase);
      d.y += dt*d.speed*speed;
      if (d.y > h+d.length) {
        d.x = Math.random()*w;
        d.y = -4;
      }
      const bend = y => d.x+1.15*Math.sin(y*.045+d.phase)+.36*Math.sin(y*.123);
      ctx.globalAlpha = (stage===2 ? .42 : .26) * (d.x<w*.48 ? .48 : 1);
      const trail = ctx.createLinearGradient(0,d.y-d.length,0,d.y);
      trail.addColorStop(0,'#b3d9df00');
      trail.addColorStop(1,'#c5e1e38a');
      ctx.strokeStyle = trail;
      ctx.lineWidth = .85;
      ctx.beginPath();
      for (let i=0;i<=16;i++) {
        const y = d.y-d.length*(1-i/16);
        ctx.lineTo(bend(y),y);
      }
      ctx.stroke();
      ctx.fillStyle = '#d5ebe9';
      ctx.beginPath();
      ctx.ellipse(bend(d.y), d.y, .86, 1.5+speed, 0, 0, Math.PI*2);
      ctx.fill();
    }
  }

  function drawTower(ctx,dawn){
    // The lit floor in the source painting is on a fixed perspective grid.
    ctx.save();
    ctx.translate(tower.x,0);
    ctx.scale(tower.scale,tower.scale);
    const lights=['111011101111110110','000001110011110001','101110011111010111','000000000001000000',
      '110111110111111111','000011000011101001','111110110111110110','011111111111011111',
      '100111110111110111','111111111111111111','000000000001100000','000000011111111000',
      '000001000000000000','000000000000000000','000000000000000000','010010001001000100'][slot];
    for(let k=0;k<18;k++) {
      const left=k<12;
      const x=left?186+16.46*k:384+15.15*(k-12);
      const y=left?270-3.82*k:225+4.73*(k-12);
      const r=left?-3.82:4.73;
      ctx.beginPath();
      ctx.moveTo(x,y-2);ctx.lineTo(x+16.7,y+r-2);ctx.lineTo(x+16.7,y+r+21);ctx.lineTo(x,y+21);ctx.closePath();
      if(lights[k]==='0') {
        ctx.fillStyle=left?'#19363a':'#0d252a';ctx.fill();
        ctx.strokeStyle='#0c1f23';ctx.lineWidth=2;ctx.stroke();
      } else if(!dawn) {
        ctx.fillStyle='rgba(255,184,101,'+(.13+.11*Math.sin(time*.35+k))+')';ctx.fill();
      }
    }
    ctx.restore();
    ctx.save();
    light.forEach(([x,y],i) => {
      const pulse = (.5+.5*Math.cos(time*2.4+i*.45))**3;
      ctx.globalAlpha = (dawn ? .14 : .86) * pulse;
      ctx.fillStyle = '#ffd4a7';
      ctx.shadowColor = '#ff472a';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(x,y,Math.max(1.25, Math.min(3, w/(tall ? 225 : 580))),0,2*Math.PI);
      ctx.fill();
    });
    ctx.restore();
  }

  function draw(dt) {
    const dawn = period==='day'||period==='dawn';
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if(layers){
      const ink=layers.north.ink;
      ink.clearRect(tower.x,0,580*tower.scale,h);
      drawTower(ink,dawn);
    }else{
      ctx.clip(panes);
      if(redMoon)drawMoon(ctx);
      drawTower(ctx,dawn);
    }
    for (let i = 0; i < 2; i++) {
      const span = Math.max(510,w*(.71+.17*i));
      const offset = (time * (8+6*i)) % span;
      ctx.globalAlpha = weather==="clear" ? .115 : weather==="fog" ? .96 : .58-i*.12;
      for (let x = -offset; x < w; x += span) {
        ctx.drawImage(mist, x, (.14+i*.47)*h+5*Math.sin(time*.4+i), span+.5, h*.43);
      }
    }
    if (dawn) {
      const y = h*(tall ? .35 : .325);
      const skyLight = ctx.createLinearGradient(0,y-h*.07,0,y+h*.06);
      skyLight.addColorStop(0,'#ffcd7600');
      skyLight.addColorStop(.55,'#ffcd7644');
      skyLight.addColorStop(1,'#ffcd7600');
      ctx.globalAlpha = .55;
      ctx.fillStyle = skyLight;
      const x = light[0][0] - h*.09;
      ctx.beginPath();
      ctx.moveTo(x-w*.32,y);
      ctx.lineTo(x,y-h*.07);
      ctx.lineTo(x,y+h*.06);
      ctx.fill();
    }
    const wind = .34+.09*Math.sin(time*.61)+.05*Math.cos(time*1.13);
    const amount=({rain:1,drizzle:.31,storm:1,snow:.45})[weather]||0;
    ctx.strokeStyle = dawn ? '#ffeabf' : stage === 6 ? '#ffd5bd' : '#c5edf0';
    for (let i=0; i<rain.length*amount; i++) {
      const r = rain[i];
      const fall = weather==="snow"?18+r.seed*39:(165 + r.depth*134 + r.seed*88)*(dawn ? .62 : 1);
      const slope = wind + .07*r.seed;
      r.y = (r.y + fall*dt) % (h+50);
      r.x = (r.x - fall*slope*dt + w+80) % (w+80);
      const len = fall*(.032 + .014*r.seed);
      const x = r.x-30, y = r.y-38;
      const fade = Math.min(1, (h-y)/(h*.25));
      if (fade <= 0) continue;
      ctx.globalAlpha = (.073+.039*r.depth+.055*r.seed)*fade*(x<w*.48 ? .4 : 1);
      if(weather==='snow'){
        ctx.globalAlpha=fade*(.42+r.seed*.43);
        ctx.fillStyle='#fffef2';
        ctx.beginPath();ctx.arc(x+6*Math.sin(time+r.seed*90),y,.55+r.seed*1.5,0,2*Math.PI);ctx.fill();continue;
      }
      ctx.lineWidth = .52+r.depth*.21;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-len*slope,y+len);
      ctx.stroke();
    }
    if (amount && weather!=="snow") glassRain(dt);
    ctx.restore();
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now-last < 1000/30-1) return;
    const dt = last ? Math.min(.065, (now-last)/1000) : 0;
    last = now;
    time += dt;
    draw(dt);
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    if (home.hidden || document.hidden || !visible) return;
    resize();
    if (w && h) {draw(0); if(!reduced.matches) raf = requestAnimationFrame(tick);}
  }
  mist = haze();
  new MutationObserver(sync).observe(home, {attributes:true, attributeFilter:['hidden']});
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(sky);
  }
  if (window.ResizeObserver) new ResizeObserver(sync).observe(art);
  reduced.addEventListener('change', sync);
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', sync);
  const cityButton=document.getElementById('local-weather');
  const outside=document.getElementById('outside');
  const message=document.getElementById('weather-state');
  function sourceIndicator(){
    const source=cityButton.disabled?'loading':actual?'local':'story';
    if (outside.dataset.source===source) return;
    const [symbol,label]={
      story:['cloud-sun','江澜天气'],local:['locate-fixed','附近天气'],loading:['loader-circle','获取天气']
    }[source];
    outside.dataset.source=source;
    outside.innerHTML=window.icon(symbol,18)+'<span>'+label+'</span>';
    cityButton.setAttribute('aria-pressed',String(source==='local'));
  }
  const kinds=['clear','cloud','drizzle','clear','fog','rain','cloud'];
  function refresh(){
    const now=new Date(),hour=now.getHours();
    period=hour<5?'midnight':hour<8?'dawn':hour<17?'day':hour<20?'dusk':hour<23?'night':'midnight';
    weather=actual?.until>Date.now() ? actual.kind : kinds[(now.getDate()+Math.floor(hour/4)+slot)%kinds.length];
    if (actual && actual.until<=Date.now()){
      actual=null;
      message.textContent='现在是江澜的天气。';
    }
    sourceIndicator();
    stage=period==='day'||period==='dawn'?10:period==='dusk'?6:2;
    home.dataset.period=period;
    home.dataset.weather=weather;
    home.dataset.slot=slot;
    mist=haze();
    if (!home.hidden) window.ambience?.outside(period,weather);
    sync();
  }
  function condition(code){
    if(code>=95)return 'storm';
    if(code>=71 && code<=77 || code===85 || code===86)return 'snow';
    if(code>=61)return 'rain';
    if(code>=51)return 'drizzle';
    if(code>=45)return 'fog';
    return code>1?'cloud':'clear';
  }
  cityButton.onclick=async()=>{
    if(actual){actual=null;message.textContent='现在是江澜的天气。';refresh();return;}
    cityButton.disabled=true;
    sourceIndicator();
    message.textContent='在等窗外的消息……';
    try {
      const {coords}=await new Promise((yes,no)=>navigator.geolocation.getCurrentPosition(yes,no,
        {enableHighAccuracy:false,timeout:8000,maximumAge:1200000}));
      const q=new URLSearchParams({latitude:coords.latitude.toFixed(1),longitude:coords.longitude.toFixed(1),current:'weather_code'});
      const ctl=new AbortController();
      const timer=setTimeout(()=>ctl.abort(),7000);
      const response=await fetch('https://api.open-meteo.com/v1/forecast?'+q,{signal:ctl.signal,referrerPolicy:'no-referrer'});
      clearTimeout(timer);
      if(!response.ok) throw Error();
      const code=(await response.json()).current?.weather_code;
      if(!Number.isInteger(code)) throw Error();
      actual={kind:condition(code),until:Date.now()+3600000};
      message.textContent='已换成附近的天气，保留一小时。';
    }catch{message.textContent='没能取得当地天气，窗外仍是江澜。';}
    finally{cityButton.disabled=false;refresh();}
  };
  window.weather={splitWindow,mergeWindow,story(last){
    const person=last && window.STORY.people.find(p=>p.id===last.id);
    const page=person?.pages[last.index];
    slot=page?Number(page.slot.slice(1)):0;
    redMoon=!!page && person.chapters[page.chapter].title==='红月';
    if (redMoon && !moonPhoto) {
      // CC0, Cezar Popescu: https://commons.wikimedia.org/wiki/File:Blue_moon_of_31.08.2012.jpg
      moonPhoto=new Image();
      moonPhoto.onload=sync;
      moonPhoto.src='景/red-moon.webp';
    }
    window.deskStory?.(person,page,last);
    refresh();
  }};
  setInterval(()=>{if(!document.hidden && !home.hidden) refresh()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && !home.hidden) refresh()});
  refresh();
})();
