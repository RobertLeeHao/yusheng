(() => {
  'use strict';

  const duration = 6;
  const collarIn = 1.65;
  const turning = 3.65;
  const ramp = (x,a,b) => {
    const p = Math.min(1,Math.max(0,(x-a)/(b-a)));
    return p*p*(3-2*p);
  };
  const stamp = t => '12:10:0'+t.toFixed(1);
  const phase = t => t < collarIn ? '司机抬手挡住脸' :
    t <= turning ? '后排的帽檐下漆黑一片，衣领被灯照亮' :
    t < 5.15 ? '后排的人回过头来，帽檐下露出半张脸' : '黑车开出了画面';

  function garage() {
    const spokes = Array.from({length:6},(_,i)=>
      '<path transform="rotate('+i*60+')" d="M-5 -8L-12 -39L-1 -42L5 -8Z" fill="#85a29a"/>').join('');
    return `<svg class="cctv-film" aria-hidden="true" viewBox="0 0 660 380" width="660" height="380"
        xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        <linearGradient id="cv-wall" x2="0%" y2="100%">
          <stop stop-color="#102728"/><stop offset=".42" stop-color="#70877b"/>
          <stop offset="1" stop-color="#284746"/>
        </linearGradient>
        <linearGradient id="cv-road" x2="0%" y2="100%">
          <stop stop-color="#102829"/><stop offset=".36" stop-color="#567267"/>
          <stop offset="1" stop-color="#182f32"/>
        </linearGradient>
        <linearGradient id="cv-cone" x2="0%" y2="100%">
          <stop stop-color="#c9fff0" stop-opacity=".46"/><stop offset="1" stop-color="#9affde" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="cv-paint" x2="0%" y2="100%">
          <stop stop-color="#69887d"/><stop offset=".035" stop-color="#132d2d"/>
          <stop offset=".39" stop-color="#081a20"/><stop offset=".435" stop-color="#385753"/>
          <stop offset=".48" stop-color="#102426"/><stop offset=".82" stop-color="#041318"/>
          <stop offset=".94" stop-color="#1a3639"/><stop offset="1" stop-color="#000f13"/>
        </linearGradient>
        <linearGradient id="cv-collar" x1="0" y1="0" x2=".5" y2="1">
          <stop stop-color="#ffedb8"/><stop offset=".48" stop-color="#b7ba90"/>
          <stop offset="1" stop-color="#63756a"/>
        </linearGradient>
        <linearGradient id="cv-glare" x1="0" x2="0" y2="100%">
          <stop stop-color="#c0f6d4" stop-opacity=".4"/><stop offset="1" stop-color="#6b9a93" stop-opacity=".025"/>
        </linearGradient>
        <clipPath id="cv-windows">
          <path d="M-151 203Q-140 175 -76 119Q-55 104 -6 103L92 103L91 212L-147 207Z
            M119 104L149 105Q201 105 230 124L337 210L329 216L112 212Z"/>
        </clipPath>
        <g id="cv-wheel">
          <circle r="65" fill="#041114" stroke="#294449" stroke-width="3"/>
          <circle r="46" fill="#0d2427" stroke="#708f88" stroke-width="5"/>
          ${spokes}
          <circle r="14" fill="#153237" stroke="#a3afa0" stroke-width="4"/>
        </g>
        <g id="cv-post">
          <path d="M0 37H79V297H0Z" fill="#49665e" stroke="#192b2c" stroke-width="3"/>
          <path d="M79 37H112V297H79Z" fill="#1a3938"/>
          <path d="M0 159H79V292H0Z" fill="#152d2d"/>
          <path d="M0 174L79 147V164L0 191ZM0 211L79 184V201L0 228ZM0 248L79 221V238L0 265Z" fill="#b4a673"/>
          <path d="M5 46V143M78 48V288" stroke="#9ebdaf" stroke-width="2"/>
        </g>
        <path id="cv-pull" d="M0 0h45q-2 10-13 10h-20Q2 10 0 0" fill="#091515" stroke="#537971"/>
      </defs>

      <path fill="url(#cv-wall)" d="M0 0H660V380H0Z"/>
      <path fill="#2e514c" d="M0 174H660V282H0Z"/>
      <path fill="#9da883" d="M0 165H660V177H0Z"/>
      <path fill="url(#cv-road)" d="M0 274H660V380H0Z"/>
      <path d="M0 54H660M0 59H660M313 32V76H651" fill="none" stroke="#183534" stroke-width="7"/>
      <path d="M0 52H660M313 32V74H651" fill="none" stroke="#6b8982" stroke-width="2"/>
      <path d="M67 0L220 55H283L140 0M405 54L544 0H613L462 54" fill="#091c20"/>
      <path d="M0 71H660M0 273H660" stroke="#102624" stroke-width="8"/>
      <path d="M0 276H660M289 271L160 380M465 271L596 380" fill="none" stroke="#81aa95" stroke-width="3"/>
      <path d="M68 317H591" stroke="#98b3a2" stroke-dasharray="110 48" stroke-width="8"/>
      <use href="#cv-post" x="46"/><use href="#cv-post" x="562"/>
      <g fill="#c3d2b5" font-family="monospace" font-weight="bold" font-size="36">
        <text x="64" y="131">B1</text><text x="578" y="131">07</text>
      </g>
      <path d="M502 146H397V112H502Z" fill="#244b43" stroke="#859d88" stroke-width="2"/>
      <path d="M420 130H481L462 119M481 130L462 140" fill="none" stroke="#c0d9ba" stroke-width="5"/>
      <g fill="url(#cv-cone)">
        <path d="M184 59L296 59L525 326H-18Z"/><path d="M459 59H543L744 322H253Z"/>
      </g>
      <path d="M175 48H305V65H175ZM451 48H555V65H451Z" fill="#06171a"/>
      <path d="M182 59H298M458 59H548" stroke="#92eacb" stroke-width="16" opacity=".18"/>
      <path d="M182 59H298M458 59H548" stroke="#deffe1" stroke-width="7"/>

      <g class="cv-car">
        <ellipse cx="112" cy="346" rx="426" ry="20" fill="#081817" opacity=".87"/>
        <path class="cv-headlight" d="M470 233L911 140V364L474 277Z" fill="#eaedb4" opacity=".28"/>
        <path d="M-280 313L-287 246Q-285 228 -271 219L-213 206L-94 111Q-74 92 -4 91H162
          Q212 90 243 113L367 204L470 218Q500 224 516 243L527 306L501 323L-251 325Z"
          fill="url(#cv-paint)" stroke="#041317" stroke-width="4"/>
        <path d="M-263 215L-195 207L-83 114Q-56 95 -14 95H164Q221 93 247 121L360 204"
          fill="none" stroke="#678d81" stroke-width="3"/>
        <path d="M-282 239L-234 232L-226 253L-285 260Z" fill="#b15743" stroke="#492c29" stroke-width="3"/>
        <path d="M-277 242L-243 238" stroke="#ffb079" stroke-width="5"/>
        <path d="M459 233L505 237L516 253L480 253Z" fill="#dce0b9" stroke="#8fb2a3" stroke-width="4"/>
        <path d="M-275 274H495M-271 277H496" stroke="#365452" stroke-width="1.4"/>
        <path d="M-116 209L-111 255L-64 314L87 315L93 214M91 315H293L312 218" fill="none" stroke="#051317" stroke-width="3"/>
        <path d="M-50 317H300" stroke="#3c5555" stroke-width="4"/>
        <path d="M-225 314a73 73 0 0 1 146 0M321 314a73 73 0 0 1 146 0" stroke="#46615f" stroke-width="4" fill="#041214"/>
        <use class="cv-left" href="#cv-wheel"/><use class="cv-right" href="#cv-wheel"/>
        <use href="#cv-pull" x="-79" y="234"/><use href="#cv-pull" x="129" y="237"/>
        <path d="M-76 235H-37M132 238H171" stroke="#6f9287" stroke-width="2"/>
        <g clip-path="url(#cv-windows)">
          <path fill="#0a2022" d="M-183 90H356V224H-183Z"/>
          <path d="M-147 192L-72 123H207L312 197L-147 189Z" fill="#2a4945"/>
          <path d="M-60 121V198M105 121V201M162 121V196" stroke="#13292b" stroke-width="16"/>
          <path d="M-116 213L-97 155Q-94 142 -81 142L-66 147L-52 211M137 224L133 156Q133 141 144 140L160 140Q168 140 170 160L182 216" fill="#081719" stroke="#415952" stroke-width="3"/>

          <g transform="translate(201 161)">
            <path d="M14 54L10 23L24 21L21 9L26 7L20 -6L14 -25L-19 -22L-27 1L-19 23L-23 49" fill="#8a9680"/>
            <path d="M-23 16Q-49 -31 -11 -39Q11 -42 22 -27L20 -15L0 -17L-6 2L-11 3L-13 -3L-18 -2L-17 12Z" fill="#09191b"/>
            <path d="M-58 66Q-44 16 -24 14L1 26L46 45L86 39L97 65H-58" fill="#102329"/>
            <path d="M72 64Q89 15 116 53" stroke="#061919" fill="none" stroke-width="8"/>
            <g class="cv-hand">
              <path d="M12 8L4 -12L7 -18L11 -16L11 -30Q13 -36 17 -32L18 -22L20 -35Q24 -38 26 -31L26 -21L30 -30L34 -26L34 -12Q38 -5 26 10Z" fill="#8c9c82"/>
              <path d="M-7 55L5 8L28 5L34 61Z" fill="#0b1b1c" stroke="#384e45" stroke-width="2"/>
            </g>
          </g>

          <g transform="translate(0 160)">
            <path d="M-67 69L-58 48L-23 29L27 29Q46 36 71 61L82 72Z" fill="#44584f"/>
            <path d="M-38 32Q-62 -23 -18 -36L9 -37Q43 -33 37 -2L29 6L32 28L12 42L-6 38L-29 45Z" fill="#041112"/>
            <g class="cv-meet">
              <path d="M-12 -19Q24 -29 39 -4L35 5L37 10L31 22Q26 32 14 34L8 45L-15 31L-23 10Z" fill="#b7b89c"/>
              <path d="M-21 -8L7 -9L4 9L9 23L19 33L10 41L-18 24Z" fill="#64776c"/>
              <path d="M-16 8Q-6 0 4 4L-1 8L-10 9Z" fill="#20312e"/>
              <path d="M12 4Q23 -1 31 5L21 9Z" fill="#09191a"/>
              <path d="M20 5L23 5" stroke="#f9eec9" stroke-width="2"/>
              <path d="M11 6L8 17L14 18M12 24L23 23" stroke="#435550" stroke-width="2" fill="none"/>
              <path d="M-14 -15Q-29 16 0 41L-27 34L-33 9L-27 -13Z" fill="#101c1e"/>
              <circle cx="-17" cy="23" r="3" fill="#fcffcf"/>
            </g>
            <path class="cv-cap" d="M-47 -8Q-46 -50 -8 -50Q21 -50 41 -19L67 -14Q81 -10 75 -5L39 -1L12 -6L-15 -1L-45 8Z" fill="#051214" stroke="#2e4140" stroke-width="2"/>
            <path d="M-42 -19Q-30 -47 -6 -47L11 -41L-18 -37Z" fill="#53645a" opacity=".75"/>
            <path d="M-35 7Q-34 26 -20 30L-24 47L-41 44L-40 30L-47 22L-46 4Z" fill="#07171a"/>
            <g class="cv-lapels">
              <path d="M-70 57L-62 46L-23 20L13 47L42 32L50 49L63 58Z" fill="#756e56"/>
              <path d="M-56 49L-27 18L13 42L19 58L-28 44L-40 53Z" fill="url(#cv-collar)" stroke="#544f40" stroke-width="2"/>
              <path d="M13 42L40 25L48 40L19 58Z" fill="#cdd3a8" stroke="#455043" stroke-width="2"/>
              <path d="M-49 46L-27 22L3 40M20 45L37 32" stroke="#fcf2ca" fill="none" stroke-width="2"/>
              <path d="M-33 42L-25 33L-6 47" stroke="#797852" stroke-width="2" fill="none"/>
            </g>
          </g>
          <path fill="url(#cv-glare)" d="M-170 94H355V211L-155 184Z"/>
          <path class="cv-beams" d="M-205 90L-261 220H-253L-189 90ZM-180 90L-241 220H-211L-155 90Z
            M21 90L-39 220H-31L32 90ZM52 90L-9 220H-1L64 90ZM83 90L28 220H47L104 90ZM245 90L192 220H203L256 90Z"
            fill="#c9f3d9" opacity=".18"/>
        </g>
        <path d="M-156 203Q-138 169 -79 115Q-54 100 -6 100H149Q209 100 234 122L344 211M-153 210L344 219"
            stroke="#859b90" stroke-width="3" fill="none"/>
        <path d="M89 104L90 212M117 104L110 212" stroke="#365052" stroke-width="3"/>
        <path d="M307 204L305 189Q334 171 351 196L344 205Z" fill="#172f30" stroke="#617771" stroke-width="3"/>
      </g>
      <g class="cv-reflection" opacity=".11" transform="translate(557 190)">
        <path fill="#071616" d="M-69 205L-59 143Q-50 114 -17 106L11 84L8 73L-6 54L-7 38L-17 30L-10 11Q-16 -36 24 -50Q86 -63 99 4L99 72L116 90L124 208Z"/>
        <path fill="#ad9474" d="M-71 201L-56 137L-2 101L3 84L34 109L68 85L117 110L144 212Z"/>
        <path d="M-32 122L5 88L37 121L64 86L92 117L61 124L40 155L3 122Z" fill="#3f3930"/>
        <path d="M39 126L46 212" stroke="#ffdb98" stroke-width="5" stroke-dasharray="2 3"/>
        <path d="M9 70L33 86L46 79M-11 17L9 15M0 51L17 51" stroke="#9b8c73" stroke-width="6" fill="none"/>
      </g>
    </svg>`;
  }

  window.mountMonitor = function mountMonitor(host, solve) {
    host.innerHTML = `
      <section class="cctv" aria-label="回头之前">
        <div class="cctv-frame">
          <div class="cctv-glass" role="img" aria-label="十一月六日，澜庭车库出口，司机抬手挡光，后排的衣领先亮了一下。再过一盏灯，女人转过头来。">
            ${garage()}
            <div class="cctv-stamp" aria-hidden="true"><span>11-06</span><span class="cv-clock"></span></div>
            <div class="cctv-loc" aria-hidden="true">车库出口</div>
          </div>
        </div>
        <div class="cctv-bar">
          <button class="cctv-play" type="button"><i aria-hidden="true"></i></button>
          <div class="cctv-scale">
            <input class="cctv-seek" type="range" aria-label="回放位置" min="0" max="6" step="0.1" value="0">
          </div>
          <span class="cctv-speaker" aria-hidden="true"></span>
        </div>
        <div class="cctv-words" aria-live="polite" aria-atomic="true">
          <span>「能不能倒回去一点？」</span>
        </div>
      </section>`;
    const get = selector => host.querySelector(selector);
    const wrap = get('.cctv'), play = get('.cctv-play'), seek = get('.cctv-seek');
    const words = get('.cctv-words'), clock = get('.cv-clock');
    const car = get('.cv-car'), light = get('.cv-beams'), hand = get('.cv-hand'), headlight = get('.cv-headlight');
    const face = get('.cv-meet'), collar = get('.cv-lapels'), hat = get('.cv-cap');
    const reflection = get('.cv-reflection'), left = get('.cv-left'), right = get('.cv-right');
    let time = 0, running = false, solved = false, raf = 0, previous = 0;
    let closed = false;
    const transform = (part,value) => part.setAttribute('transform',value);
    function paint(t) {
      time = t;
      // 出口处收油，过了顶灯再提速。车轮与车身走过相同的距离。
      const s = t-3, x = 317+75*s+15*s*s*s-260*ramp(-s,1,3);
      transform(car, `translate(${x},0)`);
      headlight.style.opacity=.28*ramp(t,0,.32);
      transform(left, `translate(-152,314) rotate(${x*180/Math.PI/65})`);
      transform(right, `translate(394,314) rotate(${x*180/Math.PI/65})`);
      transform(light, `translate(${310-x},0)`);
      transform(hand, `rotate(${55*(1-ramp(t,.3,1.3)+ramp(t,2.2,3.2))} 24 58)`);
      const turn = ramp(t,turning,4.32);
      transform(hat, `translate(${-12*turn},0) rotate(${7-10*turn})`);
      transform(face, `translate(${18*(1-turn)},0) scale(${.28+.72*turn},1)`);
      face.style.opacity = ramp(t,turning,4.01)*(1-ramp(t,4.8,5.18));
      collar.style.opacity = .12+.88*ramp(t,1.32,1.78)*(1-ramp(t,3.58,4.02));
      reflection.style.opacity = (solved ? .56 : .11)+.07*ramp(t,2,3.2);
      const value = Math.round(t*10)/10;
      if (seek.valueAsNumber!==value) seek.value = value;
      clock.textContent = stamp(t);
      seek.setAttribute('aria-valuetext',t.toFixed(1)+' 秒，'+phase(t));
    }
    function frame(now) {
      if (closed || !running) return;
      if (!previous) previous = now;
      if (now-previous >= 1000/30) {
        paint((time+(now-previous)/1000)%duration);
        previous = now;
      }
      raf = requestAnimationFrame(frame);
    }
    function playback(on) {
      if (closed) return;
      running = on;
      wrap.dataset.playback = on ? 'playing' : 'paused';
      play.dataset.playing = String(on);
      play.title = on ? '暂停' : '播放';
      play.setAttribute('aria-label',play.title);
      cancelAnimationFrame(raf);
      previous = 0;
      if (on && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function stopHere() {
      if (closed || solved) return;
      if (time >= collarIn && time <= turning) {
        solved = true;
        wrap.classList.add('cctv-solved');
        paint(time);
        words.innerHTML = '<span>「停。」</span><span>「你认得她那件衣裳？」</span>';
        solve();
      } else {
        words.textContent = time > turning ? '「能不能倒回去一点？」' : '车头亮了亮。';
      }
    }
    function scrub() {
      const value = seek.valueAsNumber;
      playback(false);
      paint(value);
    }
    const visibility = () => playback(running);
    play.onclick = () => {
      playback(!running);
      if (!running) stopHere();
    };
    seek.onpointerdown = () => {
      playback(false);
      wrap.classList.add('cctv-scrubbing');
    };
    seek.oninput = scrub;
    seek.onchange = () => { scrub(); stopHere(); };
    seek.onpointerup = seek.onpointercancel = seek.onlostpointercapture = e => {
      wrap.classList.remove('cctv-scrubbing');
      if (e.type === 'pointerup' && !running) stopHere();
    };
    document.addEventListener('visibilitychange',visibility);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    paint(reduced ? 4.4 : 0);
    playback(!reduced);
    return function cleanup() {
      closed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange',visibility);
      play.onclick = seek.onpointerdown = seek.oninput = seek.onchange = seek.onpointerup = null;
      seek.onpointercancel = seek.onlostpointercapture = null;
      wrap.remove();
    };
  };
})();
