'use strict';
/* ---------- TES ACAK: jumlah opsi = jumlah kanji, setiap opsi dipakai tepat sekali ---------- */
MAINS.tes=function(){
  const ids=order(selIds(true));
  const sig=k=>k.on.join(',')+'|'+k.kun.join(',');
  const lab=k=>k.kun.length?k.kun.join(', '):k.on.join(', ');
  const sortKey=k=>(k.kun[0]||('~'+k.on[0])).toLowerCase();
  const chips=ids.map(i=>({key:sig(K[i]),k:K[i],used:0})).sort((a,b)=>{const x=sortKey(a.k),y=sortKey(b.k);return x<y?-1:x>y?1:0});
  const T={ids,chips,sel:null,done:{},bad:{},missed:new Set()};
  const main=$('#main'),N=ids.length;
  if(!N){main.innerHTML='<div class="card center" style="flex:1"><p class="sub">Materi ini tidak punya kanji yang bisa dites.</p></div>';return}
  const dup=new Set(chips.map(c=>c.key)).size<N;
  const msg=t=>{const e=$('#tmsg');if(e)e.textContent=t};
  const fit=()=>{
    const g=$('#tgrid');if(!g)return;
    const w=g.clientWidth-4,h=g.clientHeight-4,gap=8;if(w<=0||h<=0)return;
    const maxC=Math.min(N,Math.max(1,Math.floor((w+gap)/(92+gap))));
    let best=1,bs=0;
    for(let c=1;c<=maxC;c++){
      const r=Math.ceil(N/c);
      const s=Math.min((w-gap*(c-1))/c,((h-gap*(r-1))/r)*1.05,170);
      if(s>bs+.5||(Math.abs(s-bs)<=.5&&c>best)){bs=s;best=c}
    }
    const r=Math.ceil(N/best);
    const cw=Math.min((w-gap*(best-1))/best,180),ch=Math.max(76,Math.min((h-gap*(r-1))/r,150));
    g.style.gridTemplateColumns=`repeat(${best},${cw}px)`;
    g.style.gridTemplateRows=`repeat(${r},${ch}px)`;
    g.style.setProperty('--cs',Math.max(24,Math.min(Math.min(cw,ch)*.5,84))+'px');
  };
  main.innerHTML=`<div class="stack">
    <div class="card tbar"><div><h2 class="h">Tes acak</h2><p class="sub" id="tmsg">Ketuk kanji, lalu pilih opsi yang memuat Kun dan On-nya.</p></div>
      <div class="stat"><b id="tdone">0</b><span>/ ${N} terisi</span><button class="btn ghost small" data-act="treshuf" style="margin-left:8px">Acak ulang</button></div>
      <div class="bar-prog good"><i id="tbar"></i></div><div class="endrow" id="tend" hidden></div></div>
    <div class="card bank"><div class="bank-h"><h3 class="h" style="font-size:.95rem">Bank jawaban</h3><span class="badge">${N} kanji = ${N} opsi</span>${dup?'<span class="muted">Opsi kembar (bacaan sama persis) boleh dipakai bergantian.</span>':''}</div><div class="bank-l" id="rp"></div></div>
    <div class="tgrid" id="tgrid"></div></div>`;
  FIT=fit;
  const cells=()=>{
    $('#rp').innerHTML=T.chips.map((c,i)=>`<button class="ans ${c.used?'used':''}" data-act="trd" data-v="${i}" ${c.used?'disabled':''}>${c.k.kun.length?`<span class="kn">${esc(c.k.kun.join(', '))}</span>`:''}${c.k.on.length?`<span class="on">${esc(c.k.on.join(', '))}</span>`:''}</button>`).join('');
    $('#tgrid').innerHTML=T.ids.map(i=>{
      const k=K[i],ok=T.done[i]!==undefined,bd=T.bad[i];
      const inner=ok?`<small class="mk">✓ ${esc(lab(k))}</small><small class="ar">${esc(k.arti)}</small>`:bd?'<small class="mk">✗ coba lagi</small>':S.hint?`<small>${esc(k.arti)}</small>`:'';
      return `<button class="cell ${ok?'ok':bd?'bad':''}${SH===i?' shake':''}" data-act="tcell" data-v="${i}" aria-pressed="${T.sel===i}" ${ok?'disabled':''} aria-label="Kanji nomor ${i+1}, ${esc(k.arti)}"><span class="k">${esc(k.ch)}</span>${inner}</button>`;
    }).join('');
    const nd=Object.keys(T.done).length;
    $('#tdone').textContent=nd;$('#tbar').style.width=(nd/N*100)+'%';
    const end=$('#tend');
    if(nd===N){
      end.hidden=false;
      end.innerHTML=`<span>Selesai. Semua ${N} opsi terpakai. ${T.missed.size?T.missed.size+' kanji sempat salah.':'Semua langsung benar.'}</span>${T.missed.size?'<button class="btn small ghost" data-act="tretry">Ulang yang salah</button>':''}${nextBtn().replace('class="btn"','class="btn small"')}`;
    }else end.hidden=true;
    fit();SH=null;
  };
  Object.assign(H,{
    treshuf:()=>MAINS.tes(),
    tretry:()=>{const keep=S.nums;S.nums=[...T.missed].map(i=>i+1).sort((a,b)=>a-b);MAINS.tes();S.nums=keep},
    tcell:el=>{T.sel=+el.dataset.v;cells();msg('Sekarang pilih opsi untuk '+K[T.sel].ch)},
    trd:el=>{
      const ci=+el.dataset.v,c=T.chips[ci];if(c.used)return;
      if(T.sel===null){msg('Pilih kanji dulu.');return}
      const sel=T.sel,k=K[sel];
      if(c.key===sig(k)){c.used=1;T.done[sel]=ci;delete T.bad[sel];T.sel=null;cells();msg(k.ch+' benar. Pilih kanji berikutnya.')}
      else{
        T.bad[sel]=1;SH=sel;
        if(!T.missed.has(sel)){T.missed.add(sel);ST.wrong[k.no]=(ST.wrong[k.no]||0)+1;save()}
        cells();msg('Belum tepat. Coba opsi lain untuk '+k.ch);
      }
    }
  });
  cells();
};
/* ---------- KUIS ---------- */
let Q=null;
const COUNTS=[['5','5'],['10','10'],['20','20'],['all','Semua']];
function qTool(){
  return `<div class="card qtool">
    <div class="seg sm" role="group" aria-label="Jenis soal">${MODES.map(([id,l])=>`<button data-act="qm" data-v="${id}" aria-pressed="${S.qm===id}">${l}</button>`).join('')}</div>
    <div class="seg sm" role="group" aria-label="Jumlah soal">${COUNTS.map(([id,l])=>`<button data-act="qc" data-v="${id}" aria-pressed="${S.count===id}">${l}</button>`).join('')}</div>
    <div class="grow"><div class="qn"><span id="qn">Siap</span><span id="qs"></span></div><div class="bar-prog"><i id="qbar"></i></div></div></div>`;
}
MAINS.kuis=function(){
  const needRd=S.qm==='baca'||S.qm==='ketik';
  let list=order(selIds(needRd));
  if(S.count!=='all')list=list.slice(0,+S.count);
  startQuiz(list);
};
function startQuiz(list){
  const main=$('#main');
  if(!list.length){main.innerHTML=`<div class="stack">${qTool()}<div class="card center" style="flex:1"><p class="sub">Tidak ada kanji yang cocok untuk jenis soal ini.</p></div></div>`;return}
  Q={qs:list.map(i=>makeQ(i,S.qm)),qi:0,score:0,miss:[],locked:false};
  main.innerHTML=`<div class="stack">${qTool()}<div class="qgrid" id="qg"></div><div class="card exp" id="exp"></div></div>`;
  askQ();
}
function askQ(){
  const q=Q.qs[Q.qi],k=K[q.i];Q.locked=false;
  $('#main').scrollTop=0;
  $('#qn').textContent='Soal '+(Q.qi+1)+' dari '+Q.qs.length;
  $('#qs').textContent='Benar '+Q.score;
  $('#qbar').style.width=(Q.qi/Q.qs.length*100)+'%';
  let big,sub;
  if(q.mode==='kanji'){big=`<div class="qmean">${esc(k.arti)}</div>`;sub='Pilih kanji yang tepat'}
  else{big=`<div class="qbig">${esc(k.ch)}</div>`;sub=q.mode==='arti'?'Apa arti kanji ini?':q.mode==='baca'?'Pilih salah satu bacaan yang benar':'Ketik salah satu bacaannya'}
  const ans=q.mode==='ketik'
    ?`<div class="type"><p class="sub">Arti kanji: <b>${esc(k.arti)}</b>. Boleh romaji (kyo, kyou) atau kana.</p><form id="tf"><input type="text" id="ti" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Jawaban bacaan" placeholder="Ketik bacaan"><button class="btn" type="submit">Periksa</button></form></div>`
    :`<div class="opts">${q.opts.map((o,j)=>`<button class="opt ${q.mode==='kanji'?'k2':''}" data-act="qans" data-v="${j}"><span class="no">${j+1}</span>${esc(o.t)}</button>`).join('')}</div>`;
  $('#qg').innerHTML=`<div class="card qcard">${big}<p class="qprompt">${sub}</p></div><div class="card qans">${ans}</div>`;
  const ex=$('#exp');ex.className='card exp';
  ex.innerHTML='<div class="exp-empty"><b>Penjelasan muncul di sini</b><span>Jawab dulu untuk melihat arti, bacaan Kun dan On, serta contoh kata.</span></div>';
  if(q.mode==='ketik'){$('#ti').focus();$('#tf').addEventListener('submit',e=>{e.preventDefault();if(!Q.locked)answerQ(okType(k,$('#ti').value))})}
}
function answerQ(ok,idx){
  if(Q.locked)return;Q.locked=true;
  const q=Q.qs[Q.qi],k=K[q.i],last=Q.qi===Q.qs.length-1;
  if(ok){Q.score++;if(ST.wrong[k.no]>0){ST.wrong[k.no]--;if(!ST.wrong[k.no])delete ST.wrong[k.no]}}
  else{Q.miss.push(q.i);ST.wrong[k.no]=(ST.wrong[k.no]||0)+1}
  save();
  $('#qs').textContent='Benar '+Q.score;
  if(q.opts)document.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(q.opts[j].ok)b.classList.add('ok');else if(j===idx)b.classList.add('no2')});
  if(q.mode==='ketik'){$('#ti').disabled=true;$('#tf button').disabled=true}
  let note='No. '+k.no+' · '+esc(gname(k.g));
  if(!ok&&q.opts){const c=q.opts.find(o=>o.ok);note='Jawaban benar: <b>'+esc(c.t)+'</b>'}
  if(!ok&&q.mode==='ketik')note='Bacaan yang diterima: <b>'+esc(k.rd.map(r=>r.rom).join(', '))+'</b>';
  const ex=k.ex.map(e=>`<button class="exw" data-act="word" data-v="${esc(e.jp)}|${esc(e.rom)}|${esc(e.id)}"><span class="jp">${esc(e.jp)}</span><span class="id">${esc(e.id)||'&nbsp;'}</span><span class="rm">${esc(e.rom)}</span></button>`).join('');
  const box=$('#exp');box.className='card exp '+(ok?'ok':'no');
  box.innerHTML=`<div class="exp-top"><span class="verdict">${ok?'✓ Benar':'✗ Belum tepat'}</span><span class="muted">${note}</span><span class="spacer"></span><button class="btn small" id="nx" data-act="qnext">${last?'Lihat hasil':'Soal berikutnya →'}</button></div>
    <div class="exp-body"><div class="exp-k">${esc(k.ch)}</div><div><div class="exp-arti">${esc(k.arti)}</div>${rdHTML(k)}</div><div class="exp-ex">${ex}</div></div>`;
  $('#nx').focus({preventScroll:true});
  if(innerWidth<=600)box.scrollIntoView({block:'end',behavior:'smooth'});
}
function resultQ(){
  const n=Q.qs.length,pct=Math.round(Q.score/n*100),uniq=[...new Set(Q.miss)];
  $('#main').innerHTML=`<div class="stack">${qTool()}<div class="result">
    <div class="card center"><div class="ring" style="--p:${pct}"><div>${Q.score}/${n}</div></div><h2 class="h">${pct}% benar</h2>
      <div class="row" style="justify-content:center"><button class="btn" data-act="qagain">Main lagi</button>${uniq.length?'<button class="btn ghost" data-act="qmiss">Ulangi yang salah</button>':''}${nextBtn()}</div></div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px;min-height:0">${uniq.length?`<h3 class="h">Kanji yang perlu diulang</h3><p class="sub">Ketuk untuk membuka kartunya.</p><div class="miss">${uniq.map(i=>`<button class="mk2" data-act="kanji" data-v="${K[i].no}"><span class="k">${esc(K[i].ch)}</span><small>${esc(K[i].arti)}</small></button>`).join('')}</div>`:'<div class="center" style="flex:1"><h3 class="h">Semua benar</h3><p class="sub">Coba rentang lain atau jenis soal yang berbeda.</p></div>'}</div></div></div>`;
  $('#qn').textContent='Selesai';$('#qs').textContent='Benar '+Q.score+' dari '+n;$('#qbar').style.width='100%';
}
Object.assign(H,{
  qm:el=>{S.qm=el.dataset.v;savePrefs();MAINS.kuis()},
  qc:el=>{S.count=el.dataset.v;savePrefs();MAINS.kuis()},
  qans:el=>{const j=+el.dataset.v;answerQ(!!Q.qs[Q.qi].opts[j].ok,j)},
  qnext:()=>{Q.qi++;Q.qi<Q.qs.length?askQ():resultQ()},
  qagain:()=>MAINS.kuis(),
  qmiss:()=>startQuiz([...new Set(Q.miss)])
});
/* ---------- KARTU ---------- */
let KC=null;
MAINS.kartu=function(){
  const list=order(selIds(false)),main=$('#main');
  KC={list,i:0,flip:false};
  const draw=()=>{
    const k=K[list[KC.i]];
    main.innerHTML=`<div class="stack">
      <div class="card ktool"><div class="grow"><div class="qn row sb"><span>Kartu ${KC.i+1} dari ${list.length}</span><span class="muted">Spasi membalik, panah kiri dan kanan berpindah</span></div><div class="bar-prog"><i style="width:${(KC.i+1)/list.length*100}%"></i></div></div><button class="btn ghost small" data-act="kreshuf">Acak ulang</button></div>
      <div class="kcard ${KC.flip?'back':''}" role="button" tabindex="0" data-act="flip" aria-label="Balik kartu">${KC.flip?cardHTML(k):`<div class="qbig">${esc(k.ch)}</div><p class="qprompt">No. ${k.no} · ketuk kartu untuk melihat arti dan bacaan</p>`}</div>
      <div class="knav"><button class="btn ghost" data-act="kprev" ${KC.i===0?'disabled':''}>← Sebelumnya</button><button class="btn ghost" data-act="flip">${KC.flip?'Tutup jawaban':'Lihat jawaban'}</button><button class="btn" data-act="knext" ${KC.i===list.length-1?'disabled':''}>Berikutnya →</button></div></div>`;
  };
  KC.draw=draw;
  Object.assign(H,{
    flip:()=>{KC.flip=!KC.flip;draw()},
    kprev:()=>{if(KC.i>0){KC.i--;KC.flip=false;draw()}},
    knext:()=>{if(KC.i<list.length-1){KC.i++;KC.flip=false;draw()}},
    kreshuf:()=>MAINS.kartu()
  });
  draw();
};
/* ---------- keyboard ---------- */
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeOV();return}
  if(!OV.hidden)return;
  const tag=document.activeElement&&document.activeElement.tagName;
  if(/INPUT|SELECT|TEXTAREA/.test(tag))return;
  if(S.mode==='kuis'&&Q){
    if(!Q.locked&&/^[1-4]$/.test(e.key)){const b=document.querySelectorAll('.opt')[+e.key-1];if(b)b.click()}
    else if(Q.locked&&e.key==='Enter'){const nx=$('#nx');if(nx&&document.activeElement!==nx)nx.click()}
  }else if(S.mode==='kartu'&&KC){
    if(e.key===' '){e.preventDefault();H.flip()}else if(e.key==='ArrowRight')H.knext();else if(e.key==='ArrowLeft')H.kprev();
  }
});
/* ---------- start ---------- */
buildSide();renderNav();renderMain();
