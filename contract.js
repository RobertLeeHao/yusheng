(() => {
  'use strict';

  // One impression, printed across the two facing edges. Each SVG crops its own half.
  const seal = edge => `
    <g class="ct-seal" transform="translate(${edge} 405) rotate(-7)">
      <g fill="none" stroke="currentColor">
        <circle r="87" stroke-width="7" stroke-dasharray="136 3 41 2 266 4 95"/>
        <circle r="77" stroke-width="2"/>
      </g>
      <g font-size="37" font-weight="bold">
        <text transform="translate(-31 -30) rotate(-24)">澜</text>
        <text transform="translate(31 -30) rotate(24)">庭</text>
      </g>
      <path d="M0 -24 7 -5 27 -5 11 7 17 27 0 15 -17 27 -11 7 -27 -5 -7 -5Z"/>
      <text y="60" font-size="24">合 同</text>
    </g>`;

  function paper(approval) {
    const content = approval ? `
      <text x="225" y="163" font-size="57">通道审批单</text>
      <g text-anchor="start" font-size="37">
        <text x="56" y="278">通道接入</text>
        <text x="56" y="354">按主合同办理</text>
      </g>
      <g stroke="#6c6553" stroke-width="1.8" opacity=".58">
        <path d="M50 223H400M50 300H400M50 383H400M50 458H400M50 565H400"/>
      </g>
      <text x="106" y="537" font-size="33">签字</text>
      <text class="ct-sign" x="284" y="539" font-size="95"
        transform="rotate(-8 284 518) skewX(-5)">沈荣</text>
      <path d="M188 560 Q242 558 348 531 L306 546" fill="none" stroke="#163853" stroke-width="3"/>
      ${seal(450)}` : `
      <text x="225" y="163" font-size="57">补充协议</text>
      <text x="225" y="283" font-size="40">主合同到期后</text>
      <text x="225" y="369" font-size="57">延长一年</text>
      <path d="M120 394H331" stroke="#885d36" stroke-width="2"/>
      <path d="M61 490H391 M61 513H362 M61 536H383 M61 559H247"
        stroke="#746849" stroke-width="6" stroke-dasharray="10 4 27 6 19 7 42 3" opacity=".24"/>
      ${seal(0)}`;
    return `<button type="button" class="ct-page" data-sheet="${approval ? 'approval' : 'supplement'}">
      <svg viewBox="0 0 450 630" width="450" height="630" aria-hidden="true" focusable="false">
        <g text-anchor="middle">
          <g class="ct-letterhead">
            <text x="225" y="74" font-size="28">澜庭　·　${approval ? '审批' : '合同'}存档</text>
            <path d="M41 96H409 M41 185H409 M41 192H409" fill="none" stroke="currentColor" stroke-width="2.5"/>
          </g>
          ${content}
        </g>
        ${approval ? '<path fill="#6a5134" opacity=".09" d="M382 0H450V84Z"/><path d="M382 0 450 84" stroke="#fff7dc" stroke-width="3"/>' : ''}
      </svg>
    </button>`;
  }

  // A 1000 × 900 tabletop. Positions are in tabletop units, never CSS pixels.
  const positions = {
    stacked: [[241, 239, -2.5], [299, 29, 1.7]],
    spread: [[23, 207, -1.6], [527, 45, 1.9]],
    joined: [[50, 135, 0], [500, 135, 0]]
  };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  window.mountContract = function mountContract(host, solve) {
    const root = document.createElement('div');
    root.className = 'ct-papers';
    root.innerHTML = `<div class="ct-table" role="group" aria-label="签字的那一页">
      ${paper(true)}${paper(false)}
    </div><div class="ct-voice" aria-live="polite" aria-atomic="true"></div>`;
    const table = root.querySelector('.ct-table');
    const voice = root.querySelector('.ct-voice');
    const pages = [...table.querySelectorAll('.ct-page')];
    const controller = new AbortController();
    const { signal } = controller;
    let drag = null;
    let phase = 'stacked';
    let suppressClick = false;
    let disposed = false;

    function place(layout) {
      layout.forEach(([x, y, angle], i) => {
        pages[i].style.transform =
          `translate(${100 * x / 450}%, ${100 * y / 630}%) rotate(${angle}deg)`;
      });
    }

    function settle(next) {
      if (disposed || phase === 'joined') return;
      phase = next;
      root.dataset.phase = phase;
      table.classList.remove('ct-drag', 'ct-near');
      place(positions[phase]);
      pages.forEach((page, i) => {
        page.classList.remove('ct-held');
        const description = phase === 'stacked'
          ? ['下层纸上签着沈荣，展开两页', '上层补充协议写着延长一年，展开两页'][i]
          : ['通道审批单，签字沈荣，右边半枚红章', '补充协议，到期后延长一年，左边半枚红章'][i];
        page.setAttribute('aria-label', description + (phase === 'spread' ? '，对齐骑缝章' : ''));
        page.disabled = phase === 'joined';
      });
      if (phase === 'joined') {
        voice.innerHTML = '<span>「对，是我签的。」</span><span>「这半年还在用？」</span>';
        solve();
      }
    }

    function begin(event, index) {
      if (disposed || phase === 'joined' || drag || event.button !== 0 || !event.isPrimary) return;
      suppressClick = false;
      const width = table.getBoundingClientRect().width;
      if (!width) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        index, unit: 1000 / width, moved: false, near: false };
      const page = pages[index];
      const rect = page.getBoundingClientRect();
      page.style.setProperty('--ct-grip', event.clientX < rect.left + rect.width / 2 ? 'to left' : 'to right');
      page.classList.add('ct-gripped');
      page.setPointerCapture(event.pointerId);
    }

    function move(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      table.classList.add('ct-drag');
      pages[drag.index].classList.add('ct-held');
      // Let the lower sheet slide the other way as the stack opens.
      const layout = positions[phase].map(([x, y], i) => {
        const factor = i === drag.index ? 1 : phase === 'stacked' ? -.85 : 0;
        return [
          clamp(x + dx * drag.unit * factor, 14, 536),
          clamp(y + dy * drag.unit * factor, 14, 256), 0
        ];
      });
      const gap = Math.abs(layout[1][0] - (layout[0][0] + 450));
      const offset = Math.abs(layout[1][1] - layout[0][1]);
      drag.near = (gap <= 94 && offset <= 104) ||
        (phase === 'spread' && gap <= 34 && offset <= 168);
      table.classList.toggle('ct-near', drag.near);
      place(drag.near ? positions.joined : layout);
    }

    function end(event) {
      if (!drag || drag.id !== event.pointerId) return;
      const { moved, near } = drag;
      pages[drag.index].classList.remove('ct-gripped');
      drag = null;
      if (!moved) return; // The button's native click also handles keyboard / assistive input.
      suppressClick = true;
      settle(event.type === 'pointerup' ? (near ? 'joined' : 'spread') : phase);
    }

    pages.forEach((page, index) => {
      page.addEventListener('pointerdown', e => begin(e, index), { signal });
      page.addEventListener('pointermove', move, { signal });
      page.addEventListener('pointerup', end, { signal });
      page.addEventListener('pointercancel', end, { signal });
      page.addEventListener('lostpointercapture', end, { signal });
      page.addEventListener('click', e => {
        if (!drag && !(suppressClick && e.detail)) settle(phase === 'stacked' ? 'spread' : 'joined');
        suppressClick = false;
      }, { signal });
    });
    settle(phase);
    host.appendChild(root);
    return () => {
      disposed = true;
      controller.abort();
      if (drag && pages[drag.index].hasPointerCapture(drag.id)) {
        pages[drag.index].releasePointerCapture(drag.id);
      }
      drag = null;
      root.remove();
    };
  };
})();
