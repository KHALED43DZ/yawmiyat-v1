/* تركيب الدمى الخشبية وتحريكها */
const IMG={};
const NAMES=['amine','samir','rabah','mama'],PARTN=['head','torso','upL','upR','foreL','foreR','legL','legR'];
const FILES_IMG=[...NAMES.flatMap(c=>PARTN.map(p=>`${c}-${p}`)),'amine-glasses',...Object.keys(PUPPETS.eyes).map(e=>'e_'+e),'m0','m1','m2','m3','mO','smile','frown','smirk',...['class','yard','street','home','gate'].map(b=>'bg-'+b)];
let assetsPromise;
function loadAssets(){
  assetsPromise=assetsPromise||Promise.all(FILES_IMG.map(n=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>{IMG[n]=i;res()};i.onerror=()=>rej(new Error('تعذر تحميل الصورة: '+n));i.src=`assets/${n}.webp`})))
    .catch(e=>{assetsPromise=null;throw e});
  return assetsPromise;
}
function background(type){g.drawImage(IMG['bg-'+type]||IMG['bg-class'],0,0,1080,1920)}
const part=(n,[px,py],sc)=>g.drawImage(IMG[n],-px*sc,-py*sc,IMG[n].width*sc,IMG[n].height*sc);
function at(x,y,deg,fn){g.save();g.translate(x,y);g.rotate(deg*Math.PI/180);fn();g.restore()}
const DEG=180/Math.PI,ARM=.68,FORE=180;
const MOOD={neutral:'m0',happy:'smile',angry:'frown',surprised:'mO',sleepy:'m0',sly:'smirk',sad:'frown'};

function puppet(c,x,s,st,t){
  const P=PUPPETS[c.id],{talk,mouth,emo,act}=st,seed=x/170;
  if(c.id==='mama')s*=1.06;
  const jump=talk&&act==='jump'?-Math.abs(Math.sin(t*8))*70:talk?-Math.abs(Math.sin(t*6))*10:0;
  g.fillStyle='#0003';g.beginPath();g.ellipse(x,1650,170*s,26*s,0,0,7);g.fill();
  g.save();g.translate(x,1650-232*s+jump*s);g.scale(s,s);
  const T=P.torso,H=P.head,breathe=Math.sin(t*2.2+seed)*2.5;
  const [cx,cy,k]=H.face,neckY=T.neck[1];
  for(const [side,dir] of [['L',-1],['R',1]])at(dir*T.hip,-20,0,()=>part(`${c.id}-leg${side}`,P['leg'+side].piv,.72));
  g.translate(0,breathe);
  part(`${c.id}-torso`,T.piv,1);

  // الذراع التي تشير تكون نحو وسط الشاشة
  const active=x>540?'L':'R';
  const arm=side=>{
    const sg=side==='L'?1:-1,U=P['up'+side],S=[-sg*T.sh[0],T.sh[1]];
    const dx=U.end[0]-U.piv[0],dy=U.end[1]-U.piv[1],len=Math.hypot(dx,dy)*ARM,rest=Math.atan2(Math.abs(dx),dy)*DEG;
    let a=rest+2,f=4;
    if(talk){
      const wob=Math.sin(t*5+sg);
      if(act==='none'){a+=wob*5;f+=10+wob*10}
      if(act==='point'&&side===active){a=60;f=96}
      if(act==='wave'&&side===active){a=45;f=168+Math.sin(t*10)*18}
      if(act==='shrug'){a=38;f=105}
      if(act==='jump'){a=110;f=150}
      if(act==='facepalm'&&side===active){
        const tx=-sg*20,ty=neckY+(cy-31-H.piv[1])*.85,out=-sg*(tx-S[0]),down=ty-S[1],d=Math.hypot(out,down);
        const base=Math.atan2(out,down),delta=Math.acos(Math.max(-1,Math.min(1,(len*len+d*d-FORE*FORE)/(2*len*d))));
        const norm=v=>((v*DEG+540)%360)-180;
        a=[norm(base+delta),norm(base-delta)].sort((p,q)=>q-p)[0];
        const ex=S[0]-sg*Math.sin(a/DEG)*len,ey=S[1]+Math.cos(a/DEG)*len;
        f=Math.atan2(-sg*(tx-ex),ty-ey)*DEG;
      }
    }
    const E=[S[0]-sg*Math.sin(a/DEG)*len,S[1]+Math.cos(a/DEG)*len];
    return {fore:()=>at(E[0],E[1],sg*f,()=>part(`${c.id}-fore${side}`,P['fore'+side].piv,ARM)),
            up:()=>at(S[0],S[1],sg*(a-rest),()=>part(`${c.id}-up${side}`,U.piv,ARM))};
  };
  const front=talk&&act==='facepalm';
  const arms={L:arm('L'),R:arm('R')};
  for(const side of ['L','R']){if(!(front&&side===active))arms[side].fore();arms[side].up()}

  at(0,neckY,Math.sin(t*1.7+seed)*1.5+(talk?Math.sin(t*4.3)*2.5:0),()=>{
    g.scale(.85,.85);part(`${c.id}-head`,H.piv,1);
    const fx=cx-H.piv[0],fy=cy-H.piv[1];
    // العينان: كل عين على حدة
    const blink=(t+seed)%3.6<.13&&emo!=='happy'&&emo!=='sleepy';
    const name=blink?'closed':(PUPPETS.eyes[emo]?emo:'neutral'),im=IMG['e_'+name],E=PUPPETS.eyes[name];
    const es=(c.id==='amine'?.7:.76)*k,gap=72*k,shift=c.id==='amine'?3:0;
    for(const i of [0,1]){
      const ax=E.mid+(i?68:-68),ex=fx+shift+(i?gap:-gap),ey=fy-77*k;
      g.drawImage(im,i*E.mid,0,E.mid,im.height,ex+(i*E.mid-ax)*es,ey-E.row*es,E.mid*es,im.height*es);
    }
    if(c.id==='amine')part('amine-glasses',H.piv,1);
    const m=IMG[talk?['m0','m1','m2','m3'][mouth]:MOOD[emo]||'m0'],ms=.43*k;
    g.drawImage(m,fx-m.width*ms/2,fy+27*k-m.height*ms/2,m.width*ms,m.height*ms);
  });
  if(front)arms[active].fore();
  g.restore();
}
