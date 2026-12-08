/* حفظ المشاريع واستكمالها (IndexedDB) */
let proj=null;
const projAll=async()=>(await idb('p','readonly',s=>s.getAll())||[]).sort((a,b)=>b.updated-a.updated);
const projPut=async()=>{proj.updated=Date.now();const ok=await idb('p','readwrite',s=>s.put(proj));if(!ok)$('projMsg').textContent='⚠️ تعذر الحفظ، قد تكون ذاكرة الهاتف ممتلئة.';return ok};
function formToProj(){
  proj=proj||{id:Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
  Object.assign(proj,{idea:$('idea').value,bg:$('bg').value,len:$('len').value,cast:CHARS.filter(c=>c.on).map(c=>c.id),voices:Object.fromEntries(CHARS.map(c=>[c.id,c.voice]))});
  proj.name=proj.script?.title||proj.idea.trim().slice(0,40)||'مشروع بلا عنوان';
}
function syncChars(){document.querySelectorAll('#chars .char').forEach((d,i)=>{d.querySelector('input').checked=CHARS[i].on;d.querySelector('select').value=CHARS[i].voice});saveChars()}
function showVideo(blob){
  const ext=blob.type.includes('mp4')?'mp4':'webm';file=new File([blob],`yawmiyat-${Date.now()}.${ext}`,{type:blob.type});
  URL.revokeObjectURL($('video').src);$('video').src=URL.createObjectURL(blob);$('caption').value=proj?.script?.caption||'';$('result').hidden=false;
}
function refreshResume(){$('resume').hidden=!proj?.script;$('resume').textContent=proj?.video?'🔁 أعد إنتاج الفيديو بنفس السيناريو':'▶️ استكمال المشروع'}
function newProject(){proj=null;$('idea').value='';$('result').hidden=true;$('progress').hidden=true;refreshResume();$('projMsg').textContent=''}
function openProject(p){
  proj=p;$('idea').value=p.idea;$('bg').value=p.bg;$('len').value=p.len;
  CHARS.forEach(c=>{c.on=p.cast.includes(c.id);c.voice=p.voices[c.id]||c.voice});syncChars();
  $('progress').hidden=true;$('result').hidden=true;if(p.video)showVideo(p.video);refreshResume();
  $('projMsg').textContent=`مفتوح: ${p.name}`;$('projects').close();scrollTo(0,0);
}
async function listProjects(){
  const all=await projAll(),box=$('projList');box.textContent=all.length?'':'لا توجد مشاريع محفوظة بعد.';
  for(const p of all){
    const d=document.createElement('div');d.className='proj';
    d.innerHTML='<div><b></b><small></small></div><button class="ghost">فتح</button><button class="ghost">🗑️</button>';
    d.querySelector('b').textContent=p.name;
    d.querySelector('small').textContent=`${p.video?'✅ مكتمل':p.script?'⏸️ سيناريو جاهز':'📝 مسودة'} · ${new Date(p.updated).toLocaleDateString('fr-DZ')}`;
    const [open,del]=d.querySelectorAll('button');open.onclick=()=>openProject(p);del.setAttribute('aria-label','حذف');
    del.onclick=async()=>{if(!confirm(`حذف «${p.name}»؟`))return;await idb('p','readwrite',s=>s.delete(p.id));if(proj?.id===p.id)newProject();listProjects()};
    box.append(d);
  }
}
$('openProjects').onclick=()=>{listProjects();$('projects').showModal()};
$('closeProjects').onclick=()=>$('projects').close();
$('newProj').onclick=newProject;
$('saveProj').onclick=async()=>{formToProj();if(await projPut())$('projMsg').textContent='✅ حُفظ المشروع.';navigator.storage?.persist?.()};

/* قائمة الأفكار */
for(const [i,[group,title]] of IDEAS.entries()){
  let g=[...$('ideas').querySelectorAll('optgroup')].find(o=>o.label===group);
  if(!g){g=document.createElement('optgroup');g.label=group;$('ideas').append(g)}
  g.append(new Option(`${i+1}. ${title}`,i));
}
$('ideas').onchange=()=>{
  if($('ideas').value==='')return;const [,, text,mom]=IDEAS[$('ideas').value];
  newProject();$('idea').value=text;CHARS.find(c=>c.id==='mama').on=!!mom;syncChars();$('ideas').value='';
};
