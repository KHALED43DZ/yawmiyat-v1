'use strict';
const $=id=>document.getElementById(id);
const API='https://generativelanguage.googleapis.com/v1beta';
const store={get(k,d){try{const v=localStorage.getItem('yw_'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('yw_'+k,JSON.stringify(v))}catch{}}};

/* ---------- الأصوات: [الاسم، الجنس، الطابع] ---------- */
const M='ذكوري',F='أنثوي';
const VOICES=[['Puck',M,'مرح حيوي'],['Charon',M,'إخباري'],['Fenrir',M,'متحمس صاخب'],['Orus',M,'حازم'],['Enceladus',M,'هامس'],['Iapetus',M,'واضح'],['Umbriel',M,'هادئ مسترخي'],['Algieba',M,'ناعم'],['Algenib',M,'خشن أجش'],['Rasalgethi',M,'إخباري'],['Alnilam',M,'حازم'],['Schedar',M,'متزن'],['Achird',M,'ودود'],['Zubenelgenubi',M,'عفوي'],['Sadachbia',M,'نشيط'],['Sadaltager',M,'عارف ومثقف'],
['Zephyr',F,'مشرق'],['Kore',F,'حازم'],['Leda',F,'شبابي'],['Aoede',F,'خفيف منعش'],['Callirrhoe',F,'هادئ مسترخي'],['Autonoe',F,'مشرق'],['Despina',F,'ناعم'],['Erinome',F,'واضح'],['Laomedeia',F,'مرح'],['Achernar',F,'رقيق'],['Gacrux',F,'ناضج'],['Pulcherrima',F,'جريء'],['Vindemiatrix',F,'لطيف'],['Sulafat',F,'دافئ']];

const CHARS=[
 {id:'amine',name:'أمين',trait:'الذكي المتفلسف، لازمته "علمياً..."',voice:'Sadaltager',on:true,shirt:'#2f6fdb',skin:'#f2c199',hair:'#2b1b12',glasses:true},
 {id:'samir',name:'سمير',trait:'الكذاب المبالغ، لازمته "والله غير شفتها بعيني"',voice:'Puck',on:true,shirt:'#e4572e',skin:'#d99a6c',hair:'#111111',spiky:true},
 {id:'rabah',name:'رابح',trait:'الكسلان، لازمته "غدوة نبدا"',voice:'Umbriel',on:true,shirt:'#3a9d5d',skin:'#eab18a',hair:'#6a3d1f',chubby:true},
 {id:'mama',name:'الأم',trait:'أم صارمة تظهر في الآخر وتقلب الموقف',voice:'Gacrux',on:false,shirt:'#8e4a9e',skin:'#edb892',hair:'#c2527a',scarf:true}];
const saved=store.get('chars',{});CHARS.forEach(c=>Object.assign(c,saved[c.id]||{}));
const saveChars=()=>store.set('chars',Object.fromEntries(CHARS.map(c=>[c.id,{voice:c.voice,on:c.on}])));

/* ---------- واجهة الشخصيات ---------- */
for(const c of CHARS){
  const d=document.createElement('div');d.className='char';
  d.innerHTML=`<label class="check"><input type="checkbox" ${c.on?'checked':''}> ${c.name} <small>${c.trait.split('،')[0]}</small></label>
  <div class="voice"><select aria-label="صوت ${c.name}">${VOICES.map(v=>`<option value="${v[0]}" ${v[0]===c.voice?'selected':''}>${v[1]} · ${v[2]} (${v[0]})</option>`).join('')}</select><button class="ghost" type="button">▶️ معاينة</button></div>`;
  d.querySelector('input').onchange=e=>{c.on=e.target.checked;saveChars()};
  d.querySelector('select').onchange=e=>{c.voice=e.target.value;saveChars()};
  d.querySelector('button').onclick=async e=>{
    const b=e.target;b.disabled=true;b.textContent='⏳';
    try{if(abort.signal.aborted)abort=new AbortController();const ac=audio();const buf=await tts(`السلام عليكم، أنا ${c.name}. واش راكم صحابي؟`,c.voice,'');const s=ac.createBufferSource();s.buffer=buf;s.connect(ac.destination);s.start()}
    catch(err){alert(err.message)}
    b.disabled=false;b.textContent='▶️ معاينة';
  };
  $('chars').append(d);
}

/* ---------- الإعدادات والمفاتيح ---------- */
function parseKeys(t){return [...new Set(t.split(/[\s,;"'=]+/).filter(k=>/^[A-Za-z0-9._-]{20,}$/.test(k)))]}
for(const id of ['keysText','keysTts']){
  $(id).value=store.get(id,[]).join('\n');
  $(id).onchange=()=>{const k=parseKeys($(id).value);$(id).value=k.join('\n');store.set(id,k)};
}
document.querySelectorAll('input[type=file]').forEach(inp=>inp.onchange=async()=>{
  const f=inp.files[0];if(!f)return;const id=inp.dataset.for;
  const before=parseKeys($(id).value),all=parseKeys(before.join('\n')+'\n'+await f.text());
  $(id).value=all.join('\n');store.set(id,all);inp.value='';
  $('setMsg').textContent=`أضيف ${all.length-before.length} مفتاح، المجموع ${all.length}.`;
});
$('openSettings').onclick=()=>$('settings').showModal();
$('closeSettings').onclick=()=>$('settings').close();

function fillModels(){
  const list=store.get('models',['gemini-3.8-flash','gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts']);
  const isTts=n=>/tts/i.test(n);
  const text=list.filter(n=>/^(gemini|gemma)/.test(n)&&!/tts|image|live|embed|audio|transcribe|translate|robotics|omni|computer|decision/i.test(n));
  for(const [id,items,def] of [['textModel',text,'gemini-3.8-flash'],['ttsModel',list.filter(isTts),'gemini-3.8-flash-lite-tts']]){
    const want=store.get(id,def);
    $(id).innerHTML=items.map(n=>`<option>${n.replace(/[<>&]/g,'')}</option>`).join('');
    $(id).value=items.includes(want)?want:items.includes(def)?def:items[0]||'';
    store.set(id,$(id).value);$(id).onchange=()=>store.set(id,$(id).value);
  }
}
fillModels();

/* ---------- طلبات Gemini ---------- */
let abort=new AbortController();
const sleep=ms=>new Promise((res,rej)=>{const s=abort.signal,t=setTimeout(res,ms);s.addEventListener('abort',()=>{clearTimeout(t);rej(new Error('تم الإيقاف'))},{once:true})});
async function call(kind,path,body){
  const own=parseKeys($(kind).value),keys=own.length?own:parseKeys($(kind==='keysTts'?'keysText':'keysTts').value);
  if(!keys.length)throw new Error('أضف مفتاح API من الإعدادات ⚙️');
  let last='';
  for(const key of keys){
    for(let attempt=0;attempt<3;attempt++){
      const r=await fetch(API+path,{method:body?'POST':'GET',signal:abort.signal,headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
      if(r.ok)return r.json();
      const j=await r.json().catch(()=>({}));last=j.error?.message||('خطأ '+r.status);
      if(r.status===401||r.status===403||/api.?key/i.test(last))break; // مفتاح غير صالح: جرّب التالي
      if((r.status===429||r.status>=500)&&attempt<2){
        const wait=Math.min(60,parseInt(JSON.stringify(j).match(/"retryDelay":"(\d+)/)?.[1]||'20',10)+1);
        $('status').textContent=`الخادم مشغول أو بلغت حد الدقيقة، إعادة المحاولة بعد ${wait} ثانية…`;
        await sleep(wait*1000);continue;
      }
      throw new Error(r.status===429?'بلغت حد الاستعمال. انتظر ثم أعد المحاولة (الأصوات المولدة محفوظة).':last);
    }
  }
  throw new Error('لم يُقبل أي مفتاح: '+last);
}
/* مفاتيح الصوت: تعمل كلها بالتوازي */
const pool=new Map();
const keyState=k=>pool.get(k)||pool.set(k,{busy:0,until:0,used:0,dead:false}).get(k);
function voiceKeys(){const own=parseKeys($('keysTts').value);return own.length?own:parseKeys($('keysText').value)}
async function callTts(path,body){
  const keys=voiceKeys();
  if(!keys.length)throw new Error('أضف مفتاح API من الإعدادات ⚙️');
  let last='',limits=0,fails=0;
  for(;;){
    if(abort.signal.aborted)throw new Error('تم الإيقاف');
    const live=keys.filter(k=>!keyState(k).dead),now=Date.now();
    if(!live.length)throw new Error('لم يُقبل أي مفتاح: '+last);
    const key=live.filter(k=>keyState(k).until<=now).sort((x,y)=>keyState(x).busy-keyState(y).busy||keyState(x).used-keyState(y).used)[0];
    const quota='بلغت كل مفاتيح الصوت حد الاستعمال. استكمل المشروع لاحقاً (الأصوات المولدة محفوظة).';
    if(!key){
      const wait=Math.min(...live.map(k=>keyState(k).until))-now;
      if(wait>90000)throw new Error(quota);
      $('status').textContent=`كل المفاتيح في استراحة، نواصل بعد ${Math.ceil(wait/1000)} ثانية…`;
      await sleep(wait+200);continue;
    }
    const st=keyState(key);st.busy++;st.used=now;
    let r,j;
    try{r=await fetch(API+path,{method:'POST',signal:abort.signal,headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify(body)});j=await r.json().catch(()=>({}))}
    finally{st.busy--}
    if(r.ok)return j;
    last=j.error?.message||('خطأ '+r.status);
    if(r.status===401||r.status===403||/api.?key/i.test(last))st.dead=true;
    else if(r.status===429){
      const info=JSON.stringify(j),delay=parseInt(info.match(/"retryDelay":"(\d+)/)?.[1]||'30',10);
      st.until=Date.now()+(/PerDay/i.test(info)?3600:delay+1)*1000;
      if(++limits>keys.length*3)throw new Error(quota);
    }
    else if(r.status>=500&&++fails<=3)await sleep(3000);
    else throw new Error(last);
  }
}
$('loadModels').onclick=async()=>{
  $('setMsg').textContent='جارٍ الجلب…';abort=new AbortController();
  try{
    let token='',names=[];
    do{const j=await call('keysText',`/models?pageSize=1000${token?'&pageToken='+encodeURIComponent(token):''}`);
      names.push(...(j.models||[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.replace('models/','')));token=j.nextPageToken}while(token);
    store.set('models',names);fillModels();$('setMsg').textContent=`تم حفظ ${names.length} نموذج. اختر منها.`;
  }catch(e){$('setMsg').textContent=e.message}
};

/* ---------- ذاكرة الأصوات ---------- */
const db=new Promise(res=>{try{const o=indexedDB.open('yw',2);o.onupgradeneeded=()=>{const n=o.result.objectStoreNames;if(!n.contains('a'))o.result.createObjectStore('a');if(!n.contains('p'))o.result.createObjectStore('p',{keyPath:'id'})};o.onsuccess=()=>res(o.result);o.onerror=()=>res(null)}catch{res(null)}});
async function idb(name,mode,fn){const d=await db;if(!d)return;return new Promise(res=>{try{const t=d.transaction(name,mode),q=fn(t.objectStore(name));t.oncomplete=()=>res(mode==='readonly'?q.result:true);t.onerror=t.onabort=()=>res()}catch{res()}})}
const cache=(key,val)=>idb('a',val?'readwrite':'readonly',s=>val?s.put(val,key):s.get(key));

let ctx;function audio(){ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();return ctx}
function wav(pcm,rate){const h=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF');h.setUint32(4,36+pcm.length,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,rate,true);h.setUint32(28,rate*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,pcm.length,true);
  return new Blob([h,pcm]).arrayBuffer()}
async function tts(text,voice,style){
  const model=$('ttsModel').value,key=[model,voice,style,text].join('|');
  let data=await cache(key);
  if(!data){
    const old=/2\.5|3\.1/.test(model);
    const part={text};if(!old&&style)part.speech_metadata={style};
    const j=await callTts(`/models/${model}:generateContent`,{contents:[{role:'user',parts:[part]}],
      generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:old?{prebuiltVoiceConfig:{voiceName:voice}}:{voice}}}});
    const d=j.candidates?.[0]?.content?.parts?.find(p=>p.inlineData)?.inlineData;
    if(!d)throw new Error('لم يرجع النموذج صوتاً. جرّب نموذج صوت آخر.');
    const bytes=Uint8Array.from(atob(d.data),c=>c.charCodeAt(0));
    const isWav=String.fromCharCode(...bytes.slice(0,4))==='RIFF';
    data=isWav?bytes.buffer:await wav(bytes,+(d.mimeType?.match(/rate=(\d+)/)?.[1]||24000));
    await cache(key,data);
  }
  return audio().decodeAudioData(data.slice(0));
}

/* ---------- السيناريو ---------- */
const EMO=['neutral','happy','angry','surprised','sleepy','sly'],ACT=['none','point','wave','shrug','jump','facepalm'];
async function writeScript(cast){
  const idea=$('idea').value.trim()||'موقف طريف من يوميات المدرسة الجزائرية في فترة الاختبارات';
  const prompt=`اكتب حواراً كوميدياً ساخراً لفيديو تيك توك بالدارجة الجزائرية بالحروف العربية.
الموقف: ${idea}
المكان: ${$('bg').selectedOptions[0].text}
الشخصيات: ${cast.map(c=>`${c.id} = ${c.name} (${c.trait})`).join('؛ ')}
عدد الجمل: حوالي ${$('len').value}، كل جملة قصيرة ومنطوقة.
القواعد: أول جملة تشد الانتباه فوراً، نكتة تتصاعد، ثم مفاجأة في الآخر. محتوى نظيف يناسب الأطفال، بلا تنمر ولا سب ولا سخرية من الشكل أو الأصل.
style وصف قصير بالإنجليزية لنبرة الجملة. title عنوان قصير جذاب. caption وصف للنشر مع سؤال للجمهور وهاشتاغات.`;
  const S=t=>({type:'STRING',...t});
  const j=await call('keysText',`/models/${$('textModel').value}:generateContent`,{contents:[{role:'user',parts:[{text:prompt}]}],
    generationConfig:{responseMimeType:'application/json',responseSchema:{type:'OBJECT',required:['title','caption','lines'],properties:{title:S(),caption:S(),
      lines:{type:'ARRAY',items:{type:'OBJECT',required:['speaker','text','emotion','action','style'],properties:{speaker:S({enum:cast.map(c=>c.id)}),text:S(),emotion:S({enum:EMO}),action:S({enum:ACT}),style:S()}}}}}}});
  const out=JSON.parse((j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join(''));
  out.lines=(out.lines||[]).filter(l=>l.text&&cast.some(c=>c.id===l.speaker));
  if(!out.lines.length)throw new Error('السيناريو فارغ، أعد المحاولة.');
  return out;
}
function editScript(script,cast){
  $('lines').innerHTML='';
  for(const l of script.lines){const d=document.createElement('div');d.className='line';d.innerHTML=`<b>${cast.find(c=>c.id===l.speaker).name}</b><textarea rows="2"></textarea>`;
    const t=d.querySelector('textarea');t.value=l.text;t.oninput=()=>{l.text=t.value;projPut()};$('lines').append(d)}
  $('editor').hidden=false;
  return new Promise((res,rej)=>{$('continue').onclick=()=>{audio();$('editor').hidden=true;res()};abort.signal.addEventListener('abort',()=>rej(new Error('تم الإيقاف')),{once:true})});
}

/* ---------- الرسم ---------- */
const cv=$('stage'),g=cv.getContext('2d');
const rr=(x,y,w,h,r,f)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill()};
const dot=(x,y,r,f)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=f;g.fill()};
const seg=(x1,y1,x2,y2,w,c)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=w;g.lineCap='round';g.strokeStyle=c;g.stroke()};
function background(type){
  const box=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};
  if(type==='class'){box(0,0,1080,1920,'#f4e3bd');box(90,600,900,420,'#8a5a2b');box(115,625,850,370,'#245c46');g.fillStyle='#ffffffcc';g.font='54px sans-serif';g.textAlign='center';g.fillText('اختبارات الفصل الأول',540,720);box(0,1450,1080,470,'#b9895a')}
  else if(type==='yard'){box(0,0,1080,1920,'#9fd8f5');box(60,640,960,810,'#f3d9a4');for(let x=130;x<900;x+=200){rr(x,740,130,170,60,'#4b7ea8');rr(x,1010,130,170,8,'#4b7ea8')}seg(80,1450,80,350,14,'#666');box(87,350,220,140,'#1a8f4c');box(197,350,110,140,'#fff');dot(197,420,34,'#d62839');dot(212,420,28,'#fff');box(0,1450,1080,470,'#c9b8a0')}
  else if(type==='street'){box(0,0,1080,1920,'#bfe3ff');[['#f6efe2',0,620],['#e9d5b3',360,520],['#f6efe2',720,700]].forEach(([c,x,y])=>{box(x,y,340,1450-y,c);for(let i=y+60;i<1200;i+=180)for(const dx of[50,200])rr(x+dx,i,90,110,40,'#2e6f9e')});box(0,1450,1080,130,'#c8c2b8');box(0,1580,1080,340,'#5c5c66');for(let x=40;x<1080;x+=260)box(x,1740,150,22,'#eee')}
  else{box(0,0,1080,1920,'#f7d9c4');box(640,560,320,330,'#7a4b2a');box(660,580,280,290,'#a8dcff');rr(90,1100,900,330,70,'#b5523b');rr(140,1210,800,220,40,'#cf6a50');box(0,1450,1080,470,'#d8b48a')}
}
function puppet(c,x,s,st,t){
  const {talk,mouth,emo,act}=st,sway=Math.sin(t*2+x)*6;
  const jump=talk&&act==='jump'?-Math.abs(Math.sin(t*9))*60:talk?-Math.abs(Math.sin(t*7))*14:0;
  g.save();g.translate(x,1500);g.scale(s,s);
  g.fillStyle='#0002';g.beginPath();g.ellipse(0,5,150,28,0,0,7);g.fill();
  g.translate(0,jump);
  seg(-45,-210,-55,-20,52,'#33415c');seg(45,-210,55,-20,52,'#33415c');rr(-100,-35,85,40,20,'#222');rr(15,-35,85,40,20,'#222');
  const w=c.chubby?240:c.scarf?230:190;rr(-w/2,-460,w,c.scarf?340:270,60,c.shirt);
  // الذراعان
  const w2=Math.sin(t*9);let L=[-165,-250],R=[165,-250];
  if(talk&&act==='point'){if(x>540)L=[-240,-440];else R=[240,-440]}
  else if(talk&&act==='wave')R=[190+w2*35,-580];
  else if(talk&&act==='shrug'){L=[-220,-430];R=[220,-430]}
  else if(talk&&act==='facepalm')R=[40,-560];
  else if(talk){L=[-185,-290+w2*30];R=[185,-290-w2*30]}
  const arm=(sx,[hx,hy])=>{seg(sx,-415,hx,hy,46,c.shirt);dot(hx,hy,29,c.skin)};
  arm(-w/2+20,L);if(!(talk&&act==='facepalm'))arm(w/2-20,R);
  // الرأس
  g.save();g.translate(0,-450);g.rotate((sway+(talk?Math.sin(t*5)*10:0))*.004);g.translate(0,-140);
  if(c.scarf){dot(0,0,178,c.hair);rr(-150,0,300,190,60,c.hair)}
  dot(0,0,145,c.skin);
  if(!c.scarf){g.fillStyle=c.hair;g.beginPath();g.arc(0,-12,150,Math.PI*1.03,Math.PI*1.97);g.quadraticCurveTo(0,-70,-149,-26);g.fill();
    if(c.spiky)for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*34-24,-135);g.lineTo(i*38,-200+Math.abs(i)*12);g.lineTo(i*34+24,-135);g.fill()}}
  const blink=(t+x/300)%3.4<.13;
  for(const k of[-1,1]){
    const ex=k*52;
    if(blink)seg(ex-24,-8,ex+24,-8,8,'#222');
    else{const h=emo==='surprised'?40:emo==='sleepy'?14:emo==='sly'?18:30;g.fillStyle='#fff';g.beginPath();g.ellipse(ex,-8,29,h,0,0,7);g.fill();dot(ex+(emo==='sly'?12:0),-8,Math.min(14,h),'#222')}
    if(emo==='happy'&&!blink)seg(ex-24,18,ex+24,18,7,c.skin);
    const [inner,outer]={angry:[-42,-70],surprised:[-82,-78],sleepy:[-48,-44],happy:[-66,-60],sly:k>0?[-80,-74]:[-46,-50]}[emo]||[-58,-58];
    seg(ex-k*26,inner,ex+k*28,outer,11,c.scarf?'#4a2a1a':c.hair);
    if(c.glasses){g.beginPath();g.arc(ex,-8,43,0,7);g.lineWidth=7;g.strokeStyle='#222';g.stroke()}
  }
  if(c.glasses)seg(-10,-10,10,-10,7,'#222');
  seg(0,8,-8,38,8,'#0003');
  if(mouth===0){g.beginPath();const bend=emo==='happy'||emo==='sly'?36:emo==='angry'?-26:8;g.moveTo(-38,76);g.quadraticCurveTo(0,76+bend,38,76-(emo==='sly'?14:0));g.lineWidth=9;g.strokeStyle='#5a1a1a';g.stroke()}
  else{const [mw,mh]=[[26,14],[40,28],[48,45]][mouth-1];g.save();g.beginPath();g.ellipse(0,82,mw,mh,0,0,7);g.fillStyle='#5a1a1a';g.fill();g.clip();rr(-mw,82-mh,mw*2,mh*.4,0,'#fff');dot(0,82+mh,mw*.65,'#e0656b');g.restore()}
  g.restore();
  if(talk&&act==='facepalm')arm(w/2-20,R);
  g.restore();
  g.save();g.font='bold 40px sans-serif';g.textAlign='center';g.direction='rtl';rr(x-80,1525,160,60,30,'#1d2b53cc');g.fillStyle='#fff';g.fillText(c.name,x,1568);g.restore();
}
function wrap(text,max){const lines=[''];for(const w of text.replace(/<[^>]*>/g,'').split(/\s+/)){const i=lines.length-1,n=(lines[i]+' '+w).trim();if(lines[i]&&g.measureText(n).width>max)lines.push(w);else lines[i]=n}return lines}
function caption(text,y,size,bg,fg){g.save();g.direction='rtl';g.textAlign='center';g.font=`bold ${size}px sans-serif`;const l=wrap(text,860),h=l.length*size*1.45+50;rr(60,y,960,h,40,bg);g.fillStyle=fg;l.forEach((s,i)=>g.fillText(s,540,y+25+size+i*size*1.45));g.restore()}
function frame(t,tl,cast,script,bg){
  background(bg);
  const cur=tl.find(s=>t>=s.start&&t<s.end),last=[...tl].reverse().find(s=>t>=s.start);
  const n=cast.length,s=[1,1.05,1,.82,.66][n],xs={1:[540],2:[290,790],3:[200,540,880],4:[150,410,670,930]}[n];
  cast.forEach((c,i)=>{
    const talk=!!cur&&cur.line.speaker===c.id;
    const a=talk?cur.env[Math.floor((t-cur.start)*30)]||0:0;
    const mouth=a<.08?0:a<.3?1:a<.65?2:3;
    puppet(c,xs[i],s,{talk,mouth,emo:talk?cur.line.emotion:'neutral',act:talk?cur.line.action:'none'},t);
  });
  if(t<2.5&&script.title)caption(script.title,150,64,'#e4572e','#fff');
  if(last&&t<last.end+.2)caption(last.line.text,420,52,'#ffffffee','#1d2b53');
}
function envelope(buf){const d=buf.getChannelData(0),step=Math.floor(buf.sampleRate/30),e=[];for(let i=0;i<d.length;i+=step){let s=0,n=Math.min(step,d.length-i);for(let j=0;j<n;j++)s+=d[i+j]**2;e.push(Math.sqrt(s/n))}const max=Math.max(...e,.001);return e.map(v=>v/max)}

/* ---------- التسجيل والحفظ ---------- */
let file;
function record(tl,cast,script,bg,total){
  const ac=audio(),dest=ac.createMediaStreamDestination();
  const stream=new MediaStream([...cv.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()]);
  const type=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:6e6}),chunks=[],sources=[];
  rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  return new Promise((res,rej)=>{
    let fail,timer;
    const stop=msg=>{fail=msg;if(rec.state!=='inactive')rec.stop()};
    const hidden=()=>document.hidden&&stop('توقف التسجيل لأنك غادرت التطبيق. أعد المحاولة وابقَ فيه.');
    const cancelled=()=>stop('تم الإيقاف');
    document.addEventListener('visibilitychange',hidden);abort.signal.addEventListener('abort',cancelled);
    rec.onstop=()=>{clearInterval(timer);sources.forEach(s=>{try{s.stop()}catch{}});stream.getTracks().forEach(x=>x.stop());document.removeEventListener('visibilitychange',hidden);abort.signal.removeEventListener('abort',cancelled);
      fail?rej(new Error(fail)):res(new Blob(chunks,{type:type.split(';')[0]}))};
    frame(0,tl,cast,script,bg);rec.start(1000);
    const t0=ac.currentTime+.15;
    for(const s of tl){const src=ac.createBufferSource();src.buffer=s.buf;src.connect(dest);src.connect(ac.destination);src.start(t0+s.start);sources.push(src)}
    timer=setInterval(()=>{const t=Math.max(0,ac.currentTime-t0);frame(t,tl,cast,script,bg);$('status').textContent=`تسجيل ${Math.min(t,total).toFixed(0)} / ${total.toFixed(0)} ثانية — أبقِ الشاشة مفتوحة`;if(t>=total)stop()},1000/30);
  });
}
function download(){const a=document.createElement('a');a.href=$('video').src;a.download=file.name;document.body.append(a);a.click();a.remove()}
$('save').onclick=download;
$('share').onclick=async()=>{if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]})}catch{}else alert('المشاركة غير مدعومة هنا، استعمل زر الحفظ.')};

/* ---------- خطوات الإنتاج ---------- */
function step(i){document.querySelectorAll('#steps li').forEach((li,n)=>{li.className=n<i?'done':n===i?'on':''})}
function demoVoice(text,pitch){const ac=audio(),dur=Math.max(1.4,text.length*.07),b=ac.createBuffer(1,Math.floor(dur*ac.sampleRate),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++){const t=i/ac.sampleRate;d[i]=Math.sin(2*Math.PI*pitch*t+Math.sin(t*30)*3)*Math.max(0,Math.sin(t*17))*.15}return b}
const DEMO={title:'رابح والاختبار 😂',caption:'شكون فيكم كيما رابح؟ 😂 #يوميات_تلميذ #الجزائر',lines:[
 {speaker:'amine',text:'رابح، راجعت للاختبار تاع اليوم؟',emotion:'surprised',action:'point'},
 {speaker:'rabah',text:'اختبار؟ أنا قلت غدوة نبدا نراجع',emotion:'sleepy',action:'shrug'},
 {speaker:'samir',text:'ما تخافش، والله غير شفت الأسئلة بعيني',emotion:'sly',action:'wave'},
 {speaker:'rabah',text:'صح؟ واش فيها؟',emotion:'happy',action:'jump'},
 {speaker:'samir',text:'فيها... أسئلة!',emotion:'sly',action:'shrug'},
 {speaker:'amine',text:'علمياً، راكم رحتو فيها',emotion:'neutral',action:'facepalm'}]};

async function produce(isDemo,resume){
  audio();abort=new AbortController();
  let cast=isDemo?CHARS.slice(0,3):CHARS.filter(c=>c.on);
  if(resume)cast=CHARS.filter(c=>cast.includes(c)||proj.script.lines.some(l=>l.speaker===c.id));
  if(cast.length<2)return alert('اختر شخصيتين على الأقل.');
  const lockUi=v=>['produce','demo','resume','ideas','openProjects','saveProj','newProj'].forEach(id=>$(id).disabled=v);
  lockUi(true);$('progress').hidden=false;$('cancel').hidden=false;$('result').hidden=true;$('editor').hidden=true;
  let lock;
  try{
    const bg=$('bg').value;
    step(0);$('status').textContent='جارٍ كتابة السيناريو…';
    if(!isDemo){
      if(!resume&&proj?.script)proj=null; // لا نكتب فوق مشروع سابق
      if(!resume){formToProj();await projPut()}
    }
    const script=isDemo?structuredClone(DEMO):resume?proj.script:await writeScript(cast);
    if(!isDemo){proj.script=script;formToProj();await projPut();refreshResume()}
    if(!isDemo&&$('review').checked){$('status').textContent='عدّل الجمل ثم اضغط تابع.';await editScript(script,cast)}
    step(1);
    const lines=script.lines.filter(l=>l.text.trim());
    pool.forEach(v=>v.dead=false);
    const workers=isDemo?1:Math.max(1,Math.min(voiceKeys().length,8,lines.length)),bufs=[];
    let next=0,done=0,failed;
    const show=()=>$('status').textContent=`الأصوات: ${done} من ${lines.length}`+(workers>1?` (${workers} طلبات في وقت واحد)`:'');
    show();
    await Promise.all(Array.from({length:workers},async()=>{
      while(!failed&&next<lines.length){
        const i=next++,line=lines[i],c=cast.find(x=>x.id===line.speaker);
        try{bufs[i]=isDemo?demoVoice(line.text,{amine:240,samir:320,rabah:150}[c.id]):await tts(line.text,c.voice,line.style||'');done++;show()}
        catch(e){failed=failed||e}
      }
    }));
    if(abort.signal.aborted)throw new Error('تم الإيقاف');
    if(failed)throw failed;
    let at=.6;const tl=lines.map((line,i)=>{const buf=bufs[i],start=at;at+=buf.duration+.25;return {line,buf,env:envelope(buf),start,end:start+buf.duration}});
    step(2);cv.classList.add('show');cv.scrollIntoView({block:'center'});
    try{lock=await navigator.wakeLock?.request('screen')}catch{}
    await audio().resume();
    const blob=await record(tl,cast,script,bg,at+1);
    step(3);cv.classList.remove('show');
    if(!isDemo){proj.video=blob;await projPut();refreshResume()}
    showVideo(blob);if(isDemo)$('caption').value=script.caption;
    download();step(4);
    $('status').textContent='✅ تم. تجد الفيديو في مجلد التنزيلات.';$('result').scrollIntoView();
  }catch(e){cv.classList.remove('show');$('editor').hidden=true;$('status').textContent='⚠️ '+(e.name==='AbortError'?'تم الإيقاف':e.message)}
  lock?.release();lockUi(false);$('cancel').hidden=true;
}
$('produce').onclick=()=>produce(false);
$('demo').onclick=()=>produce(true);
$('resume').onclick=()=>produce(false,true);
$('cancel').onclick=()=>abort.abort();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
