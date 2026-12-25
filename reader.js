(() => {
  'use strict';
  if (!window.STORY?.people) return window.deskFailed();
  const root = () => document.getElementById('reader');
  const icon = (name, n = 20) => window.icon(name, n);
  const key = 'yusheng.reader.unlocked';
  const people = Object.fromEntries(window.STORY.people.map(p => [p.id, p]));
  const day='lin_day', doctor='linyisheng';
  people[day]=window.STORY.linDay;
  const cardId=pid=>pid===day ? doctor : pid;
  const accessible=pid=>opened.has(cardId(pid));
  const {doors,clues,margins=[]} = window.STORY;
  const medium = {
    yusheng:'项目文档',xiaqiao:'备忘录',zhouhan:'打印稿',shenrong:'复核底稿',
    zhaoguoqiang:'私人信笺',houjianping:'询问笔录',adong:'出车簿',
    linyisheng:'心内科',laojiang:'陆海旅馆客簿',qianyan:'手记'
  };
  const marks = new Map(), developed = new Set();
  for (const [i,m] of margins.entries()) {
    for (const side of ['source','target']) {
      const a=m[side];
      marks.set(a.id+'-'+a.scene+'-'+a.line,{i,side,stamp:m.key+'-'+side});
    }
  }
  const stamps=new Set([...marks.values()].map(m=>m.stamp));
  const opened = new Set(['yusheng']), seen = new Set(), objects = new Set();
  const props = {
    houjianping: {label:'车库监控',mount:'mountMonitor'},
    shenrong: {label:'通道审批单',mount:'mountContract'}
  };
  const found=pid=>objects.has(pid) && !opened.has(pid);
  const legacy = ['yusheng','xiaqiao','houjianping','shenrong','zhouhan','adong',
    'zhaoguoqiang','linyisheng','laojiang','qianyan'];
  const unlocked = () => legacy.filter(pid=>opened.has(pid));
  const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const cfg = {size:19, face:'serif', paper:true, styled:true, notes:true};
  const settingsKey='yusheng.reader.settings';
  try {
    const old=JSON.parse(localStorage.getItem(settingsKey));
    for (const k of ['paper','styled','notes']) if(typeof old?.[k]==='boolean') cfg[k]=old[k];
    if (old?.face==='sans') cfg.face='sans';
    if (Number.isInteger(old?.size) && old.size>=16 && old.size<=27) cfg.size=old.size;
  } catch {}
  let deskHint='';
  const trail = [];
  let id, index, sheet, observer, pending;
  const timers = new Map();
  function merge(raw) {
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    if (data === 6 || data === 10) legacy.slice(0,data).forEach(pid=>opened.add(pid));
    if (Array.isArray(data?.open)) data.open.forEach(pid=>{ if (legacy.includes(pid)) opened.add(pid); });
    if (Array.isArray(data?.clues)) data.clues.forEach(c=>{ if (clues.includes(c)) seen.add(c); });
    if (Array.isArray(data?.objects)) data.objects.forEach(c=>{ if (Object.hasOwn(props,c)) objects.add(c); });
    if (Array.isArray(data?.ink)) data.ink.forEach(c=>{ if (stamps.has(c)) developed.add(c); });
  }
  function save() {
    if (resetting) return;
    try {
      merge(localStorage.getItem(key));
      const data = JSON.stringify({open:unlocked().sort(),clues:[...seen].sort(),objects:[...objects].filter(found).sort(),ink:[...developed].sort()});
      if (data!==localStorage.getItem(key)) localStorage.setItem(key,data);
      localStorage.removeItem('yusheng.reader.v1');
      localStorage.removeItem('yusheng.reader.v2');
    } catch {} // Storage can be disabled inside an embedded browser.
  }
  let resetting=false;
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
    if ((e.key===key || e.key===null) && e.newValue===null) {
      resetting=true;
      location.reload();
      return;
    }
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
  function themeLabel() {
    return cfg.paper ? '切换到暗黑模式' : '切换到日间模式';
  }
  function saveSettings() {
    try { localStorage.setItem(settingsKey,JSON.stringify(cfg)); } catch {}
  }
  function setPaper(day) {
    cfg.paper=day;
    saveSettings();
    root().dataset.paper=day?'day':'night';
    const toggle=root().querySelector('[data-do=theme]');
    toggle.title=themeLabel();
    toggle.setAttribute('aria-label',toggle.title);
    toggle.innerHTML=icon(day?'moon':'sun');
    if (sheet) {
      sheet.querySelector('[data-do=day]').setAttribute('aria-pressed',String(day));
      sheet.querySelector('[data-do=night]').setAttribute('aria-pressed',String(!day));
    }
  }
  function dismiss() {
    if (sheet) { sheet.close(); sheet.remove(); sheet = null; pending = null; root().querySelector(".rd-scroll")?.rescan?.(); }
  }
  const bookmarkKey='yusheng.reader.bookmark';
  const historyKey='yusheng.reader.progress.';
  // 没有版号的书签来自第一版。每张表只记录相邻两版中移动的段落。
  const migrations=[window.STORY.previous];
  if (window.STORY.previous2) migrations.push(window.STORY.previous2);
  if (window.STORY.previous3) migrations.push(window.STORY.previous3);
  if (window.STORY.previous4) migrations.push(window.STORY.previous4);
  if (window.STORY.previous5) migrations.push(window.STORY.previous5);
  if (window.STORY.previous6) migrations.push(window.STORY.previous6);
  const edition=migrations.length+1;
  const pathKey='yusheng.reader.paths.1';
  function stored(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function initialPath() {
    const saved=stored(pathKey);
    if (saved?.room==='island') return {room:'island'};
    if (saved?.room==='north') return {room:'north',shop:['apart','joined'].includes(saved.shop)?saved.shop:null};
    // Older editions only had the journey north. A last chapter alone doesn't
    // prove the reader reached its ending, so check the actual saved scene.
    const legacy={};
    for (const b of [stored(bookmarkKey),...Object.keys(people).map(p=>stored(historyKey+p)?.spot)]) {
      if (!b || (b.edition??1)>=4) continue;
      const match=/^s(\d+)p(\d+)$/.exec(b.node);
      if(!match) continue;
      const [,s,j]=match.map(Number);
      if (s>=({yusheng:34,xiaqiao:29,houjianping:18,laojiang:20,qianyan:26,linyisheng:22,lin_day:16})[b.id]) legacy.room='north';
      if ((b.id==='xiaqiao' && s>=33) || (b.id===doctor && s>=23) ||
          (b.id==='qianyan' && s===28 && j>=5)) legacy.shop='joined';
    }
    if (seen.has('cup')) legacy.room='north';
    if (legacy.room) try { localStorage.setItem(pathKey,JSON.stringify(legacy)); } catch {}
    return legacy;
  }
  const path=initialPath();
  function useEnding(key) {
    for(const [pid,patch] of Object.entries(window.STORY.paths?.[key]||{})){
      const p=people[pid];
      for(const [i,scene] of Object.entries(patch.changes)) p.scenes[i]={...p.scenes[i],...scene};
      p.scenes.length=patch.end;
      p.pages=patch.pages;
      if (key==='island' && pid==='xiaqiao') {
        const cup=doors[pid].find(d=>d.clue==='cup');
        cup.line=patch.cupLine;
        cup.page=p.pages.findIndex(pg=>pg.parts.some(([s,a,b])=>s===cup.scene&&a<=cup.line&&b>cup.line));
        cup.landing=patch.cupLanding;
      }
    }
  }
  useEnding(path.room);
  useEnding(path.shop);
  const openGate=pg=>pg && !path[pg.choice||pg.requires] ? pg.choice||pg.requires : null;
  const pair=gate=>gate==='room'?['yusheng','xiaqiao']:['xiaqiao',id===doctor?doctor:day];
  function gateway(pid,gate) {
    return people[pid].pages.findIndex(p=>p.choice===gate);
  }
  function choosePanel(page) {
    const gate=openGate(page);
    if (!gate || !page.choice) return '';
    const ids=pair(gate), other=ids.find(pid=>pid!==id);
    return `<section class="rd-crossing" aria-label="此刻跟随谁" tabindex="-1">
      <div class="rd-cross-title">此刻，谁先开口？</div>
      <div class="rd-cross-note">你跟随的人会说出心里话。这一刻只能选一次。</div>
      <div class="rd-cross-choices">${ids.map(pid=>`<button type="button" data-do="commit" data-pid="${pid}">跟随${people[pid].name}${icon('arrow-right',16)}</button>`).join('')}</div>
      <button type="button" class="rd-cross-look" data-do="peek" data-pid="${other}">${icon('arrow-left',15)}先从${people[other].name}这边看</button>
    </section>`;
  }
  function crossing(action,el) {
    const current=people[id].pages[index], gate=openGate(current);
    if (!gate) return;
    const pid=current.requires?pair(gate)[0]:el?.dataset.pid;
    if(!pair(gate).includes(pid)) return;
    const at=gateway(pid,gate);
    if(at<0) return;
    if(current.requires) trail.push({id,index,end:true});
    if(current.choice && action==='commit'){
      const picked=gate==='room' ? (pid==='yusheng'?'north':'island') : (pid==='xiaqiao'?'apart':'joined');
      const latest=stored(pathKey);
      if(latest?.[gate] || latest?.room && latest.room!==path.room) return location.reload();
      path[gate]=picked;
      try { localStorage.setItem(pathKey,JSON.stringify(path)); } catch {}
      useEnding(picked);
    }
    opened.add(cardId(pid));
    save();
    window.beforeReading(pid,()=>render(pid,at+(current.choice && action==='commit'?1:0)));
  }
  window.addEventListener('storage',e=>{
    if(e.key===pathKey && e.newValue) { resetting=true; location.reload(); }
  });
  const progress=new Map();
  let last, saveTimer;
  function resolveSpot(last) {
    if (!accessible(last?.id) || !Number.isInteger(last.index)) return;
    if (!/^s\d+p\d+$/.test(last.node) || !Number.isFinite(last.rel)) return;
    let [,s,j]=last.node.match(/^s(\d+)p(\d+)$/).map(Number);
    const from=last.edition ?? 1;
    if (!Number.isInteger(from) || from<1 || from>edition) return;
    const route=path.room==='island'?'island':path.shop;
    for (let v=from; v<edition; v++) {
      const map=migrations[v-1];
      const lines=map?.[route]?.[last.id]?.[s] ?? map?.[last.id]?.[s];
      const next=lines?.[j] ?? j;
      if (Array.isArray(next)) [s,j]=next;
      else j=next;
    }

    last.node='s'+s+'p'+j;
    last.edition=edition;
    last.index=people[last.id].pages.findIndex(p=>p.parts.some(([i,a,b])=>s===i && j>=a && j<b));
    if (last.index<0) return;
    return {...last,name:people[last.id].name,chapter:chapterLabel(people[last.id].pages[last.index].chapter)};
  }
  function bookmark() {
    try { last=JSON.parse(localStorage.getItem(bookmarkKey)) || last; } catch {}
    return resolveSpot(last);
  }
  function historyFor(pid) {
    let record=progress.get(pid);
    try { record=JSON.parse(localStorage.getItem(historyKey+pid)) || record; } catch {}
    const chapters=Array.isArray(record?.chapters)?[...record.chapters]:[];
    const spot=record?.spot?.id===pid ? resolveSpot(record.spot) : null;
    if (spot) chapters.push(people[pid].pages[spot.index].chapter);
    return {spot,chapters:[...new Set(chapters)].filter(i=>Number.isInteger(i) && people[pid].chapters[i]).sort((a,b)=>a-b)};
  }
  function saveProgress(b) {
    const {chapters}=historyFor(b.id);
    const chapter=people[b.id].pages[b.index].chapter;
    if (!chapters.includes(chapter)) chapters.push(chapter);
    const record={spot:b,chapters};
    progress.set(b.id,record);
    try { localStorage.setItem(historyKey+b.id,JSON.stringify(record)); } catch {}
  }
  const previous=bookmark();
  if (previous) saveProgress(previous);
  function readChapters(pid) {
    if (!accessible(pid)) return [];
    return historyFor(pid).chapters.map(i=>({i,label:chapterLabel(i)+' · '+people[pid].chapters[i].title}));
  }
  function resumeChapter(pid) {
    return accessible(pid) ? historyFor(pid).spot?.chapter : undefined;
  }
  function restartChapter(pid,i) {
    if (!accessible(pid) || !historyFor(pid).chapters.includes(i)) return;
    const n=people[pid].pages.findIndex(p=>p.chapter===i);
    if(n>=0) window.beforeReading(pid,()=>{trail.length=0; render(pid,n)});
  }
  function reset() {
    resetting=true;
    clearTimeout(saveTimer);
    try {
      for(const k of Object.keys(localStorage)) {
        if(k.startsWith('yusheng.reader.') && k!==key) localStorage.removeItem(k);
      }
      localStorage.removeItem(key);
    } catch {
      resetting=false;
      return false;
    }
    location.reload();
    return true;
  }
  function remember() {
    clearTimeout(saveTimer);
    if (resetting) return;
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
    const narrated=window.narrator?.current();
    const row=narrated?.isConnected ? narrated:rows[lo], box=row.getBoundingClientRect();
    last={id,index,edition,node:row.id,rel:Math.min(0,(box.top-top)/box.height),
      first:narrated?row===rows[0]:scroller.scrollTop<=1,
      end:!narrated && scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1};
    saveProgress(last);
    try { localStorage.setItem(bookmarkKey,JSON.stringify(last)); } catch {}
  }
  function resume(pid) {
    const b=pid ? historyFor(pid).spot : bookmark();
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
  function showHint(message) {
    const button=root().querySelector('.rd-head [data-do=home]');
    const hint=root().querySelector('.rd-hint');
    if (!button || !hint) return;
    button.classList.toggle('rd-new',!!deskHint);
    button.title=deskHint?'回到书桌 · '+deskHint:'回到书桌';
    button.setAttribute('aria-label',button.title);
    hint.hidden=!message;
    if (message) hint.innerHTML=icon('arrow-left',15)+message;
  }
  function notice(d) {
    if (d.revisit || opened.has(d.to) || found(d.to) || (d.clue && seen.has(d.clue))) return;
    if (d.clue) seen.add(d.clue);
    else if (props[d.to]) objects.add(d.to);
    else opened.add(d.to);
    save();
    reveal();
    if (d.clue && seen.size!==clues.length) return;
    deskHint=({houjianping:'桌边的屏幕亮了',shenrong:'桌上多了两张纸',
      qianyan:'桌上那张方块六，轻轻响了一声'})[d.to] || '桌上的牌翻过来一张';
    showHint(deskHint);
  }
  function develop(stamp) {
    if (!stamps.has(stamp) || developed.has(stamp)) return;
    developed.add(stamp);
    save();
    const link=root().querySelector('[data-stamp="'+stamp+'"]');
    if (link) link.hidden=false;
  }
  function marginalia(mark) {
    if (!mark || !cfg.notes) return '';
    const {i,side,stamp}=mark, m=margins[i];
    if (side==='source') {
      if (!developed.has(m.key+'-target') || !opened.has(m.target.id)) return '';
      return '<button class="rd-turned" data-do="turned" data-mark="'+i+'" data-stamp="'+stamp+'"'+
        (developed.has(stamp)?'':' hidden')+'>'+people[m.target.id].name+'那一页，有人写了字'+icon('arrow-right',16)+'</button>';
    }
    const who=people[m.source.id];
    if (!developed.has(m.key+'-source') || !opened.has(who.id)) return '';
    const quote=who.scenes[m.source.scene].text.split('\n')[m.source.line];
    return `<details class="rd-traces"><summary title="展开页边笔迹">${escape(m.ink)}${icon('chevron-right',15)}</summary>
      <blockquote><cite>${who.name}</cite>${escape(quote)}</blockquote>
      <div class="rd-reply">${escape(m.reply)}</div></details>`;
  }
  function turned(el) {
    const t=margins[el.dataset.mark]?.target;
    if (!t || !opened.has(t.id)) return;
    window.beforeReading(t.id,()=>{
      const offset=el.getBoundingClientRect().top-root().querySelector('.rd-scroll').getBoundingClientRect().top;
      trail.push({id,index,anchor:'[data-stamp="'+el.dataset.stamp+'"]',offset});
      render(t.id,t.page,{anchor:'#s'+t.scene+'p'+t.line,offset:34,ink:true});
    });
  }
  function watch(scroller) {
    const owner=id;
    const targets = [...scroller.querySelectorAll('[data-witness],[data-expose]')];
    if (!targets.length) return;
    const check = (el,visible) => {
      if (!visible || document.hidden || document.querySelector('dialog[open]') || !scroller.isConnected) {
        clearTimeout(timers.get(el));
        timers.delete(el);
      } else if (!timers.has(el)) {
        timers.set(el,setTimeout(()=>{
          timers.delete(el);
          if (document.hidden || document.querySelector('dialog[open]') || !scroller.isConnected || owner!==id || !scroller.contains(el)) return;
          const r = el.getBoundingClientRect(), frame = scroller.getBoundingClientRect();
          if (r.bottom < frame.top || r.top > frame.bottom) return;
          if (el.dataset.expose) develop(el.dataset.expose);
          else notice(doors[owner][el.dataset.witness]);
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
      .filter(d=>d.scene===scene && d.line===line && (!d.revisit || opened.has(d.to))).sort((a,b)=>a.pos-b.pos);
    function dpos(d) {return d.clue ? text.length : text.indexOf(d.label);}
    let html='', start=0;
    for (const d of items) {
      html+=escape(text.slice(start,d.pos));
      const name = people[d.to].name;
      const title=d.clue?'陆海旅馆':props[d.to] && !opened.has(d.to)?props[d.to].label:'读'+name+'的故事';
      const attr = 'data-do="meet" data-link="'+d.k+'" aria-haspopup="dialog" title="'+title+'"';
      if (d.clue) {
        html+='<span class="rd-mark" data-witness="'+d.k+'"></span><button class="rd-echo" '+attr+
          ' hidden>陆海旅馆'+icon('arrow-right',15)+'</button>';
      } else {
        html+='<button class="rd-name" data-witness="'+d.k+'" '+attr+'>'+d.label+'</button>';
      }
      start=d.pos+d.label.length;
    }
    const mark=marks.get(id+'-'+scene+'-'+line);
    const end=mark && !developed.has(mark.stamp) ? '<span class="rd-mark" data-expose="'+mark.stamp+'"></span>' : '';
    return '<p id="s'+scene+'p'+line+'">'+html+escape(text.slice(start))+end+'</p>'+marginalia(mark);
  }
  function home() {
    remember();
    window.narrator?.stop();
    dismiss();
    stopWatching();
    trail.length=0;
    root().hidden = true;
    deskHint='';
    root().replaceChildren();
    window.showHome();
  }
  function pageHeading(person,page,first,number,date) {
    const title=escape(person.chapters[page.chapter].title);
    const chapter=chapterLabel(page.chapter)+' · '+title;
    const time='<time>'+escape(date)+'</time>', place=escape(page.place);
    const when='<div class="rd-when">'+time+'<i></i>'+place+'</div>';
    const heading=first?`<header class="rd-heading"><div class="rd-chapter">${chapter}</div><h1>${person.name}</h1></header>`:'';
    if (!cfg.styled) return heading+when;
    const folio=String(number).padStart(2,'0');
    const stamp='<div class="rd-imprint">'+medium[id]+'</div>';
    switch (id) {
      case 'linyisheng': {
        const wave='<svg aria-hidden="true" viewBox="0 0 164 36" preserveAspectRatio="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 17v2m5-4v6m5-9v12m5-10v8m5-13v18m5-24v30m5-22v14m5-10v6m5-4v2m5-4v6m5-8v10m5-16v22m5-19v16m5-13v10m5-12v14m5-21v28m5-24v20m5-15v10m5-8v6m5-4v2m5-2v2m5-4v6m5-8v10m5-12v14m5-17v20m5-14v8m5-6v4m5-8v12m5-17v22m5-19v16m5-11v6m5-4v2m5-2v2"/></svg>';
        return `<header class="rd-record rd-callbook">
          <div class="rd-call-strip"><h1>电话手记</h1>${wave}<span aria-label="本章第${number}页">${folio}</span></div>
          <div class="rd-call-entry"><strong>${chapter}</strong>${time}<span>${place}</span></div>
        </header>`;
      }
      case 'lin_day': {
        const personal=['家','母亲家','车里','梧桐路楼下','便利店门口'].includes(page.place);
        const pulse=`<svg aria-hidden="true" viewBox="0 0 144 44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M0 25H18q4 0 6-4t6 0q2 4 5 4h10l4 5 5-26 6 36 5-15h12c9 0 10-10 19-10s10 10 19 10h29"/></svg>`;
        return `<header class="rd-record ${personal?'rd-personal':'rd-clinic'}">
          <div class="rd-record-band"><span>${personal?'随记':'心内科'}</span>${personal?'':pulse}<span>${chapter}</span></div>
          <div class="rd-record-fields">${time}<span>${place}</span></div>
          <h1>${person.name}</h1></header>`;
      }
      case 'yusheng':
        return `<header class="rd-document"><div><b>${String(page.chapter+1).padStart(2,'0')}</b>${title}<span>${medium[id]} / ${folio}</span></div>
          ${first?'<h1>'+person.name+'</h1>':''}${when}</header>`;
      case 'xiaqiao':
        return `<header class="rd-note">${time}<h1>${first?title:place}</h1>
          ${first?'<div>'+icon('map-pin',15)+place+'</div>':''}</header>`;
      case 'zhouhan':
        return `<div class="rd-print"><span>${medium[id]}</span><span>${chapter}</span><span>〔 ${folio} 〕</span></div>
          ${first?'<header class="rd-heading"><h1>'+person.name+'</h1></header>':''}${when}`;
      case 'houjianping':
        return `<header class="rd-transcript"><div><strong>${medium[id]}</strong><span>${chapter}</span></div>
          <dl><dt>时间</dt><dd>${time}</dd><dt>地点</dt><dd>${place}</dd></dl></header>`;
      case 'adong':
        return `<header class="rd-trip"><div>${medium[id]}<b>${chapter}</b></div>
          <div>${time}<i></i><strong>${place}</strong></div></header>`;
      default:
        return heading+stamp+when;
    }
  }
  function render(page, n, spot) {
    window.narrator?.stop();
    dismiss();
    stopWatching();
    id=page;
    index=n;
    document.getElementById('home').hidden = true;
    root().hidden = false;
    root().dataset.paper = cfg.paper ? 'day' : 'night';
    root().style.setProperty('--rd-size', cfg.size + 'px');
    root().dataset.face = cfg.face;
    root().dataset.edition=id===doctor?'after':id===day?'before':'';
    if (cfg.styled) root().dataset.person=cardId(id);
    else delete root().dataset.person;
    const person=people[id], pageData=person.pages[n], next=person.pages[n+1];
    const chapter=person.chapters[pageData.chapter], first=person.pages[n-1]?.chapter!==pageData.chapter;
    const atEnd=!next, prev=trail.at(-1);
    const gate=openGate(pageData);
    const nextText=gate ? (pageData.choice?'此刻跟随谁':gate==='room'?'去三号房':'去便利店')
      : atEnd ? prev?'回到'+people[prev.id].name:'合上书' : next.chapter===pageData.chapter?'下一页':'下一章';
    const support=document.querySelector('.desk-bar .author-tip:not([hidden])');
    const chapterPages=person.pages.filter(p=>p.chapter===pageData.chapter);
    const pageNumber=chapterPages.indexOf(pageData)+1;
    const date=person.scenes[pageData.parts[0][0]].date;
    const prose=pageData.parts.map(([i,lo,hi])=>person.scenes[i].text.split('\n').slice(lo,hi)
      .map((line,j)=>paragraph(line,i,j+lo)).join('')).join('');
    root().innerHTML=`<div class="rd-shell">
      <div class="rd-head" role="group" aria-label="阅读工具">
        ${prev ? tool('arrow-left','回到'+people[prev.id].name,'return','回到'+people[prev.id].name) :
          tool('arrow-left','回到书桌','home','<span>书桌</span>')}
        <div class="rd-current" title="${person.name} · ${chapterLabel(pageData.chapter)} · ${escape(chapter.title)}">
          <span>${person.name}<span class="rd-current-part"> · ${chapterLabel(pageData.chapter)}</span></span>
          <span class="rd-current-title">${escape(chapter.title)}</span>
        </div>
        <div class="rd-tools">${prev ? tool('x','合上书','home') : ''}${volume()}${tool(cfg.paper?'moon':'sun',themeLabel(),'theme')}${tool('type','阅读设置','settings')}</div>
      </div>
      <div class="rd-scroll" tabindex="-1"><article class="rd-page">
        ${pageHeading(person,pageData,first,pageNumber,date)}
        <div class="rd-prose">${prose}</div>
        ${choosePanel(pageData)}
        <button data-do="home" type="button" class="rd-hint" hidden></button>
        ${atEnd ? '<div class="rd-final">终</div>' : ''}
      </article></div>
      <div class="rd-tts-error" role="status"></div>
      <div class="rd-nav">
        ${n ? tool('chevron-left','上一页','prev','上一页') : ''}
        <div class="rd-listen">
          ${tool('headphones','听书','listen','<span>听书</span>')}
          <div class="rd-playbar" hidden>
            <button data-do="speed" type="button" title="切换语速" aria-label="切换语速">1×</button>
            ${tool('square','停止朗读','stop')}
          </div>
        </div>
        <span class="rd-voice" aria-label="本章第 ${pageNumber} 页，共 ${chapterPages.length} 页">${pageNumber} / ${chapterPages.length}</span>
        <button class="rd-action" data-do="${atEnd ? prev?'return':'finish' : 'next'}">${nextText}${icon('arrow-right',17)}</button>
      </div>
    </div>`;
    root().scrollTop=0;
    window.scrollTo(0,0);
    const scroller=root().querySelector('.rd-scroll');
    if (support) {
      const tip=support.cloneNode(true);
      tip.classList.add('rd-tool');
      root().querySelector('.rd-tools').append(tip);
      if (atEnd) scroller.querySelector('.rd-final').append(support.cloneNode(true));
    }
    showHint();
    reveal();
    scroller.focus({preventScroll:true});
    const el=spot && root().querySelector(spot.anchor);
    if (spot?.ink && el?.nextElementSibling?.matches('.rd-traces')) el.nextElementSibling.open=true;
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
    window.ambience?.scene(pageData.place,pageData.slot);
    watch(scroller);
  }
  function start(pid) {
    if (!accessible(pid)) return;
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
    if (found(d.to)) return examine(d.to,()=>choices(d,el));
    const destination=d.to===doctor && window.deskRoute?.(doctor)===day
      ? {...d,to:day,landing:d.dayLanding} : d;
    window.beforeReading(destination.to,()=>choices(destination,el));
  }
  function examine(pid,continueReading) {
    if(!found(pid)) return;
    const dialog=document.getElementById('evidence');
    if(dialog.open) return;
    const stage=dialog.querySelector('.evidence-stage');
    const leave=dialog.querySelector('.evidence-close'), enter=dialog.querySelector('.evidence-enter');
    const {label,mount}=props[pid];
    let cleanup,after;
    dialog.setAttribute('aria-label',label);
    dialog.dataset.item=pid;
    leave.innerHTML=icon('x');
    leave.onclick=()=>dialog.close();
    enter.hidden=true;
    enter.onclick=()=>{
      if(!opened.has(pid)) return;
      after=continueReading || (()=>start(pid));
      dialog.close();
    };
    dialog.onclose=()=>{
      cleanup?.();
      stage.replaceChildren();
      if(root().hidden && opened.has(pid)) window.showHome();
      root().querySelector('.rd-scroll')?.rescan?.();
      after?.();
    };
    dialog.showModal();
    dialog.scrollTop=0;
    cleanup=window[mount](stage,()=>{
      if (!dialog.open || !enter.hidden) return;
      opened.add(pid);
      save();
      enter.innerHTML='跟'+people[pid].name+'走'+icon('arrow-right',17);
      enter.hidden=false;
      root().querySelectorAll('[data-link]').forEach(el=>{
        if (doors[id][el.dataset.link].to===pid) el.title='读'+people[pid].name+'的故事';
      });
    });
    if (root().hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const item=document.querySelector('[data-prop="'+pid+'"]');
      if (!item || item.hidden) return;
      const a=item.getBoundingClientRect(), b=dialog.getBoundingClientRect();
      const dx=a.left+a.width/2-b.left-b.width/2, dy=a.top+a.height/2-b.top-b.height/2;
      const paper=pid==='shenrong';
      dialog.animate([
        {transform:`translate(${dx}px,${dy}px) rotate(${paper?-9:5}deg) scale(${a.width/b.width})`,opacity:.3},
        {transform:'none',opacity:1}
      ],{duration:paper?320:255,easing:'cubic-bezier(.22,.64,.24,1)'});
    }
  }
  function choices(d,el){
    const {name}=people[d.to];
    // Only offer the night on the stairs once the reader has heard the message
    // and met Zhou Han. Use the same pair of passages as the marginal notes.
    const recording=d.meet==='a6' && id==='yusheng' && d.to==='zhouhan' &&
      margins.find(m=>m.key==='zhouhan-S0-yusheng-S0' && developed.has(m.key+'-target'));
    pending={d,el,recording};
    const ink=d.to==='linyisheng';
    openSheet(name,`${ink ? '<p class="rd-call">「再讲一遍，哪个笙？」</p>' : ''}<div class="rd-choices">
      <button data-do="here">读${name}此刻的故事${icon('arrow-right',17)}</button>
      <button data-do="begin">从第一章读起${icon('arrow-right',17)}</button>
      ${recording ? `<button data-do="recording" class="rd-recording"><span><small>十月十五日 · 凌晨</small>回到小郭发语音的那十一秒</span>${icon('arrow-right',17)}</button>` : ''}</div>`);
    if (ink) sheet.classList.add('rd-lit');
  }
  function follow(action) {
    const {d,el,recording}=pending;
    if (!accessible(d.to) || (action==='recording' && !recording)) return;
    const offset=el.getBoundingClientRect().top-root().querySelector('.rd-scroll').getBoundingClientRect().top;
    trail.push({id,index,anchor:'[data-link="'+el.dataset.link+'"]',offset});
    render(d.to,action==='recording'?recording.source.page:action==='here'?d.landing:0);
  }
  function visit(el) {
    if (seen.size!==clues.length || opened.has('qianyan')) return;
    const inn=document.getElementById('inn'), card=inn.querySelector('#six');
    const message=inn.querySelector('p'), enter=inn.querySelector('#enter');
    const night=()=>new Date().getHours()>=20 || new Date().getHours()<6;
    const hint=()=>night()?'灯还亮着，柜台后面没人。':'店主出去了。门上挂着一把锁。';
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
        card.animate([{translate:'0 0',rotate:'0deg'},{translate:'0 3px',rotate:'-.8deg',offset:.18},
          {translate:'0 -1px',rotate:'.45deg',offset:.62},{translate:'0 0',rotate:'0deg'}],{duration:235});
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
    sheet.autofocus=true;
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
      <div><span>模式</span>${press('day','日间',cfg.paper)}${press('night','暗黑',!cfg.paper)}</div>
      <div><span>版式</span>${press('styled','随人物',cfg.styled)}${press('uniform','统一',!cfg.styled)}</div>
      <div><span>页边笔迹</span>${press('notes','显示',cfg.notes)}${press('clean','收起',!cfg.notes)}</div>`;
    sheet.querySelector('[data-do=smaller]').disabled = cfg.size<=16;
    sheet.querySelector('[data-do=bigger]').disabled = cfg.size>=27;
  }
  function apply(action) {
    remember();
    const pos=last;
    const top=sheet.scrollTop;
    const hint=root().querySelector('.rd-hint').hidden?'':deskHint;
    if (action==='smaller' || action==='bigger') cfg.size = Math.min(27, Math.max(16,cfg.size+(action==='bigger'?1:-1)));
    if (['serif','sans'].includes(action)) cfg.face = action;
    if (['styled','uniform'].includes(action)) cfg.styled=action==='styled';
    if (['notes','clean'].includes(action)) cfg.notes=action==='notes';
    saveSettings();
    render(id,index,pos && !pos.first ? {anchor:'#'+pos.node,rel:pos.rel,end:pos.end} : null);
    showHint(hint);
    settings();
    sheet.scrollTop=top;
    sheet.querySelector('[data-do="'+action+'"]').focus({preventScroll:true});
  }
  function listen(first=false) {
    if(!window.narrator){
      root().querySelector('.rd-tts-error').textContent='朗读组件未载入，请刷新后再试。';
      return;
    }
    const owner=id, n=index;
    window.narrator.start(()=>{
      if (owner!==id || n!==index || root().hidden || !people[id].pages[n+1])return;
      if(openGate(people[id].pages[n])) return;
      render(id,n+1);
      listen(true);
    },row=>{
      if(owner!==id || n!==index)return;
      for(const el of row.querySelectorAll('[data-witness]'))notice(doors[id][el.dataset.witness]);
      for(const el of row.querySelectorAll('[data-expose]'))develop(el.dataset.expose);
    },first,id);
  }
  function navigate(action, el) {
    if (action==='listen') return listen();
    if (action==='speed') return window.narrator?.speed();
    if (action==='stop') return window.narrator?.stop();
    if (['settings','meet','turned'].includes(action))window.narrator?.pause();
    if (action==='close') return dismiss();
    if (action==='again' || action==='home') return home();
    if (action==='settings') return settings();
    if (action==='theme') return setPaper(!cfg.paper);
    if (action==='day' || action==='night') return setPaper(action==='day');
    if (action==='sound') {
      window.ambience?.toggle().then(()=>{el.outerHTML=volume()});
      return;
    }
    if (action==='meet') return offer(el);
    if (action==='turned') return turned(el);
    if (sheet && pending && ['begin','here','recording'].includes(action)) return follow(action);
    if (sheet) return apply(action);
    if (action==='return' && trail.length) {
      const back=trail.pop();
      render(back.id,back.index,back);
    }
    if (action==='prev' && index) render(id,index-1);
    if (action==='peek' || action==='commit') return crossing(action,el);
    if (action==='next' && people[id].pages[index+1]) {
      const current=people[id].pages[index];
      if(!openGate(current)) return render(id,index+1);
      window.narrator?.stop();
      if(current.requires) return crossing('peek');
      const panel=root().querySelector('.rd-crossing');
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'center'});
    }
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
  window.reader = {start,unlocked,bookmark,resume,resumeChapter,readChapters,restartChapter,reset,visit,found,examine,missing:()=>clues.find(c=>!seen.has(c))};
})();
