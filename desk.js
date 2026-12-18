(() => {
  'use strict';
  const root=document.querySelector('.sky');
  const stage=document.createElement('div');
  stage.className='still-life';
  stage.setAttribute('aria-hidden','true');
  root.append(stage);
  const defs=`<defs>
    <linearGradient id="metal"><stop stop-color="#77694f"/><stop offset=".32" stop-color="#f3e4b7"/><stop offset=".72" stop-color="#ac986e"/><stop offset="1" stop-color="#574a35"/></linearGradient>
    <linearGradient id="china"><stop stop-color="#f4e2b6"/><stop offset=".65" stop-color="#b9c6ad"/><stop offset="1" stop-color="#5e7668"/></linearGradient>
  </defs>`;
  const art={
    badge:'<path d="M34 39Q-5 4 45 12L110 27 47 33" fill="none" stroke="#913726" stroke-width="8"/><g transform="rotate(-14 61 59)"><rect x="22" y="34" width="86" height="49" rx="3" fill="#c2c7a7"/><path d="M23 44h84v-9H23Z" fill="#21534c"/><path d="M32 51h21v22H32Z" fill="#7d9079"/><path d="M60 56h39m-39 6h25" stroke="#375653"/><text x="61" y="76" font-size="11" stroke="none" fill="#534739">余笙</text></g>',
    usb:'<g transform="rotate(-20 60 53)"><rect x="9" y="39" width="45" height="27" rx="2" fill="url(#metal)"/><path fill="#3a3930" d="M17 45h9v6h-9zm0 11h9v6h-9z"/><rect x="39" y="34" width="75" height="38" rx="6" fill="#182c29"/><path d="M42 62h68l-2 5H43" fill="#38504b"/><rect x="39" y="31" width="75" height="33" rx="5" fill="#36534f"/><path d="M45 34h60" stroke="#84978b"/><path d="M52 32v30" stroke="#ba6c43" stroke-width="4"/><ellipse cx="100" cy="47" rx="6" ry="4" fill="#112a29"/></g>',
    cup:'<ellipse cx="61" cy="79" rx="36" ry="11" fill="#061d1a66"/><path d="M89 36C125 18 120 72 88 68" fill="none" stroke="#c5c3a6" stroke-width="8"/><path d="M21 26Q25 79 37 80Q58 89 80 79Q91 74 93 26Z" fill="url(#china)"/><ellipse cx="57" cy="26" rx="36" ry="14" fill="#8d9379" stroke="#fbe5c4" stroke-width="3"/><ellipse cx="57" cy="29" rx="31" ry="9" fill="#534735"/><path d="M26 46Q55 58 90 46M32 69Q56 80 85 68" fill="none" stroke="#315963" stroke-width="2"/><text x="48" y="71" font-size="22" stroke="none" fill="#315963">✿</text>',
    ring:'<ellipse cx="54" cy="57" rx="39" ry="19" stroke="#100c0d99" stroke-width="6" fill="none"/><ellipse cx="54" cy="59" rx="39" ry="19" stroke="#e6e5b444" stroke-width="2" fill="none" stroke-dasharray="76 17 25 4"/>',
    phone:'<g transform="rotate(-22 58 50)"><rect x="28" y="8" width="59" height="87" rx="9" fill="#2e3e3f"/><rect x="28" y="4" width="59" height="87" rx="9" fill="#151f21" stroke="#a89976"/><circle cx="40" cy="15" r="6" fill="#38524b"/><text x="36" y="66" stroke="none" fill="#bd4b34" font-size="42">囍</text></g>',
    pen:'<g transform="rotate(-32 62 50)"><rect x="10" y="42" width="100" height="16" rx="6" fill="#172626"/><path d="M47 42v16M12 47h34M104 42v16" fill="none" stroke="#cea266" stroke-width="3"/><path d="M51 46h49" stroke="#5c7165"/></g>',
    key:'<g transform="rotate(-24 57 50)"><path d="M51 46h60v17H98v-6H83v8H71V54H51Z" fill="url(#metal)"/><ellipse cx="38" cy="50" rx="24" ry="19" fill="#b99b5b"/><ellipse cx="38" cy="50" rx="16" ry="12" fill="#73502f"/><text x="32" y="57" fill="#efd59e" stroke="none" font-size="21">3</text></g>',
    book:'<g transform="rotate(12 60 50)"><path d="M19 16H97V89H19Z" fill="#cbbb91"/><path d="M19 12H98V83H19Z" fill="#374f54"/><path d="M26 12V82" stroke="#d9cdb2" stroke-dasharray="4 5"/><path d="M73 17h15v34H73Z" fill="#c9b789"/><path d="M80 21v26" stroke="#5c5346"/></g>',
    watch:'<g transform="rotate(34 62 50)"><path d="M43 1h36v98H43Z" fill="#5b3823"/><path d="M47 4v92M75 4v92" stroke="#ad895d" stroke-dasharray="4 2"/><circle cx="61" cy="49" r="30" fill="url(#metal)"/><circle cx="61" cy="49" r="24" fill="#d9ccab"/><circle cx="61" cy="49" r="21" fill="none" stroke-dasharray="1 10" stroke-width="3"/><path d="M46 38l15 11 7-14" fill="none" stroke-width="2"/></g>',
    pill:'<g transform="rotate(17 60 50)"><rect x="32" y="11" width="56" height="79" rx="5" fill="url(#metal)"/>'+Array.from({length:6},(_,i)=>'<ellipse cx="'+(48+i%2*24)+'" cy="'+(27+Math.floor(i/2)*23)+'" rx="9" ry="8" fill="'+(i===1?'#534837':'#e9dec4')+'"/>').join('')+'</g>',
    glasses:'<g fill="#405c5544" stroke="#aa8d62" stroke-width="4" transform="rotate(-15 60 50)"><path d="M9 50L49 6M112 50L65 6M50 50q10-9 20 0"/><ellipse cx="29" cy="54" rx="22" ry="18"/><ellipse cx="91" cy="54" rx="22" ry="18"/></g>',
    ticket:'<g transform="rotate(16 60 50)"><rect x="4" y="22" width="112" height="56" fill="#d5c49d"/><path d="M81 22v56" stroke-dasharray="3 2"/><path d="M14 38h56M14 47h34M14 55h42"/><text x="86" y="56" font-size="20" stroke="none" fill="#8b3925">船</text></g>'
  };
  const base={
    yusheng:['badge','glasses'], xiaqiao:['pill','phone'], zhouhan:['pen','book'],
    shenrong:['book','glasses'], zhaoguoqiang:['cup','pen'], houjianping:['book','pen'],
    adong:['key','ticket'], linyisheng:['glasses','pill'], laojiang:['key','cup'], qianyan:['watch','ring']
  };
  window.deskStory=(person,page,last)=>{
    stage.replaceChildren();
    if(!page) return;
    const id=person.id, n=Number(page.slot.slice(1));
    const [,s,l]=/^s(\d+)p(\d+)$/.exec(last.node).map(Number);
    const read=person.scenes.slice(0,s+1).map((scene,i)=>i===s?
      scene.text.split('\n').slice(0,last.end?undefined:l+1).join('\n'):scene.text).join('\n');
    let [a,b]=base[id];
    if(id==='yusheng'){
      if(read.includes('工牌搁在前台')) a='pen';
      if(n>=4){a='pill';b=null;}
      if(read.includes('带回了金滩')) b='phone';
      if(read.includes('我接了盘')) a='usb';
      if(n>=9 && read.includes('冲杯子')) b='cup';
      if(n>=10 && read.includes('杯子不见了')) b='ring';
      if(n>=11) a='book';
      if(n>=12) a='ticket';
    }
    if(id==='zhouhan' && n>=7) b=n>=10?null:'usb';
    if(id==='xiaqiao' && n>=4) a='glasses';
    if(id==='xiaqiao' && n>=9) a=n>=11?'ticket':'cup';
    if(id==='laojiang' && n>=13) a='ring';
    if(id==='adong' && n>=11) b='pen';
    if(id==='houjianping' && n>=11) b='ticket';
    if(id==='zhaoguoqiang' && n>=10) b='pill';
    if(id==='linyisheng' && n>=12) b='book';
    if(id==='shenrong' && n>=9) b='pen';
    if(id==='qianyan' && n>=13) b='key';
    root.dataset.person=id;
    root.querySelector('.plan').hidden=!['yusheng','zhouhan','houjianping','shenrong'].includes(id);
    stage.style.setProperty('--angle',(Object.keys(base).indexOf(id)%5*7-12)+'deg');
    stage.innerHTML=[a,b].filter(Boolean).map((item,i)=>`<svg data-object="${item}" viewBox="0 0 120 100" stroke="#211d17" stroke-width="1.5">${i?'':defs}${art[item]}</svg>`).join('');
  };
})();
