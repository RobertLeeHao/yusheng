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
    linyisheng:['心内科主任','给孩子看病，她会先在手心焐热听诊器。她自己去看病，挂的是另一家医院的号，家里人都不知道。'],
    laojiang:['旅馆老板','晚船靠岸，他总给没赶上饭点的人留两碗饭。旅馆住满了，他情愿让人在大厅睡沙发，也不开三号房。'],
    qianyan:['陌生人','很少有人见他着急。有人等了好几年，来问这回总该轮到我了吧。他看看表，叫人坐，倒一杯白水。']
  };
  const fan = $('fan'), preview = $('preview');
  const prompt = $('question').textContent;
  $('question').setAttribute('aria-live','polite');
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
      </div></div><button class="pick"></button>`;
      target.hidden = false;
      if (target===preview) {
        $('home').classList.add('inspecting');
        document.documentElement.scrollTop = 0;
      }
    }
    const bio = target.querySelector('.bio'), pick = target.querySelector('.pick');
    bio.innerHTML = `<h3>${people[id]}</h3><small>${role}</small><p>${line}</p>`;
    pick.innerHTML = `选择${people[id]}${icon('arrow-right',18)}`;
    pick.onclick = () => choose(id);
    card.parentNode.querySelectorAll('.playing').forEach(b=>b.setAttribute('aria-pressed',String(b===card)));
    if (!still.matches) {
      if (first) lift(card,target,start);
      else {
        for (const line of bio.children) line.animate([
          {opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}
        ],{duration:165,easing:'ease-out'});
      }
    }
    if (card.matches(':focus-visible')) pick.focus({preventScroll:true});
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
  function deal(open) {
    fan.replaceChildren();
    for (let i=0; i<10; i++) {
      const side = i%2 ? 1 : -1, layer=Math.floor(i/2);
      const id=open[i];
      const locked = `<button type="button" class="reverse" aria-label="尚未解锁" title="尚未解锁">
        <img src="景/back.svg" alt="" draggable="false">
        <span>${icon('lock-keyhole',21)}</span></button>`;
      fan.insertAdjacentHTML('beforeend',id ? window.playingCard(id,'inspect') : locked);
      const card = fan.lastElementChild;
      card.classList.add(side===1?'right':'left');
      card.style.setProperty('--a',(side*(9+layer*8.4))+'deg');
      card.style.setProperty('--n',layer);
      // Two small fans, each dealt from the centre out. Also used by the 3D view.
      card.style.setProperty('--col',side*Math.ceil(layer/2));
      card.style.setProperty('--row',layer ? (layer-1)%2 : i);
      card.style.zIndex=10-i;
    }
    $('question').textContent=prompt;
    window.tabletop?.deal();
  }
  fan.onclick = e => {
    const card=e.target.closest('button');
    if (!card) return;
    if (!card.dataset.id) {
      $('question').textContent = '读完这一遍，四张牌将翻开';
      return;
    }
    $('question').textContent=prompt;
    if (card.getAttribute('aria-pressed')==='true') return closePreview();
    window.showCard(card,preview,window.reader.start);
  };
  document.addEventListener('keydown', e=>{
    if (!$('home').hidden && !$('note').open && e.key==='Escape') closePreview();
  });
  $('home').addEventListener('click',e=>{
    if (!e.target.closest('button,#preview')) closePreview();
  });
  const note=$('note'), email=$('email');
  $('about').insertAdjacentHTML('afterbegin',icon('info',19));
  $('note-close').innerHTML=icon('x',20);
  $('copy-email').innerHTML=icon('copy',18);
  $('about').onclick=()=>{
    $('copied').textContent='';
    note.showModal();
    note.scrollTop=0;
  };
  $('note-close').onclick=()=>note.close();
  note.onclick=e=>{if (e.target===note) note.close()};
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
    $('sound').innerHTML = icon(on ? 'volume-2' : 'volume-x') + '<span>环境声</span>';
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
    closePreview();
    const open=window.reader.unlocked();
    $('home').dataset.stage=open.length;
    deal(open);
    window.weather?.stage(open.length);
    window.ambience?.scene('澜庭北楼');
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
