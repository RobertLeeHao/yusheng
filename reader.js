(() => {
  'use strict';
  if (!window.STORY?.people) return window.deskFailed();
  const root = () => document.getElementById('reader');
  const icon = (name, n = 20) => window.icon(name, n);
  const key = 'yusheng.reader.unlocked';
  const people = Object.fromEntries(window.STORY.people.map(p => [p.id, p]));
  const {doors,clues} = window.STORY;
  const opened = new Set(['yusheng']), seen = new Set();
  const legacy = ['yusheng','xiaqiao','houjianping','shenrong','zhouhan','adong',
    'zhaoguoqiang','linyisheng','laojiang','qianyan'];
  const unlocked = () => legacy.filter(pid=>opened.has(pid));
  const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const cfg = {size:19, face:'serif', paper:true};
  const trail = [];
  let id, index, sheet, observer, pending;
  const timers = new Map();
  function merge(raw) {
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    if (data === 6 || data === 10) legacy.slice(0,data).forEach(pid=>opened.add(pid));
    if (Array.isArray(data?.open)) data.open.forEach(pid=>{ if (Object.hasOwn(people,pid)) opened.add(pid); });
    if (Array.isArray(data?.clues)) data.clues.forEach(c=>{ if (clues.includes(c)) seen.add(c); });
  }
  function save() {
    try {
      merge(localStorage.getItem(key));
      const data = JSON.stringify({open:unlocked().sort(),clues:[...seen].sort()});
      if (data!==localStorage.getItem(key)) localStorage.setItem(key,data);
      localStorage.removeItem('yusheng.reader.v1');
      localStorage.removeItem('yusheng.reader.v2');
    } catch {} // Storage can be disabled inside an embedded browser.
  }
  try {
    for (const old of ['yusheng.reader.v2','yusheng.reader.v1']) {
      let runs;
      try { runs = JSON.parse(localStorage.getItem(old))?.runs; } catch { continue; }
      const n = Array.isArray(runs) && runs.filter(r=>r?.done===true).length;
      if (n) merge(n===1?'6':'10');
    }
    save();
  } catch {}
  window.addEventListener('storage', e=>{
    if (e.key===bookmarkKey && root().hidden) { window.showHome(); return; }
    if (e.key!==key || !e.newValue) return;
    merge(e.newValue);
    save();
    if (root().hidden) window.showHome();
    else reveal();
  });
  const chapterLabel = n => '第' + '一二三四五六七'[n] + '章';
  function tool(name, label, action, text='') {
    return `<button type="button" class="rd-tool" data-do="${action}" aria-label="${label}" title="${label}">${icon(name)}${text}</button>`;
  }
  function volume() {
    if (!window.ambience) return '';
    return window.ambience?.on ? tool('volume-2','关闭环境声','sound') : tool('volume-x','开启环境声','sound');
  }
  function dismiss() {
    if (sheet) { sheet.close(); sheet.remove(); sheet = null; pending = null; root().querySelector(".rd-scroll")?.rescan?.(); }
  }
  const bookmarkKey='yusheng.reader.bookmark';
  let last, saveTimer;
  function bookmark() {
    try { last=JSON.parse(localStorage.getItem(bookmarkKey)) || last; } catch {}
    if (!opened.has(last?.id) || !Number.isInteger(last.index)) return;
    if (!/^s\d+p\d+$/.test(last.node) || !Number.isFinite(last.rel)) return;
    const [,s,j]=last.node.match(/^s(\d+)p(\d+)$/).map(Number);
    last.index=people[last.id].pages.findIndex(p=>p.parts.some(([i,a,b])=>s===i && j>=a && j<b));
    if (last.index<0) return;
    return {...last,name:people[last.id].name,chapter:chapterLabel(people[last.id].pages[last.index].chapter)};
  }
  function remember() {
    clearTimeout(saveTimer);
    const scroller=root()?.querySelector('.rd-scroll');
    if (!scroller || !scroller.clientHeight) return;
    const rows=scroller.querySelectorAll('p[id]');
    const top=scroller.getBoundingClientRect().top;
    let lo=0,hi=rows.length-1;
    while(lo<hi) {
      const m=(lo+hi)>>1;
      if (rows[m].getBoundingClientRect().bottom<=top+1) lo=m+1;
      else hi=m;
    }
    const row=rows[lo], box=row.getBoundingClientRect();
    last={id,index,node:row.id,rel:Math.min(0,(box.top-top)/box.height),
      first:scroller.scrollTop<=1, end:scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1};
    try { localStorage.setItem(bookmarkKey,JSON.stringify(last)); } catch {}
  }
  function resume() {
    const b=bookmark();
    if (!b) return;
    window.beforeReading(b.id,()=>{
      trail.length=0;
      render(b.id,b.index,b.first ? null : {anchor:'#'+b.node,rel:b.rel,end:b.end});
    });
  }
  window.addEventListener('pagehide',remember);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) remember(); });
  function stopWatching() {
    clearTimeout(saveTimer);
    observer?.disconnect();
    timers.forEach(timer=>clearTimeout(timer));
    timers.clear();
  }
  function reveal() {
    if (!opened.has('qianyan') && seen.size!==clues.length) return;
    root().querySelectorAll('.rd-echo').forEach(el=>{
      el.hidden=false;
      if (opened.has('qianyan')) el.innerHTML='浅眼睛'+icon('arrow-right',15);
    });
  }
  function notice(d) {
    if (opened.has(d.to) || (d.clue && seen.has(d.clue))) return;
    if (d.clue) seen.add(d.clue);
    if (!d.clue) opened.add(d.to);
    save();
    reveal();
  }
  function watch(scroller) {
    const owner=id;
    const targets = [...scroller.querySelectorAll('[data-witness]')];
    if (!targets.length) return;
    const check = (el,visible) => {
      if (!visible || document.hidden || sheet || !scroller.isConnected) {
        clearTimeout(timers.get(el));
        timers.delete(el);
      } else if (!timers.has(el)) {
        timers.set(el,setTimeout(()=>{
          timers.delete(el);
          if (document.hidden || sheet || !scroller.isConnected || owner!==id || !scroller.contains(el)) return;
          const r = el.getBoundingClientRect(), frame = scroller.getBoundingClientRect();
          if (r.bottom < frame.top || r.top > frame.bottom) return;
          notice(doors[owner][el.dataset.witness]);
          observer?.unobserve(el);
        },550));
      }
    };
    const refresh = () => {
      const box = scroller.getBoundingClientRect();
      for (const el of targets) {
        const b = el.getBoundingClientRect();
        check(el,b.top>=box.top && b.bottom<=box.bottom);
      }
    };
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries=>{
        entries.forEach(e=>check(e.target,e.isIntersecting && e.intersectionRatio>=.65));
      },{root:scroller,threshold:.65});
      targets.forEach(el=>observer.observe(el));
    } else {
      scroller.onscroll=refresh;
      refresh();
    }
    scroller.rescan=refresh;
  }
  document.addEventListener('visibilitychange',()=>root()?.querySelector('.rd-scroll')?.rescan?.());
  function paragraph(text,scene,line) {
    const items = doors[id].map((d,k)=>({...d,k,pos:dpos(d)}))
      .filter(d=>d.scene===scene && d.line===line).sort((a,b)=>a.pos-b.pos);
    function dpos(d) {return d.clue ? text.length : text.indexOf(d.label);}
    let html='', start=0;
    for (const d of items) {
      html+=escape(text.slice(start,d.pos));
      const name = people[d.to].name;
      const attr = 'data-do="meet" data-link="'+d.k+'" aria-haspopup="dialog" title="'+(d.clue?'陆海旅馆':'读'+name+'的故事')+'"';
      if (d.clue) {
        html+='<span class="rd-mark" data-witness="'+d.k+'"></span><button class="rd-echo" '+attr+
          ' hidden>陆海旅馆'+icon('arrow-right',15)+'</button>';
      } else {
        html+='<button class="rd-name" data-witness="'+d.k+'" '+attr+'>'+d.label+'</button>';
      }
      start=d.pos+d.label.length;
    }
    return '<p id="s'+scene+'p'+line+'">'+html+escape(text.slice(start))+'</p>';
  }
  function home() {
    remember();
    dismiss();
    stopWatching();
    trail.length=0;
    root().hidden = true;
    root().replaceChildren();
    window.showHome();
  }
  function render(page, n, spot) {
    dismiss();
    stopWatching();
    id=page;
    index=n;
    document.getElementById('home').hidden = true;
    root().hidden = false;
    root().dataset.paper = cfg.paper ? 'day' : 'night';
    root().style.setProperty('--rd-size', cfg.size + 'px');
    root().dataset.face = cfg.face;
    const person=people[id], pageData=person.pages[n], next=person.pages[n+1];
    const chapter=person.chapters[pageData.chapter], first=person.pages[n-1]?.chapter!==pageData.chapter;
    const atEnd=!next, prev=trail.at(-1);
    const date=person.scenes[pageData.parts[0][0]].date;
    const prose=pageData.parts.map(([i,lo,hi])=>person.scenes[i].text.split('\n').slice(lo,hi)
      .map((line,j)=>paragraph(line,i,j+lo)).join('')).join('');
    root().innerHTML=`<div class="rd-shell">
      <div class="rd-head">
        ${prev ? tool('arrow-left','回到'+people[prev.id].name,'return','回到'+people[prev.id].name) :
          tool('arrow-left','返回首页','home','<span>再见，余笙</span>')}
        <div class="rd-tools">${prev ? tool('x','合上书','home') : ''}${volume()}${tool('type','阅读设置','settings')}</div>
      </div>
      <div class="rd-scroll" tabindex="-1"><article class="rd-page">
        ${first?`<header class="rd-heading">
          <div class="rd-chapter">${chapterLabel(pageData.chapter)} · ${chapter.title}</div>
          <h1>${person.name}</h1>
        </header>`:''}
        <div class="rd-prose"><div class="rd-when"><time>${escape(date)}</time><i></i>${escape(pageData.place)}</div>${prose}</div>
        ${atEnd ? '<div class="rd-final">终</div>' : ''}
      </article></div>
      <div class="rd-nav">
        ${n ? tool('chevron-left','上一页','prev','上一页') : ''}
        <span class="rd-voice">${person.name}</span>
        <button class="rd-action" data-do="${atEnd ? prev?'return':'finish' : 'next'}">${atEnd ? prev?'回到'+people[prev.id].name:'合上书' : next.chapter===pageData.chapter?'下一页':'下一章'}${icon('arrow-right',17)}</button>
      </div>
    </div>`;
    root().scrollTop=0;
    window.scrollTo(0,0);
    const scroller=root().querySelector('.rd-scroll');
    reveal();
    scroller.focus({preventScroll:true});
    const el=spot && root().querySelector(spot.anchor);
    if (spot?.end) scroller.scrollTop=scroller.scrollHeight;
    else if (el) {
      const b=el.getBoundingClientRect();
      scroller.scrollTop=b.top-scroller.getBoundingClientRect().top-(spot.rel!=null ? spot.rel*b.height : spot.offset??28);
    }
    remember();
    scroller.addEventListener('scroll',()=>{
      clearTimeout(saveTimer);
      saveTimer=setTimeout(remember,130);
    },{passive:true});
    window.ambience?.scene(pageData.place);
    watch(scroller);
  }
  function start(pid) {
    if (!opened.has(pid)) return;
    window.beforeReading(pid,()=>{
      trail.length=0;
      render(pid,0);
    });
  }
  function offer(el) {
    const d=doors[id][el.dataset.link];
    if (!d) return;
    if (d.clue && !opened.has(d.to)) return visit(el);
    notice(d);
    window.beforeReading(d.to,()=>choices(d,el));
  }
  function shadow(off,go) {
    openSheet('','<div class="rd-desk"><button type="button" class="rd-lamp" title="关灯" aria-label="关灯"><img src="景/banker.webp" alt=""></button><div class="rd-blank" role="img" aria-label="空白牌"></div></div>');
    sheet.setAttribute('aria-label','空白牌');
    sheet.querySelector('.rd-lamp').onclick=()=>{off();dismiss();go();sheet.classList.add('rd-lit')};
  }
  function choices(d,el){
    const {name}=people[d.to];
    pending={d,el};
    openSheet(name,`<div class="rd-choices">
      <button data-do="here">读${name}此刻的故事${icon('arrow-right',17)}</button>
      <button data-do="begin">从第一章读起${icon('arrow-right',17)}</button></div>`);
  }
  function follow(here) {
    const {d,el}=pending;
    if (!opened.has(d.to)) return;
    const offset=el.getBoundingClientRect().top-root().querySelector('.rd-scroll').getBoundingClientRect().top;
    trail.push({id,index,anchor:'[data-link="'+el.dataset.link+'"]',offset});
    render(d.to,here?d.landing:0);
  }
  function visit(el) {
    if (seen.size!==clues.length || opened.has('qianyan')) return;
    const inn=document.getElementById('inn'), card=inn.querySelector('#six');
    const message=inn.querySelector('p'), enter=inn.querySelector('#enter');
    const night=()=>new Date().getHours()>=20 || new Date().getHours()<6;
    const hint=()=>night()?'灯还亮着，柜台后面没人。':'店主出去了。晚上八点才回来。';
    let taps=0;
    let then;
    message.textContent=hint();
    enter.hidden=true;
    card.disabled=false;
    inn.querySelector('#leave').onclick=()=>inn.close();
    inn.onclose=()=>{
      if (!el && opened.has('qianyan') && root().hidden) window.showHome();
      root().querySelector('.rd-scroll')?.rescan?.();
    };
    enter.onclick=()=>{
      inn.close();
      if (el) offer(el);
      else start('qianyan');
    };
    card.onclick=()=>{
      window.ambience?.knock();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        card.animate([{translate:'0 2px'},{translate:'0 0'}],{duration:220});
      const now=performance.now();
      if (!night()) { taps=0; message.textContent=hint(); return; }
      if (now-then>9000) taps=0;
      if (taps===2 && now-then<360) { message.textContent='静了一会儿。'; return; }
      then=now;
      if (++taps<3) { message.textContent=taps===1?'笃。':'笃，笃。'; return; }
      opened.add('qianyan');
      save();
      reveal();
      card.disabled=true;
      message.textContent='门里也响了一声。有人摘下了手表。';
      enter.hidden=false;
      enter.focus({preventScroll:true});
    };
    inn.showModal();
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
    if (action==='meet') return offer(el);
    if (sheet && pending && ['begin','here'].includes(action)) return follow(action==='here');
    if (sheet) return apply(action);
    if (action==='return' && trail.length) {
      const back=trail.pop();
      render(back.id,back.index,back);
    }
    if (action==='prev' && index) render(id,index-1);
    if (action==='next' && people[id].pages[index+1]) render(id,index+1);
    if (action==='finish') home();
  }
  document.addEventListener('click', e=>{
    const el = e.target.closest('#reader [data-do]');
    if (el && root().contains(el)) navigate(el.dataset.do, el);
  });
  document.addEventListener('keydown', e=>{
    if (!root() || root().hidden || sheet || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key==='Escape') return navigate(trail.length?'return':'home');
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      navigate(e.key==='ArrowLeft'?'prev':'next');
    }
  });
  window.reader = {start,unlocked,bookmark,resume,visit,shadow,missing:()=>clues.find(c=>!seen.has(c))};
})();
