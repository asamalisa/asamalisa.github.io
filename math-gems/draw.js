"use strict";
/* Canvas helpers: zhuyin text, shapes, the cake, tools, hint pictures. Coordinates are "virtual" units (see layout in game.js). */
const INK="#5b2a4e", PINK="#ff8fb8", MINT="#8fd6b8", CREAM="#fffaf4", GOLD="#ffd23f", LILAC="#b58ae6", ROSE="#e4588f", SOFT="#8a6a86";
let g=null;                       // 2d context, set by game.js
const IMG={};
const im=(k,x,y,w,h,a=1)=>{ const i=IMG[k]; if(!i||!i.width)return; const s=Math.min(w/i.width,h/i.height),W=i.width*s,H=i.height*s; if(a!==1){g.save();g.globalAlpha*=a} g.drawImage(i,x+(w-W)/2,y+(h-H)/2,W,H); if(a!==1)g.restore() };
/* ---- text ---- */
// 多音字：遇到這些詞就用指定的注音；其他字用最常見的讀音（zy.js 由字型產生）
const WORDS=[["和","ㄏㄢˋ"],["便宜","ㄆㄧㄢˊ"],["杯子","","˙ㄗ"],["瓶子","","˙ㄗ"],["盒子","","˙ㄗ"],["盤子","","˙ㄗ"],["數一數","ㄕㄨˇ","","ㄕㄨˇ"],["覺得","","˙ㄉㄜ"],["裝得","","˙ㄉㄜ"],["量一量","ㄌㄧㄤˊ","","ㄌㄧㄤˊ"],["數數看","ㄕㄨˇ","ㄕㄨˇ"],["你數","","ㄕㄨˇ"],["量重量","ㄌㄧㄤˊ"],["店長","","ㄓㄤˇ"],["地方","ㄉㄧˋ","˙ㄈㄤ"],["分到","ㄈㄣ"],["分給","ㄈㄣ"],["夠分","","ㄈㄣ"],["桌子","","˙ㄗ"],["椅子","","˙ㄗ"],["輪子","","˙ㄗ"],["丸子","","˙ㄗ"],["彈鋼琴","ㄊㄢˊ"],["彈完","ㄊㄢˊ"],["外婆","","˙ㄆㄛ"],["重新","ㄔㄨㄥˊ"],["對了",""," ˙ㄌㄜ"]];
const PUA=0xE000, tone=(c,v=0)=>{const r=ZY.r[c];return r?r[v]||r[0]:""};
const zcache=new Map();
function zhu(s){ let o=zcache.get(s); if(o)return o; const a=[...s], v=a.map(()=>0);
  for(const [w,...rd] of WORDS){ const W=[...w]; for(let i=0;i+W.length<=a.length;i++)if(W.every((c,j)=>a[i+j]===c))rd.forEach((z,j)=>{ z=z.trim(); if(z){const k=(ZY.r[a[i+j]]||[]).indexOf(z); if(k>0)v[i+j]=k} }) }
  const set=(i,z)=>{const k=(ZY.r[a[i]]||[]).indexOf(z); if(k>=0)v[i]=k};
  a.forEach((c,i)=>{ const n=a[i+1], t=n&&ZY.r[n]?tone(n,v[i+1]):""; 
    if(c==="一"&&a[i-1]!=="第"&&t&&!(a[i-1]===n))set(i,/ˋ|˙/.test(t)?"ㄧˊ":"ㄧˋ");      // 一的變調
    if(c==="不"&&/ˋ/.test(t))set(i,"ㄅㄨˊ"); });
  o=a.map((c,i)=>v[i]?String.fromCharCode(PUA+ZY.k.indexOf(c)*6+v[i]):c); o.src=a; zcache.set(s,o); return o }
const isHan=c=>c>="\u4e00"&&c<="\u9fff"||c>="\ue000"&&c<="\uf8ff", isP=c=>"，。？！、：；「」…（）".includes(c);
let F="Zhu"; const font=s=>g.font=`${s}px ${F},"PingFang TC","Microsoft JhengHei",sans-serif`;
const lcache=new Map();
function flow(str,size,max){ const key=F+size+"|"+max+"|"+str; let L=lcache.get(key); if(L)return L; font(size);
  const segs=[]; str.replace(/\[(\w):([^\]]*)\]|([^\[]+)/g,(m,i,b,t)=>{segs.push([b??t,i??null])}); const G=[];
  const whole=segs.map(s=>s[0]).join(""), Z=F==="Zhu"?zhu(whole):Object.assign([...whole],{src:[...whole]}); let p=0;
  for(const [t,c] of segs)for(const _ of [...t]){ const ch=Z[p], raw=Z.src[p]; p++; const w=raw===" "?size*.28:isHan(ch)?(F==="Zhu"?size*1.5:size):isP(raw)?size*.72:"＋＝".includes(raw)?size:g.measureText(ch).width; G.push({ch,raw,w,c,h:isHan(ch),p:isP(raw)}) }
  const lines=[[]]; let x=0;
  for(let i=0;i<G.length;){ if(G[i].raw==="\n"){lines.push([]);x=0;i++;continue} let j=i+1; while(j<G.length&&(G[j].p&&!"「（".includes(G[j].raw)||/\d/.test(G[j].raw)&&/\d/.test(G[j-1].raw)||G[j].raw===" "||G[j-1].raw===" "&&/\d/.test(G[j-2]?.raw)))j++;
    const w=G.slice(i,j).reduce((a,q)=>a+q.w,0); if(x+w>max+.5&&lines[lines.length-1].length){lines.push([]);x=0} for(;i<j;i++){ if(!x&&G[i].raw===" ")continue; lines[lines.length-1].push({...G[i],x}); x+=G[i].w } }
  L=lines.map(l=>({g:l,w:l.length?l[l.length-1].x+l[l.length-1].w:0})); lcache.set(key,L); if(lcache.size>600)lcache.clear(); return L }
// draw text; returns bottom y. o: {a:'c'|'l', c:color, lh, max, fit:maxHeight, clue:(i)=>color}
function T(str,x,y,size,o={}){ str=String(str); const max=o.max||9999, lh=o.lh||1.5; let L=flow(str,size,max); if(o.fit)while(L.length*size*lh>o.fit&&size>15){size-=1;L=flow(str,size,max)} if(o.one)while((L.length>1||L[0].w>max)&&size>13){size-=1;L=flow(str,size,max)}
  font(size); g.textBaseline="alphabetic"; g.textAlign="left"; let yy=y+size*(lh/2+.36); if(o.mid)yy-=L.length*size*lh/2;
  for(const l of L){ const x0=o.a==="c"?x-l.w/2:x; for(const q of l.g){ g.fillStyle=o.clue&&q.c!=null?o.clue(q.c)||o.c||INK:o.c||INK; g.fillText(q.ch,x0+q.x-(q.p&&F==="Zhu"?size*(q.raw==="「"?.75:.34):q.p?size*.14:0),yy) } yy+=size*lh }
  return y+L.length*size*lh }
const textH=(s,size,max,lh=1.5)=>flow(s,size,max).length*size*lh, textW=(s,size)=>flow(s,size,9999)[0].w;
const ui=f=>{const o=F;F="Hun";try{f()}finally{F=o}};
/* ---- shapes ---- */
function rr(x,y,w,h,r,fill,st,lw=4){ g.beginPath(); g.roundRect(x,y,w,h,Math.min(r,w/2,h/2)); if(fill){g.fillStyle=fill;g.fill()} if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke()} }
function ell(x,y,a,b,fill,st,lw=4){ g.beginPath(); g.ellipse(x,y,a,b,0,0,6.2832); if(fill){g.fillStyle=fill;g.fill()} if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke()} }
function poly(p,fill,st,lw=4,close=true){ g.beginPath(); p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])); if(close)g.closePath(); g.lineJoin=g.lineCap="round"; if(fill){g.fillStyle=fill;g.fill()} if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke()} }
const ln=(x,y,a,b,c=INK,w=4)=>poly([[x,y],[a,b]],null,c,w,false);
function arrow(x,y,a,b,c=ROSE,w=7){ const t=Math.atan2(b-y,a-x),h=w*2.4; ln(x,y,a-Math.cos(t)*h*.7,b-Math.sin(t)*h*.7,c,w); poly([[a,b],[a-Math.cos(t-.5)*h,b-Math.sin(t-.5)*h],[a-Math.cos(t+.5)*h,b-Math.sin(t+.5)*h]],c) }
function op(o,x,y,s,c=INK){ const w=s*.17; ln(x-s/2,y,x+s/2,y,c,w); if(o==="+")ln(x,y-s/2,x,y+s/2,c,w); if(o==="="){} }
const eq=(x,y,s,c=INK)=>{ln(x-s/2,y-s*.18,x+s/2,y-s*.18,c,s*.15);ln(x-s/2,y+s*.18,x+s/2,y+s*.18,c,s*.15)};
const panel=(x,y,w,h,r=28,fill=CREAM,st=INK)=>{ rr(x,y+6,w,h,r,"#5b2a4e40"); rr(x,y,w,h,r,fill,st,4) };
const at=(x,y,s,f)=>{ g.save(); g.translate(x,y); g.scale(s,s); f(); g.restore() };
/* ---- pictures drawn in a box of about 100 x 100, centre 0,0 ---- */
const wheel=(x,y)=>{ell(x,y,11,11,"#7a5a7c",INK,3);ell(x,y,4,4,"#fff")};
const P={
 train(){ rr(-48,-6,60,34,8,PINK,INK,3); rr(10,-34,38,62,9,MINT,INK,3); rr(17,-26,24,20,5,"#fff",INK,3); rr(-38,-34,16,28,4,GOLD,INK,3); ell(-30,-40,13,7,"#fff",INK,3); wheel(-34,34);wheel(-4,34);wheel(30,34) },
 bus(){ rr(-50,-30,100,60,12,GOLD,INK,3); for(const x of[-41,-17,7])rr(x,-20,19,20,4,"#dff4ff",INK,3); rr(31,-20,12,40,4,"#fff",INK,3); wheel(-26,32);wheel(24,32) },
 coin(){ ell(0,0,38,38,GOLD,INK,4); ell(0,0,28,28,null,"#e0a800",4); poly([[0,-18],[5,-5],[18,-5],[8,4],[12,17],[0,9],[-12,17],[-8,4],[-18,-5],[-5,-5]],"#fff3b0","#e0a800",2) },
 goal(){ im("ic-gift",-44,-44,88,88) },
 scale(){ ell(0,-36,40,8,"#dfe7f5",INK,3); rr(-7,-32,14,10,2,"#c9b8dd",INK,3); poly([[-26,-22],[26,-22],[40,40],[-40,40]],MINT,INK,3); ell(0,10,21,21,"#fff",INK,3); for(let i=0;i<8;i++){const a=i*Math.PI/4;ln(Math.cos(a)*15,10+Math.sin(a)*15,Math.cos(a)*18,10+Math.sin(a)*18,INK,2)} ln(0,10,8,0,ROSE,3) },
 balance(){ ln(0,-34,0,34,INK,6); rr(-24,32,48,10,5,GOLD,INK,3); ln(-38,-28,38,-28,INK,5); ell(0,-34,6,6,GOLD,INK,3); for(const x of[-38,38]){ ln(x,-28,x-14,4,INK,2);ln(x,-28,x+14,4,INK,2); g.beginPath();g.arc(x,4,16,0,Math.PI);g.closePath();g.fillStyle=PINK;g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke() } },
 seesaw(){ poly([[0,-2],[20,34],[-20,34]],LILAC,INK,3); rr(-46,-10,92,9,4,GOLD,INK,3); for(const x of[-34,34]){ g.beginPath();g.moveTo(x-16,-22);g.quadraticCurveTo(x,-4,x+16,-22);g.closePath();g.fillStyle="#fff";g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke() } },
 pitcher(){ g.beginPath();g.ellipse(26,2,17,20,0,-1.5,1.5);g.strokeStyle=INK;g.lineWidth=5;g.stroke(); poly([[-30,-40],[26,-40],[22,40],[-22,40]],"#e9f8ff",INK,3); poly([[-26,-8],[23.500,-8],[21,38],[-21,38]],"#9fd8f5"); poly([[-30,-40],[-38,-34]],null,INK,3,false) },
 jar(){ rr(-20,-42,40,12,4,PINK,INK,3); poly([[-16,-30],[16,-30],[27,-14],[27,40],[-27,40],[-27,-14]],"#e9f8ff",INK,3); poly([[-25,2],[25,2],[25,38],[-25,38]],"#9fd8f5") },
 bowl(){ g.beginPath();g.moveTo(-42,-16);g.quadraticCurveTo(-36,30,-12,32);g.lineTo(12,32);g.quadraticCurveTo(36,30,42,-16);g.closePath();g.fillStyle=PINK;g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke(); ell(0,-16,42,9,"#9fd8f5",INK,3) },
 bucket(){ g.beginPath();g.ellipse(0,-22,36,34,0,Math.PI,0);g.strokeStyle=INK;g.lineWidth=4;g.stroke(); poly([[-38,-22],[38,-22],[28,40],[-28,40]],LILAC,INK,3); ell(0,-22,38,9,"#9fd8f5",INK,3) },
 teapot(){ poly([[-24,0],[-46,-18],[-40,-24],[-20,-14]],MINT,INK,3); g.beginPath();g.ellipse(28,4,16,18,0,-1.7,1.7);g.strokeStyle=INK;g.lineWidth=5;g.stroke(); ell(0,8,30,28,MINT,INK,3); ell(0,-20,18,6,"#fff",INK,3); ell(0,-29,5,5,GOLD,INK,3) },
 measure(){ g.beginPath();g.ellipse(26,2,16,18,0,-1.5,1.5);g.strokeStyle=INK;g.lineWidth=5;g.stroke(); rr(-28,-38,54,78,8,"#e9f8ff",INK,3); rr(-26,6,50,32,6,"#9fd8f5"); for(let i=0;i<5;i++)ln(-24,-24+i*13,i%2?-10:-16,-24+i*13,ROSE,3) },
 bottle(){ rr(-9,-46,18,12,3,ROSE,INK,3); poly([[-7,-34],[7,-34],[19,-12],[19,42],[-19,42],[-19,-12]],"#e9f8ff",INK,3); rr(-17,2,34,38,3,"#9fd8f5"); },
 cup(){ poly([[-26,-30],[26,-30],[20,38],[-20,38]],"#e9f8ff",INK,3); poly([[-23,-8],[23,-8],[19,36],[-19,36]],"#ffb7cf"); },
 clock(){ ell(-20,-34,11,9,PINK,INK,3);ell(20,-34,11,9,PINK,INK,3); ell(0,4,36,36,"#fff",INK,4); ln(0,4,0,-18,INK,4); ln(0,4,14,10,INK,4); ell(0,4,4,4,ROSE) },
 ruler(){ g.save();g.rotate(-.5); rr(-46,-14,92,28,4,GOLD,INK,3); for(let i=0;i<9;i++)ln(-38+i*9.500,-13,-38+i*9.500,i%2?-5:0,INK,2); g.restore() },
 scissors(){ ln(-18,-40,14,18,"#8d9bb5",8);ln(18,-40,-14,18,"#8d9bb5",8); ell(0,-8,4,4,INK); ell(-18,28,13,13,null,ROSE,7); ell(18,28,13,13,null,ROSE,7) },
 pencil(){ g.save();g.rotate(.7); rr(-9,-42,18,12,4,PINK,INK,3); rr(-9,-30,18,54,0,GOLD,INK,3); poly([[-9,24],[9,24],[0,44]],"#ffe9cf",INK,3); g.restore() },
 book(){ poly([[0,-24],[-42,-32],[-42,26],[0,34]],"#fff",INK,3); poly([[0,-24],[42,-32],[42,26],[0,34]],"#ffe1ee",INK,3); for(let i=0;i<3;i++){ln(-34,-16+i*14,-10,-12+i*14,LILAC,3);ln(34,-16+i*14,10,-12+i*14,LILAC,3)} },
 apple(){ ell(-13,6,24,28,"#ff6b7d",INK,3);ell(13,6,24,28,"#ff6b7d",INK,3);ell(0,10,24,24,"#ff6b7d"); ln(0,-16,5,-36,INK,5); ell(18,-32,13,7,MINT,INK,3); ell(-18,-4,5,8,"#ffc3cb") },
 banana(){ g.beginPath();g.moveTo(-40,-22);g.quadraticCurveTo(-24,42,40,14);g.quadraticCurveTo(44,4,34,2);g.quadraticCurveTo(-6,14,-26,-30);g.closePath();g.fillStyle="#ffdf5a";g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke(); ell(-34,-28,6,6,"#8a5a3a") },
 ball(){ ell(0,0,46,44,"#ffd9b0",INK,5); ell(-13,-15,13,8,"#fff3e2") },
 berry(){ g.beginPath();g.moveTo(0,44);g.bezierCurveTo(-52,10,-46,-28,0,-24);g.bezierCurveTo(46,-28,52,10,0,44);g.fillStyle="#ff6b7d";g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke(); for(const [x,y] of[[-18,-6],[0,-8],[18,-6],[-10,10],[10,10],[0,26]])ell(x,y,2.500,4,"#fff0b0"); poly([[-22,-26],[0,-18],[22,-26],[10,-34],[4,-44],[-4,-44],[-10,-34]],MINT,INK,3) },
 octo(){ for(let i=0;i<8;i++){const x=-38+i*76/7;g.beginPath();g.moveTo(x*.6,8);g.quadraticCurveTo(x,22,x*1.120,40);g.strokeStyle=INK;g.lineWidth=11;g.stroke();g.strokeStyle="#ff9ec3";g.lineWidth=6;g.stroke()} ell(0,-10,34,32,"#ff9ec3",INK,4); ell(-11,-10,4,6,INK);ell(11,-10,4,6,INK); g.beginPath();g.arc(0,0,7,.2,2.9);g.strokeStyle=INK;g.lineWidth=3;g.stroke() },
 chair(){ for(const x of[-28,28])ln(x,8,x,44,INK,7); for(const x of[-14,14])ln(x,4,x,30,INK,6); rr(-34,-44,68,42,12,LILAC,INK,4); rr(-38,-4,76,16,8,GOLD,INK,4) },
 bike(){ for(const x of[-28,28]){ell(x,18,20,20,"#fff",INK,5);ell(x,18,4,4,INK)} poly([[-28,18],[-10,-14],[18,-14],[0,18],[-28,18]],null,ROSE,6); ln(28,18,16,-28,ROSE,6); ln(8,-30,20,-30,INK,6); ln(0,18,-12,-20,ROSE,6); ln(-22,-22,-4,-22,INK,7) },
 spoon(){ ell(-24,0,20,14,"#dfe7f5",INK,3); ln(-4,0,44,0,INK,8); ln(-4,0,44,0,"#dfe7f5",3) }
};
const pic=(k,x,y,s)=>{ if(P[k])at(x,y,s/100,P[k]); else im(IMG["rw-"+k]?"rw-"+k:k,x-s/2,y-s/2,s,s) };
const block=(x,y,s,c=LILAC)=>{ rr(x,y,s,s,s*.18,c,INK,2.500); rr(x+s*.18,y+s*.16,s*.34,s*.16,s*.08,"#ffffff99") };
/* ---- the cake ---- */
const FLAV={straw:["#ffc3d8","#ff8fb8","#fff4f8"],mint:["#c5eedd","#7fcdaa","#f5fffa"],grape:["#dcc6f7","#b28be6","#fbf6ff"],lemon:["#fff0b0","#ffd65a","#fffdf0"],choco:["#d8a98c","#9a6248","#fff3ea"]};
function cake(cx,by,s,f){ const [a,b,c]=FLAV[f]; at(cx,by,s,()=>{ ell(0,2,236,30,"#5b2a4e33"); ell(0,-6,232,28,"#fff",INK,5); ell(0,-10,206,20,null,"#f3c9dc",4);
  let y=-8; for(const [w,h] of [[182,118],[136,104],[88,92]]){ const arc=x=>20*Math.sqrt(Math.max(0,1-(x/w)**2)), top=y-h;
    g.beginPath();g.moveTo(-w,top);g.lineTo(-w,y-14);g.ellipse(0,y-14,w,20,0,Math.PI,0,true);g.lineTo(w,top);g.closePath();g.fillStyle=a;g.fill();
    g.save();g.clip(); g.fillStyle="#ffffff40";g.fillRect(-w,top,w*.22,h+40); g.fillStyle=b; g.globalAlpha=.35; g.fillRect(w*.72,top,w*.3,h+40); g.globalAlpha=1;
    const n=Math.round(w/19),q=2*w/n; g.fillStyle=c; g.beginPath(); g.moveTo(-w,top-4); for(let i=0;i<n;i++){ const x0=-w+i*q,x1=x0+q,d=[30,17,38,22,33][i%5]; g.lineTo(x0,top+arc(x0)+8); g.bezierCurveTo(x0+1,top+arc(x0)+d+14,x1-1,top+arc(x1)+d+14,x1,top+arc(x1)+8) } g.lineTo(w,top-4); g.closePath(); g.fill();
    g.restore(); g.strokeStyle=INK;g.lineWidth=5;g.lineJoin="round"; g.beginPath();g.moveTo(-w,top);g.lineTo(-w,y-14);g.ellipse(0,y-14,w,20,0,Math.PI,0,true);g.lineTo(w,top);g.stroke();
    ell(0,top,w,21,c,INK,5); ell(0,top,w-14,14,null,b,3);
    const m=Math.round(w/11); for(let i=0;i<=m;i++){ const x=-w+8+i*(2*w-16)/m; ell(x,y-13+arc(x),7,7,b,INK,2.500) } y-=h-3 } }) }
/* ---- glass with water: c=[top,bottom,height,water] ---- */
function glass(cx,by,c,s=1,col="#8fcff2"){ const [a,b,h,f]=c; at(cx,by,s,()=>{ const t=b+(a-b)*f/h; poly([[-t/2,-f],[t/2,-f],[b/2,0],[-b/2,0]],col); ell(0,-f,t/2,Math.min(9,t*.09),"#ffffff88"); poly([[-a/2,-h],[-b/2,0],[b/2,0],[a/2,-h]],null,INK,5,false) }) }
/* ---- seesaw with two loads. tilt>0: right side down ---- */
function see(cx,cy,w,tilt,L,Rr){ const a=tilt*.17; poly([[cx,cy],[cx+w*.1,cy+w*.2],[cx-w*.1,cy+w*.2]],LILAC,INK,4); g.save();g.translate(cx,cy);g.rotate(a);rr(-w/2,-8,w,14,7,GOLD,INK,4);g.restore();
  const dx=Math.cos(a)*w*.36,dy=Math.sin(a)*w*.36; for(const [s,f] of [[-1,L],[1,Rr]]){ const x=cx+s*dx,y=cy+s*dy-8; g.beginPath();g.moveTo(x-w*.15,y-16);g.quadraticCurveTo(x,y+4,x+w*.15,y-16);g.closePath();g.fillStyle="#fff";g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke(); f(x,y-15) } }
function pile(x,y,n,s,c){ let k=Math.ceil((Math.sqrt(8*n+1)-1)/2),left=n; const rows=[]; while(left>0){const q=Math.min(k,left);rows.push(q);left-=q;k=Math.max(1,k-1)} rows.forEach((q,r)=>{for(let i=0;i<q;i++)block(x-q*s/2+i*s,y-(r+1)*s,s,c)}) }
/* ---- hint pictures (bar models) inside x,y,w,h ---- */
function hintPic(p,x,y,w,h){ const k=p[0], n=p.slice(1), L=x+18, Wd=w-36, num=(s,X,Y,c)=>ui(()=>T(s,X,Y,30,{a:"c",c,mid:1}));
  const bar=(X,Y,W,c,t,dash)=>{ g.save(); if(dash)g.setLineDash([9,7]); rr(X,Y,W,40,10,c,dash?ROSE:INK,3); g.restore(); if(t!=null)num(t,X+W/2,Y+20) };
  if(k==="buy"){ const it=[]; for(let i=0;i<n.length;i+=3)for(let j=0;j<n[i+1];j++)it.push([n[i],n[i+2]]); const q=Math.min(130,Wd/it.length); it.forEach(([c,v],i)=>{ const X=x+w/2+(i-(it.length-1)/2)*q; pic(c,X,y+h*.36,Math.min(h*.6,q*.8)); ui(()=>T(v+" 元",X,y+h*.84,26,{a:"c",mid:1})) }); return }
  // k groups of n with running totals; mode 0: no totals, 1: the last one is "？", 2: all
  if(k==="grp"){ const [m,q,mode]=n,rows=m>5?2:1,per=Math.ceil(m/rows); let B=[0,1]; for(let c=1;c<=q;c++){ const r=Math.ceil(q/c),z=Math.min(w/c/(per+.9),h/r/(rows+(mode?1.9:.9)),26); if(z>B[0]+.01)B=[z,c] } const [z,c]=B,r=Math.ceil(q/c),W=Math.min(w/c,z*(per+2)),H=Math.min(h/r,z*(rows+(mode?2.4:1.4)));
    for(let i=0;i<q;i++){ const R=i/c|0,cx=x+w/2+(i%c-(c-1)/2)*W,cy=y+h/2+(R-(r-1)/2)*H-(mode?z*.55:0); rr(cx-z*(per+.4)/2,cy-z*(rows+.4)/2,z*(per+.4),z*(rows+.4),z*.4,"#fff",LILAC,2.500); for(let j=0;j<m;j++)ell(cx+((j%per)-(Math.min(per,m-(j/per|0)*per)-1)/2)*z,cy+((j/per|0)-(rows-1)/2)*z,z*.36,z*.36,PINK,INK,1.500); if(mode)ui(()=>T(mode===1&&i===q-1?"？":m*(i+1),cx,cy+z*(rows/2+.95),Math.min(26,z*1.300),{a:"c",mid:1,c:i===q-1?ROSE:SOFT})) } return }
  const [a,b]=n, Y=y+h/2-20;
  if(k==="take"){ const u=Wd*.9/a,X=x+w/2-a*u/2; bar(X,Y,(a-b)*u,"#ffd9e7","？"); g.save();g.globalAlpha=.75;bar(X+(a-b)*u,Y,b*u,"#e8e0ea",b,1);g.restore(); arrow(X+(a-b/2)*u,Y-4,X+(a-b/2)*u+30,Y-28); ui(()=>T(a,X+a*u/2,Y+58,24,{a:"c",mid:1,c:SOFT})); g.beginPath();g.moveTo(X,Y+44);g.lineTo(X,Y+50);g.lineTo(X+a*u,Y+50);g.lineTo(X+a*u,Y+44);g.strokeStyle=SOFT;g.lineWidth=3;g.stroke() }
  else if(k==="join"){ const u=Wd*.9/(a+b),X=x+w/2-(a+b)*u/2; bar(X,Y,a*u,"#ffd9e7",a); bar(X+a*u,Y,b*u,"#c5eedd",b); g.beginPath();g.moveTo(X,Y+44);g.lineTo(X,Y+50);g.lineTo(X+(a+b)*u,Y+50);g.lineTo(X+(a+b)*u,Y+44);g.strokeStyle=SOFT;g.lineWidth=3;g.stroke(); T("一共？",x+w/2,Y+61,20,{a:"c",mid:1,c:SOFT}) }
  else if(k==="more"||k==="less"){ const mx=k==="more"?a+b:a,u=Wd*.9/mx,X=x+w/2-mx*u/2; bar(X,Y-28,a*u,"#ffd9e7",a); if(k==="more"){bar(X,Y+24,a*u,"#c5eedd",a);bar(X+a*u,Y+24,b*u,"#fff0b0","+"+b)}else{bar(X,Y+24,(a-b)*u,"#c5eedd","？");bar(X+(a-b)*u,Y+24,b*u,"#fff","−"+b,1)} }
  else if(k==="gap"){ const u=Wd*.9/b,X=x+w/2-b*u/2; bar(X,Y-28,b*u,"#fff0b0",b); bar(X,Y+24,a*u,"#ffd9e7",a); bar(X+a*u,Y+24,(b-a)*u,"#fff","？",1) } }
