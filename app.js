{
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* matnlar o'zimizning fayllardan: faqat shu teglar o'tadi, qolgan "<" oddiy belgi bo'ladi */
const rich=s=>String(s??'').replace(/<(?!\/?(sub|sup|code|pre|br|b)\b)/g,'&lt;').replace(/(<(?:sub|sup|code|pre|br|b)\b)[^>]*>/g,'$1>');
const tick=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>');
const plain=s=>String(s).replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const LV={1:'Oson',2:"O'rta",3:'Qiyin'},KN={kod:'Kod',hisob:'Hisob',test:'Test'};
const T=window.TOPICS,TN=Object.fromEntries(T.map(t=>[t.id,t.n]).concat(Object.entries(window.EXTRA)));
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let P=[],V=[],byId={};
/* test variantlari har ochilishda bir xil, lekin aralash tartibda */
const perm=(id,n)=>{let h=7;for(const c of id)h=Math.imul(h,31)+c.charCodeAt(0)|0;const r=()=>(h=Math.imul(h^h>>>15,2246822519)+1|0,h>>>0);return[...Array(n).keys()].map(i=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])};

/* ---------- saqlash: har yozuv {v, t}; brauzer va hisob nusxalari vaqt bo'yicha birlashadi ---------- */
const LS='chipyol-v1';let S={},dev='x';
const ls={g(k){try{return localStorage.getItem(k)}catch(e){return null}},s(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
try{S=JSON.parse(ls.g(LS)||'{}')||{}}catch(e){S={}}
dev=ls.g('chipyol-dev')||Math.random().toString(36).slice(2,7);ls.s('chipyol-dev',dev);
const get=k=>S[k]&&S[k].v!==null?S[k].v:undefined;
function put(k,v){S[k]={v,t:Date.now()};ls.s(LS,JSON.stringify(S));push()}
const keys=p=>Object.keys(S).filter(k=>k.startsWith(p)&&S[k].v!==null);
function bump(){const k='d:'+day()+':'+dev;put(k,(get(k)||0)+1)}
const dayCount=d=>keys('d:'+d+':').reduce((a,k)=>a+S[k].v,0);
function prune(){const old=day(new Date(Date.now()-40*864e5));for(const k in S)if(k.startsWith('plan:')&&k.slice(5)<old)delete S[k];keys('m:').sort().slice(0,-60).forEach(k=>delete S[k])}
let doc=null,known=null,busy=false,dirty=false,tm=0,ready;const synced=new Promise(r=>ready=r);
const sayS=t=>$('#sync').textContent=t;
function merge(o){let ch=false;for(const k in o||{})if(!S[k]||o[k].t>S[k].t){S[k]=o[k];ch=true}return ch}
function push(){if(!doc||!known)return;dirty=true;clearTimeout(tm);tm=setTimeout(flush,1200)}
async function flush(){if(busy||!dirty||!doc)return;busy=true;dirty=false;prune();
  try{await doc.set({j:JSON.stringify(S)});sayS('Hisobingizda saqlandi')}catch(e){if(e&&e.code==='unavailable'){dirty=true;setTimeout(flush,4000+Math.random()*2000)}else{doc=null;sayS('Progress shu brauzerda saqlanadi')}}
  busy=false;if(dirty)push()}
(async()=>{try{
  if(!window.claude||!claude.use)return ready();
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=user&&await user.id();
  if(!db||!id)return ready();
  const prev=ls.g('chipyol-uid');if(prev&&prev!==id){S={};route()}ls.s('chipyol-uid',id);
  doc=db.doc('data/users/'+id+'/main');const lim=setTimeout(()=>{sayS("Hisobga ulanib bo'lmadi, hozircha shu brauzerda");ready()},10000);
  doc.onSnapshot(s=>{if(s.metadata.fromCache)return;clearTimeout(lim);let o={};try{o=JSON.parse((s.data()||{}).j||'{}')}catch(e){}
    const first=!known;known=o;const ch=merge(o);ls.s(LS,JSON.stringify(S));
    if(Object.keys(S).some(k=>!o[k]||S[k].t>o[k].t))push();sayS('Hisobingizda saqlanadi');ready();
    if(ch&&(first||!s.metadata.hasPendingWrites)&&!typing())route(true)},()=>{clearTimeout(lim);doc=null;sayS('Progress shu brauzerda saqlanadi');ready()});
  if(await user.isOwner())$('#foot').insertAdjacentHTML('beforeend','<p id="own">Faqat sizga ko\'rinadi: <a href="https://claude.ai/artifact/CsPh2Y5Yh8WgCQn7S4wGUG">HDL mashqxona</a> desktop ilovada kodni WSL\'da bir bosishda simulyatsiya qiladi.</p>');
}catch(e){ready()}})();
const typing=()=>{const a=document.activeElement;return a&&/INPUT|TEXTAREA/.test(a.tagName)||M.on};

/* ---------- umumiy hisoblar ---------- */
const pst=id=>get('p:'+id)||0;/* 1 o'zi yechdi, 2 yordam bilan, 3 xato */
const solved=id=>{const s=pst(id);return s===1||s===2};
const learned=id=>!!get('t:'+id);
const cur=()=>(T.find(t=>!learned(t.id))||T[T.length-1]).id;
const cnt=tp=>{const a=P.filter(p=>p.tp===tp);return[a.filter(p=>solved(p.id)).length,a.length]};
const main=$('#main');
const paint=(h,keep)=>{const y=scrollY;main.innerHTML=h;if(keep)scrollTo(0,y)};

/* ---------- sxema ---------- */
const RN={in:'Kirish, binafsha',proc:'Ishlov, yashil',ctl:'Boshqaruv, jigarrang',out:'Chiqish, qizil'};
let dgT=0,dgR=0;
function diagram(host,id){
  const D=window.DG[id];let n=0,playing=false;const B=Object.fromEntries(D.b.map(b=>[b[0],b]));
  const box=b=>{const[i,r,x,y,w,h,l,s]=b,two=s!==null;return`<g class="bk" data-b="${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="var(--${r}s)" stroke="var(--${r})" stroke-width="1.6"/><text x="${x+w/2}" y="${y+h/2+(two?-3:4)}" text-anchor="middle" font-size="${l.length*6.3>w-6?10:12}" font-weight="600" fill="var(--${r})">${esc(l)}</text>${two?`<text class="sb" x="${x+w/2}" y="${y+h/2+12}" text-anchor="middle" fill="var(--${r})"></text>`:''}</g>`};
  const path=p=>'M'+p.split(' ').join(' L');
  host.innerHTML=`<div class="dg"><h3>${esc(D.n)}</h3><svg viewBox="0 0 360 ${D.h}" role="img" aria-label="${esc(D.n)} sxemasi"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>${D.w.map(w=>`<path class="wr ${w[1]}" data-w="${w[0]}" d="${path(w[2])}" marker-end="url(#ah)"/>${w[3]?`<text class="wl" x="${w[4]}" y="${w[5]}" text-anchor="middle">${esc(w[3])}</text>`:''}`).join('')}${D.b.map(box).join('')}<g id="dots"></g></svg>
  <div class="lg"><span><i class="in" style="background:var(--ins)"></i>Kirish</span><span><i class="proc" style="background:var(--procs)"></i>Ishlov</span><span><i class="ctl" style="background:var(--ctls)"></i>Boshqaruv</span><span><i class="out" style="background:var(--outs)"></i>Chiqish</span><span><svg viewBox="0 0 26 8"><path d="M0 4H26" stroke="var(--ink)" stroke-width="1.8"/></svg>ma'lumot</span><span><svg viewBox="0 0 26 8"><path d="M0 4H26" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="4 3"/></svg>boshqaruv signali</span></div>
  <p class="cap" aria-live="polite"></p><div class="row"><button class="b p" data-g="play">Boshlash</button><button class="b" data-g="step">Qadam</button><button class="b" data-g="reset">Qayta</button><span class="m sm" data-g="no"></span></div></div>
  <ul class="roles">${D.r.map(r=>`<li><b class="${r[1]}">${esc(r[0])}</b> <span class="m">(${RN[r[1]]}):</span> ${esc(r[2])}</li>`).join('')}</ul>`;
  const fit=(t,b)=>{const L=b[6]?String(t.textContent).length*6.7:0;t.style.fontSize=L>b[4]-4?Math.max(8,11*(b[4]-4)/L)+'px':''};
  const show=()=>{clearInterval(dgR);const v={};D.b.forEach(b=>v[b[0]]=b[7]);for(let i=0;i<n;i++)Object.assign(v,D.s[i][2]);
    const s=D.s[n-1],on=s?s[0].split(' '):[],wo=s?s[1].split(' ').filter(Boolean):[];
    $$('[data-b]',host).forEach(g=>{const b=B[g.dataset.b];g.classList.toggle('off',!!s&&!on.includes(b[0]));const t=$('.sb',g);if(t){t.textContent=v[b[0]]||'';fit(t,b)}});
    $$('[data-w]',host).forEach(w=>w.classList.toggle('on',wo.includes(w.dataset.w)));
    $('.cap',host).textContent=s?s[3]:"Boshlash tugmasi hamma qadamni ketma-ket ko'rsatadi, Qadam tugmasi bittadan yuradi.";
    $('[data-g=no]',host).textContent=n+' / '+D.s.length;$('[data-g=play]',host).textContent=playing?"To'xtatish":n>=D.s.length?'Yana boshlash':'Boshlash';$('[data-g=step]',host).disabled=n>=D.s.length;
    const dots=$('#dots',host);dots.innerHTML='';if(!wo.length||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const ps=wo.map(w=>{const p=$(`[data-w="${w}"]`,host),c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('r',4);c.setAttribute('fill',p.classList.contains('c')?'var(--ctl)':'var(--ink)');dots.append(c);return[p,c,p.getTotalLength()]});
    const t0=performance.now(),me=++dgT;const f=t=>{if(me!==dgT||!host.isConnected)return;const k=(t-t0)/1100;ps.forEach(([p,c,L])=>{const q=p.getPointAtLength(L*Math.min(1,k%1.25));c.setAttribute('cx',q.x);c.setAttribute('cy',q.y)});requestAnimationFrame(f)};requestAnimationFrame(f)};
  let tmr=0;const stop=()=>{playing=false;clearTimeout(tmr)};
  const go=()=>{if(!host.isConnected)return;n++;if(n>=D.s.length)playing=false;show();if(playing)tmr=setTimeout(go,1800+D.s[n-1][3].length*32)};
  host.onclick=e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(g==='play'){if(playing){stop();show()}else{if(n>=D.s.length)n=0;playing=true;go()}}else if(g==='step'){stop();if(n<D.s.length)n++;show()}else if(g==='reset'){stop();n=0;show()}};
  show();
}

/* ---------- 1. xarita ---------- */
let sel=null;
function vMap(keep){
  sel=sel||cur();const t=T.find(x=>x.id===sel),k=T.indexOf(t),hl=t.hl==='*'?null:t.hl.split(' ');
  const die=`<svg class="die" viewBox="0 0 360 306" role="img" aria-label="NPU kristallining soddalashtirilgan bloklari">${`<rect class="fr" x="8" y="98" width="344" height="200" rx="3"/><text x="344" y="111" text-anchor="end">NPU</text>`}${window.DIE.map(([i,x,y,w,h,l,tp])=>{const on=!hl||hl.includes(i);let c='';if(i==='mac')for(let r=0;r<4;r++)for(let q=0;q<4;q++)c+=`<rect x="${x+10+q*31}" y="${y+22+r*19}" width="26" height="14"  style="fill:${on?'var(--band)':'var(--bg)'};stroke:none"/>`;return`<g class="k ${on?'on':''}" data-tp="${tp}"><title>${esc(l)}: ${esc(TN[tp])} mavzusi</title><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>${c}<text x="${x+w/2}" y="${i==='mac'?y+15:y+h/2+4}" text-anchor="middle">${esc(l)}</text></g>`}).join('')}</svg>`;
  const [a,b]=cnt(t.id);
  paint(`<div class="band"><div class="w hero"><div><h1>Tranzistordan NPU'gacha, bitta yo'l</h1><p class="lead">O'nta mavzu, tartib bilan. Mavzuni tanlang: u NPU kristallining qayerida ishlatilishi rasmda yonadi.</p><ol class="path">${T.map((x,i)=>{const c=cnt(x.id);return`<li><button data-s="${x.id}" ${x.id===sel?'aria-current="true"':''}><span class="n">${i+1}</span><span>${esc(x.n)}</span><span class="c">${learned(x.id)?"✓ o'rganildi":c[0]+'/'+c[1]+' masala'}</span></button></li>`}).join('')}</ol></div><div class="pic">${die}<p class="where">Soddalashtirilgan chizma: haqiqiy NPU larda bloklar soni va joylashuvi turlicha.</p></div></div></div>
  <div class="w tp" id="tp"><section><h2>${k+1}. ${esc(t.full||t.n)}</h2><dl><dt>Qisqa ta'rif</dt><dd>${esc(t.q)}</dd><dt>Oldin nimani bilish kerak</dt><dd>${t.pre.length?`<div class="row">${t.pre.map(p=>`<button class="pre" data-s="${p}">${learned(p)?'✓ ':''}${esc(TN[p])}</button>`).join('')}</div>`:esc(t.pt)}</dd><dt>NPU'ning qayerida ishlatiladi</dt><dd>${esc(t.npu)}</dd></dl>
  <div class="row"><button class="b p" data-l="${t.id}">${learned(t.id)?"✓ O'rganildi, belgini olish":"O'rgandim"}</button><a class="b" href="#masalalar" data-f="${t.id}">Masalalar: ${a} / ${b}</a>${k<T.length-1?`<button class="b" data-s="${T[k+1].id}">Keyingi: ${esc(T[k+1].n)}</button>`:''}</div></section><section id="dg"></section></div>`,keep);
  diagram($('#dg'),t.id);
}

/* ---------- 2. masalalar ---------- */
const F={tp:'',lv:'',k:'',st:'',q:''};let shown=40,PV={};
const match=p=>(!F.tp||p.tp===F.tp)&&(!F.lv||p.lv==F.lv)&&(!F.k||p.k===F.k)&&(!F.st||(F.st==='ok'?solved(p.id):F.st==='no'?pst(p.id)===3:!pst(p.id)))&&(!F.q||p.tx.includes(F.q.toLowerCase()));
const mark=p=>{const s=pst(p.id);return s===1?'<span class="st ok" title="O\'zim yechdim">✓</span>':s===2?'<span class="st h" title="Yordam bilan">≈</span>':s===3?'<span class="st no" title="Xato">✗</span>':'<span class="st m">·</span>'};
const ttl=p=>p.t?esc(p.t):esc(plain(p.q).replace(/\s+/g,' '));
const no=p=>p.z?p.z.slice(1).replace('-','.')+' ':'';
function rows(){const a=P.filter(match);$('#cnt').textContent=a.length+' ta masala, '+a.filter(p=>solved(p.id)).length+' tasi yechilgan';
  $('#ls').innerHTML=a.slice(0,shown).map(p=>`<li><a href="#m-${p.id}">${mark(p)}<span class="t">${no(p)}${ttl(p)}</span><span class="g"><span class="lv${p.lv}">${LV[p.lv]}</span>, ${KN[p.k]}, ${esc(TN[p.tp])}</span></a></li>`).join('')||'<li class="m" style="padding:26px 0">Bu filtrda masala yo\'q. Filtrlardan birini "Hammasi" ga qaytaring.</li>';
  $('#more').hidden=a.length<=shown}
function vList(keep){
  const o=(v,l,c)=>`<option value="${v}" ${String(F[c])===String(v)?'selected':''}>${esc(l)}</option>`;
  paint(`<div class="band"><div class="w"><h1>Masalalar</h1><form class="flt" id="flt"><label>Mavzu<select id="f-tp">${o('','Hammasi','tp')}${Object.entries(TN).map(([k,v])=>o(k,v,'tp')).join('')}</select></label><label>Daraja<select id="f-lv">${o('','Hammasi','lv')}${[1,2,3].map(l=>o(l,LV[l],'lv')).join('')}</select></label><label>Tur<select id="f-k">${o('','Hammasi','k')}${o('kod','Kod (Verilog)','k')}${o('hisob','Hisob','k')}${o('test','Test','k')}</select></label><label>Holat<select id="f-st">${o('','Hammasi','st')}${o('new','Boshlanmagan','st')}${o('ok','Yechilgan','st')}${o('no','Xato qilingan','st')}</select></label><label>Qidirish<input id="f-q" type="search" value="${esc(F.q)}" placeholder="masalan: FIFO"></label></form></div></div>
  <div class="w" style="padding-top:20px"><p class="m" id="cnt"></p><ul class="ls" id="ls"></ul><button class="b" id="more" style="margin-top:16px">Yana 40 ta</button><p class="m sm" style="margin-top:22px">Belgilar: ✓ o'zim yechdim, ≈ yordam bilan, ✗ xato. Daraja taxminiy: u mavzu murakkabligiga qarab qo'yilgan, statistikaga emas.</p></div>`,keep);
  rows();$('#flt').onsubmit=e=>e.preventDefault();$('#flt').oninput=e=>{F[e.target.id.slice(2)]=e.target.value.trim();shown=40;rows()};$('#more').onclick=()=>{shown+=40;rows()};
}
function setP(p,v){if(!pst(p.id)||pst(p.id)===3||v===1&&pst(p.id)===2)bump();put('p:'+p.id,v)}
const copy=async(t,b)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Nusxa olindi'}catch(e){b.textContent='Nusxa olinmadi, matnni belgilang'}setTimeout(()=>b.textContent=o,1800)};
function vProb(id,keep){
  const p=byId[id];if(!p){location.hash='#masalalar';return}
  let v=PV[id];if(!v){v=PV[id]={h:0,sol:false,pick:-1,cut:[],inp:'',vi:0,code:ls.g('chipyol-kod-'+id)||'',ord:p.k==='test'?perm(id,p.o.length):null}}
  let L=P.filter(match);if(!L.includes(p))L=P;const i=L.indexOf(p),pv=L[i-1],nx=L[i+1];
  let b='';
  if(p.k==='test'){const dn=v.pick>=0;
    b=`<div class="op">${p.o.map((_,j)=>v.ord[j]).map((oi,j)=>`<button data-o="${oi}" ${dn||v.cut.includes(oi)?'disabled':''} class="${dn?(oi===p.a?'ok':oi===v.pick?'no':''):v.cut.includes(oi)?'cut':''}"><b>${'ABCDEF'[j]}</b><span>${rich(p.o[oi])}</span></button>`).join('')}</div>
    <div class="row">${dn?'<button class="b" data-a="again">Qayta yechish</button>':`<button class="b" data-a="cut" ${v.cut.length?'disabled':''}>Maslahat: ikki noto'g'ri variantni o'chir</button>`}</div>
    ${dn?`<div class="box" role="status"><h3 class="${v.pick===p.a?'lv1':'lv3'}">${v.pick===p.a?"To'g'ri":"Noto'g'ri"}</h3><p><b>Yechim:</b> ${rich(p.o[p.a])}</p><p><b>Tushuntirish:</b> ${rich(p.e)}</p>${p.fl?`<div class="fl"><b>Diqqat:</b> ${rich(p.fl)}</div>`:''}</div>`:''}`}
  else{
    const hints=v.h?`<div class="box"><h3>Maslahatlar</h3><ol>${p.h.slice(0,v.h).map(h=>`<li>${p.k==='kod'?tick(h):rich(h)}</li>`).join('')}</ol></div>`:'';
    const hb=`<button class="b" data-a="hint" ${v.h>=p.h.length?'disabled':''}>Maslahat ${Math.min(v.h+1,p.h.length)} / ${p.h.length}</button><button class="b" data-a="sol">${v.sol?'Yechimni yashirish':"Yechimni ko'rsatish"}</button>`;
    if(p.k==='hisob')b=`<form id="hf" class="row"><label for="ans" class="sr m sm" style="width:100%">Javobingiz${p.u?': '+esc(p.u):''}</label><input class="inp" id="ans" style="max-width:230px" autocomplete="off" value="${esc(v.inp)}"><button class="b p">Tekshirish</button></form><p id="res" role="status" style="min-height:1.6em;margin-top:8px;font-weight:600">${v.msg||''}</p><div class="row">${hb}</div>${hints}${v.sol?`<div class="box"><h3>Yechim: ${esc(p.a.replace('-','−').replace('.',','))} ${/masalan/.test(p.u)?'':esc(p.u)}</h3><p><b>Tushuntirish:</b> ${rich(p.e)}</p></div>`:''}`;
    else{const s=p.s[v.vi];b=`<div class="row">${hb}${p.z?`<a class="b" href="https://claude.ai/artifact/7ADd5ovvjwzEtbRubbv1Gc#${p.z}">Mashqxonada qatorma-qator yozish</a>`:''}</div>${hints}
      <div class="box"><h3>Kodingiz va simulyatsiya</h3><p>Brauzer bu sahifada Verilog simulyatsiya qilmaydi. Kodni shu yerga yozing, keyin buyruqni nusxalab Linux yoki WSL terminaliga bir marta qo'ying: fayllar yaratiladi, Icarus Verilog testbench bilan tekshiradi va oxirida <code>NATIJA: PASS</code> yoki <code>FAIL</code> chiqadi.</p><textarea class="inp" id="code" spellcheck="false" aria-label="Kodingiz" placeholder="module ${p.slug} (">${esc(v.code)}</textarea><div class="row" style="margin-top:10px"><button class="b p" data-a="cmd">Buyruqni nusxalash</button><button class="b" data-a="tb">Testbench nusxasi</button></div>
      <p class="m sm" style="margin-top:10px">Kompyuteringizda Icarus bo'lmasa: <a href="https://www.edaplayground.com">EDA Playground</a> saytida dizayn va testbench ni ikki oynaga qo'yib ishga tushirsa bo'ladi (saytga kirish kerak bo'lishi mumkin). Ubuntu da o'rnatish: <code>sudo apt install iverilog</code>.</p></div>
      ${v.sol?`<div class="box"><h3>Yechim</h3>${p.s.length>1?`<div class="seg" role="group" aria-label="Yozish usullari">${p.s.map((x,j)=>`<button data-v="${j}" aria-pressed="${j===v.vi}">${esc(x.n)}</button>`).join('')}</div>`:''}<pre tabindex="0"><code>${esc(s.c)}</code></pre><p><b>Tushuntirish:</b> ${tick(s.w)}</p><p class="m sm">Bu yechim testbench bilan Icarus Verilog 12 da tekshirilgan.</p></div>`:''}
      <div class="box"><h3>Natija</h3><div class="seg" role="group"><button data-r="1" aria-pressed="${pst(id)===1}">O'zim yechdim</button><button data-r="2" aria-pressed="${pst(id)===2}">Yechimga qarab tushundim</button><button data-r="3" aria-pressed="${pst(id)===3}">Hali tushunmadim</button></div></div>`}
  }
  paint(`<div class="w pb"><div class="row" style="justify-content:space-between"><a class="b" href="#masalalar">Ro'yxat</a><span class="row">${pv?`<a class="b" href="#m-${pv.id}" aria-label="Oldingi masala">←</a>`:''}<span class="m sm">${i+1} / ${L.length}</span>${nx?`<a class="b" href="#m-${nx.id}">Keyingi →</a>`:''}</span></div>
  <p class="m sm" style="margin:20px 0 0">${mark(p)} <span class="lv${p.lv}">${LV[p.lv]}</span>, ${KN[p.k]}, <a href="#x-${T.some(t=>t.id===p.tp)?p.tp:'flow'}" ${T.some(t=>t.id===p.tp)?'':'hidden'}>${esc(TN[p.tp])}</a>${T.some(t=>t.id===p.tp)?'':esc(TN[p.tp])}</p>${p.t?`<h2>${no(p)}${esc(p.t)}</h2>`:''}<div class="q">${p.k==='kod'?tick(p.q):rich(p.q)}</div>${b}</div>`,keep);
  const re=()=>vProb(id,true),R=main.firstElementChild;
  const c=$('#code');if(c)c.oninput=()=>{v.code=c.value;ls.s('chipyol-kod-'+id,c.value)};
  const f=$('#hf');if(f){$('#ans').oninput=e=>v.inp=e.target.value;f.onsubmit=e=>{e.preventDefault();const r=check(p,v.inp);if(r===null){v.msg='Avval javob yozing: '+esc(p.u||'son');return re()}v.msg=r?'<span class="lv1">To\'g\'ri. Yechimni ochib, yo\'lingizni solishtiring.</span>':'<span class="lv3">Hali emas. Maslahatni oching yoki qayta hisoblang.</span>';if(r)setP(p,v.h||v.sol?2:1);else if(!solved(id))put('p:'+id,3);re()}}
  R.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if(d.o!==undefined){v.pick=+d.o;if(v.pick===p.a)setP(p,v.cut.length?2:1);else{if(!pst(id))bump();put('p:'+id,3)}re()}
    else if(d.v!==undefined){v.vi=+d.v;re()}
    else if(d.r){+d.r===3?put('p:'+id,3):setP(p,+d.r);re()}
    else if(d.a==='hint'){v.h++;re()}else if(d.a==='sol'){v.sol=!v.sol;re()}
    else if(d.a==='cut'){v.cut=p.o.map((_,j)=>j).filter(j=>j!==p.a).sort(()=>Math.random()-.5).slice(0,2);re()}
    else if(d.a==='again'){PV[id]=null;re()}
    else if(d.a==='tb')copy(p.tb,t);
    else if(d.a==='cmd'){if(!v.code.trim()){$('#code').focus();t.textContent='Avval kod yozing';setTimeout(re,1400);return}
      copy(`mkdir -p ~/chipyol/${p.slug} && cd ~/chipyol/${p.slug}\ncat > ${p.slug}.sv <<'EOF_HDL'\n\`timescale 1ns/1ps\n${v.code.replace(/^\s*`timescale[^\n]*\n/,'').trimEnd()}\nEOF_HDL\ncat > tb_${p.slug}.sv <<'EOF_HDL'\n${p.tb.trimEnd()}\nEOF_HDL\niverilog -g2012 -o sim ${p.slug}.sv tb_${p.slug}.sv && vvp -n sim\n`,t)}};
}
function check(p,s){s=s.trim();if(!s)return null;if(p.tol==='str'){const n=x=>x.toLowerCase().replace(/^4'b|^0x|_|\s/g,'').replace(/_/g,'');return n(s)===n(p.a)}
  s=s.replace(/\u2212/g,'-').replace(/\s/g,'');if(/^-?\d{1,3}(,\d{3})+$/.test(s)&&Math.abs(+p.a)>=1000)s=s.replace(/,/g,'');const x=parseFloat(s.replace(',','.'));if(isNaN(x))return null;return Math.abs(x-p.a)<=Math.max(Math.abs(p.a)*(p.tol||0),1e-6)}

/* ---------- 3. mock intervyu ---------- */
const CN={raqamli:'Raqamli mantiq',cmos:"CMOS va yarimo'tkazgich",rtl:'Verilog va RTL',oqim:'IC oqimi va STA',sys:'FIFO, AXI va SoC',npu:'NPU',analog:'Analog'},PN={1:'Asosiy',2:"O'rta",3:'Chuqur'},RT={1:'Bilmadim',2:'Qisman',3:"To'liq aytdim"};
const M={on:false,c:[],p:'',n:5,sec:90,w:'all',L:[],i:0,ans:false,uz:false,left:0,run:false,r:{}};let mt=0;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pool=()=>V.filter(q=>(!M.c.length||M.c.includes(q.c))&&(!M.p||q.p==M.p)&&(M.w==='all'||(M.w==='new'?!get('q:'+q.id):get('q:'+q.id)<3)));
function vMock(keep){
  if(M.on)return vRun(keep);const seg=(k,o)=>`<div class="seg">${o.map(([v,l])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${k==='c'?(v?M.c.includes(v):!M.c.length):String(M[k])===String(v)}">${esc(l)}</button>`).join('')}</div>`;
  const N=pool().length,hs=keys('m:').sort().reverse().slice(0,6);
  paint(`<div class="band"><div class="w"><h1>Mock intervyu</h1><p style="margin-top:12px">Savol inglizcha chiqadi va taymer boshlanadi. Ovoz chiqarib inglizcha javob bering, keyin namuna bilan solishtirib o'zingizni baholang.</p></div></div>
  <div class="w mk"><section><fieldset><legend>Bo'lim</legend>${seg('c',[['','Hammasi'],...Object.entries(CN)])}</fieldset><fieldset><legend>Chuqurlik</legend>${seg('p',[['','Hammasi'],...Object.entries(PN)])}</fieldset><fieldset><legend>Qaysi savollar</legend>${seg('w',[['all','Tasodifiy'],['new','Hali javob bermaganim'],['weak','Qiynalganlarim']])}</fieldset><fieldset><legend>Savollar soni</legend>${seg('n',[[1,'1'],[5,'5'],[10,'10'],[15,'15']])}</fieldset><fieldset><legend>Har savolga vaqt</legend>${seg('sec',[[60,'60 s'],[90,'90 s'],[120,'2 daqiqa'],[180,'3 daqiqa']])}</fieldset>
  <button class="b p" id="go" ${N?'':'disabled'}>Intervyuni boshlash</button> <span class="m sm">${N?`Tanlovga ${N} ta savol mos`:"Bu tanlovga savol yo'q, filtrni kengaytiring"}</span></section>
  <section><h3>Baholaringiz</h3><div class="bars">${Object.entries(CN).map(([k,l])=>{const a=V.filter(q=>q.c===k),f=a.filter(q=>get('q:'+q.id)===3).length;return`<div><span>${esc(l)}</span><span class="m">${f} / ${a.length}</span><span class="t"><i style="width:${f/a.length*100}%"></i></span></div>`}).join('')}</div><p class="m sm">Ustun "To'liq aytdim" deb baholangan savollarni ko'rsatadi.</p>${hs.length?`<h3 style="margin-top:22px">Oxirgi intervyular</h3><ul class="ls">${hs.map(k=>{const m=S[k].v,d=new Date(+k.slice(2));return`<li style="padding:8px 0;border-bottom:1px solid var(--line)">${day(d)}: ${m.n} savol, ${m.s[2]} to'liq, ${m.s[1]} qisman, ${m.s[0]} bilmadim</li>`}).join('')}</ul>`:''}<p class="m sm" style="margin-top:22px">Shaxsiy savollar (o'zini tanishtirish, motivatsiya) bu versiyada yo'q.</p></section></div>`,keep);
  main.onclick=null;$('.mk').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='go'){Object.assign(M,{on:true,i:0,r:{},L:shuf(pool()).slice(0,M.n)});M.n0=M.L.length;startQ();return}
    const{k,v}=b.dataset;if(!k)return;if(k==='c')M.c=v?(M.c.includes(v)?M.c.filter(x=>x!==v):[...M.c,v]):[];else M[k]=k==='n'||k==='sec'?+v:v;vMock(true)};
}
function startQ(){M.ans=false;M.left=M.sec;M.run=true;M.end=Date.now()+M.sec*1000;vRun();scrollTo(0,0);clearInterval(mt);mt=setInterval(tickT,200)}
const fmt=s=>{s=Math.ceil(s);return(s/60|0)+':'+String(s%60).padStart(2,'0')};
function tickT(){if(!M.run)return;M.left=Math.max(0,(M.end-Date.now())/1000);if(!M.left)M.run=false;const t=$('#tm');if(!t)return;t.textContent=fmt(M.left);$('#tb').style.width=M.left/M.sec*100+'%';if(!M.left){$('#ts').textContent='Vaqt tugadi. Fikringizni yakunlab, namuna javobni oching.';$('#ps').hidden=true}}
function vRun(keep){
  const q=M.L[M.i];
  if(!q){clearInterval(mt);const c=[1,2,3].map(x=>M.L.filter(z=>M.r[z.id]===x).length);if(!M.saved){M.saved=true;put('m:'+Date.now(),{n:M.L.length,s:c})}
    paint(`<div class="band"><div class="w"><h1>Intervyu tugadi: ${M.L.length} savoldan ${c[2]} tasi to'liq</h1><p style="margin-top:12px">Qisman: ${c[1]}, bilmadim: ${c[0]}. Baho sizning o'zingiznikidir, tizim javobingizni eshitmaydi.</p></div></div><div class="w" style="padding-top:26px"><h2>Savollar</h2><ul class="ls">${M.L.map(z=>`<li style="padding:14px 0;border-bottom:1px solid var(--line)"><b>${esc(z.q)}</b><br><span class="m sm">${esc(CN[z.c])}, ${RT[M.r[z.id]]}</span>${M.r[z.id]<3?`<details style="margin-top:6px"><summary style="cursor:pointer;min-height:32px">Namuna javobni o'qish</summary><p>${ansH(z)}</p></details>`:''}</li>`).join('')}</ul><div class="row" style="margin-top:20px"><button class="b p" id="again">Yana bir intervyu</button><button class="b" id="weak">Qiynalganlarni mashq qilish</button></div></div>`,keep);
    const x=w=>()=>{M.on=false;M.saved=false;M.w=w;vMock();scrollTo(0,0)};$('#again').onclick=x(M.w);$('#weak').onclick=x('weak');return}
  M.saved=false;
  paint(`<div class="band"><div class="w"><div class="row" style="justify-content:space-between"><span class="m">Savol ${M.i+1} / ${M.L.length}, ${esc(CN[q.c])}, ${PN[q.p]}</span><button class="b" id="quit">Chiqish</button></div><p class="iq" lang="en">${esc(q.q)}</p><p class="m" id="quz" ${M.uz?'':'hidden'}>${esc(q.qu)}</p><div class="tm" id="tm" role="timer" style="margin-top:18px">${fmt(M.left)}</div><div class="tb"><i id="tb" style="width:${M.left/M.sec*100}%"></i></div><p id="ts" class="m" role="status" style="margin:8px 0 0">${M.ans?'':M.left?'Ovoz chiqarib inglizcha javob bering.':'Vaqt tugadi.'}</p></div></div>
  <div class="w" style="padding-top:20px"><div class="row">${M.ans?'':`<button class="b p" id="sh">Namuna javobni ko'rsatish</button><button class="b" id="ps">${M.run?'Pauza':'Davom etish'}</button>`}${'speechSynthesis'in window?'<button class="b" id="sp">Savolni eshitish</button>':''}<button class="b" id="uz">${M.uz?"O'zbekchasini yashirish":"O'zbekchasi"}</button></div>
  ${M.ans?`<div class="an box">${ansH(q)}</div><h3 style="margin:14px 0 10px">O'z javobingizni baholang</h3><div class="row">${[1,2,3].map(r=>`<button class="b ${r===3?'p':''}" data-r="${r}">${RT[r]}</button>`).join('')}</div>`:''}</div>`,keep);
  const on=(i,f)=>{const b=$('#'+i);if(b)b.onclick=f};
  on('sh',()=>{M.ans=true;M.run=false;vRun(true)});on('uz',()=>{M.uz=!M.uz;vRun(true)});on('quit',()=>{M.on=false;M.run=false;clearInterval(mt);vMock()});
  on('ps',()=>{if(M.run){M.run=false}else{M.run=true;M.end=Date.now()+M.left*1000}vRun(true)});
  on('sp',()=>{try{const u=new SpeechSynthesisUtterance(q.q);u.lang='en-US';u.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}});
  $$('[data-r]').forEach(b=>b.onclick=()=>{M.r[q.id]=+b.dataset.r;put('q:'+q.id,+b.dataset.r);bump();M.i++;if(M.L[M.i])startQ();else{vRun();scrollTo(0,0)}});
}
const ansH=q=>{const code=/^always/.test(q.a);return`${code?`<pre><code>${esc(q.a.replace(/ (begin|if|else|end)\b/g,'\n$1'))}</code></pre>`:`<span class="en" lang="en" style="display:block;max-width:68ch">${esc(q.a)}</span>`}<span style="display:block;margin-top:12px;max-width:68ch"><b>Tarjima:</b> ${esc(q.au)}</span><span style="display:block;margin-top:10px"><b>Maslahat:</b> ${esc(q.t)}</span>${q.fl?`<span class="fl" style="display:block"><b>Diqqat:</b> ${esc(q.fl)}</span>`:''}`};

/* ---------- 4. bugun ---------- */
const GO={30:{p:1,t:4,m:3},60:{p:2,t:8,m:5},120:{p:4,t:14,m:10}};
function plan(){const k='plan:'+day();let x=get(k);if(x)return x;const g=get('s:goal')||60,G=GO[g],c=cur(),ci=T.findIndex(t=>t.id===c);
  const ord=[...T.slice(ci),...T.slice(0,ci)].map(t=>t.id).concat(['hdl','flow']);const free=ks=>P.filter(p=>ks.includes(p.k)&&!solved(p.id)).sort((a,b)=>ord.indexOf(a.tp)-ord.indexOf(b.tp)||a.lv-b.lv);
  const bad=P.filter(p=>pst(p.id)===3).slice(0,5).map(p=>p.id);
  x={g,tp:c,p:free(['kod','hisob']).slice(0,G.p).map(p=>p.id),t:free(['test']).slice(0,G.t).map(p=>p.id),m:G.m,bad};put(k,x);return x}
const mockToday=()=>{const d=day();return keys('q:').filter(k=>day(new Date(S[k].t))===d).length};
async function vToday(keep){
  if(!doc||known);else{paint('<div class="band"><div class="w"><h1>Bugun</h1><p style="margin-top:12px">Progress hisobingizdan olinmoqda…</p></div></div>');await synced;if((location.hash||'')!=='#bugun')return}
  const x=plan(),t=T.find(y=>y.id===x.tp),dp=a=>a.filter(i=>solved(i)).length,nxt=a=>a.find(i=>!solved(i))||a[0];
  const mt0=Math.min(mockToday(),x.m),tk=[[learned(x.tp),`Mavzu: ${t.full||t.n}`,"O'qing, sxemani oxirigacha yuriting va o'rgandim deb belgilang",'#x-'+x.tp]];
  if(x.bad.length)tk.push([dp(x.bad)===x.bad.length,`Xatolarni qayta yechish: ${dp(x.bad)} / ${x.bad.length}`,'Oldin xato qilgan masalalaringiz','#m-'+nxt(x.bad)]);
  if(x.p.length)tk.push([dp(x.p)===x.p.length,`Kod va hisob masalalari: ${dp(x.p)} / ${x.p.length}`,x.p.map(i=>byId[i]?.t).filter(Boolean).join('; '),'#m-'+nxt(x.p)]);
  if(x.t.length)tk.push([dp(x.t)===x.t.length,`Test savollari: ${dp(x.t)} / ${x.t.length}`,[...new Set(x.t.map(i=>TN[byId[i]?.tp]))].join(', '),'#m-'+nxt(x.t)]);
  tk.push([mt0>=x.m,`Mock intervyu: ${mt0} / ${x.m} savol`,"Ovoz chiqarib, taymer bilan",'#mock']);
  const own=keys('own:').map(k=>[k,S[k].v]).filter(([,o])=>o.d===day()||!o.done).sort((a,b)=>a[0]<b[0]?-1:1);
  const dn=tk.filter(a=>a[0]).length+own.filter(([,o])=>o.done).length,all=tk.length+own.length;
  const pr=[['Mavzular',T.filter(y=>learned(y.id)).length,T.length],...['kod','hisob','test'].map(k=>[KN[k]+' masalalari',P.filter(p=>p.k===k&&solved(p.id)).length,P.filter(p=>p.k===k).length]),['Mock savollari (to\'liq aytilgan)',V.filter(q=>get('q:'+q.id)===3).length,V.length]];
  const ds=[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-13+i);return[d,dayCount(day(d))]}),mx=Math.max(1,...ds.map(d=>d[1]));
  const wd=['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'],mo=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'],D=new Date();
  paint(`<div class="band"><div class="w"><h1>Bugun: ${dn} / ${all} vazifa</h1><p style="margin-top:12px">${D.getDate()}-${mo[D.getMonth()]}, ${wd[D.getDay()]}. Vazifalar siz to'xtagan joydan olinadi va bajarilganda o'zi belgilanadi.</p><div class="row" style="margin-top:6px"><b>Kunlik vaqt:</b><div class="seg" id="gl">${[30,60,120].map(g=>`<button data-g="${g}" aria-pressed="${x.g===g}" style="border-color:var(--bline)">${g===120?'2 soat':g+' daqiqa'}</button>`).join('')}</div></div></div></div>
  <div class="w mk"><section><ul class="td">${tk.map(a=>`<li class="${a[0]?'done':''}"><span class="x" aria-label="${a[0]?'bajarildi':'bajarilmagan'}">${a[0]?'✓':''}</span><span><b>${esc(a[1])}</b><br><span class="m sm">${esc(a[2])}</span></span><a class="b" href="${a[3]}">${a[0]?"Ko'rish":'Boshlash'}</a></li>`).join('')}${own.map(([k,o])=>`<li class="${o.done?'done':''}"><button class="x" data-own="${k}" aria-label="${o.done?'Belgini olish':'Bajarildi deb belgilash'}">${o.done?'✓':''}</button><b>${esc(o.x)}</b><button class="b" data-del="${k}">O'chirish</button></li>`).join('')}</ul>
  <form id="of" class="row" style="margin-top:16px;flex-wrap:nowrap"><input class="inp" id="own-new" maxlength="140" aria-label="O'z vazifangiz" placeholder="O'z vazifangizni qo'shing"><button class="b" style="flex:none">Qo'shish</button></form></section>
  <section><h3>Umumiy progress</h3><div class="bars">${pr.map(([l,a,b])=>`<div><span>${esc(l)}</span><span class="m">${a} / ${b}</span><span class="t"><i style="width:${a/b*100}%"></i></span></div>`).join('')}</div><h3 style="margin-top:24px">Oxirgi 14 kun</h3><div class="dys" role="img" aria-label="Kunlik bajarilgan mashqlar soni">${ds.map(([d,c])=>`<span class="${c?'':'z'}" title="${day(d)}: ${c}">${c||''}<i style="height:${c/mx*62}px"></i>${d.getDate()}</span>`).join('')}</div><p class="m sm">Ustun: shu kuni yechilgan masala va javob berilgan savollar soni.</p><p style="margin-top:18px"><button class="b" id="rs">Progressni tozalash</button></p></section></div>`,keep);
  $('#gl').onclick=e=>{const g=+e.target.dataset.g;if(!g)return;put('s:goal',g);S['plan:'+day()]={v:null,t:Date.now()};vToday(true)};
  $('#of').onsubmit=e=>{e.preventDefault();const v=$('#own-new').value.trim();if(!v)return;put('own:'+Date.now(),{x:v,d:day(),done:false});vToday(true)};
  $('.td').onclick=e=>{const o=e.target.closest('[data-own]')?.dataset.own,d=e.target.closest('[data-del]')?.dataset.del;if(o)put(o,{...S[o].v,done:!S[o].v.done,d:day()});else if(d)put(d,null);else return;vToday(true)};
  $('#rs').onclick=e=>{const b=e.currentTarget;if(b.dataset.y){const t=Date.now();for(const k in S)S[k]={v:null,t};PV={};ls.s(LS,JSON.stringify(S));push();vToday()}else{b.dataset.y=1;b.textContent="Hammasi o'chadi. Tasdiqlash uchun yana bosing"}};
}

/* ---------- 5. keyingi bosqich ---------- */
function vNext(keep){const f=(k,l)=>`<a href="#m-${k}">${l}</a>`;
  paint(`<div class="band"><div class="w"><h1>Keyingi bosqich</h1><p style="margin-top:12px">Bu bo'limlar hali tayyor emas. Quyida ichiga nima kirishi va hozircha nimadan foydalansa bo'lishi yozilgan.</p></div></div><div class="w">
  <section class="nx"><h2>O'zing qurib ko'r</h2><div><p>Olti loyiha bosqichlarga bo'linadi: spetsifikatsiya, blok sxema, RTL, testbench, FPGA da sinash.</p><p><b>Tayyor boshlanish nuqtalari:</b> UART (${f('sv-8-6','uzatgich')}, ${f('sv-8-7','qabul qilgich')}), ${f('sv-7-5','FIFO')}, ${f('sv-3-6','ALU')}, ${f('sv-8-5','FIR filtr')}, ${f('sv-8-3','MAC')}. Kichik RISC-V va MAC massivi keyin qo'shiladi.</p></div></section>
  <section class="nx"><h2>Tizim dizayni</h2><div><p>Tezlik, quvvat va maydon muvozanati, pipeline, takt domenlari orasida o'tish (CDC), xotira ierarxiyasi, RTL'dan GDSII'gacha oqim.</p><p><b>Hozircha:</b> <a href="#masalalar" data-f="flow">IC oqimi testlari</a> va <a href="#masalalar" data-f="soc">SoC masalalari</a>.</p></div></section>
  <section class="nx"><h2>Vakansiyalar</h2><div><p>Hozircha bo'sh. Bu yerga faqat ochib tekshirilgan, sanasi yozilgan haqiqiy havolalar qo'yiladi. Muddati o'tgan e'lon olib tashlanadi.</p></div></section></div>`,keep)}

/* ---------- yo'naltirish ---------- */
let last='';
function route(keep){
  if(!P.length)return;const h=(location.hash||'#xarita').slice(1),same=h===last;last=h;dgT++;
  if(M.on&&h!=='mock'){M.run=false;clearInterval(mt)}
  let tab=h;keep=keep===true;
  if(h.startsWith('x-')){sel=T.some(t=>t.id===h.slice(2))?h.slice(2):cur();tab='xarita';vMap(keep);if(!keep)$('#tp').scrollIntoView()}
  else if(h.startsWith('m-')){tab='masalalar';vProb(h.slice(2),keep)}
  else if(h==='masalalar')vList(keep);else if(h==='mock')vMock(keep);else if(h==='bugun')vToday(keep);else if(h==='keyingi')vNext(keep);else{tab='xarita';vMap(keep)}
  $$('#tabs a').forEach(a=>a.getAttribute('href')==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const ta=$('#tabs [aria-current]'),tb=$('#tabs');if(ta)tb.scrollLeft=ta.offsetLeft-tb.offsetLeft-(tb.clientWidth-ta.offsetWidth)/2;
  if(!keep&&!same&&!h.startsWith('x-'))scrollTo(0,0);
}
addEventListener('hashchange',()=>route());
document.addEventListener('click',e=>{const s=e.target.closest('[data-s],.die [data-tp]'),l=e.target.closest('[data-l]'),f=e.target.closest('a[data-f]');
  if(f)Object.assign(F,{tp:f.dataset.f,lv:'',k:'',st:'',q:''});
  if(s&&main.contains(s)){sel=s.dataset.s||s.dataset.tp;const low=!!e.target.closest('.tp');vMap(true);if(low||innerWidth<=860)$('#tp').scrollIntoView({behavior:'smooth'})}
  if(l){const i=l.dataset.l;put('t:'+i,learned(i)?0:1);if(learned(i))bump();vMap(true)}});
addEventListener('claude:export',e=>{if(location.hash==='#masalalar')e.detail.setRows('#ls',P.filter(match).map(p=>({Masala:p.t||plain(p.q),Daraja:LV[p.lv],Tur:KN[p.k],Mavzu:TN[p.tp],Holat:['','O\'zim yechdim','Yordam bilan','Xato'][pst(p.id)]})))});

$('#foot').innerHTML=`<p>Materiallar: <a href="https://claude.ai/artifact/7ADd5ovvjwzEtbRubbv1Gc">SystemVerilog zinapoyasi</a>, <a href="https://claude.ai/artifact/QEKw2BvNZaGphYfmL22QfJ">Elektronika testlari</a> va suhbat savollari to'plami asosida. Kod yechimlari simulyatorda, hisob javoblari alohida hisob bilan tekshirilgan. Aniq shartga bog'liq javoblarda "Diqqat" yozuvi bor. Mashqxonadagi belgilar o'sha sahifada alohida saqlanadi.</p>`;
const load=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()});
const boot=d=>Promise.all(['kod.json','hisob.json','test.json','savol.json'].map(load)).then(([a,b,c,q])=>{
  const o=Object.keys(TN);P=[...a,...b,...c].sort((x,y)=>o.indexOf(x.tp)-o.indexOf(y.tp)||x.lv-y.lv);V=q;P.forEach(p=>{byId[p.id]=p;p.tx=(no(p)+(p.t||'')+' '+plain(p.q)+' '+(p.slug||'')+' '+(p.st||'')).toLowerCase()});
  if(d&&d.M){Object.assign(F,d.F);Object.assign(M,d.M);if(M.on){M.L=d.ids.map(i=>V.find(v=>v.id===i)).filter(Boolean);M.run=false}}
  route()}).catch(e=>{main.innerHTML='<div class="band"><div class="w"><h1>Masalalar yuklanmadi</h1><p>Internetni tekshirib, sahifani qayta oching.</p></div></div>';console.error(e)});
const hot=window.claude&&claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({F,M:{...M,L:[]},ids:M.L.map(q=>q.id)}));
hot&&hot.ready?hot.ready(boot):boot(hot&&hot.data);

}
