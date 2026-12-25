(() => {
  'use strict';
  const Audio=window.AudioContext || window.webkitAudioContext;
  let ctx, master, enabled=false, current='midnight', pauseTimer, next, timer;
  const beds={};
  // Filtered stereo room tones. Long, unequal loops keep the layers out of phase.
  const bands={room:['lowpass',220], wind:['bandpass',590], rain:['bandpass',2250],
    street:['lowpass',460],surf:['bandpass',940], air:['highpass',3200]};
  // room, wind, rain, street, surf, air, occasional sound, seconds between sounds
  const mix={
    midnight:[.042,.012,0,0,0,0,'distant',38],
    night:[.048,.016,0,.025,0,0,'car',19],
    dawn:[.045,.018,0,.026,0,0,'bird',14],
    city:[.05,.014,0,.088,0,.002,'car',6],
    snow:[.042,.019,0,.006,0,0,'distant',23],
    rain:[.058,.045,.048,.017,0,.004,'drop',3],
    drizzle:[.045,.02,.025,.005,0,.001,'drop',6],
    storm:[.07,.06,.063,.012,0,.005,'thunder',19],
    flat:[.045,.01,0,.01,0,0,'pipe',23],
    laundry:[.032,.004,0,.009,0,0,'basin',9],
    landing:[.062,.025,0,.006,0,.003,'steps',11],
    office:[.065,.009,0,.015,0,.002,'keys',9],
    hall:[.074,.018,0,.018,0,.002,'foot',15],
    server:[.104,.034,0,.015,0,.006,'fan',10],
    clinic:[.048,.01,0,0,0,.001,'cart',16],
    interview:[.036,.006,0,0,0,0,'page',17],
    meal:[.056,.025,0,.025,0,.002,'glass',9],
    sea:[.085,.045,0,0,.093,.002,'horn',25],
    ferry:[.085,.035,0,.035,.066,0,'horn',18],
    car:[.12,.036,0,.055,0,0,'car',9],
    inn:[.046,.014,0,0,.018,0,'timber',17],
    lift:[.085,.012,0,0,0,0,'lift',27]
  };
  function noise(seconds) {
    const rate=Math.min(ctx.sampleRate,24000);
    const buffer=ctx.createBuffer(2,Math.round(seconds*rate),rate);
    for(let i=0;i<2;i++){
      const samples=buffer.getChannelData(i);
      for(let j=0;j<samples.length;j++) samples[j]=Math.random()*2-1;
    }
    return buffer;
  }
  function init(){
    ctx=new Audio();
    master=ctx.createGain();
    master.gain.value=0;
    master.connect(ctx.destination);
    const textures=[noise(8.73),noise(10.51)];
    Object.entries(bands).forEach(([key,[type,hz]],i)=>{
      const src=ctx.createBufferSource(), f=ctx.createBiquadFilter();
      src.buffer=textures[i%2]; src.loop=true; src.playbackRate.value=.85+i*.055;
      f.type=type; f.frequency.value=hz; f.Q.value=.84;
      const v=ctx.createGain(), sweep=ctx.createGain(), osc=ctx.createOscillator(),depth=ctx.createGain();
      v.gain.value=0;
      osc.frequency.value=key==='surf'?.115:.036+i*.014;
      depth.gain.value=key==='surf'?.82:.17;
      osc.connect(depth).connect(sweep.gain); osc.start();
      src.connect(f).connect(v).connect(sweep).connect(master);
      src.start(0,i*.73);
      beds[key]=v.gain;
    });
  }
  function tone(hz,vol,duration,delay=0,end=hz,attack=.015){
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),v=ctx.createGain();
    o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+attack);
    v.gain.exponentialRampToValueAtTime(.00001,t+duration);
    o.connect(v).connect(master);o.start(t);o.stop(t+duration+.02);
  }
  function wash(hz,vol,duration,delay=0) {
    const t=ctx.currentTime+delay,source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();
    source.buffer=noise(duration); f.type='bandpass'; f.frequency.value=hz; f.Q.value=1.1;
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+duration*.36);
    v.gain.linearRampToValueAtTime(0,t+duration);
    source.connect(f).connect(v);
    if(ctx.createStereoPanner) {
      const pan=ctx.createStereoPanner();
      pan.pan.setValueAtTime(-.65,t); pan.pan.linearRampToValueAtTime(.65,t+duration);
      v.connect(pan).connect(master);
    } else v.connect(master);
    source.start(t);
  }
  function accent(kind) {
    const r=Math.random();
    switch(kind){
      case 'distant': wash(220,.025,4); break;
      case 'car': wash(370+r*150,.085,3.6); tone(139,.005,3.6,0,100,1.4); break;
      case 'thunder': wash(88,.22,5);wash(130,.09,3,.67);break;
      case 'drop': tone(630+r*210,.009,.1,0,1100,.004);break;
      case 'bird': tone(1850,.004,.15,0,2500);tone(2250,.003,.21,.23,1700);break;
      case 'pipe': tone(330,.005,.23,0,185);break;
      case 'basin':
        tone(740+r*90,.008,.088,0,1190,.002);
        tone(248,.003,.16,.006,228,.003);
        if(r<.45) tone(815,.004,.085,.36,1170,.002);
        break;
      case 'steps':
        for(let i=0;i<4;i++){
          const delay=i*.32;
          wash(530,.038,.14,delay);
          tone(138,.008,.16,delay,78,.01);
          wash(310,.014,.25,delay+.11);
        }
        break;
      case 'page': wash(1830,.013,.64); break;
      case 'keys': for(let i=0;i<4+r*6;i++) wash(900+Math.random()*1000,.02,.061,i*.143+Math.random()*.09);break;
      case 'foot': for(let i=0;i<5;i++) wash(460,.051,.18,i*.48);break;
      case 'fan': wash(390,.047,4);break;
      case 'cart': wash(770,.022,2.65);tone(720,.0015,.24,1,680);break;
      case 'glass': tone(1170,.004,.41);tone(1980,.002,.28,.1);break;
      case 'horn': tone(161,.009,3.6,0,159,.55);tone(242,.004,3.4,0,240,.7);break;
      case 'timber': tone(182,.006,.23,0,151);tone(123,.006,.35,.25,105);break;
      case 'lift': tone(583,.006,1); tone(440,.006,1,.41);break;
    }
  }
  function cue(first=false){
    clearTimeout(timer);
    if (!enabled || document.hidden || !ctx) return;
    const [kind,seconds]=mix[current].slice(-2);
    timer=setTimeout(()=>{if(enabled && !document.hidden){accent(kind);cue()}},
      seconds*1000*(first?.35:.7+Math.random()*.7));
  }
  function change(sound){
    if (current===sound && next===sound) return;
    current=sound;
    if (!ctx) return;
    next=sound;
    Object.values(beds).forEach((level,i)=>level.setTargetAtTime(mix[sound][i],ctx.currentTime,.62));
    cue(true);
  }
  function scene(place,slot){
    if (slot==='S0' && place==='梧桐路五楼') return change('laundry');
    if (slot==='S0' && place==='澜庭 31 楼') return change('landing');
    const kinds=[
      [/海堤|江边车旁|^江边$|围堤/,'sea'],[/机房|服务器/,'server'],
      [/卫生间/,'laundry'],[/休息室/,'hall'],
      [/石矶码头路上/,'ferry'],
      [/电梯|货梯/,'lift'],[/车里|车库|车上|路上|加油站|洗车|环岛东路|停车场|地库|收费站|高架桥/,'car'],
      [/粥铺|饭堂|饭桌|饭馆|面馆|江岸十八号$|厨房|馄饨|街口粉店|早饭|早餐/,'meal'],
      [/渡口|码头|候船厅|渡船/,'ferry'],
      [/医院|急诊|心内科|诊室|门诊|移植|病案|养老院|诊所|护士长/,'clinic'],
      [/栗子摊|分局对面|楼下|学校门口|便利店|街角|街头|小城|对街|大门|后门|桥头/,'city'],
      [/分局|询问|会见|监狱|看守所|提讯|等候/,'interview'],[/旅馆|号房|柜台/,'inn'],
      [/梧桐路|金滩|租房|家|住处|老屋/,'flat'],
      [/大堂|发布会|外间|酒店|走廊|会场|大厅|店|门口/,'hall'],
      [/澜庭|董事长|楼$|会议室|合规|办公室/,'office']
    ];
    change(kinds.find(([test])=>test.test(place))?.[1]||'flat');
  }
  function outside(period,weather){
    if (['snow','rain','drizzle','storm'].includes(weather)) return change(weather);
    change(period==='day'?'city':period==='dusk'?'night':period);
  }
  async function update(){
    clearTimeout(pauseTimer); clearTimeout(timer);
    if (enabled && !document.hidden) {
      try{
        if(!ctx) init();
        await ctx.resume();
        if(enabled && !document.hidden){
          change(current);
          master.gain.setTargetAtTime(.73,ctx.currentTime,.27);
          cue(true);
        }
      }catch{enabled=false}
    } else if (ctx) {
      master.gain.setTargetAtTime(0,ctx.currentTime,.02);
      pauseTimer=setTimeout(()=>ctx.suspend().catch(()=>{}),155);
    }
  }
  document.addEventListener('visibilitychange',update);
  window.ambience={
    get on(){return enabled},
    get sound(){return current},
    scene,outside,
    switchLamp(){if(enabled && ctx){wash(1350,.15,.046);wash(560,.1,.052,.064)}},
    knock(){ if(enabled && ctx) tone(252,.11,.17,0,104,.004); },
    async toggle(){if(!Audio)return false;enabled=!enabled;await update();return enabled;}
  };
})();
