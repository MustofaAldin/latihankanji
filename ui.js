'use strict';
/* ---------- state ---------- */
let SH=null,FIT=null;
const NK=K.length;
const LSR='kanjiN4.custom.v1',LSP='kanjiN4.custom.prefs';
let SV={ranges:[]};
try{const s=localStorage.getItem(LSR);if(s)SV=Object.assign(SV,JSON.parse(s))}catch(e){}
const saveSV=()=>{try{localStorage.setItem(LSR,JSON.stringify(SV))}catch(e){}};
const S={src:'num',text:'1-20',parts:new Set([0]),nums:[],err:'',onlyWrong:false,shuffle:true,hint:false,count:'10',mode:'tes',qm:'arti',all:false,p:'play'};
try{
  const p=JSON.parse(localStorage.getItem(LSP)||'null');
  if(p){
    ['src','text','onlyWrong','shuffle','hint','count','qm'].forEach(k=>{if(p[k]!==undefined)S[k]=p[k]});
    if(Array.isArray(p.parts))S.parts=new Set(p.parts.filter(i=>PARTS[i]));
    else if(Array.isArray(p.cats))S.parts=new Set(p.cats.filter(g=>GROUPS[g]).flatMap(g=>GROUPS[g].parts));
    if(!S.parts.size)S.parts=new Set([0]);
  }
}catch(e){}
if(!['5','10','20','all'].includes(S.count))S.count='10';
S.src='cat';
if(!MODES.some(m=>m[0]===S.qm))S.qm='arti';
const savePrefs=()=>{try{localStorage.setItem(LSP,JSON.stringify({src:S.src,text:S.text,parts:[...S.parts],onlyWrong:S.onlyWrong,shuffle:S.shuffle,hint:S.hint,count:S.count,qm:S.qm}))}catch(e){}};
const gname=g=>GROUPS[g].name.replace(/^Kanji /,'');
const grange=g=>{const a=GROUPS[g].ids;return 'No. '+K[a[0]].no+'–'+K[a[a.length-1]].no};
const plabel=pi=>{const p=PARTS[pi];return gname(p.g)+(p.multi?' · Part '+(p.p+1):'')};
const prange=pi=>{const a=PARTS[pi].ids;return 'No. '+K[a[0]].no+'–'+K[a[a.length-1]].no};
function catsHTML(){
  return GROUPS.map((g,i)=>{
    const sel=g.parts.filter(pi=>S.parts.has(pi)).length,all=sel===g.parts.length,mix=sel>0&&!all;
    const head=`<button class="cat" data-act="cat" data-v="${i}" aria-pressed="${all}" data-s="${mix?'part':''}"><span class="bx">${mix?'–':'✓'}</span><span class="nm">${esc(gname(i))}</span><span class="mt">${grange(i)} · ${g.ids.length} kanji${g.parts.length>1?' · '+g.parts.length+' part':''}</span><span class="bp"><i style="width:${knownIn(g.ids)/g.ids.length*100}%"></i></span></button>`;
    const pts=g.parts.length>1?`<div class="pts">${g.parts.map(pi=>{const p=PARTS[pi],dn=knownIn(p.ids)===p.ids.length;return `<button class="pt${dn?' done':''}" data-act="part" data-v="${pi}" aria-pressed="${S.parts.has(pi)}">Part ${p.p+1}<small>${prange(pi)} · ${p.ids.length}</small></button>`}).join('')}</div>`:'';
    return `<div class="cgrp">${head}${pts}</div>`;
  }).join('');
}
function refCats(){const c=$('#cats');if(c)c.innerHTML=catsHTML()}
function refPnav(){
  const e=$('#pnav');if(!e)return;
  const a=[...S.parts].sort((x,y)=>x-y);
  if(S.src!=='cat'||a.length!==1){e.innerHTML='';return}
  const i=a[0];
  e.innerHTML=`<div class="pcur"><b>${esc(plabel(i))}</b><span>${prange(i)} · ${PARTS[i].ids.length} kanji</span></div><div class="row"><button class="btn ghost small" data-act="pgo" data-v="-1" ${i===0?'disabled':''}>← Sebelumnya</button><button class="btn small" data-act="pgo" data-v="1" ${i===PARTS.length-1?'disabled':''}>Part berikutnya →</button></div>`;
}
function nextBtn(){
  if(S.src!=='cat'||S.onlyWrong||!S.parts.size)return '';
  const n=Math.max(...S.parts)+1;if(n>=PARTS.length)return '';
  return `<button class="btn" data-act="pgo" data-v="1">Part berikutnya: ${esc(plabel(n))} →</button>`;
}
const MODE_TABS=[['tes','Tes acak'],['kuis','Kuis'],['kartu','Kartu']];
const MAINS={};
const H={};
/* ---------- range + category selection ---------- */
function parseRange(t){
  const s=t.trim();
  if(!s)return{err:'Isi nomor kanji, misalnya 1 - 20 atau 97 - 114.'};
  const norm=s.replace(/\s*[-–—~]\s*/g,'-').replace(/\s+(?=\d)/g,',');
  const set=new Set();
  for(const tok of norm.split(/[,;]+/).filter(Boolean)){
    const m=tok.match(/^(\d+)(?:-(\d+))?$/);
    if(!m)return{err:'"'+tok+'" tidak dikenali. Pakai format 1-20, atau 5, 8, 12, atau gabungan 1-20, 45, 97-114.'};
    let a=+m[1],b=m[2]===undefined?a:+m[2];
    if(a>b){const x=a;a=b;b=x}
    if(a<1||b>NK)return{err:'Nomor harus antara 1 dan '+NK+'. Kamu mengisi '+(m[2]===undefined?a:a+'-'+b)+'.'};
    for(let n=a;n<=b;n++)set.add(n);
  }
  return{nums:[...set].sort((x,y)=>x-y)};
}
function computeNums(){
  let base=[];S.err='';
  if(S.src==='num'){const r=parseRange(S.text);if(r.err)S.err=r.err;else base=r.nums}
  else if(!S.parts.size)S.err='Pilih minimal satu kategori atau part.';
  else base=[...S.parts].sort((a,b)=>a-b).flatMap(pi=>PARTS[pi].ids.map(i=>i+1));
  if(!S.err&&S.onlyWrong){
    base=base.filter(n=>ST.wrong[n]>0);
    if(!base.length)S.err='Belum ada kanji yang pernah salah di materi ini. Matikan filter atau berlatih dulu.';
  }
  S.nums=S.err?[]:base;
}
const selIds=needRd=>S.nums.map(n=>n-1).filter(i=>!needRd||K[i].rd.length);
const order=ids=>S.shuffle?shuffle(ids):ids.slice();
/* ---------- shared fragments ---------- */
function rdHTML(k){
  const row=(t,lab)=>{const a=k.rd.filter(r=>r.t===t);return a.length?`<div class="rd ${t}"><b>${lab}</b>${a.map(r=>`<span class="r"><span class="kana">${esc(r.kana)}</span><span class="rom">${esc(r.rom)}</span></span>`).join('')}</div>`:''};
  return row('kun','Kun')+row('on','On');
}
function exHTML(k,cls){
  return `<div class="${cls||'ex'}">${k.ex.map(e=>`<button class="exw" data-act="word" data-v="${esc(e.jp)}|${esc(e.rom)}|${esc(e.id)}"><span class="jp">${esc(e.jp)}</span><span class="id">${esc(e.id)||'&nbsp;'}</span><span class="rm">${esc(e.rom)}</span></button>`).join('')}</div>`;
}
function cardHTML(k){
  const kn=!!ST.known[k.no];
  return `<div class="dcard"><div class="dk">${esc(k.ch)}<small>No. ${k.no} · ${esc(gname(k.g))}</small></div>
  <div class="dd"><div class="arti">${esc(k.arti)}</div>${rdHTML(k)}${exHTML(k)}
  <button class="hafal" data-act="known" data-v="${k.no}" aria-pressed="${kn}">${kn?'✓ Sudah hafal':'Tandai hafal'}</button></div></div>`;
}
/* ---------- modal ---------- */
const OV=$('#overlay');
function openOV(html){OV.innerHTML=`<div class="card modal" role="dialog" aria-modal="true"><button class="close" data-act="close" aria-label="Tutup">×</button>${html}</div>`;OV.hidden=false;OV.scrollTop=0}
function closeOV(){OV.hidden=true;OV.innerHTML=''}
function showKanji(no){openOV(cardHTML(K[no-1]))}
function showWord(spec){
  const [jp,rom,id]=spec.split('|');
  const parts=[...jp].filter(c=>BY[c]).map(c=>BY[c]);
  openOV(`<p class="lab">Kata gabungan</p><div class="kj" style="font-size:3.6rem;line-height:1.2;margin-top:4px">${esc(jp)}</div>
  <p style="font-size:1.1rem;font-weight:700">${esc(rom)}${id?' · '+esc(id):''}</p>
  <p class="muted" style="margin-top:6px">Kanji penyusunnya:</p>
  <div class="split">${parts.map((k,i)=>(i?'<span class="plus">+</span>':'')+`<div class="part"><div class="k">${esc(k.ch)}</div><b>${esc(k.arti)}</b>${rdHTML(k)}<button class="pill" data-act="kanji" data-v="${k.no}">Buka kartu</button></div>`).join('')}</div>`);
}
/* ---------- header + sidebar ---------- */
function renderNav(){
  $('#nav').innerHTML=MODE_TABS.map(([id,l])=>`<button data-act="mode" data-v="${id}" ${id===S.mode?'aria-current="page"':''}>${l}</button>`).join('');
}
function buildSide(){
  $('#side').innerHTML=`<div class="card src">
    <h2 class="h">Materi latihan</h2>
    <div id="srcbody" class="src"></div>
    <div>
      <button class="tg" data-act="tgl" data-v="onlyWrong" aria-pressed="${S.onlyWrong}"><span>Hanya yang pernah salah<small>Fokus ke kanji yang masih lemah</small></span><span class="sw"></span></button>
      <button class="tg" data-act="tgl" data-v="shuffle" aria-pressed="${S.shuffle}"><span>Acak urutan</span><span class="sw"></span></button>
      <button class="tg" data-act="tgl" data-v="hint" aria-pressed="${S.hint}"><span>Tampilkan arti di tes<small>Arti muncul di kotak sebelum dijawab</small></span><span class="sw"></span></button>
    </div></div>
  <div class="card prev"><div class="row sb"><h2 class="h">Kanji terpilih <span class="badge" id="pcount">0</span></h2><button class="link" data-act="allt" id="allb">Lihat semua ${NK}</button></div><div class="pvw" id="pv"></div></div>`;
  renderSrc();
}
function renderSrc(){
  const b=$('#srcbody');
  b.innerHTML=`<div class="row sb"><span class="muted">Pilih kategori atau part</span><span><button class="link" data-act="catall">Semua</button><button class="link" data-act="catnone">Kosongkan</button></span></div>
    <div id="info" class="info" role="status"></div>
    <div class="pnav" id="pnav"></div>
    <div class="cats" id="cats">${catsHTML()}</div>`;
  updSide();
}
let _t=null;
function reMain(){clearTimeout(_t);_t=setTimeout(renderMain,250)}
function updSide(){
  computeNums();savePrefs();
  const info=$('#info');
  if(info){
    info.className='info'+(S.err?' err':'');
    info.textContent=S.err||(S.nums.length+' kanji dipilih'+(S.nums.length?' (nomor '+S.nums[0]+' sampai '+S.nums[S.nums.length-1]+')':''));
  }
  const rg=$('#rg');if(rg)rg.classList.toggle('err',!!S.err&&S.src==='num');
  refPnav();
  const chosen=new Set(S.nums);
  const list=S.all?K.map((_,i)=>i):S.nums.map(n=>n-1);
  $('#pv').innerHTML=list.map(i=>`<button class="pv ${S.all&&!chosen.has(i+1)?'off':''}" data-act="kanji" data-v="${i+1}" title="${esc(K[i].arti)}"><span class="k">${esc(K[i].ch)}</span><small>${i+1}</small></button>`).join('')||'<p class="muted">Belum ada kanji. Atur materi di atas.</p>';
  $('#pcount').textContent=S.nums.length;
  $('#allb').textContent=S.all?'Hanya terpilih':'Lihat semua '+NK;
  const sv=$('#svl');
  if(sv)sv.innerHTML=SV.ranges.map((r,i)=>`<span class="pill"><button data-act="svuse" data-v="${i}">${esc(r.name)} · ${esc(r.text)}</button><button class="x" data-act="svdel" data-v="${i}" aria-label="Hapus ${esc(r.name)}">×</button></span>`).join('');
  const sum=S.err?'Materi belum valid':S.nums.length+' kanji';
  $('#sum').textContent=sum;
  $('#matb').textContent=S.p==='set'?'Mulai latihan →':'Materi · '+sum;
}
function setPanel(p){S.p=p;$('#vw').dataset.p=p;updSide()}
function renderMain(){
  FIT=null;closeOV();
  const m=$('#main');
  if(S.err||!S.nums.length){
    m.innerHTML=`<div class="card center" style="flex:1"><h2 class="h">Materi belum valid</h2><p class="sub" style="max-width:38ch">${esc(S.err||'Pilih nomor atau kategori di kolom Materi.')}</p><button class="btn only-m" data-act="setp">Atur materi</button></div>`;
    return;
  }
  MAINS[S.mode]();
}
/* ---------- handlers ---------- */
Object.assign(H,{
  close:()=>closeOV(),
  word:el=>showWord(el.dataset.v),
  kanji:el=>showKanji(+el.dataset.v),
  known:el=>{const n=el.dataset.v;if(ST.known[n])delete ST.known[n];else ST.known[n]=1;save();const on=!!ST.known[n];el.setAttribute('aria-pressed',on);el.textContent=on?'✓ Sudah hafal':'Tandai hafal'},
  mode:el=>{S.mode=el.dataset.v;renderNav();if(S.p==='set')S.p='play',$('#vw').dataset.p='play';updSide();renderMain()},
  src:el=>{S.src=el.dataset.v;document.querySelectorAll('[data-act="src"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.src));renderSrc();renderMain()},
  tgl:el=>{const k=el.dataset.v;S[k]=!S[k];el.setAttribute('aria-pressed',S[k]);updSide();renderMain()},
  cat:el=>{const g=GROUPS[+el.dataset.v],all=g.parts.every(pi=>S.parts.has(pi));g.parts.forEach(pi=>all?S.parts.delete(pi):S.parts.add(pi));refCats();updSide();reMain()},
  part:el=>{const pi=+el.dataset.v;if(S.parts.has(pi))S.parts.delete(pi);else S.parts.add(pi);refCats();updSide();reMain()},
  pgo:el=>{
    const d=+el.dataset.v,a=[...S.parts].sort((x,y)=>x-y);if(!a.length)return;
    const t=(d>0?a[a.length-1]:a[0])+d;if(!PARTS[t])return;
    S.src='cat';S.parts=new Set([t]);
    if(S.p==='set')S.p='play',$('#vw').dataset.p='play';
    renderSrc();renderMain();
    const b=document.querySelector('.pt[aria-pressed="true"]');if(b&&b.scrollIntoView)b.scrollIntoView({block:'nearest'});
  },
  catall:()=>{PARTS.forEach((_,i)=>S.parts.add(i));renderSrc();renderMain()},
  catnone:()=>{S.parts.clear();renderSrc();renderMain()},
  preset:el=>{S.text=el.dataset.v;$('#rg').value=S.text;updSide();renderMain()},
  allt:()=>{S.all=!S.all;updSide()},
  svsave:()=>{
    if(S.err||!S.nums.length)return;
    const nm=($('#svn').value||'').trim()||('Rentang '+(SV.ranges.length+1));
    SV.ranges.push({name:nm.slice(0,24),text:S.text.trim()});saveSV();$('#svn').value='';updSide();
  },
  svuse:el=>{const r=SV.ranges[+el.dataset.v];if(!r)return;S.text=r.text;$('#rg').value=r.text;updSide();renderMain()},
  svdel:el=>{SV.ranges.splice(+el.dataset.v,1);saveSV();updSide()},
  setp:()=>setPanel(S.p==='set'?'play':'set')
});
document.addEventListener('click',e=>{
  if(e.target===OV){closeOV();return}
  const el=e.target.closest('[data-act]');if(el&&H[el.dataset.act])H[el.dataset.act](el);
});
window.addEventListener('resize',()=>{if(FIT)FIT()});
