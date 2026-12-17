(() => {
  'use strict';
  if (!window.STORY?.people) return window.deskFailed();
  const root = () => document.getElementById('reader');
  const icon = (name, n = 20) => window.icon(name, n);
  const key = 'yusheng.reader.unlocked';
  const people = Object.fromEntries(window.STORY.people.map(p => [p.id, p]));
  const tiers = [
    ['yusheng','xiaqiao'],
    ['houjianping','shenrong','zhouhan','adong'],
    ['zhaoguoqiang','linyisheng','laojiang','qianyan']
  ];
  const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const cfg = {size:19, face:'serif', paper:true};
  let index, sheet;
  let chapters = [];
  const limits = tiers.map((_, i) => tiers.slice(0, i+1).flat().length);
  function restoreUnlocks() {
    let count = limits[0];
    try {
      const stored = Number(localStorage.getItem(key));
      if (limits.includes(stored)) count = stored;
      // v2 imported v1, so keep the highest completed tier without adding them.
      for (const legacy of ['yusheng.reader.v2','yusheng.reader.v1']) {
        let runs;
        try { runs = JSON.parse(localStorage.getItem(legacy))?.runs; } catch { continue; }
        if (!Array.isArray(runs)) continue;
        const finished = runs.filter(r=>r?.done === true).length;
        count = Math.max(count,limits[Math.min(finished,limits.length-1)]);
      }
      localStorage.setItem(key,String(count));
      localStorage.removeItem('yusheng.reader.v2');
      localStorage.removeItem('yusheng.reader.v1');
    } catch {}
    return count;
  }
  let count = restoreUnlocks();
  function unlocked() {
    return tiers.flat().slice(0,count);
  }
  function chapterScenes(id,n) {
    const {scenes,chapters} = people[id];
    return scenes.slice(chapters[n].start,chapters[n+1]?.start);
  }
  const chapterLabel = n => '第' + '一二三四五六七'[n] + '章';
  // After the first reading, prefer people linked by the chapter just finished.
  function alternatives(id,n) {
    const allow = unlocked();
    const related = chapterScenes(id,n).reverse().flatMap(s => window.STORY.meets[s.meet]?.who || []);
    const opening = {
      yusheng:['xiaqiao','zhouhan'], xiaqiao:['yusheng','zhouhan'],
      adong:['zhaoguoqiang','laojiang'], zhouhan:['yusheng','xiaqiao'],
      shenrong:['houjianping','zhouhan'], qianyan:['houjianping','linyisheng']
    };
    const picks = [
      ...(n === 0 ? opening[id] || [] : []),
      ...(n === 5 && tiers[0].includes(id) ? tiers[0] : []),
      ...related, ...tiers[0]
    ];
    return [...new Set(picks)].filter(who=>who!==id && allow.includes(who) &&
      people[who].chapters[n+1]).slice(0,2);
  }
  function tool(name, label, action, text='') {
    return `<button type="button" class="rd-tool" data-do="${action}" aria-label="${label}" title="${label}">${icon(name)}${text}</button>`;
  }
  function volume() {
    if (!window.ambience) return '';
    return window.ambience?.on ? tool('volume-2','关闭环境声','sound') : tool('volume-x','开启环境声','sound');
  }
  function dismiss() {
    if (sheet) { sheet.close(); sheet.remove(); sheet = null; }
  }
  function home() {
    dismiss();
    chapters = [];
    root().hidden = true;
    root().replaceChildren();
    window.showHome();
  }
  function mount() {
    dismiss();
    document.getElementById('home').hidden = true;
    root().hidden = false;
    root().dataset.paper = cfg.paper ? 'day' : 'night';
    root().style.setProperty('--rd-size', cfg.size + 'px');
    root().dataset.face = cfg.face;
  }
  function render() {
    mount();
    const id = chapters[index], n = index, person = people[id];
    const chapter = person.chapters[n], scenes = chapterScenes(id,n);
    const replay = index < chapters.length-1;
    const atEnd = !person.chapters[n+1];
    const action = (verb,label) => `<button class="rd-action" data-do="${verb}">${label}${icon('arrow-right',17)}</button>`;
    let controls;
    if (replay) controls = '<button data-do="latest">回到进度</button>' + action('next','下一章');
    else {
      const canSwitch = alternatives(id,n).length;
      const change = canSwitch ? '<button class="rd-other" data-do="choose">换个视角</button>' : '';
      controls = change + (atEnd ? action('finish','合上书') : action('next','下一章'));
    }
    const prose = scenes.map((s,i) => {
      const marker = !i || s.slot !== scenes[i-1].slot ?
        `<div class="rd-when"><time>${escape(s.date)}</time><i></i>${escape(s.place)}</div>` : '';
      return marker + s.text.split('\n').map(line=>`<p>${escape(line)}</p>`).join('');
    }).join('');
    root().innerHTML = `<div class="rd-shell">
      <div class="rd-head">
        ${tool('arrow-left','返回首页','home','<span>再见，余笙</span>')}
        <div class="rd-tools">${volume()}${tool('type','阅读设置','settings')}</div>
      </div>
      <div class="rd-scroll" tabindex="-1"><article class="rd-page">
        <header class="rd-heading">
          <div class="rd-chapter">${chapterLabel(n)} · ${chapter.title}</div>
          <h1>${person.name}</h1>${replay?'<span class="rd-flag">回看</span>':''}
        </header>
        <div class="rd-prose">${prose}</div>
        ${atEnd ? '<div class="rd-final">终</div>' : ''}
      </article></div>
        <div class="rd-nav">
          ${index ? tool('chevron-left','上一章','prev','上一章') : ''}
          ${controls}
        </div>
    </div>`;
    window.ambience?.scene(scenes[0].place);
    root().scrollTop = 0;
    window.scrollTo(0,0);
    root().querySelector('.rd-scroll').focus({preventScroll:true});
  }
  function choose() {
    const id = chapters[index], n = index;
    const cards = alternatives(id,n).map(who=>window.playingCard(who,'follow')).join('');
    if (cards) openSheet(chapterLabel(n+1)+' · 跟谁走？',`<div class="inspection" hidden></div><div class="rd-deal">${cards}</div>`);
  }
  function select(i) {
    index = i;
    render();
  }
  function append(pid,n) {
    if (!unlocked().includes(pid) || !people[pid].chapters[n] || n !== chapters.length) return;
    chapters.push(pid);
    select(n);
  }
  function start(pid) {
    if (!unlocked().includes(pid)) return;
    chapters = [];
    append(pid,0);
  }
  function openSheet(title, body) {
    dismiss();
    sheet = document.createElement('dialog');
    sheet.className = 'rd-sheet';
    sheet.setAttribute('aria-label',title);
    sheet.innerHTML = `<div class="rd-title"><h2>${title}</h2>${tool('x','关闭','close')}</div>${body}`;
    root().append(sheet);
    sheet.addEventListener('cancel',e=>{ e.preventDefault(); dismiss(); });
    sheet.addEventListener('click',e=>{
      if (e.target !== sheet) return;
      const b = sheet.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dismiss();
    });
    sheet.showModal();
  }
  function settings() {
    openSheet('阅读设置','<div class="rd-settings"></div>');
    displaySettings();
  }
  function displaySettings() {
    const press = (action,label,selected) => `<button data-do="${action}" aria-pressed="${selected}">${label}</button>`;
    sheet.querySelector('.rd-settings').innerHTML = `
      <div><span>字号</span>${tool('minus','减小字号','smaller')}<output>${cfg.size}</output>${tool('plus','增大字号','bigger')}</div>
      <div><span>字体</span>${press('serif','宋体',cfg.face==='serif')}${press('sans','黑体',cfg.face==='sans')}</div>
      <div><span>纸色</span>${press('night','墨色',!cfg.paper)}${press('day','暖白',cfg.paper)}</div>`;
    sheet.querySelector('[data-do=smaller]').disabled = cfg.size<=16;
    sheet.querySelector('[data-do=bigger]').disabled = cfg.size>=27;
  }
  function apply(action) {
    if (action==='smaller' || action==='bigger') cfg.size = Math.min(27, Math.max(16,cfg.size+(action==='bigger'?1:-1)));
    if (['serif','sans'].includes(action)) cfg.face = action;
    if (['day','night'].includes(action)) cfg.paper = action==='day';
    root().dataset.paper = cfg.paper?'day':'night';
    root().dataset.face = cfg.face;
    root().style.setProperty('--rd-size',cfg.size+'px');
    displaySettings();
    sheet.querySelector('[data-do="'+action+'"]').focus();
  }
  function navigate(action, el) {
    if (action==='close') return dismiss();
    if (action==='again' || action==='home') return home();
    if (action==='settings') return settings();
    if (action==='sound') {
      window.ambience?.toggle().then(()=>{el.outerHTML=volume()});
      return;
    }
    const pid = chapters[index], n = index;
    if (action==='follow') {
      const target = el.dataset.id;
      if (sheet && n === chapters.length-1 && alternatives(pid,n).includes(target)) {
        window.showCard(el,sheet.querySelector('.inspection'),who=>append(who,n+1));
      }
      return;
    }
    if (sheet) return apply(action);
    if (action==='prev' && index>0) return select(index-1);
    if (action==='latest') return select(chapters.length-1);
    if (index<chapters.length-1) {
      if (action==='next') select(index+1);
      return;
    }
    if (action==='choose') return choose();
    if (action==='next') append(pid,n+1);
    if (action==='finish' && !people[pid].chapters[n+1]) {
      count = limits.find(n=>n>count) || count;
      try { localStorage.setItem(key,String(count)); } catch {}
      home();
    }
  }
  document.addEventListener('click', e=>{
    const el = e.target.closest('#reader [data-do]');
    if (el && root().contains(el)) navigate(el.dataset.do, el);
  });
  document.addEventListener('keydown', e=>{
    if (!root() || root().hidden || sheet || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key==='Escape') return home();
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      navigate(e.key==='ArrowLeft'?'prev':'next');
    }
  });
  window.reader = {start,unlocked};
})();
