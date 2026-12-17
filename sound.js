(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, master, rain, distance, pauseTimer;
  let enabled = false, place = '';

  // Different buffer lengths and slow swells keep the two layers out of phase.
  function layer(seconds, type, period) {
    const rate = Math.min(ctx.sampleRate, 24000);
    const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      let drop = 0;
      for (let i = 0; i < samples.length; i++) {
        if (type === 'bandpass' && Math.random() < 5 / rate) drop = Math.random();
        drop *= 0.996;
        samples[i] = (Math.random() - 0.5) * (1 + drop);
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = type === 'bandpass' ? 0.65 : -3;
    const level = ctx.createGain();
    level.gain.value = 0;
    const swell = ctx.createGain();
    const depth = ctx.createGain();
    depth.gain.value = 0.19;
    const wave = ctx.createOscillator();
    wave.frequency.value = 1 / period;
    wave.connect(depth);
    depth.connect(swell.gain);
    source.connect(filter);
    filter.connect(level);
    level.connect(swell);
    swell.connect(master);
    wave.start();
    source.start();
    return (volume, hz) => {
      level.gain.setTargetAtTime(volume, ctx.currentTime, 0.65);
      filter.frequency.setTargetAtTime(hz, ctx.currentTime, 0.65);
    };
  }

  function scene(next) {
    place = next || '';
    if (!rain) return;
    const car = /车里|车库|环岛东路/.test(place);
    const shore = !car && /海堤|渡口|码头|江边|鹤洲/.test(place);
    const quiet = /医院|急诊|心内科|病案|移植|门诊|分局|询问|会见|监狱/.test(place);
    rain(shore ? 0.042 : quiet ? 0.012 : 0.025, shore ? 2100 : car ? 950 : 1450);
    distance(car ? 0.2 : quiet ? 0.082 : 0.13, shore ? 320 : car ? 165 : 205);
  }

  async function play() {
    try {
      // Resume in the gesture handler, before the first await, including on iOS.
      if (!ctx) {
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        rain = layer(11.13, 'bandpass', 17.3);
        distance = layer(8.57, 'lowpass', 10.7);
        scene(place);
      }
      await ctx.resume();
      if (enabled && !document.hidden) master.gain.setTargetAtTime(1, ctx.currentTime, 0.24);
    } catch {
      enabled = false;
    }
    return enabled;
  }

  function update() {
    clearTimeout(pauseTimer);
    if (enabled && !document.hidden) return play();
    if (!ctx) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    pauseTimer = setTimeout(() => ctx.suspend().catch(() => {}), 140);
  }

  document.addEventListener('visibilitychange', update);
  window.ambience = {
    get on() { return enabled; },
    scene,
    async toggle() {
      if (!Audio) return false;
      enabled = !enabled;
      await update();
      return enabled;
    }
  };
})();
