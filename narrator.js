(() => {
  'use strict';
  const reader=document.getElementById('reader');
  const speeds=[.8,1,1.2,1.5,1.8];
  const key='yusheng.reader.speed';
  let rate=1, synth;
  try {
    synth=window.speechSynthesis;
    const stored=Number(localStorage.getItem(key));
    if(speeds.includes(stored))rate=stored;
  } catch {}
  let row, parts, part=0, speaking=false, utterance, timeout, nextPage, completed, errorTimer;
  const $=s=>reader.querySelector(s);
  // Speaker, register, tempo, pause after a thought, preferred voice within a register.
  const cast={
    yusheng:['f',1.01,1.02,115,0],xiaqiao:['f',1.13,1.07,85,1],
    adong:['m',.88,1.05,100,0],zhaoguoqiang:['m',.81,.90,230,1],
    houjianping:['m',.85,.98,165,2],shenrong:['f',.89,.96,140,2],
    zhouhan:['m',.97,1.09,80,3],linyisheng:['f',.94,.93,180,3],
    qianyan:['m',1.02,.91,225,4],laojiang:['m',.91,.99,135,5],
    man:['m',.94,1,120,0],woman:['f',1,1,120,0],guest:['',1,1,120,0],xiaoyu:['f',1.04,.98,140,2],child:['',1.18,1.08,75,1]
  };
  let pov, book;
  const names=Object.fromEntries(window.STORY.people.map(p=>[p.name,p.id]));
  const roles={
    笙:'yusheng',乔:'xiaqiao',阿:'adong',赵:'zhaoguoqiang',侯:'houjianping',沈:'shenrong',
    周:'zhouhan',林:'linyisheng',浅:'qianyan',蒋:'laojiang',芋:'xiaoyu',童:'child',
    男:'man',女:'woman',客:'guest'
  };
  function lines(text,cues=''){
    const list=[];
    function add(words,who,dialogue=false){
      const sentences=words.match(/[^。！？；…]{1,84}(?:[。！？；…]+[」”’]*)?|[。！？；…]+/gu)||[];
      for(const sentence of sentences)if(sentence.trim())list.push({text:sentence,who,dialogue});
    }
    let previous=0, cueIndex=0;
    for(const hit of text.matchAll(/「([^「」]+)」/gu)){
      const before=text.slice(previous,hit.index), after=text.slice(hit.index+hit[0].length);
      const speech=hit[1], cue=cues[cueIndex++];
      if(cue==='旁')continue;
      // Only explicit attribution or a reviewed line can identify another speaker.
      const speaker=before.match(/(余笙|夏乔|阿东|周寒|赵国强|侯建平|老蒋|林医生|沈荣|浅眼睛|小芋)(?:轻声|低声|又|笑着|小声)?(?:说|问|道|喊|答)[：，。]?$/)?.[1]
        ||after.match(/^(余笙|夏乔|阿东|周寒|赵国强|侯建平|老蒋|林医生|沈荣|浅眼睛|小芋)(?:说|问|道|喊|答|央告)/)?.[1];
      const who=cue==='本'?pov:roles[cue]||names[speaker]||(speaker==='小芋'?'xiaoyu':'');
      if(!who && !/[。！？…，]/.test(speech))continue;
      add(before,pov);
      add(speech,who || (/我(?:说|问|答)[，：]?$/.test(before) ? pov : 'guest'),true);
      previous=hit.index+hit[0].length;
    }
    add(text.slice(previous),pov);
    return list;
  }
  function delivery(line){
    const [register,tone,tempo,breath,slot]=cast[line.who]||cast.guest;
    const question=/？$/.test(line.text), raised=/！$/.test(line.text);
    const quiet=/我前头几个|低声|轻轻问|小声|耳语|压低了声音/.test(line.text);
    const character=line.who;
    const night=book?.id==='linyisheng' && character===pov;
    const faster=character==='xiaqiao' && /你把门打开|喊人了/.test(line.text);
    const steady=character==='xiaqiao' && /爸爸|爸，/.test(line.text);
    const pitch=tone-(night?.035:0)+(quiet?-.07:raised?.055:question?.035:0);
    const tempoShift=quiet?.83:steady?.90:faster?1.08:raised?1.04:line.dialogue?1:.98;
    const gap=quiet?400:/…/.test(line.text)?330:question?breath+92:/，$/.test(line.text)?30:breath;
    return {register,slot,pitch,tempo:tempo*tempoShift*(night?.94:1),gap:gap+(night?65:0),volume:quiet?.84:night?.92:1};
  }
  function selectVoice({register,slot}){
    const chinese=synth.getVoices().filter(v=>/^(zh[-_](CN|Hans)|cmn|zh$)/i.test(v.lang));
    const local=chinese.filter(v=>v.localService);
    const options=local.length?local:chinese;
    const match=register==='f'?/xiaoxiao|xiaoyi|ting.?ting|mei.?jia|yao.?yao|xiaoyu|lili|huihui|婷婷|晓晓|慧慧/i:
      /yunxi|yunjian|kangkang|li.?mu|hanhan|yunyang|云希|云扬|康康|李茂/i;
    const voices=register?options.filter(v=>match.test(v.name)):[];
    const pool=voices.length?voices:options.slice(0,1);
    return pool.length?pool[slot%pool.length]:null;
  }
  function ui(){
    const button=$('[data-do=listen]');
    if(!button)return;
    const label=speaking?'暂停朗读':row?'继续朗读':'听书';
    button.title=label;
    button.setAttribute('aria-label',label);
    button.innerHTML=window.icon(speaking?'pause':row?'play':'headphones',18)+'<span>'+(speaking?'暂停':row?'继续':'听书')+'</span>';
    $('.rd-playbar').hidden=!row;
    $('[data-do=speed]').textContent=rate+'×';
  }
  function interrupt(){
    clearTimeout(timeout);
    if(!utterance)return;
    utterance=null;
    synth.cancel();
  }
  function pause(){
    if(!speaking)return;
    speaking=false;
    interrupt();
    ui();
  }
  function stop(){
    pause();
    row?.classList.remove('reading-aloud');
    row=parts=null;
    nextPage=completed=null;
    ui();
  }
  function fail(){
    stop();
    const message=$('.rd-tts-error');
    if(!message)return;
    message.textContent='当前无法朗读，请检查浏览器和系统中文语音。';
    clearTimeout(errorTimer);
    errorTimer=setTimeout(()=>message.textContent='',4300);
  }
  function mark(el){
    row?.classList.remove('reading-aloud');
    row=el;
    row.classList.add('reading-aloud');
    const copy=el.cloneNode(true);
    copy.querySelectorAll('.rd-echo,.rd-mark,[hidden]').forEach(node=>node.remove());
    const text=copy.textContent.trim();
    const pos=/^s(\d+)p(\d+)$/.exec(el.id);
    const cues=pos && book?.scenes?.[pos[1]]?.speakers?.[pos[2]];
    parts=lines(text,cues||'');
    part=0;
  }
  function keepVisible(){
    if(!row?.isConnected)return;
    const pane=$('.rd-scroll'), bounds=pane.getBoundingClientRect(), box=row.getBoundingClientRect();
    if(box.top>=bounds.top && box.bottom<=bounds.bottom-12)return;
    const offset=parts.length>1 && box.height>bounds.height ? box.height*Math.min(part,parts.length-1)/parts.length : 0;
    pane.scrollTop+=box.top-bounds.top+offset-12;
  }
  function advance(){
    if(!row?.isConnected || !speaking)return;
    if(document.hidden || document.querySelector('dialog[open]'))return pause();
    if(part>=parts.length){
      completed(row);
      let el=row.nextElementSibling;
      while(el && !el.matches('p[id]'))el=el.nextElementSibling;
      if(!el){
        const next=nextPage;
        stop();
        next();
        return;
      }
      mark(el);
    }
    keepVisible();
    let item;
    try{
      const style=delivery(parts[part]);
      item=new SpeechSynthesisUtterance(parts[part].text);
      item.lang='zh-CN';
      item.pitch=style.pitch;
      item.rate=style.tempo*rate;
      item.volume=style.volume;
      const voice=selectVoice(style);
      if(voice)item.voice=voice;
      utterance=item;
      item.onstart=()=>{if(utterance===item)clearTimeout(timeout)};
      item.onerror=()=>{if(utterance===item)fail()};
      item.onend=()=>{
        if(utterance!==item)return;
        clearTimeout(timeout);
        utterance=null;
        part++;
        timeout=setTimeout(advance,(style.gap+(part===parts.length?125:0))/rate);
      };
      timeout=setTimeout(()=>{if(utterance===item)fail()},10000);
      synth.speak(item);
    }catch{fail()}
  }
  function start(next,onComplete,first=false,person){
    if(speaking)return pause();
    pov=person==='lin_day'?'linyisheng':person;
    book=person==='lin_day'?window.STORY.linDay:window.STORY.people.find(p=>p.id===person);
    if(!synth || !window.SpeechSynthesisUtterance)return fail();
    $('.rd-tts-error').textContent='';
    nextPage=next;
    completed=onComplete;
    const top=$('.rd-scroll').getBoundingClientRect().top;
    const rows=[...reader.querySelectorAll('.rd-prose p[id]')];
    if(!row || !row.isConnected || first)mark(first?rows[0]:rows.find(p=>p.getBoundingClientRect().bottom>top+1)||rows.at(-1));
    speaking=true;
    ui();
    advance();
  }
  function speed(){
    rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];
    try{localStorage.setItem(key,String(rate))}catch{}
    ui();
    if(speaking){interrupt();advance()}
  }
  window.addEventListener('pagehide',pause);
  window.addEventListener('resize',()=>{if(row)requestAnimationFrame(keepVisible)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  document.addEventListener('click',e=>{if(e.target.closest('.author-tip'))pause()},true);
  window.narrator={start,pause,stop,speed,current:()=>row};
})();
