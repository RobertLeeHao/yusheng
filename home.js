(() => {
  'use strict';
  if (!window.reader?.unlocked || !window.icon) return window.deskFailed();
  const $ = id => document.getElementById(id);
  const people = Object.fromEntries(window.STORY.people.map(p => [p.id,p.name]));
  const intros = {
    yusheng:['产品经理','在澜庭，半夜出了事，大家都知道找余笙。七月她去看失眠，填到紧急联系人那一栏，想了半天，空着交了。'],
    xiaqiao:['总监助理','来澜庭那天，夏乔自己挑了个座位，正对着余笙。隔着两台显示器，一抬头就能看见她。'],
    houjianping:['刑警','女儿跟他吃饭有条规矩，谁先盘问谁买单。他总输。上次他就问了一句，怎么过来的？'],
    shenrong:['副总','三千人的工资月底能不能发出来，得问沈荣。养老院打来电话，她得先问一句，我妈在旁边吗？'],
    zhouhan:['产品总监','评审会上，他爱让人把钱从哪儿来、到哪儿去，倒着讲一遍。讲不清楚的，散了会留下。'],
    adong:['司机','给董事长开了十二年车。油费、路桥费、停车费，票据分三个夹子收好。替老板家里办的事，他自己留着。'],
    zhaoguoqiang:['董事长','年轻时他给债主续水，续出了一个星期的宽限。现在他两只手端着杯子，等着看谁先来扶。'],
    linyisheng:['心内科主任','家里的烧水壶刚跳，电话那头说，轮到您了。她伸手把厨房的灯关了。\n「再讲一遍，哪个笙？」'],
    laojiang:['旅馆老板','晚船靠岸，他总给没赶上饭点的人留两碗饭。旅馆住满了，他情愿让人在大厅睡沙发，也不开三号房。'],
    qianyan:['陌生人','很少有人见他着急。有人等了好几年，来问这回总该轮到我了吧。他看看表，叫人坐，倒一杯白水。']
  };
  const fan = $('fan'), preview = $('preview');
  const lamp=$('lamp-switch'), shade=document.querySelector('.sky .lamp');
  function alignLamp(){
    if ($('home').classList.contains('deck-ready')) return;
    const box=shade.getBoundingClientRect(), home=$('home').getBoundingClientRect();
    const left=Math.max(0,box.left-home.left+.22*box.width);
    Object.assign(lamp.style,{left:left+'px',top:(box.top-home.top+.15*box.height)+'px',
      width:Math.max(44,box.left-home.left+.79*box.width-left)+'px',height:Math.max(44,.32*box.height)+'px'});
  }
  new ResizeObserver(alignLamp).observe($('home'));
  window.alignDeskLamp=alignLamp;
  shade.addEventListener('load',alignLamp);
  const lit=()=>lamp.getAttribute('aria-pressed')==='true';
  function toggleLamp(){
    const on=!lit();
    lamp.setAttribute('aria-pressed',String(on));
    lamp.title=on?'关灯':'开灯';
    if (!preview.hidden && preview.dataset.person==='linyisheng') preview.classList.add('developing');
    $('home').classList.toggle('dark',!on);
    clearNotice();
    window.ambience?.switchLamp();
    window.tabletop?.relight();
    updateInk();
  }
  lamp.onclick=toggleLamp;
  window.beforeReading=(pid,go)=>{
    if(pid!=='linyisheng' || !lit()) return go();
    if ($('home').hidden) return window.reader.shadow(toggleLamp,go);
    const card=fan.querySelector('[data-id=linyisheng]');
    if (card) window.showCard(card,preview,go);
  };
  function updateInk(){
    const card=fan.querySelector('[data-id=linyisheng]');
    if (card) card.setAttribute('aria-label',lit()?'空白牌':'林医生');
    if(preview.hidden) return;
    const blank=preview.dataset.person==='linyisheng' && lit();
    const hint=preview.querySelector('.ink-hint');
    hint.hidden=!blank;
    hint.textContent=blank?window.reader.inkHint:'';
    preview.querySelector('.card-actions').hidden=blank;
    preview.querySelector('.pick').disabled=blank;
    preview.querySelector('.bio').setAttribute('aria-hidden',String(blank));
  }
  const cast = document.querySelector('.cast');
  const date=document.querySelector('.opening .date'), intro=document.querySelector('.opening p');
  const opening=[date.innerHTML,intro.innerHTML];
  $('begin').insertAdjacentHTML('beforeend',icon('arrow-right',20));
  $('begin').onclick=()=>window.reader.start('yusheng');
  $('resume').onclick=()=>window.reader.resume();
  const chapters=$('chapters');
  $('chapters-close').innerHTML=icon('x');
  $('chapters-close').onclick=()=>chapters.close();
  chapters.onclick=e=>{if(e.target===chapters)chapters.close()};
  function listChapters(id){
    if(id==='linyisheng' && lit()) return;
    $('chapters-title').textContent=people[id]+' · 已读章节';
    const list=$('chapter-list');
    list.replaceChildren();
    for(const {i,label} of window.reader.readChapters(id)){
      const item=document.createElement('button');
      item.textContent=label;
      item.insertAdjacentHTML('beforeend',icon('chevron-right',17));
      item.onclick=()=>{chapters.close();window.reader.restartChapter(id,i)};
      list.append(item);
    }
    chapters.showModal();
  }
  const hints = {
    xiaqiao:'大堂里，谁在打电话？', zhouhan:'三十二楼，有人在等余笙签字。',
    houjianping:'那件旧夹克，后来在分局见过。', adong:'司机在交接单上签了字。',
    shenrong:'发布会散了，周寒看见有人递上几页纸。', zhaoguoqiang:'江岸十八号，有人亲自来倒酒。',
    linyisheng:'余笙去了一趟心内科。', laojiang:'阿东记得旅馆的电话。'
  };
  const echoes = {card:'余笙在医院走廊接过一张卡。',call:'林医生还记得那通电话。',
    key:'谁从旅馆老板手里接过钥匙？',cup:'夏乔在码头跟谁打了个照面？'};
  const notice=$('card-notice');
  let hintTimer;
  function clearNotice(){
    clearTimeout(hintTimer);
    notice.replaceChildren();
  }
  function lockedCard(hint){
    notice.innerHTML=icon('lock-keyhole',15)+'<span>暂未解锁</span>';
    if(hint){
      const line=document.createElement('small');
      line.textContent=hint;
      notice.append(line);
    }
    if(!still.matches)notice.animate([{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:155});
    hintTimer=setTimeout(clearNotice,hint?3400:1900);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const art = id => `<img src="景/${id}.svg" alt="" draggable="false">`;
  const face = id => `${art(id)}<b>${people[id]}</b>`;
  window.playingCard = (id,action) => `<button type="button" class="playing" data-id="${id}"
    data-do="${action}" aria-pressed="false">${face(id)}</button>`;

  // Keep translation outside the flip so the card turns around its own centre.
  function lift(card, target, start) {
    const turn = target.querySelector('.turn');
    const end = turn.getBoundingClientRect();
    const x = start.left+start.width/2-end.left-end.width/2;
    const y = start.top+start.height/2-end.top-end.height/2;
    const angle = card.style.getPropertyValue('--a') || '0deg';
    let pose = `translate(${x}px,${y}px) rotate(${angle}) scale(${start.w/end.width},${start.h/end.height})`;
    if (card.style.getPropertyValue('--projection') && $('home').classList.contains('deck-ready')) {
      const rect = fan.getBoundingClientRect();
      const world = new DOMMatrix(card.style.getPropertyValue('--projection'));
      pose = new DOMMatrix().translate(rect.left-end.left-end.width/2,rect.top-end.top-end.height/2)
        .multiply(world).scale(start.w/end.width,start.h/end.height).translate(end.width/2,end.height/2).toString();
      window.tabletop.lift(card);
    } else card.animate([{opacity:0},{opacity:1}],
      {delay:260,duration:170,fill:'backwards',id:'return-to-hand'});
    turn.animate([{transform:pose},{transform:'translate(0,0) rotate(0deg) scale(1,1)'}],
      {duration:395,easing:'cubic-bezier(.29,.42,.23,1)'});
    turn.querySelector('.pivot').animate([
      {transform:'perspective(1050px) rotateY(-180deg)'},
      {transform:'perspective(1050px) rotateY(0deg)'}
    ],{delay:110,duration:320,fill:'backwards',easing:'cubic-bezier(.36,0,.22,1)'});
    target.querySelector('.pick').animate([
      {opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}
    ],{delay:330,duration:130,fill:'backwards'});
  }

  window.showCard = (card, target, choose) => {
    const id = card.dataset.id;
    const [role,line] = intros[id];
    const first = target.hidden;
    if (!first && card.getAttribute('aria-pressed')==='true') return;
    const rect = card.getBoundingClientRect();
    const start = {left:rect.left,top:rect.top,width:rect.width,height:rect.height,
      w:card.offsetWidth,h:card.offsetHeight};
    if (first) {
      const side = card.classList.contains('right') ? 'right' : 'left';
      target.innerHTML = `<div class="turn"><div class="pivot">
        <div class="obverse ${side}" aria-hidden="true">${face(id)}</div>
        <div class="bio"></div>
      </div></div><p class="ink-hint" hidden></p><div class="card-actions"><button class="contents" hidden aria-haspopup="dialog">${icon('list',18)}选章节</button><button class="pick"></button></div>`;
      target.hidden = false;
      if (target===preview) {
        $('home').classList.add('inspecting');
        document.documentElement.scrollTop = 0;
      }
    }
    target.dataset.person=id;
    target.classList.remove('developing');
    const bio = target.querySelector('.bio'), pick = target.querySelector('.pick');
    bio.removeAttribute('aria-label');
    const [story,voice]=line.split('\n');
    bio.innerHTML = `<h3>${people[id]}</h3><small>${role}</small><p>${story}${voice?'<em>'+voice+'</em>':''}</p>`;
    const contents=target.querySelector('.contents');
    const chapter=target===preview && window.reader.resumeChapter(id);
    contents.hidden=target!==preview || !window.reader.readChapters(id).length;
    contents.onclick=()=>listChapters(id);
    pick.innerHTML = (chapter?'继续读'+chapter:'从第一章读起')+icon('arrow-right',18);
    pick.disabled=false;
    pick.onclick = () => chapter ? window.reader.resume(id) : choose(id);
    updateInk();
    card.parentNode.querySelectorAll('.playing').forEach(b=>b.setAttribute('aria-pressed',String(b===card)));
    if (!still.matches) {
      if (first) lift(card,target,start);
      else if (id!=='linyisheng' || !lit()) {
        for (const line of bio.children) line.animate([
          {opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}
        ],{duration:165,easing:'ease-out'});
      }
    }
    if (card.matches(':focus-visible')) (pick.disabled?lamp:pick).focus({preventScroll:true});
  };
  function closePreview() {
    window.tabletop?.clear();
    for (const anim of fan.getAnimations({subtree:true})) {
      if (anim.id === 'return-to-hand') anim.cancel();
    }
    $('home').classList.remove('inspecting');
    preview.hidden=true;
    preview.replaceChildren();
    fan.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  }
  function deal(open,unstarted) {
    fan.replaceChildren();
    const order=[...open,...Object.keys(people).filter(id=>!open.includes(id))];
    for (let i=0; i<10; i++) {
      const side = i%2 ? 1 : -1, layer=Math.floor(i/2);
      const id=open[i];
      const locked = `<button type="button" class="reverse" aria-label="尚未解锁" title="尚未解锁">
        <img src="景/back.svg" alt="" draggable="false">
        <span>${icon('lock-keyhole',21)}</span></button>`;
      fan.insertAdjacentHTML('beforeend',id ? window.playingCard(id,'inspect') : locked);
      const card = fan.lastElementChild;
      if (!unstarted && !id) card.dataset.hiddenId=order[i];
      card.classList.add(side===1?'right':'left');
      card.style.setProperty('--a',(side*(9+layer*8.4))+'deg');
      card.style.setProperty('--n',layer);
      // Two small fans, each dealt from the centre out. Also used by the 3D view.
      card.style.setProperty('--col',side*Math.ceil(layer/2));
      card.style.setProperty('--row',layer ? (layer-1)%2 : i);
      card.style.zIndex=10-i;
    }
    clearNotice();
    updateInk();
    window.tabletop?.deal();
    if (!$('deck-source')) {
      const script=document.createElement('script');
      script.id='deck-source';
      script.src='deck.js?v=motion10';
      document.body.append(script);
    }
  }
  fan.onclick = e => {
    const card=e.target.closest('button');
    if (!card || card.disabled) return;
    clearNotice();
    if (!card.dataset.id) {
      closePreview();
      if(!card.dataset.hiddenId)return lockedCard();
      if (window.reader.found(card.dataset.hiddenId)) return window.reader.examine(card.dataset.hiddenId);
      if (card.dataset.hiddenId==='qianyan' && !window.reader.missing()) return window.reader.visit();
      return lockedCard(hints[card.dataset.hiddenId] || echoes[window.reader.missing()]);
    }
    if (card.getAttribute('aria-pressed')==='true') return closePreview();
    window.showCard(card,preview,window.reader.start);
  };
  document.addEventListener('keydown', e=>{
    if (!$('home').hidden && !document.querySelector('dialog[open]') && e.key==='Escape') closePreview();
  });
  $('home').addEventListener('click',e=>{
    if (!e.target.closest('button,#preview')) closePreview();
  });
  const note=$('note'), email=$('email');
  for (const [id,symbol] of [['about','info'],['contact','mail'],['outside','cloud-sun']]) {
    const button=$(id);
    if (!button.querySelector('svg')) button.insertAdjacentHTML('afterbegin',icon(symbol,18));
    button.onclick=()=>{
      $('copied').textContent='';
      note.dataset.view=id;
      $('note-title').textContent=button.title;
      $('note-close').setAttribute('aria-label','关闭'+button.title);
      note.showModal();
      note.scrollTop=0;
    };
  }
  $('note-close').innerHTML=icon('x',20);
  $('leave').innerHTML=icon('x',20);
  $('enter').insertAdjacentHTML('beforeend',icon('arrow-right',17));
  $('copy-email').innerHTML=icon('copy',18);
  $('note-close').onclick=()=>note.close();
  const reset=$('reset-confirm');
  $('reset-open').insertAdjacentHTML('afterbegin',icon('rotate-ccw',17));
  $('reset-open').onclick=()=>reset.showModal();
  $('reset-cancel').onclick=()=>reset.close();
  $('reset-accept').onclick=()=>{ if(!window.reader.reset()) $('reset-error').hidden=false };
  note.onclick=e=>{if (e.target===note) note.close()};
  const tip=$('tip'), code=tip.dataset.code;
  if (code) {
    const image=$('tip-image');
    const download=$('tip-save'), retry=$('tip-retry');
    document.querySelectorAll('.author-tip').forEach(link=>{
      link.insertAdjacentHTML('afterbegin',icon('heart',17));
      link.hidden=false;
    });
    $('tip-close').innerHTML=icon('x');
    $('tip-close').onclick=()=>tip.close();
    tip.onclick=e=>{ if(e.target===tip) tip.close(); };
    tip.onclose=()=>$('reader').querySelector('.rd-scroll')?.rescan?.();
    download.href=code;
    function loadTip(){
      retry.hidden=download.hidden=true;
      image.hidden=false;
      image.src=code;
    }
    image.onload=()=>{download.hidden=false};
    image.onerror=()=>{image.hidden=download.hidden=true;retry.hidden=false};
    retry.onclick=loadTip;
    document.addEventListener('click',e=>{
      if (!e.target.closest('.author-tip') || tip.open) return;
      if (!image.naturalWidth) loadTip();
      tip.showModal();
      tip.scrollTop=0;
    });
  }
  $('copy-email').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(email.textContent);
      $('copied').textContent='邮箱已复制';
    } catch {
      // In-app browsers may not grant clipboard access.
      const selection=window.getSelection();
      selection.selectAllChildren(email);
      $('copied').textContent='请长按邮箱地址复制';
    }
  };
  function updateSound() {
    if (!window.ambience) { $('sound').hidden=true; return; }
    const on = window.ambience.on;
    $('sound').innerHTML = icon(on ? 'volume-2' : 'volume-x',18) + '<span>环境声</span>';
    $('sound').setAttribute('aria-pressed', String(on));
    $('sound').title = on ? '关闭环境声' : '开启环境声';
  }
  $('sound').onclick = async () => {
    await window.ambience.toggle();
    updateSound();
  };
  window.showHome = () => {
    $('reader').hidden = true;
    $('home').hidden = false;
    alignLamp();
    closePreview();
    const open=window.reader.unlocked();
    const last=window.reader.bookmark();
    const unstarted=!last && open.length===1;
    $('begin').hidden=!unstarted;
    cast.setAttribute('aria-label',unstarted?'十张未解锁的人物牌':'人物牌');
    $('question').hidden=unstarted;
    $('resume').hidden=!last;
    if (last) {
      $('resume').innerHTML=icon('bookmark',17)+'<span>继续跟随'+last.name+'<small></small></span>'+icon('arrow-right',19);
      $('resume').title='从上次读到的地方继续';
      const person=window.STORY.people.find(p=>p.id===last.id);
      const page=person.pages[last.index];
      const [,i]=last.node.match(/^s(\d+)p(\d+)$/);
      const scene=person.scenes[i]||person.scenes[page.parts[0][0]];
      date.replaceChildren(scene.date,document.createElement('i'),page.place);
      $('resume').querySelector('small').textContent=last.chapter+' · '+person.chapters[page.chapter].title;
      intro.replaceChildren();
    } else {
      date.innerHTML=opening[0];
      intro.innerHTML=opening[1];
    }
    $('home').classList.toggle('bookmarked',!!last);
    deal(unstarted?[]:open,unstarted);
    window.weather?.story(last);
    for (const button of document.querySelectorAll('[data-prop]')) {
      const target=button.dataset.prop;
      button.hidden=!window.reader.found(target);
      button.onclick=()=>{closePreview();window.reader.examine(target)};
    }
    updateSound();
    window.scrollTo(0,0);
  };
  window.showHome();
  const essential = [...document.querySelectorAll('.panes,.worktop,#fan img')];
  Promise.race([
    Promise.allSettled(essential.map(im=>im.decode())),
    new Promise(done=>setTimeout(done,1200))
  ]).then(window.revealDesk);
})();
