"use strict";
{
/* ---------- 內容在 data.js（window.DATA、window.SAYS）---------- */
const D=window.DATA, SAY=window.SAYS, LS=window.READY||Object.keys(D);  // READY：查對完、可以玩的課
const NEED = 9;            // 每個部件要收集幾顆
const GEMS = ["heart","star","drop","flower","butterfly"];
const STICK = ["cake","tiara","unicorn","rainbow","teapot","kitten","wand","ballet","chest","balloon","mushroom","swan"];
const N = 6, $ = (s,r=document)=>r.querySelector(s);
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const shuffle = a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// 抽完整副牌才重來，不會連著重複
const bag = list=>{let b=[],last;return ()=>{if(!b.length){b=shuffle(list);if(b.length>1&&b[b.length-1]===last)b.unshift(b.pop())}return last=b.pop()}};

/* ---------- 存檔 ---------- */
const KEY="gem-garden-final-v1";
const save=Object.assign({done:{},sel:"8",miss:{},stickers:[],pos:{},sid:0,music:true,voice:true,open:false,how:0},(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}})());
if(!LS.includes(save.sel)&&save.sel!=="all")save.sel=LS[0];
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}};
// 第 7、11、12 課的關卡換過順序：舊存檔裡兩個字都玩過的關卡才算過關。save.st3：沒有=第一版的順序，1=12/30 的順序，2=現在
const ST12="指曲 伸首 掌身 撥波 作詩 脖肚 倒念 浮項 隻體", OLDST=save.st3?{"11":"立刻 閒門 闖馬 聞耳 間閃 問力 怪巴 主播 報竟 東西 扇底","12":ST12}:{"7":"郊節 味食 清活 便當 筒盒 奇南 香樣 保平 客安","11":"閒門 闖馬 聞耳 間立 閃力 問巴 怪主 播報 竟東 刻西 扇底","12":ST12};
if((save.st3||0)<2){ for(const n in OLDST)if(D[n]){ const got=new Set(OLDST[n].split(" ").filter((_,i)=>save.done[n+"-"+i]).join("")); D[n].st.forEach((x,i)=>{ if(got.has(x[0])&&got.has(x[1]))save.done[n+"-"+i]=1; else delete save.done[n+"-"+i] }) } save.st3=2; store() }

/* ---------- 聲音 ---------- */
const LEN={garden:57.6,match1:128*60/126,match2:112*60/108,write:96*60/76};
const snd={ctx:null,buf:{},cur:null,name:"",v:null,vEnd:0,
 start(){ if(this.ctx){ if(this.ctx.state!=="running")this.ctx.resume().catch(()=>{}); return }
  const A=window.AudioContext||window.webkitAudioContext; if(!A)return;
  try{ if(navigator.audioSession)navigator.audioSession.type="playback" }catch{}
  this.ctx=new A(); this.ctx.resume().catch(()=>{});
  this.mg=this.ctx.createGain(); this.mg.gain.value=save.music?.5:0; this.mg.connect(this.ctx.destination);
  this.sg=this.ctx.createGain(); this.sg.gain.value=.6; this.sg.connect(this.ctx.destination);
  this.vg=this.ctx.createGain(); this.vg.gain.value=1.25; this.vg.connect(this.ctx.destination);
  for(const k of ["swap","no","tap","collect","fuse","sticker","win",...Array.from({length:8},(_,i)=>"pop"+i),...Array.from({length:8},(_,i)=>"ink"+i)])this.get("sfx/"+k);
 },
 // 語音和音效裝在幾個 JSON 檔裡（window.PACK：名稱 → 檔案；檔案內容：名稱 → base64 的 mp3），用到才取出那一句
 pk:{},raw(p){ const f=(window.PACK||{})[p]; if(!f)return fetch(p+".mp3").then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()});
  return (this.pk[f]||(this.pk[f]=fetch(f).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete this.pk[f];throw e}))).then(o=>{ const t=atob(o[p]), u=new Uint8Array(t.length); for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i); return u.buffer }) },
 get(p){ if(!this.ctx)return Promise.resolve(null);
  return this.buf[p]||(this.buf[p]=this.raw(p).then(b=>new Promise((ok,no)=>this.ctx.decodeAudioData(b,ok,no))).catch(e=>{console.warn("sound",p,e);delete this.buf[p];return null})) },
 async fx(k,vol=1){ const b=await this.get("sfx/"+k); if(!b)return; const s=this.ctx.createBufferSource(),g=this.ctx.createGain(); g.gain.value=vol; s.buffer=b; s.connect(g).connect(this.sg); s.start() },
 async music(k){ if(this.name===k)return; this.name=k; if(!this.ctx||!save.music)return;
  const b=await this.get("music/"+k); if(this.name!==k||!b||!save.music)return; const t=this.ctx.currentTime;
  if(this.cur){ const o=this.cur; o.g.gain.setTargetAtTime(0,t,.25); o.s.stop(t+1.2) }
  const s=this.ctx.createBufferSource(),g=this.ctx.createGain(); s.buffer=b; s.loop=true;
  const extra=Math.max(0,b.duration-LEN[k]), st=extra>.01?Math.min(.0251,extra):0; s.loopStart=st; s.loopEnd=Math.min(b.duration,st+LEN[k]);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+.8); s.connect(g).connect(this.mg); s.start(0,st); this.cur={s,g};
  for(const p in this.buf)if(p.startsWith("music/")&&p!=="music/"+k)delete this.buf[p] },
 setMusic(on){ save.music=on; store(); if(!this.ctx)return; this.mg.gain.value=on?.5:0; if(on){const k=this.name;this.name="";this.music(k||"garden")}else if(this.cur){this.cur.s.stop();this.cur=null} },
 // 換句子：舊的 60 毫秒淡出，再空 200 毫秒，新的才開始，兩句不會黏在一起
 hush(){ if(this.v){const t=this.ctx.currentTime; try{this.v.onended=null; if(t>=this.va){ this.vn.gain.setValueAtTime(1,t); this.vn.gain.linearRampToValueAtTime(0,t+.06); this.v.stop(t+.07); this.quiet=t+.27 } else this.v.stop()}catch{} this.v=null; this.duck(false); this.vr&&this.vr(); this.vr=null} this.vq=(this.vq||0)+1 },
 duck(on){ if(this.ctx&&save.music)this.mg.gain.setTargetAtTime(on?.16:.5,this.ctx.currentTime,.12) },
 // 念完才 resolve；新的一句會打斷舊的
 async say(k){ if(this.v&&this.vk===k&&this.ctx.currentTime-this.va<.8)return this.vp;   /* 連點喇叭：剛開始念的同一句不重來 */
  this.hush(); if(!save.voice||!this.ctx)return; const q=this.vq, b=await this.get("voice/"+k); if(q!==this.vq||!b)return;
  this.vk=k; return this.vp=new Promise(r=>{ const s=this.ctx.createBufferSource(); const g=this.ctx.createGain(), at=Math.max(this.ctx.currentTime,this.quiet||0); s.buffer=b; s.connect(g).connect(this.vg); this.v=s; this.vn=g; this.va=at; this.vr=r; this.duck(true);
   s.onended=()=>{ if(this.v===s){this.v=null;this.duck(false);this.vr=null} r() }; s.start(at); setTimeout(r,(at-this.ctx.currentTime+b.duration)*1000+600) }) }
};
const praise=bag(["p1","p2","p3","p4","p5","p6","p7","p8"]), doneSay=bag(["d1","d2","d3"]), retry=bag(["r1","r2","r3"]);

/* ---------- 亮片 ---------- */
const fx={c:$("#fx"),p:[],on:false,
 size(){ const d=Math.min(devicePixelRatio||1,2); this.c.width=innerWidth*d; this.c.height=innerHeight*d; this.d=d },
 burst(x,y,n=12,cols=["#ffd86b","#ff9cc6","#bfa0ff","#8fe3d0","#fff"],pow=5){ if(calm)n=Math.min(n,4);
  for(let i=0;i<n;i++){const a=Math.random()*6.283,s=(.4+Math.random())*pow; this.p.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2,r:4+Math.random()*7,a:Math.random()*6,l:1,c:cols[Math.random()*cols.length|0]})}
  if(!this.on){this.on=true;requestAnimationFrame(()=>this.tick())} },
 tick(){ const g=this.c.getContext("2d"); g.setTransform(this.d,0,0,this.d,0,0); g.clearRect(0,0,innerWidth,innerHeight);
  this.p=this.p.filter(q=>(q.l-=.022)>0); for(const q of this.p){ q.x+=q.vx;q.y+=q.vy;q.vy+=.16;q.a+=.1; g.save();g.translate(q.x,q.y);g.rotate(q.a);g.globalAlpha=Math.min(1,q.l*1.6);g.fillStyle=q.c;g.beginPath();
   for(let i=0;i<8;i++){const r=i%2?q.r*.38:q.r;g.lineTo(Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r)} g.fill();g.restore() }
  if(this.p.length)requestAnimationFrame(()=>this.tick()); else this.on=false },
 rain(){ let k=0; const t=setInterval(()=>{this.burst(innerWidth*(.1+Math.random()*.8),innerHeight*(.1+Math.random()*.35),10); if(++k>12)clearInterval(t)},130) },
 at(el,n,pow){ const r=el.getBoundingClientRect(); this.burst(r.left+r.width/2,r.top+r.height/2,n,undefined,pow) }
};

/* ---------- 共用畫面 ---------- */
const zh=(c,z)=>{ if(!z)return `<span class="zu pn">${c}</span>`; const light=z.includes("˙"), m=z.match(/[ˊˇˋ]/), b=[...z.replace(/[˙ˊˇˋ]/g,"")];
 return `<span class="zu">${c}<span class="zy"><b>${light?"<span>˙</span>":""}${b.map(x=>`<span>${x}</span>`).join("")}</b><i>${m?m[0]:""}</i></span></span>` };
const glue=a=>a.reduce((o,h)=>{ if(h.startsWith('<span class="zu pn"')&&o.length)o.push(`<span class="nb">${o.pop()}${h}</span>`); else if(h)o.push(h); return o },[]).join("");   // 標點跟著前一個字，不會跑到行首
const sent=(t,z)=>glue([...t].map((c,j)=>zh(c,z[j])));
const wordHtml=d=>[...d.w].map((x,j)=>`<span${j===d.i?' class="t"':""}>${zh(x,d.z[j])}</span>`).join("");
const gemHtml=(t,label="")=>`<div class="g" style="background-image:url(img/gem_${GEMS[t]}.webp)">${label}</div>`;
let screen="home";
const show=s=>{ screen=s; for(const e of document.querySelectorAll(".scr"))e.classList.toggle("on",e.id===s); $("#app").classList.toggle("dim",s==="play"||s==="write"||s==="quiz"); layout() };
const over=h=>{ const o=$("#ov"); o.innerHTML=h; o.classList.toggle("on",!!h); return o };
let run=0;                 // 離開關卡就 +1，讓還在等待的動畫作廢
let played=0;

/* ---------- 題庫：同一輪不重複，全部做完才從頭來過 ---------- */
// save.cnt 記每一題做過幾次，關卡、各課複習、總複習共用。每次都從「做過最少次」的題目裡抽，所以一輪沒做完不會重複。
const ALL={}; for(const n of LS)for(const q of D[n].q){ q.L=n; ALL[q.id]=q }
const GROUP={pick:["pick","cnt"],rad:["rad","fam"],poly:["poly"],typo:["typo"],cloze:["cloze"],rid:["rid"],idiom:["idiom"],chain:["chain"],read:["read"],ox:["ox"]};
const missOf=id=>id in save.miss?save.miss[id]:(ALL[id]?[0,2,1,3][ALL[id].m||0]:0);   // m：1 要多練、2 也要練、3 最先練
if(!save.cnt){ save.cnt={}; for(const id in save.miss)if(ALL[id]||id.startsWith("w-"))save.cnt[id]=1; delete save.bag; delete save.last }   // 舊存檔：回答過的題目算做過一次
save.recent=(save.recent||[]).filter(id=>ALL[id]); save.redo=(save.redo||[]).filter(id=>ALL[id]);
const cntOf=id=>save.cnt[id]||0;
const charOf=q=>q.c||(["pick","typo","rid"].includes(q.k)?q.a:q.k==="poly"?[...q.w][q.i[0]]:q.k==="cloze"&&q.n===1?q.a:"");   // 這一題在考哪個字
const charMiss=()=>{ const m={}; for(const id in ALL){ if(!charOf(ALL[id]))continue; const c=ALL[id].L+charOf(ALL[id]); m[c]=Math.max(m[c]||0,missOf(id)) } return q=>charOf(q)?m[q.L+charOf(q)]||0:missOf(q.id) };
const inScope=L=>Object.values(ALL).filter(q=>L==="all"||q.L===L);
// 從 pool 抽 n 題；kinds 是這一關的題型，不夠就用同一課其他沒做過的題型補
function draw_(pool,kinds,n){ const hot=charMiss(), out=[], has=q=>out.includes(q), clash=q=>out.some(o=>charOf(q)&&charOf(o)===charOf(q)&&o.L===q.L||(o.w||o.t||0)===(q.w||q.t));
 const lv=q=>cntOf(q.id)+(has(q)?1:0), want=q=>!kinds||kinds.includes(q.k);
 const future={}; if(kinds)D[pool[0].L].st.forEach((s,i)=>{ if(!save.done[pool[0].L+"-"+i])future[s[2]]=(future[s[2]]||0)+4 });
 while(out.length<Math.min(n,pool.length)){
  const min=Math.min(...pool.map(lv)); let c=pool.filter(q=>lv(q)===min&&!has(q)); const at=q=>save.recent.indexOf(q.id), fresh=c.filter(q=>at(q)<0); c=fresh.length?fresh:c.sort((x,y)=>at(x)-at(y)).slice(0,Math.ceil(c.length/2));   // 跨過重新洗牌的地方也不連著重複
  let k=c.filter(want); if(!k.length&&kinds){ const left={}; for(const q of c){ const g=Object.keys(GROUP).find(g=>GROUP[g].includes(q.k)); (left[g]=left[g]||[]).push(q) } const g=Object.keys(left).sort((a,b)=>left[b].length-(future[b]||0)-left[a].length+(future[a]||0))[0]; k=left[g] } else if(!k.length)k=c;
  const apart=k.filter(q=>!clash(q)); if(apart.length)k=apart;
  k=shuffle(k); if(out.length<Math.ceil(n/2))k.sort((a,b)=>hot(b)-hot(a)); out.push(k[0]) }
 return shuffle(out).sort((a,b)=>cntOf(a.id)-cntOf(b.id)) }   // 這一輪還沒做過的先問
// 「錯過的題目」：原題在這裡再出現；錯過的題全部輪過一次才從頭來
function drawMissed(n){ const p=Object.values(ALL).filter(q=>missOf(q.id)>0&&q.k!=="idiom"), out=[]; const go=()=>{ for(const q of shuffle(p.filter(q=>!save.redo.includes(q.id)&&!out.includes(q))).sort((a,b)=>missOf(b.id)-missOf(a.id)))if(out.length<n){ out.push(q); save.redo.push(q.id) } };
 go(); if(out.length<n){ save.redo=out.map(q=>q.id); go() } store(); if(out.length<n)out.push(...draw_(inScope("all").filter(q=>!out.includes(q)),null,n-out.length)); return out }
// 答完才算做過；這一輪已經做過的（從「錯過的題目」再出現）不重算，下一輪照樣會出
function finish(q,redo){ const min=Math.min(...inScope(q.L).filter(x=>x.k!=="idiom"||q.k==="idiom").map(x=>cntOf(x.id))); if(!redo||cntOf(q.id)<=min)save.cnt[q.id]=cntOf(q.id)+1; save.recent=[...save.recent.filter(i=>i!==q.id),q.id].slice(-12) }
const mark=(id,ok)=>{ const v=Math.max(0,Math.min(4,missOf(id)+(ok?-1:2))); save.miss[id]=v; if(ALL[id])finish(ALL[id],S&&S.review==="miss"); store() };
// 答錯的字：換同一個字的另一題再考一次（沒做過的才用），沒有就留到「錯過的題目」
const sibling=q=>{ const c=charOf(q), same=x=>["chain","read","ox"].includes(q.k)?x.k===q.k:c&&charOf(x)===c; const p=inScope(q.L), min=Math.min(...p.map(x=>cntOf(x.id))); return shuffle(p.filter(x=>x!==q&&same(x)&&cntOf(x.id)===min&&!Q.list.includes(x)))[0]||null };   // 接龍和讀題：換同一種題目再練一次

/* ---------- 首頁 ---------- */
const doneIn=L=>D[L].st.filter((_,i)=>save.done[L+"-"+i]).length;
const nextStage=L=>{ for(let i=0;i<D[L].st.length;i++)if(!save.done[L+"-"+i])return i; return -1 };
const unlocked=(L,i)=>save.open||i===0||save.done[L+"-"+i]||save.done[L+"-"+(i-1)];
const btn=(cls,html,label,f)=>{ const b=document.createElement("button"); b.className=cls; b.innerHTML=html; if(label)b.setAttribute("aria-label",label); b.onclick=()=>{snd.start();snd.fx("tap");f()}; return b };
function home(){ run++; snd.hush(); over(""); const L=save.sel, T=$("#tabs"), P=$("#path"); T.innerHTML=""; P.innerHTML="";
 for(const n of [...LS,"all"]){ const full=n!=="all"&&doneIn(n)===D[n].st.length; const b=btn("tab"+(n===L?" on":"")+(full?" full":"")+(n==="all"?" wide":""),n==="all"?"總複習":n,n==="all"?"總複習":`第 ${n} 課`,()=>{ save.sel=n; store(); home() }); T.append(b) }
 P.className="path"+(L==="all"?" few":"");
 if(L==="all"){ $("#ltitle").textContent=LS.length>1?`第 ${LS[0]} 到 ${LS[LS.length-1]} 課一起複習`:`第 ${LS[0]} 課總複習`;
  for(const [k,t] of [["miss","錯過的題目"],["mix","全部混在一起"],["chain","語詞接龍"],["read","讀題"],["ox","對還是不對"],["idiom","成語"]])P.append(btn("node rev",t,t,()=>review("all",k)));
  $("#b-go").textContent="開始複習" }
 else { const d=D[L], nx=nextStage(L); $("#ltitle").textContent=`第 ${L} 課　${d.t}`;
  d.st.forEach((s,i)=>{ const ok=unlocked(L,i), b=btn("node"+(save.done[L+"-"+i]?" done":"")+(i===nx?" now":"")+(ok?"":" lock"),s[0]+s[1],`第 ${i+1} 關 ${s[0]}${s[1]}`,()=>stage(L,i)); b.disabled=!ok; P.append(b) });
  P.append(btn("node rev",'<img src="img/st_chest.webp" alt="">複習',"複習寶箱",()=>review(L,"mix")));
  $("#b-go").textContent=doneIn(L)?(nx<0?"打開複習寶箱":"玩下一關"):"開始玩" }
 show("home"); snd.music("garden") }
const ORDER=["8","7","11","10","9","12"].filter(n=>LS.includes(n));   // 玩的順序
const goOn=()=>{ if(save.sel!=="all"&&nextStage(save.sel)<0){ const n=ORDER.find(l=>nextStage(l)>=0); save.sel=n||"all"; store() } goNext() };   // 一課玩完，自動接下一課；全部玩完接總複習
const goNext=()=>{ const L=save.sel; if(L==="all")return review("all","miss"); const nx=nextStage(L); nx<0?review(L,"mix"):stage(L,nx) };
$("#b-go").onclick=()=>{ snd.start(); snd.fx("tap"); goNext() };
$("#b-garden").onclick=()=>{ snd.start(); snd.fx("tap"); garden() };
$("#b-home-say").onclick=()=>{ snd.start(); snd.music("garden"); snd.say("hi") };
$("#b-set").onclick=()=>{ snd.start(); snd.fx("tap"); const o=over(`<div class="card"><h2>設定</h2><div class="set"><button data-k="music">音樂</button><button data-k="voice">說話</button><button data-k="open">全部關卡先打開（大人試玩用）</button></div><button class="big">好了</button></div>`);
 for(const b of o.querySelectorAll("[data-k]")){ const k=b.dataset.k; b.classList.toggle("on",save[k]); b.onclick=()=>{ save[k]=!save[k]; b.classList.toggle("on",save[k]); store(); if(k==="music")snd.setMusic(save[k]); if(k==="voice"&&!save[k])snd.hush() } }
 $(".big",o).onclick=()=>home() };
for(const b of document.querySelectorAll("[data-home]"))b.onclick=()=>{ snd.fx("tap"); home() };

/* ---------- 一關：學一個字 → 小遊戲 → 再學一個字 ---------- */
let S=null;
const MUS=()=>snd.music(S.n%2?"match2":"match1");
function stage(L,n){ run++; const s=D[L].st[n]; S={L,n,id:L+"-"+n,chars:[s[0],s[1]],kind:s[2],k:0,again:!!save.done[L+"-"+n]}; MUS(); learn() }
// 有部件的字先玩寶石；不能拆的字直接看字、聽字，再寫
function learn(){ S.c=S.chars[S.k]; S.d=D[S.L].ch[S.c]; S.d.p?board():meet() }
async function meet(){ const my=run, d=S.d; show("play"); $("#goal").innerHTML=""; $("#board").innerHTML=""; snd.fx("fuse");
 const o=over(`<div class="fz solo"><div class="char zu">${zh(S.c,d.z[d.i])}</div><div class="word late">${wordHtml(d)}</div><button class="big late">寫寫看</button></div>`);
 let go=false; $(".big",o).onclick=()=>{ if(go||my!==run)return; go=true; snd.fx("tap"); over(""); write() };
 setTimeout(()=>{ if(my===run&&!go)fx.burst(innerWidth/2,innerHeight/2-60,40,undefined,9) },500);
 await sleep(800); if(my===run&&!go)snd.say(d.v) }
// 複習：一輪混合題，最後把一個字默寫出來
function review(L,kind){ run++; const miss=kind==="miss", one=GROUP[kind], n=L==="all"?(kind==="idiom"?4:one?6:8):6; S={L,n:0,review:kind,k:1,chars:[]}; snd.music("match2");
 const qs=miss?drawMissed(n):draw_(inScope(L).filter(q=>!one||one.includes(q.k)),null,n);
 quiz(qs,()=>{ if(one)return win(); const cs=[]; for(const l of L==="all"?LS:[L])for(const c in D[l].ch)cs.push([l,c]); const w=([l,c])=>"w-"+c in save.miss?save.miss["w-"+c]:[0,2,1,3][D[l].ch[c].m||0]; const top=shuffle(cs).sort((a,b)=>cntOf("w-"+a[1])-cntOf("w-"+b[1])||w(b)-w(a))[0]; /* 默寫的字也是全部寫過一輪才重複 */ S.c=top[1]; S.d=D[top[0]].ch[S.c]; write(true) }) }
// 寫完一個字之後
async function after(){ const my=run; if(S.review)return win(); if(S.k===0){ S.k=1; MUS(); await snd.say("g_fun"); if(my!==run)return; quiz(draw_(inScope(S.L).filter(q=>q.k!=="idiom"),GROUP[S.kind],4),async()=>{ const me=run; await snd.say("more"); if(me===run)learn() }) } else win() }

/* ---------- 小遊戲 ---------- */
const SMALL={"水":"氵","手":"扌","人":"亻","心":"忄","艸":"艹","竹":"⺮","火":"灬","刀":"刂","辵":"辶","肉":"月","糸":"糹","攴":"攵","犬":"犭","衣":"衤","示":"礻","足":"⻊"};
const TITLE={pick:"g_pick",poly:"g_poly",typo:"g_typo",rad:"g_rad",fam:"g_fam",cloze:"g_cloze",idiom:"g_cloze",cnt:"g_cnt",rid:"g_rid",chain:"g_chain",read:"g_read",ox:"g_ox"}, titleOf=q=>q.f&&q.k==="chain"?"g_chain0":TITLE[q.k];
const askOf=q=>q.qv?q.qv:["pick","typo","rid"].includes(q.k)?q.v:"";   // 出題時要念的句子
const link=q=>[...q.w].map((c,j)=>j===q.w.length-1?`<span class="t">${zh(c,q.z[j])}</span>`:zh(c,q.z[j])).join("");
const which=q=>{ const i=q.t.indexOf("哪一"); const p=(a,b)=>glue([...q.t].slice(a,b).map((c,j)=>zh(c,q.z[a+j]))); return p(0,i)+`<span class="wh nb">${p(i,i+3)}</span>`+p(i+3) };   // 「哪一個」標出來：只能選一個
const title=k=>{ $("#qtitle").innerHTML=sent(...SAY[k]) };
const OXI={"對":'<svg viewBox="0 0 40 40" fill="none" stroke="#3fb98a" stroke-width="5" aria-hidden="true"><circle cx="20" cy="20" r="14"/></svg>',"不對":'<svg class="no" viewBox="0 0 40 40" fill="none" stroke="#f0709a" stroke-width="5" stroke-linecap="round" aria-hidden="true"><path d="M8 8L32 32M32 8L8 32"/></svg>'};
let Q=null;
function quiz(list,then){ Q={list:list.slice(),i:0,first:new Set(),again:[],then,total:list.length}; show("quiz"); ask() }
const qbeads=()=>{ $("#qbeads").innerHTML=Array.from({length:Q.total},(_,k)=>`<i class="${k<Q.i?"on":k===Q.i?"cur":""}"></i>`).join("") };
function ask(){ const my=run, q=Q.q=Q.list[Q.i], B=$("#qbody"), O=$("#qopts"); Q.busy=false; Q.wrong=0; Q.step=0; Q.lock=false; qbeads(); over("");
 title(titleOf(q)); O.className="qopts"; B.className="qbody "+q.k; if(q.v)snd.get("voice/"+q.v);
 const chars=(a,cls="gemb")=>opts(shuffle(a),x=>x,cls);
 if(q.k==="pick"){ B.innerHTML=`<div class="qw${q.w.length>3?" w4":""}">${[...q.w].map((c,j)=>j===q.i?`<span class="hole">${zh("？",q.z[j])}</span>`:zh(c,q.z[j])).join("")}</div>`; chars([q.a,...q.o]) }
 else if(q.k==="poly"){ B.innerHTML=`<div class="qw${q.w.length>3?" w4":""}">${[...q.w].map((c,j)=>q.i.includes(j)?`<span class="t tgt">${c}</span>`:zh(c,q.z[j])).join("")}</div>`; opts(shuffle([q.a,...q.o]),z=>zh("",z),"zyb") }
 else if(q.k==="typo"){ B.innerHTML=`<div class="qs">${glue([...q.t].map((c,j)=>q.z[j]?`<button data-j="${j}">${zh(j===q.i?q.x:c,q.z[j])}</button>`:zh(c,"")))}</div>`; O.innerHTML=""; for(const b of B.querySelectorAll("[data-j]"))b.onclick=()=>pickTypo(b,+b.dataset.j) }
 else if(q.k==="cloze"||q.k==="idiom"){ const s=[...q.t]; B.innerHTML=`<div class="qs">${glue(s.map((c,j)=>j===q.i?`<span class="hole gap">${"？".repeat(q.n>2?2:1)}</span>`:j>q.i&&j<q.i+q.n?"":zh(c,q.z[j])))}</div>`; const m={[q.a]:q.z.slice(q.i,q.i+q.n)}; for(const [w,z] of q.o)m[w]=z; opts(shuffle(Object.keys(m)),w=>sent(w,m[w]),"chip") }
 else if(q.k==="rad"){ B.innerHTML=`<div class="qc">${zh(q.c,q.z)}</div>`; opts(shuffle([q.a,...q.o]),r=>`<b>${r}</b>${SMALL[r]?`<small>${SMALL[r]}</small>`:""}`,"radb") }
 else if(q.k==="fam"){ B.innerHTML=`<div class="qc">${zh(q.c,q.z)}</div>`; chars([q.a,...q.o]) }
 else if(q.k==="cnt"){ B.innerHTML=`<div class="qc">${zh(q.c,q.z)}</div>`; opts([q.a,...q.o].sort((a,b)=>a-b),x=>x+"<small>畫</small>","radb") }
 else if(q.k==="rid"){ B.innerHTML=`<div class="qs">${sent(q.t,q.z)}</div>`; chars([q.a,...q.o]) }
 else if(q.k==="chain"&&q.f){ B.innerHTML=`<div class="qch"><span class="wd"><span class="hole">${zh("？","")}</span><span class="t">${zh(q.c,q.z[1])}</span></span><i class="ar">➜</i><span class="wd nx"><span class="t">${zh(q.c,q.tz[0])}</span>${zh(q.t[1],q.tz[1])}</span></div>`; chars([q.a,...q.o]) }
 else if(q.k==="ox"){ B.innerHTML=`<div class="qs">${sent(q.t,q.z)}</div>`; opts(["對","不對"],w=>OXI[w]+sent(w,w==="對"?["ㄉㄨㄟˋ"]:["ㄅㄨˊ","ㄉㄨㄟˋ"]),"ox") }
 else if(q.k==="chain"){ const one=q.a.length===1; B.innerHTML=`<div class="qch"><span class="wd">${link(q)}</span><i class="ar">➜</i><span class="wd nx">${one?`<span class="t">${zh(q.c,q.tz[0])}</span><span class="hole">${zh("？","")}</span>`:`<span class="hole">${zh("？","")}</span>`}</span></div>`;
  if(one)chars([q.a,...q.o]); else{ const m={[q.a]:q.tz}; for(const [w,z] of q.o)m[w]=z; opts(shuffle(Object.keys(m)),w=>sent(w,m[w]),"chip") } }
 else if(q.k==="read"){ B.innerHTML=(q.p?`<div class="qp">${sent(q.p,q.pz)}</div>`:"")+`<div class="qa">${which(q)}</div>`; const m={[q.a]:q.az}; for(const [w,z] of q.o)m[w]=z; const ks=Object.keys(m); opts(shuffle(ks),w=>sent(w,m[w]),"line"+(ks.every(w=>w.length<5)?" sh":"")) }
 (async()=>{ await sleep(300); if(my!==run||Q.q!==q)return; await snd.say(titleOf(q)); if(my!==run||Q.q!==q||Q.lock)return; if(askOf(q))snd.say(askOf(q)) })() }
function opts(list,html,cls){ const O=$("#qopts"), g=shuffle([0,1,2,3,4]); O.innerHTML=""; O.className="qopts "+cls; list.forEach((v,k)=>{ const b=document.createElement("button"); b.className="opt"; b.innerHTML=html(v); b.dataset.v=v; if(cls==="gemb")b.style.backgroundImage=`url(img/gem_${GEMS[g[k%5]]}.webp)`; b.onclick=()=>choose(b,String(v)); O.append(b) }) }
function wrong(b){ Q.wrong++; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); snd.fx("no",.6); snd.say("g_think"); const q=Q.q; if(!Q.first.has(q.id)){ Q.first.add(q.id); if(!Q.over)Q.again.push(q) }
 if(Q.wrong>=2){ const e=q.k==="typo"&&!Q.step?$(`[data-j="${q.i}"]`):[...$("#qopts").children].find(x=>x.dataset.v===String(q.a)); e&&e.classList.add("glow") } }
function pickTypo(b,j){ const q=Q.q; if(Q.lock||Q.step)return; if(j!==q.i)return wrong(b); Q.step=1; Q.wrong=0; b.classList.remove("glow"); b.classList.add("bad"); snd.fx("collect"); fx.at(b,10,4); title("g_typo2"); opts(shuffle([q.a,...q.o,q.x]),x=>x,"gemb"); snd.say("g_typo2") }
async function choose(b,v){ const my=run, q=Q.q; if(Q.lock)return; if(v!==String(q.a)){ b.classList.add("off"); b.disabled=true; return wrong(b) }
 Q.lock=true; b.classList.remove("glow"); b.classList.add("right"); snd.hush(); snd.fx("fuse",.7); fx.at(b,26,7); mark(q.id,!Q.first.has(q.id)); reveal(q); Q.i++; qbeads();
 let skip; const tap=new Promise(r=>skip=r); await sleep(450); if(my!==run)return; $("#quiz").onclick=()=>skip();   /* 等 450 毫秒才開始聽「點一下跳過」：答題那一下會往上傳到 #quiz，太早設就會把答對後的句子切掉 */
 if(q.v)await Promise.race([snd.say(q.v),sleep(7000),tap]); else await Promise.race([sleep(900),tap]); await Promise.race([sleep(q.k==="rad"||q.k==="fam"?1100:600),tap]); $("#quiz").onclick=null; if(my!==run)return;
 if(Q.i<Q.list.length)return ask();
 if(Q.again.length){ const more=[]; for(const x of Q.again){ const y=sibling(x); if(y&&!more.includes(y)&&more.length<2)more.push(y) } Q.again=[]; Q.over=true; if(more.length){ Q.list.push(...more); Q.total=Q.list.length; return ask() } }   // 錯過的字，換一題再考
 snd.hush(); snd.fx("collect"); fx.rain(); await Promise.all([Promise.race([snd.say(praise()),sleep(3500)]),sleep(1500)]); if(my!==run)return; Q.then() }
function reveal(q){ const B=$("#qbody"), hi=(t,z,i,n=1)=>glue([...t].map((c,j)=>j>=i&&j<i+n?`<span class="t">${zh(c,z[j])}</span>`:zh(c,z[j])));
 if(q.k==="chain")B.innerHTML=`<div class="qch"><span class="wd">${link(q)}</span><i class="ar">➜</i><span class="wd nx">${hi(q.t,q.tz,0)}</span></div>`;
 else if(q.k==="ox"){ if(q.e)B.innerHTML=`<div class="qs was">${sent(q.t,q.z)}</div><div class="qs">${sent(q.e,q.ez)}</div>` }
 else if(q.k==="pick")B.innerHTML=`<div class="qw${q.w.length>3?" w4":""}">${hi(q.w,q.z,q.i)}</div>`;
 else if(q.k==="poly")B.innerHTML=`<div class="qw${q.w.length>3?" w4":""}">${[...q.w].map((c,j)=>q.i.includes(j)?`<span class="t">${zh(c,q.z[j])}</span>`:zh(c,q.z[j])).join("")}</div>`;
 else if(q.k==="typo")B.innerHTML=`<div class="qs">${hi(q.t,q.z,q.i)}</div>`;
 else if(q.k==="cloze"||q.k==="idiom")B.innerHTML=`<div class="qs">${hi(q.t,q.z,q.i,q.n)}</div>`;
 else if(q.k==="rad"&&q.f.length)B.innerHTML=`<div class="qc">${zh(q.c,q.z)}</div><div class="kin"><b>${q.a}</b>${q.f.map(c=>`<span>${c}</span>`).join("")}</div>`;
 else if(q.k==="fam")B.innerHTML=`<div class="qc">${zh(q.c,q.z)}</div><div class="kin"><b>${q.r}</b><span>${q.c}</span><span>${q.a}</span></div>` }
$("#b-qsay").onclick=()=>{ if(!Q||Q.lock)return; const q=Q.q, my=run; (async()=>{ await snd.say(q.k==="typo"&&Q.step?"g_typo2":titleOf(q)); if(my===run&&Q.q===q&&!Q.lock&&askOf(q))snd.say(askOf(q)) })() };

/* ---------- 寶石盤 ---------- */
function board(){ const my=run, d=S.d; S.parts=d.p; S.got=[0,0]; S.busy=false; S.sel=null; S.combo=0;
 S.kinds=shuffle([0,1,2,3,4]);    // kinds[0]、kinds[1] 是要找的兩種寶石，其他三種沒有字
 $("#goal").innerHTML=`<img class="pet" src="img/hello.webp" alt=""><div class="word">${wordHtml(d)}</div><div class="parts">${[0,1].map(p=>`<div class="part" id="pt${p}">${gemHtml(S.kinds[p],S.parts[p])}<span class="n">${NEED}</span></div>`).join("<span>＋</span>")}</div>`;
 const B=$("#board"); B.innerHTML=""; S.grid=fresh(); for(let r=0;r<N;r++)for(let q=0;q<N;q++)mount(S.grid[r][q],r,q,true);
 show("play"); snd.get("voice/"+d.v);
 (async()=>{ await sleep(350); if(my!==run)return; await snd.say(d.v); if(my!==run)return; if(save.how<2){save.how++;store();await snd.say("how")} })(); idle() }
const rnd=()=>{ const need=[0,1].filter(p=>S.got[p]<NEED), x=Math.random(); if(need.length===2)return x<.27?0:x<.54?1:2+(Math.random()*3|0); if(need.length===1)return x<.42?need[0]:x<.5?1-need[0]:2+(Math.random()*3|0); return Math.random()*5|0 };
const cell=(t,boom=false)=>({t,boom,el:null});
function runs(g){ const hit=new Set(), groups=[]; const scan=(get)=>{ for(let a=0;a<N;a++)for(let b=0;b<N;){ const [r,c]=get(a,b),t=g[r][c]&&g[r][c].t; let e=b+1; while(e<N){const [y,x]=get(a,e); if(!g[y][x]||g[y][x].t!==t)break; e++} if(t!=null&&e-b>=3){const l=[];for(let k=b;k<e;k++){const p=get(a,k);l.push(p[0]*N+p[1]);hit.add(p[0]*N+p[1])}groups.push(l)} b=e } };
 scan((a,b)=>[a,b]); scan((a,b)=>[b,a]); return {hit,groups} }
const swp=(g,a,b)=>{ const ar=a/N|0,ac=a%N,br=b/N|0,bc=b%N; [g[ar][ac],g[br][bc]]=[g[br][bc],g[ar][ac]] };
function moves(g){ const out=[]; for(let i=0;i<N*N;i++)for(const d of [1,N]){ if(d===1&&i%N===N-1||i+d>=N*N)continue; const j=i+d; swp(g,i,j); const {hit}=runs(g); if(hit.size){ let w=0; for(const h of hit){const t=g[h/N|0][h%N].t; if(t<2&&S.got[t]<NEED)w++} out.push([i,j,w]) } swp(g,i,j) } return out }
const useful=g=>moves(g).some(m=>m[2]>0);
function fresh(){ for(let k=0;k<400;k++){ const g=Array.from({length:N},()=>Array.from({length:N},()=>cell(rnd()))); if(!runs(g).hit.size&&moves(g).filter(m=>m[2]>0).length>=(k<200?3:1))return g }
 throw Error("no board") }
function face(o){ o.el.innerHTML=gemHtml(S.kinds[o.t],o.t<2?S.parts[o.t]:""); o.el.className="gem"+(o.t<2?" want":"")+(o.boom?" boom":"") }
function mount(o,r,c,fall){ const e=document.createElement("div"); o.el=e; face(o); $("#board").append(e); put(o,fall?r-N-1:r,c); if(fall)requestAnimationFrame(()=>requestAnimationFrame(()=>put(o,r,c))) }
const put=(o,r,c)=>{ o.el.style.transform=`translate(${c*100}%,${r*100}%)` };
const place=()=>{ for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(S.grid[r][c]&&S.grid[r][c].el)put(S.grid[r][c],r,c) };
let idT; function idle(){ clearTimeout(idT); clearHint(); const my=run; let n=0; const f=()=>{ if(my!==run||screen!=="play"||S.busy)return; clearHint(); const m=moves(S.grid).sort((a,b)=>b[2]-a[2])[0]; if(m)for(const i of [m[0],m[1]])S.grid[i/N|0][i%N].el.classList.add("hint"); if(n++===1)snd.say("hint"); idT=setTimeout(f,9000) }; idT=setTimeout(f,5000) }
const clearHint=()=>{ for(const e of document.querySelectorAll(".gem.hint"))e.classList.remove("hint") };
async function trySwap(a,b){ if(S.busy)return; const my=run; S.busy=true; clearTimeout(idT); clearHint(); select(null); S.combo=0; swp(S.grid,a,b); place(); snd.fx("swap"); await sleep(200); if(my!==run)return;
 if(!runs(S.grid).hit.size){ swp(S.grid,a,b); place(); snd.fx("no",.7); await sleep(200); if(my!==run)return; S.busy=false; idle(); return }
 await settle(null,b) }
async function boom(i){ if(S.busy)return; S.busy=true; clearTimeout(idT); clearHint(); select(null); S.combo=1; const s=new Set(); blast(i,s); snd.fx("collect"); await settle(s) }
function blast(i,s){ const r=i/N|0,c=i%N; for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)if(y>=0&&x>=0&&y<N&&x<N){const k=y*N+x; if(!s.has(k)){s.add(k); if(k!==i&&S.grid[y][x].boom)blast(k,s)}} }
async function settle(first,moved){ const my=run; let total=0;
 for(let set=first;;set=null){ let special=-1; if(!set){ const {hit,groups}=runs(S.grid); if(!hit.size)break; set=hit; const big=groups.find(g=>g.length>=4); if(big)special=big.includes(moved)?moved:big[1]; for(const h of [...set])if(S.grid[h/N|0][h%N].boom)blast(h,set) }
  if(special>=0)set.delete(special); moved=undefined;
  snd.fx("pop"+Math.min(7,S.combo)); S.combo++; total+=set.size; const add=[0,0];
  for(const h of set){ const o=S.grid[h/N|0][h%N]; o.el.classList.add("pop"); fx.at(o.el,o.t<2?8:4,o.t<2?5:3); if(o.t<2)add[o.t]++; const e=o.el; setTimeout(()=>e.remove(),300); S.grid[h/N|0][h%N]=null }
  if(special>=0){ const o=S.grid[special/N|0][special%N]; if(o.t<2)add[o.t]++; o.boom=true; face(o); put(o,special/N|0,special%N); fx.at(o.el,14,6) }
  for(const p of [0,1])if(add[p]&&S.got[p]<NEED){ S.got[p]=Math.min(NEED,S.got[p]+add[p]); const e=$("#pt"+p), left=NEED-S.got[p]; e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); $(".n",e).textContent=left||"✓"; if(!left){e.classList.add("ok");fx.at(e,18,6);snd.fx("collect")} }
  await sleep(280); if(my!==run)return;
  for(let c=0;c<N;c++){ let w=N-1; for(let r=N-1;r>=0;r--)if(S.grid[r][c]){ const o=S.grid[r][c]; if(w!==r){S.grid[w][c]=o;S.grid[r][c]=null} w-- } const k=w+1; for(let r=w;r>=0;r--){ const o=cell(rnd()); S.grid[r][c]=o; const e=document.createElement("div"); o.el=e; face(o); put(o,r-k,c); $("#board").append(e) } }
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); place(); await sleep(230); if(my!==run)return }
 if(S.got[0]>=NEED&&S.got[1]>=NEED)return fuse();
 if(!useful(S.grid)&&!S.grid.flat().some(o=>o.boom&&useful(S.grid)))await remix(my); if(my!==run)return;
 if(total>=6||S.combo>=3)snd.say(praise()); S.busy=false; idle() }
// 盤面沒有「要找的寶石」可以消時，自動換一盤，不讓孩子卡住
async function remix(my){ snd.fx("fuse",.6); const g=fresh(); for(let r=0;r<N;r++)for(let c=0;c<N;c++){ const o=S.grid[r][c]; o.t=g[r][c].t; o.boom=false; face(o); put(o,r,c); fx.at(o.el,2,3) } await sleep(400) }
function select(i){ if(S.sel!=null&&S.grid[S.sel/N|0][S.sel%N])S.grid[S.sel/N|0][S.sel%N].el.classList.remove("sel"); S.sel=i; if(i!=null)S.grid[i/N|0][i%N].el.classList.add("sel") }
{ const B=$("#board"); let d=null; const at=e=>{ const r=B.getBoundingClientRect(),s=(r.width-20)/N, c=Math.floor((e.clientX-r.left-10)/s), y=Math.floor((e.clientY-r.top-10)/s); return c>=0&&y>=0&&c<N&&y<N?y*N+c:-1 };
 const adj=(a,b)=>Math.abs((a/N|0)-(b/N|0))+Math.abs(a%N-b%N)===1;
 B.addEventListener("pointerdown",e=>{ if(!e.isPrimary||!S||S.busy)return; e.preventDefault(); const i=at(e); if(i<0)return; d={i,x:e.clientX,y:e.clientY,id:e.pointerId}; try{B.setPointerCapture(e.pointerId)}catch{} });
 B.addEventListener("pointermove",e=>{ if(!d||e.pointerId!==d.id)return; const dx=e.clientX-d.x,dy=e.clientY-d.y,lim=B.offsetWidth/N*.3; if(Math.hypot(dx,dy)<lim)return; const {i}=d; d=null; const h=Math.abs(dx)>Math.abs(dy), j=h?i+Math.sign(dx):i+N*Math.sign(dy); if(j<0||j>=N*N||!adj(i,j))return; trySwap(i,j) });
 B.addEventListener("pointerup",e=>{ if(!d||e.pointerId!==d.id)return; const {i}=d; d=null; if(S.busy)return; if(S.grid[i/N|0][i%N].boom&&S.sel==null)return boom(i); if(S.sel!=null&&adj(S.sel,i))return trySwap(S.sel,i); if(S.sel===i)return select(null); select(i); snd.fx("tap",.6); idle() });
 B.addEventListener("pointercancel",()=>d=null); B.addEventListener("touchstart",e=>e.preventDefault(),{passive:false}) }
$("#b-say").onclick=()=>S&&S.d&&snd.say(S.d.v);

/* ---------- 合成一個字 ---------- */
async function fuse(){ const my=run, d=S.d; S.busy=true; clearTimeout(idT); snd.hush(); await sleep(250); if(my!==run)return; snd.fx("fuse");
 const o=over(`<div class="fz"><div class="two">${gemHtml(S.kinds[0],d.p[0])}${gemHtml(S.kinds[1],d.p[1])}</div><div class="char zu">${zh(S.c,d.z[d.i])}</div><div class="word late">${wordHtml(d)}</div><button class="big late">寫寫看</button></div>`);
 let go=false; const next=()=>{ if(go||my!==run)return; go=true; over(""); write() }; $(".big",o).onclick=()=>{ snd.fx("tap"); next() };
 setTimeout(()=>{ if(my===run&&!go)fx.burst(innerWidth/2,innerHeight/2-60,40,undefined,9) },1150);
 await sleep(1500); if(my!==run||go)return; await snd.say(d.v); }

/* ---------- 寫字 ---------- */
const W={i:0,miss:0,pts:[],done:false,anim:null,flash:0};
const cv=$("#cv"), g2=cv.getContext("2d");
const ordinal=()=>{ $("#wnum").textContent=W.done?`一共 ${W.st.length} 畫`:`第 ${W.i+1} 畫，一共 ${W.st.length} 畫` };
// mem：不描紅，自己記得寫（複習，或這一關玩第二次）
function write(mem=S.again){ const c=S.c, d=S.d, my=run; Object.assign(W,{i:0,miss:0,bad:0,pts:[],done:false,anim:null,mem:!!mem,st:STROKES[c]});
 $("#wword").innerHTML=mem?[...d.w].map((x,j)=>j===d.i?`<span class="t hole">${zh("？",d.z[j])}</span>`:`<span>${zh(x,d.z[j])}</span>`).join(""):wordHtml(d);
 $("#wtip").innerHTML=!mem&&d.t?sent(d.t[0],d.t[1]):""; $("#wtip").classList.toggle("on",!mem&&!!d.t); $("#b-demo").textContent=mem?"偷看一下":"看一次怎麼寫";
 $("#beads").innerHTML=W.st.map(()=>"<i></i>").join(""); snd.music("write"); show("write"); beads();
 if(mem)(async()=>{ await snd.say("g_mem"); if(my===run&&!W.done&&W.i===0)snd.say(d.v) })(); else { snd.say("w0"); demoStroke(0,900) } }
const beads=()=>ordinal()||[...$("#beads").children].forEach((e,k)=>{ e.classList.toggle("on",k<W.i); e.classList.toggle("cur",k===W.i) });
function moe(svg,s,col){ g2.save(); g2.scale(s/1024,s/1024); g2.fillStyle=col; g2.fill(new Path2D(svg)); g2.restore() }
function line(pts,s,col,w,p=1){ if(!pts.length)return; g2.strokeStyle=g2.fillStyle=col; g2.lineWidth=w; g2.lineCap=g2.lineJoin="round"; if(pts.length===1){g2.beginPath();g2.arc(pts[0][0]*s,pts[0][1]*s,w/2,0,7);g2.fill();return pts[0]}
 let tot=0; for(let k=1;k<pts.length;k++)tot+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]); let left=tot*Math.max(.01,p), tip=pts[0]; g2.beginPath(); g2.moveTo(pts[0][0]*s,pts[0][1]*s);
 for(let k=1;k<pts.length&&left>0;k++){ const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]), q=l?Math.min(1,left/l):1; tip=[pts[k-1][0]+(pts[k][0]-pts[k-1][0])*q,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*q]; g2.lineTo(tip[0]*s,tip[1]*s); left-=l } g2.stroke(); return tip }
function draw(){ const s=cv.width; if(!s||!W.st)return; g2.clearRect(0,0,s,s); g2.fillStyle="#fffdf8"; g2.fillRect(0,0,s,s);
 g2.save(); g2.strokeStyle="#ffc9db"; g2.lineWidth=Math.max(2,s*.004); g2.setLineDash([s*.025,s*.02]); g2.beginPath(); g2.moveTo(s/2,0);g2.lineTo(s/2,s);g2.moveTo(0,s/2);g2.lineTo(s,s/2); g2.stroke(); g2.restore();
 const full=W.anim&&W.anim.full, upto=full?W.anim.k:W.i;
 W.st.forEach((t,k)=>(!W.mem||k<upto||W.done||full||W.miss&&k===upto||W.anim&&W.anim.k===k)&&moe(t.svg,s,k<upto?(W.done?"#e4588f":"#5b3b78"):k===upto?"#ffb9d3":"#efe4f6"));
 if(!W.done&&(!W.mem||W.miss||W.anim)){ const t=W.st[upto]; if(t){ const p=t.pts[0]; g2.fillStyle="#ff5c9a"; g2.beginPath(); g2.arc(p[0]*s,p[1]*s,s*.03,0,7); g2.fill(); g2.fillStyle="#fff"; g2.beginPath(); g2.arc(p[0]*s,p[1]*s,s*.012,0,7); g2.fill() } }
 if(W.anim){ const t=W.st[W.anim.k], tip=t&&line(t.pts,s,"#ff5c9a",s*.045,W.anim.p); if(tip){ g2.fillStyle="#ffe27a"; g2.beginPath(); g2.arc(tip[0]*s,tip[1]*s,s*.032,0,7); g2.fill() } }
 if(W.pts.length)line(W.pts,s,"#8f63e0",s*.05) }
let an=0; function stopAnim(){ an++; W.anim=null }
async function glide(k,ms,full){ const me=an, my=run, t0=performance.now(); return new Promise(r=>{ const f=t=>{ if(me!==an||my!==run)return r(false); const p=Math.min(1,(t-t0)/ms); W.anim={k,p,full}; draw(); p<1?requestAnimationFrame(f):setTimeout(()=>r(me===an),180) }; requestAnimationFrame(f) }) }
async function demoStroke(k,ms=700){ stopAnim(); if(await glide(k,ms,false)){W.anim=null;draw()} }
async function demoAll(){ stopAnim(); for(let k=0;k<W.st.length;k++)if(!await glide(k,480,true))return; W.anim=null; draw() }
$("#b-demo").onclick=()=>{ if(W.done)return; snd.fx("tap"); demoAll() };
$("#b-wsay").onclick=()=>snd.say(S.d.v);
// ↓ 筆畫判斷沿用原本遊戲的 validateStroke（順序、方向、位置）
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const plen=p=>{let l=0;for(let i=1;i<p.length;i++)l+=dist(p[i-1],p[i]);return l};
function resample(p,n){ const L=plen(p); if(L<1e-6)return Array.from({length:n},()=>p[0]); const out=[p[0]]; let acc=0,k=1,prev=p[0]; const step=L/(n-1); while(out.length<n-1&&k<p.length){ const d=dist(prev,p[k]); if(acc+d>=step){ const q=(step-acc)/d; prev=[prev[0]+(p[k][0]-prev[0])*q,prev[1]+(p[k][1]-prev[1])*q]; out.push(prev); acc=0 } else { acc+=d; prev=p[k++] } } while(out.length<n)out.push(p[p.length-1]); return out }
const cos=(ax,ay,bx,by)=>{const a=Math.hypot(ax,ay),b=Math.hypot(bx,by);return a<1e-6||b<1e-6?0:(ax*bx+ay*by)/(a*b)};
function okStroke(u,d){ const e=d.pts, us=u[0], ue=u[u.length-1], ul=plen(u), el=plen(e), es=e[0], ee=e[e.length-1];
 if(d.isDot)return ul<=.28&&dist([(us[0]+ue[0])/2,(us[1]+ue[1])/2],[(es[0]+ee[0])/2,(es[1]+ee[1])/2])<=.26;
 if(ul<Math.min(.045,Math.max(.025,el*.35)))return false;
 const a=resample(u,7), b=resample(e,7), all=cos(ue[0]-us[0],ue[1]-us[1],ee[0]-es[0],ee[1]-es[1]); let f=0,r=0; for(let i=0;i<7;i++){f+=dist(a[i],b[i])/7;r+=dist(a[6-i],b[i])/7}
 const ds=dist(us,es), de=dist(ue,ee); if(e.length===2)return !(all<.4||ds>.38&&de>.38||f>.3||f>r*.9);
 const c1=cos(a[2][0]-a[0][0],a[2][1]-a[0][1],b[2][0]-b[0][0],b[2][1]-b[0][1]), c2=cos(a[6][0]-a[4][0],a[6][1]-a[4][1],b[6][0]-b[4][0],b[6][1]-b[4][1]);
 if(ds>.38||f>.3||f>r*.85||c1<.15)return false; return c1>=.22&&c2>=.1||all>=.5&&c1>=.25 }
async function stroke(pts){ const my=run, t=W.st[W.i]; if(okStroke(pts,t)){ advance() } else { W.miss++; W.bad++; draw(); snd.fx("no",.6); if(W.miss>=4){ await demoStroke(W.i,800); if(my===run&&!W.done)advance(); return } snd.say(W.miss===1?"r3":retry()); demoStroke(W.i,800) } }
function advance(){ const t=W.st[W.i], r=cv.getBoundingClientRect(), e=t.pts[t.pts.length-1]; snd.fx("ink"+W.i%8); fx.burst(r.left+e[0]*r.width,r.top+e[1]*r.height,9,undefined,4); W.i++; W.miss=0; beads(); if(W.i>=W.st.length){ W.done=true; draw(); wrote() } else draw() }
async function wrote(){ const my=run; stopAnim(); draw(); fx.at($("#paper"),50,11); snd.fx("collect"); await sleep(500); if(my!==run)return; await Promise.race([snd.say(doneSay()),sleep(3000)]); await sleep(350); if(my!==run)return;
 if(W.mem){ save.cnt["w-"+S.c]=cntOf("w-"+S.c)+1; mark("w-"+S.c,W.bad<2) } after() }
{ let id=null, pen=0; const at=e=>{ const r=cv.getBoundingClientRect(); return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))] };
 cv.addEventListener("pointerdown",e=>{ e.preventDefault(); if(W.done||id!==null)return; if(e.pointerType==="pen")pen=Date.now(); else if(e.pointerType==="touch"&&(Date.now()-pen<3000||e.width>=90&&e.height>=90))return; stopAnim(); id=e.pointerId; try{cv.setPointerCapture(id)}catch{} W.pts=[at(e)]; draw() });
 cv.addEventListener("pointermove",e=>{ if(e.pointerId!==id)return; if(e.pointerType==="pen")pen=Date.now(); const l=e.getCoalescedEvents?e.getCoalescedEvents():[]; for(const q of l.length?l:[e])W.pts.push(at(q)); draw() });
 const end=e=>{ if(e.pointerId!==id)return; id=null; const p=W.pts; W.pts=[]; draw(); if(p.length)stroke(p) }; cv.addEventListener("pointerup",end); cv.addEventListener("pointercancel",end);
 for(const n of ["touchstart","touchmove","touchend"])$("#paper").addEventListener(n,e=>{if(e.cancelable)e.preventDefault()},{passive:false}) }

/* ---------- 過關、貼紙、花園 ---------- */
const total=()=>LS.reduce((a,n)=>a+D[n].st.length,0), doneAll=()=>LS.reduce((a,n)=>a+doneIn(n),0);
function win(){ const my=run, first=!S.review&&!save.done[S.id]; if(first)save.done[S.id]=1; store(); played++; fx.rain(); snd.fx("win"); snd.music("garden");
 const have=k=>save.stickers.filter(s=>s.k===k).length, left=shuffle(STICK).sort((a,b)=>have(a)-have(b)).slice(0,3);   // 少的先出，拿滿了也還能再拿
 const everything=first&&doneAll()===total(), lesson=first&&doneIn(S.L)===D[S.L].st.length;
 const o=over(`<div class="card"><img src="img/cheer.webp" alt=""><h2>${everything?"六課都過關了！":lesson?`第 ${S.L} 課全部過關！`:S.review?"複習完成！":"過關了！"}</h2><p>選一張你喜歡的貼紙</p><div class="gifts">${left.map(k=>`<button data-s="${k}"><img src="img/st_${k}.webp" alt="貼紙"></button>`).join("")}</div></div>`);
 setTimeout(()=>{ if(my===run)snd.say("win") },1500);
 for(const b of o.querySelectorAll("[data-s]"))b.onclick=()=>{ const s={k:b.dataset.s,id:++save.sid}; save.stickers.push(s); save.pos[s.id]=[.5,.5]; store(); snd.fx("sticker"); fx.at(b,30,8); garden(s) } }
async function garden(fresh){ run++; const my=run; snd.hush(); over(""); show("garden"); snd.music("garden"); const F=$("#field"); F.innerHTML=""; F.style.setProperty("--st",save.stickers.length>24?.62:save.stickers.length>12?.8:1); save.stickers.forEach(st=>{ const k=st.id, e=new Image(); e.src=`img/st_${st.k}.webp`; e.alt="貼紙"; e.draggable=false; F.append(e); const p=save.pos[k]||[.5,.5]; spot(e,p); drag(e,st) });
 $("#gtip").textContent=save.stickers.length?"用手指把貼紙移到喜歡的地方":"過一關就可以選一張貼紙喔"; $("#b-next").textContent=save.sel==="all"||doneAll()===total()?"去複習":"玩下一關";
 if(fresh){ setTimeout(()=>fx.burst(innerWidth/2,innerHeight/2,30,undefined,8),200); await snd.say("garden") }
 if(my===run&&played>=3){ played=0; await sleep(1500); if(my!==run)return; const o=over(`<div class="card"><img src="img/hello.webp" alt=""><h2>休息一下</h2><p>喝口水，看看遠遠的地方</p><button class="big">休息好了</button></div>`); snd.say("rest"); $(".big",o).onclick=()=>{ over(""); snd.hush() } } }
const spot=(e,p)=>{ e.style.left=p[0]*100+"%"; e.style.top=p[1]*100+"%"; e.style.translate="-50% -50%" };
function drag(e,st){ const k=st.id; let on=false; e.addEventListener("pointerdown",v=>{ v.preventDefault(); on=true; e.setPointerCapture(v.pointerId); e.classList.add("up"); $("#field").append(e); snd.fx("tap",.6) });
 e.addEventListener("pointermove",v=>{ if(!on)return; const p=[Math.max(.06,Math.min(.94,v.clientX/innerWidth)),Math.max(.1,Math.min(.95,v.clientY/innerHeight))]; save.pos[k]=p; spot(e,p) });
 const up=()=>{ if(!on)return; on=false; e.classList.remove("up"); save.stickers=save.stickers.filter(x=>x!==st).concat(st); store(); snd.fx("pop3",.7); fx.at(e,8,4) }; e.addEventListener("pointerup",up); e.addEventListener("pointercancel",up) }
$("#b-next").onclick=()=>{ snd.fx("tap"); goOn() };

/* ---------- 版面 ---------- */
function layout(){ const w=innerWidth,h=innerHeight,land=w>h, a=land?Math.min(h-110,w*.56):Math.min(w-44,h-350); document.documentElement.style.setProperty("--cell",Math.max(44,Math.min(124,Math.floor((a-20)/N)))+"px");
 const s=Math.floor(Math.max(200,land?Math.min(h-120,w*.56):Math.min(w-48,h-510,680))); $("#paper").style.width=$("#paper").style.height=s+"px"; const d=Math.min(devicePixelRatio||1,2.5); cv.width=cv.height=Math.round(s*d); fx.size(); if(screen==="write")draw() }
addEventListener("resize",layout); document.addEventListener("gesturestart",e=>e.preventDefault()); document.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("visibilitychange",()=>{ if(snd.ctx)document.hidden?snd.ctx.suspend():snd.ctx.resume() });
let hi=false; document.addEventListener("pointerup",()=>{ snd.start(); if(!hi){ hi=true; setTimeout(()=>{ if(screen==="home"&&!$("#ov").classList.contains("on")){ const k=snd.name; snd.name=""; snd.music(k||"garden"); snd.say("hi") } },60) } });
home();
window.__t={get S(){return S},get Q(){return Q},W,moves:()=>moves(S.grid),save,stage,review,snd,ALL,run:()=>run,screen:()=>screen,okStroke,draw_,inScope,drawMissed,cntOf,charOf,mark,GROUP};   // 測試用
}
