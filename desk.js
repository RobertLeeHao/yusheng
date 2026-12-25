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
    plainPhone:"<g transform=\"rotate(-22 58 50)\"><rect x=\"28\" y=\"8\" width=\"59\" height=\"87\" rx=\"9\" fill=\"#2e3e3f\"/><rect x=\"28\" y=\"4\" width=\"59\" height=\"87\" rx=\"9\" fill=\"#151f21\" stroke=\"#a89976\"/><circle cx=\"40\" cy=\"15\" r=\"6\" fill=\"#38524b\"/><circle cx=\"41\" cy=\"14\" r=\"2\" stroke=\"none\" fill=\"#86a8a5\"/></g>",
    plainKey:"<g transform=\"rotate(-25 60 50)\"><path d=\"M47 42H106L115 48L108 57L101 52L95 57L88 52L82 58H75L69 53L65 58H47a22 22 0 1 1 0-16Z M22 50a5 5 0 1 1-10 0a5 5 0 1 1 10 0Z\" fill=\"#ca9d50\" fill-rule=\"evenodd\"/><path d=\"M48 46H101\" stroke=\"#edd594\" stroke-width=\"3\"/></g>",
    tag:"<g transform=\"rotate(-18 60 50)\"><path d=\"M11 26H80L92 39V62L80 74H20L11 65Z\" fill=\"#9b562d\"/><path d=\"M16 32H74 M29 67H75M64 37H76M16 58H25\" stroke=\"#713718\"/><text x=\"34\" y=\"65\" fill=\"#efd59e\" stroke=\"none\" font-size=\"41\" font-family=\"Georgia,serif\" font-weight=\"bold\">3</text><circle cx=\"81\" cy=\"50\" r=\"5\" fill=\"#372016\"/><path d=\"M81 50C81 28 113 26 113 49S94 66 92 62\" fill=\"none\" stroke=\"#daba74\" stroke-width=\"4\"/></g>",
    envelope:"<g transform=\"rotate(12 60 50)\"><path fill=\"#b77f43\" d=\"M7 18H113V83H7Z\"/><path fill=\"#d49c5d\" d=\"M7 83L60 36L113 83Z\"/><path fill=\"#e4b474\" d=\"M7 18H113L66 60Q60 66 54 60Z\"/></g>",
    jade:"<g transform=\"rotate(-8 60 50)\"><path d=\"M14 45a36 36 0 0 1 72 0a18 18 0 0 1-36 0a18 18 0 0 0-36 0\" fill=\"#92b9a2\"/><path d=\"M59 54Q76 23 35 21L19 38M61 35Q44 38 45 28L56 30\" fill=\"none\" stroke=\"#477665\" stroke-width=\"3\"/><circle cx=\"72\" cy=\"45\" r=\"5\" fill=\"#354539\"/><path d=\"M72 45Q84 53 95 62C125 80 76 97 50 84S80 62 95 62L85 51\" fill=\"none\" stroke=\"#a1261e\" stroke-width=\"3\"/><path d=\"M86 61l6-8 6 4-6 8Z\" fill=\"#97211b\"/></g>",
    cinema:"<g transform=\"translate(-3 -8) rotate(10 60 47)\"><path d=\"M12 26H108V42a5 5 0 0 0 0 10V68H12V52a5 5 0 0 0 0-10Z\" fill=\"#f2d9ab\"/><path fill=\"#9c372e\" stroke=\"none\" d=\"M13 27H107V34H13ZM13 61H107V67H13ZM83 28H102V66H83Z\"/><path stroke=\"#f2d9ab\" stroke-dasharray=\"3 3\" d=\"M84 27V67M14 30H101M14 64H101\"/><path fill=\"#f2d9ab\" stroke=\"none\" d=\"M90 40L99 47L90 54Z\"/><text x=\"22\" y=\"53\" font-size=\"16\" fill=\"#9c372e\" stroke=\"none\">电影票</text></g><g transform=\"translate(3 13) rotate(-8 60 47)\"><path d=\"M12 26H108V42a5 5 0 0 0 0 10V68H12V52a5 5 0 0 0 0-10Z\" fill=\"#f2d9ab\"/><path fill=\"#9c372e\" stroke=\"none\" d=\"M13 27H107V34H13ZM13 61H107V67H13ZM83 28H102V66H83Z\"/><path stroke=\"#f2d9ab\" stroke-dasharray=\"3 3\" d=\"M84 27V67M14 30H101M14 64H101\"/><path fill=\"#f2d9ab\" stroke=\"none\" d=\"M90 40L99 47L90 54Z\"/><text x=\"22\" y=\"53\" font-size=\"16\" fill=\"#9c372e\" stroke=\"none\">电影票</text></g>",
    slip:"<g transform=\"rotate(-9 60 50)\"><path fill=\"#f1dec7\" d=\"M8 13H112V85H8Z\"/><path d=\"M14 32H106V77H14ZM14 47H106M14 62H106M33 32V77\" fill=\"none\" stroke=\"#975746\" stroke-width=\"1\"/><g font-size=\"9\" stroke=\"none\" fill=\"#2c3e58\"><text x=\"31\" y=\"28\" font-size=\"11\" fill=\"#975746\">车辆交接单</text><text x=\"37\" y=\"44\">十一月六日</text><text x=\"37\" y=\"59\">侧门</text><text x=\"37\" y=\"75\" font-size=\"13\" transform=\"rotate(-6 37 75)\">郑海生</text></g></g>",
    glasses:'<g fill="#405c5544" stroke="#aa8d62" stroke-width="4" transform="rotate(-15 60 50)"><path d="M9 50L49 6M112 50L65 6M50 50q10-9 20 0"/><ellipse cx="29" cy="54" rx="22" ry="18"/><ellipse cx="91" cy="54" rx="22" ry="18"/></g>',
    ticket:'<g transform="rotate(16 60 50)"><rect x="4" y="22" width="112" height="56" fill="#d5c49d"/><path d="M81 22v56" stroke-dasharray="3 2"/><path d="M14 38h56M14 47h34M14 55h42"/><text x="86" y="56" font-size="20" stroke="none" fill="#8b3925">船</text></g>'
  };
  art.otherJade='<g transform="rotate(180 60 50)">'+art.jade+'</g>';
  // Each line replaces the whole arrangement. Revisiting a chapter never
  // carries an object backwards from a later visit or another person's desk.
  const cues={
    yusheng:[
      ['', 'badge','glasses'],
      ['工牌搁在前台','glasses'],
      ['信封口开着','envelope','glasses'],
      ['摸了半天眼镜'],
      ['贴着红喜字的那部旧手机','phone'],
      ['把空盘收了','usb','phone'],
      ['剩下上礼拜那只空盘','phone'],
      ['等她收了杯子去洗','cup','phone'],
      ['那只杯子不见了','ring'],
      ['一册蓝布面的旧账本','ring','book'],
      ['我把信纸抚平了','envelope'],
      ['我从病历本里抽出那张交接联','slip'],
      ['她把两条鱼搁在床单上','jade','otherJade'],
      ['那两条鱼放在床上，我没拿','slip','plainPhone']
    ],
    xiaqiao:[
      ['', 'plainPhone'],
      ['又订了一张三十一号去鹤洲的船票','plainPhone','ticket'],
      ['在兜里捏着钥匙','plainKey','ticket'],
      ['她把钥匙从门缝里递了回去','ticket'],
      ['两条鱼合严了','jade','otherJade'],
      ['她摸出枕头底下那副眼镜','glasses','ticket'],
      ['她退了月底的船票','glasses'],
      ['一张新身份证，一张船票','glasses','ticket'],
      ['夏乔去厨房冲杯子','cup','ticket'],
      ['杯子砸在桌沿上','ticket'],
      ['她把两条鱼都推了过去','jade','otherJade'],
      ['林阿姨左手接过去','jade']
    ],
    zhouhan:[
      ['', 'pen'],
      ['拣出那只新盘','pen','usb'],
      ['小心搁进包里','pen'],
      ['纸杯底上已经洇出一圈湿的','cup','ring'],
      ['换个杯子行吗','ring'],
      ['他把女儿的画摊在旁边','pen']
    ],
    shenrong:[
      ['', 'book'],
      ['沈荣把眼镜摘下来','book','glasses'],
      ['沈荣把笔往下一行一行地挪','pen','glasses']
    ],
    zhaoguoqiang:[
      ['', 'cup'],
      ['把杯子交给司机','plainPhone'],
      ['他端起水杯去会议室','cup','plainPhone'],
      ['把杯子搁到脚边','plainPhone'],
      ['阿东进来给他换热水','cup','plainPhone']
    ],
    houjianping:[
      ['', 'pen'],
      ['她把订好的两张票发过来','pen','cinema'],
      ['里头一部旧手机','plainPhone','cinema'],
      ['查验旧手机的同事回了话','pen','cinema'],
      ['已经过了退票的钟点','pen']
    ],
    adong:[
      ['', 'plainPhone'],
      ['把钥匙塞给了他','plainPhone','plainKey'],
      ['钥匙搁你这儿。人到了，你给','plainPhone'],
      ['白生生的新钥匙','plainPhone','plainKey'],
      ['姑娘递过来一支能写的','pen','slip'],
      ['把笔还给她','slip']
    ],
    linyisheng:[
      ['', 'glasses'],
      ['她找着笔','glasses','pen'],
      ['手里一串钥匙碰在门上','glasses','plainKey'],
      ['她把钥匙挂回门边','glasses','pen'],
      ['林医生看见电脑旁边那个纸袋','glasses','envelope'],
      ['去隔壁要绕过一个护士站','glasses','pen'],
      ['半块玉搁在掌心','glasses','otherJade'],
      ['摸到一截安全带']
    ],
    laojiang:[
      [''],
      ['把钥匙塞进棉袄口袋','key'],
      ['信封里薄薄一张纸','key','envelope'],
      ['他把眼镜架起来','key','glasses'],
      ['换了只手才接稳','glasses'],
      ['方块六，垫茶缸的','cup','glasses'],
      ['钥匙放桌上','cup','key'],
      ['往浪头里一扔'],
      ['三字的木牌','tag']
    ],
    qianyan:[
      [''],
      ['他把表摘下来，两块表搁一处','watch'],
      ['后座那个从兜里摸出一串','watch','plainKey'],
      ['把那串钥匙还给房主','watch'],
      ['他动手把那块小表拆了','watch','glasses'],
      ['表带请人家自己试过再剪','watch'],
      ['钥匙就从那只沾灰的手里递过来','watch','plainKey'],
      ['走到海堤这一头，他站住了','watch']
    ]
  };
  const timelines=new WeakMap();
  function arrangement(person,page,last){
    if(!timelines.has(person.pages)){
      const timeline=[];
      for(const [anchor,...items] of cues[person.id]){
        const s=person.scenes.findIndex(scene=>scene.text.includes(anchor));
        if(s<0)continue;
        const text=person.scenes[s].text;
        const line=text.slice(0,text.indexOf(anchor)).split('\n').length-1;
        timeline.push({s,line,items});
      }
      timelines.set(person.pages,timeline);
    }
    let [,s,l]=/^s(\d+)p(\d+)$/.exec(last.node).map(Number);
    if(last.end){
      const [scene,,end]=page.parts[page.parts.length-1];
      s=scene;l=end-1;
    }
    let visible=[];
    for(const cue of timelines.get(person.pages)){
      if(cue.s>s || (cue.s===s && cue.line>l))break;
      visible=cue.items;
    }
    return visible;
  }
  window.deskStory=(person,page,last)=>{
    stage.replaceChildren();
    if(!page){delete root.dataset.person;return}
    root.dataset.person=person.id;
    stage.style.setProperty('--angle',(Object.keys(cues).indexOf(person.id)%5*7-12)+'deg');
    const items=arrangement(person,page,last);
    stage.innerHTML=items.map((item,i)=>`<svg data-object="${item}" viewBox="0 0 120 100" stroke="#211d17" stroke-width="1.5">${i?'':defs}${art[item]}</svg>`).join('');
  };
})();
