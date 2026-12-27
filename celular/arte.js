'use strict';
// Editor de uma tela: arrastar com um dedo, aumentar com dois.
const E = { ed: null, area: null, sel: -1, aba: 'texto', volta: [], im: new Map() };
// famílias que vão junto com o app (livres, licença OFL): N usa o negrito verdadeiro
const NOSSAS = ['Montserrat', 'Montserrat Light', 'Montserrat Medium', 'Montserrat SemiBold', 'Montserrat ExtraBold', 'Montserrat Black', 'Cinzel', 'Cinzel SemiBold', 'Cinzel ExtraBold', 'Cinzel Black', 'Cinzel Decorative', 'Cinzel Decorative Black', 'Bebas Neue'];
// letras que vêm no iPhone; a lista só mostra as que o aparelho tem de verdade
const FONTES = 'Helvetica Neue|Avenir Next|Avenir Next Condensed|Arial|Arial Rounded MT Bold|Verdana|Trebuchet MS|Futura|Gill Sans|Optima|DIN Alternate|DIN Condensed|Galvji|Impact|Georgia|Baskerville|Didot|Bodoni 72|Bodoni 72 Smallcaps|Hoefler Text|Iowan Old Style|Charter|Cochin|Palatino|Times New Roman|Superclarendon|Rockwell|American Typewriter|Courier New|Menlo|Copperplate|Academy Engraved LET|Papyrus|Marker Felt|Chalkboard SE|Chalkduster|Noteworthy|Bradley Hand|SignPainter|Snell Roundhand|Savoye LET|Zapfino|Party LET'.split('|');
const temFonte = n => ['monospace', 'serif'].some(b => { const m = f => { regua.font = `60px ${f}`; return regua.measureText('Amor gQ& 1234 mundo').width; }; return m(`"${n}", ${b}`) !== m(b); });
// "Montserrat SemiBold" é da família "Montserrat": a lista mostra uma por família e o resto abre em outra caixa
const familia = n => n.replace(/(?!^)([ _-]+(Hairline|Thin|Extra ?Light|Ultra ?Light|Light|Book|Regular|Roman|Middle|Medium|Semi ?Bold|Demi ?Bold|Demi|Bold|Extra ?Bold|Ultra ?Bold|Black|Heavy|Italic|Oblique|Decorative|Condensed|Semi ?Expanded|Expanded|Smallcaps|Bd|It|Md|Lt|Rg))+$/i, '');
function escolheFonte(fam) {
  const i = item(); if (!i || i.t !== 'txt') return; const am = esc((i.txt.replace(/\*/g, '').split('\n').find(x => x.trim()) || 'Deus é amor').trim().slice(0, 40)), l = [...new Set([...CONF.fontes, ...NOSSAS, ...FONTES.filter(temFonte)])], g = new Map();
  for (const n of l) { const k = familia(n); g.has(k) ? g.get(k).push(n) : g.set(k, [n]); } if (!g.has(fam)) fam = '';
  const cartao = (n, nome, on, attr, x) => `<div class="ap"><button class="ft ${on ? 'on' : ''}" ${attr}><span style="font-family:'${n}'">${am}</span><small>${nome}${x ? `<b>${x} opções ›</b>` : ''}</small></button>${!x && CONF.fontes.includes(n) ? `<button class="mais mal" style="bottom:4px;right:2px" aria-label="Tirar fonte ${n}" onclick="tiraFonte(${CONF.fontes.indexOf(n)})">✕</button>` : ''}</div>`;
  const uma = n => cartao(n, n, n === i.fonte, `data-n="${l.indexOf(n)}"`);
  janela(fam ? `<h2>${fam}</h2><div class="lin" style="margin:0 0 12px"><button onclick="escolheFonte()">‹ Todas as fontes</button></div><div class="fts">${g.get(fam).map(uma).join('')}</div>`
    : `<h2>Fonte</h2><div class="lin" style="margin:0 0 12px"><button onclick="trazFonte()">+ Trazer fontes de arquivos</button></div><div class="fts">${[...g].map(([k, v]) => v.length < 2 ? uma(v[0]) : cartao(v.includes(i.fonte) ? i.fonte : v.includes(k) ? k : v[0], k, v.includes(i.fonte), `data-g="${k}"`, v.length)).join('')}</div>`);
  document.querySelectorAll('#dlg .ft').forEach(b => b.onclick = () => { if (b.dataset.g) return escolheFonte(b.dataset.g); fecha(); muda('fonte', l[b.dataset.n], 1); }); const on = document.querySelector('#dlg .ft.on'); if (on) on.scrollIntoView({ block: 'center' });
}
async function ligaFonte(n, dados) { const f = new FontFace(n, dados); await f.load(); document.fonts.add(f); return f; }
// aceita a família inteira de uma vez; o código que alguns sites põem no fim do nome do arquivo sai
const nomeFonte = f => f.replace(/\.\w+$/, '').replace(/-[A-Z]{2}[0-9a-f]{10,}$/, '').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const trazFonte = tenta(async () => {
  const fs = await escolheArq('.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2', 1), ok = []; if (!fs.length) return; let ruins = 0;
  for (const f of fs) {
    const n = nomeFonte(f.name), d = await f.arrayBuffer(); if (n && NOSSAS.includes(n)) { if (fs.length === 1) return avisa('Essa fonte já vem no app'); continue; }
    try { if (!n) throw 0; await ligaFonte(n, d.slice(0)); } catch (e) { ruins++; continue; }
    await grava('conf', 'fonte:' + n, d); if (!CONF.fontes.includes(n)) CONF.fontes.unshift(n); await salvaConf(); ok.push(n);
  }
  if (!ok.length) return ruins ? avisa('Este arquivo não é uma fonte que o iPhone abre. Use TTF ou OTF.', 1) : avisa('Essas fontes já vêm no app');
  CONF.fontes.sort(); await salvaConf(); if (item() && item().t === 'txt' && S.v === 'arte') { if (ok.length === 1) { fecha(); muda('fonte', ok[0], 1); } else escolheFonte(familia(ok[0])); }
  avisa(`${ok.length === 1 ? 'Fonte guardada: ' + ok[0] : ok.length + ' fontes guardadas'}${ruins ? `. Não consegui abrir ${ruins}` : ''}`, ruins);
});
async function tiraFonte(k) { const n = CONF.fontes[k]; if (await confirma('Tirar fonte', `"${n}" sai deste iPhone. Os textos que usam essa fonte passam para uma letra comum.`, 'Tirar')) { CONF.fontes.splice(k, 1); await salvaConf(); await some('conf', 'fonte:' + n); [...document.fonts].forEach(f => { if (f.family.replace(/["']/g, '') === n) document.fonts.delete(f); }); pintaArte(); painel(); } escolheFonte(familia(n)); }
const CORES = ['#ffffff', '#ffd27a', '#ff7a59', '#7fd8ff', '#12141b'];
const item = () => tela().itens[E.sel], prende = (v, a, b) => Math.max(a, Math.min(b, v));
// ---------- imagens e fundos ----------
// foto deitada enche a tela; em pé ou quadrada entra inteira, para não cortar ninguém
const novaImagem = tenta(async () => {
  const a = S.ap, fs = await escolheArq('image/*', 1), ts = []; if (!fs.length) return; avisa(fs.length > 1 ? 'Colocando as imagens…' : 'Colocando a imagem…'); let ruins = 0;
  for (const f of fs) { let r; try { r = await guardaImg(f); } catch (e) { if (fs.length === 1 || e.name === 'QuotaExceededError') throw e; ruins++; continue; } const p = r.w / r.h, c = cabe(r, LARG, ALTU); ts.push(comId(p > 1.45 && p < 2.1 ? { fundo: F('#000000', '', { tipo: 'img', img: r.id }), itens: [] } : { fundo: F('#000000'), itens: [{ t: 'img', img: r.id, x: (LARG - c.w) / 2, y: (ALTU - c.h) / 2, ...c, opa: 100 }] })); }
  if (S.ap !== a || S.v !== 'seq') return; if (ts.length) { poeTelas(ts); pgSeq(); } avisa(ruins ? `Não consegui abrir ${ruins} de ${fs.length}` : ts.length > 1 ? ts.length + ' imagens colocadas' : 'Imagem colocada', ruins);
});
function guardaFundo(f) { CONF.fundos.unshift({ id: novoId(), fundo: copia(f) }); return salvaConf(); }
async function fundoDeFoto() { const f = await escolheArq('image/*'); if (!f) return null; const n = F('#000000', '', { tipo: 'img', img: (await guardaImg(f)).id }); await guardaFundo(n); return n; }
const todosFundos = () => [...CONF.fundos, ...TEMAS];
const gradeFundos = f => `<div class="tres">${todosFundos().map((t, n) => `<div class="ap"><button class="cel" aria-label="${n < CONF.fundos.length ? 'Meu fundo ' + (n + 1) : 'Fundo ' + t.id}" onclick="${f}(${n})"><canvas class="tl" data-f="${n}"></canvas></button>${n < CONF.fundos.length ? `<button class="tira" aria-label="Tirar meu fundo ${n + 1}" onclick="tiraFundo(${n},'${f}')">✕</button>` : ''}</div>`).join('')}</div>`;
const pintaFundos = onde => onde.querySelectorAll('canvas[data-f]').forEach(c => pinta(c, { fundo: todosFundos()[c.dataset.f].fundo, itens: [] }));
// foto atrás de texto entra um pouco escurecida para dar leitura
function poeFundo(t, f) { t.fundo = copia(f); if (f.tipo === 'img' && !f.escuro && t.itens.some(i => i.t === 'txt')) t.fundo.escuro = 35; }
const FU = { todas: false };
function escolheFundo() { janela(`<h2>Fundo</h2><div class="lin" style="margin:0 0 12px"><button onclick="fundoNovoFoto()">+ Nova foto</button><button onclick="fundoNovoCor()">+ Novas cores</button></div>${S.ap.telas.length > 1 ? `<label class="marcar"><input type="checkbox" ${FU.todas ? 'checked' : ''} onchange="FU.todas=this.checked"> Usar em todas as telas</label>` : ''}${gradeFundos('usaFundo')}<div class="lin"><button onclick="fecha()">Cancelar</button></div>`); pintaFundos($('dlg')); }
function usaFundo(n) { aplicaFundo(todosFundos()[n].fundo); }
function aplicaFundo(f) {
  const a = S.ap, ts = FU.todas ? a.telas : [tela()], antes = ts.map(t => [t, t.fundo]); ts.forEach(t => poeFundo(t, f)); FU.todas = false; salva(); fecha(); pgSeq();
  avisa(ts.length > 1 ? 'Fundo trocado em todas' : 'Fundo trocado', 0, 'Desfazer', () => { antes.forEach(([t, v]) => t.fundo = v); salva(a); if (S.ap === a && S.v !== 'verso') mostra(); });
}
const fundoNovoFoto = tenta(async () => { const a = S.ap, f = await fundoDeFoto(); if (f && S.ap === a && S.v === 'seq') aplicaFundo(f); });
function fundoNovoCor() {
  const d = janela('<h2>Novo fundo</h2><canvas class="tl" id="fp"></canvas><div class="lin"><label class="corg">Por fora<input type="color" id="f1" value="#0a1a38"></label><label class="corg">Por dentro<input type="color" id="f2" value="#2c5fa8"></label></div><p class="rot">Para uma cor só, use a mesma nas duas.</p><div class="lin"><button onclick="escolheFundo()">Voltar</button><button class="pro" id="fo">Usar</button></div>'), f = () => F($('f1').value, $('f1').value === $('f2').value ? '' : $('f2').value), v = () => pinta($('fp'), { fundo: f(), itens: [] });
  $('f1').oninput = $('f2').oninput = v; v(); $('fo').onclick = () => { const n = f(); guardaFundo(n); aplicaFundo(n); }; return d;
}
// só sai da lista: as telas que já usam continuam com ele
function tiraFundo(n, f) { const [x] = CONF.fundos.splice(n, 1); if (CONF.tema === x.id) CONF.tema = 'azul'; salvaConf(); f === 'usaFundo' ? escolheFundo() : painel(); }

function novaArte() {
  const l = [...PRONTOS.map(([n, t]) => [n, t]), ...CONF.modelos.map(m => [m.nome, m.tela, m.id])];
  janela(`<h2>Nova arte</h2><div class="duas">${l.map(([n, , id], i) => `<div class="ap"><button class="cel" onclick="usaArte(${i})"><canvas class="tl" data-m="${i}"></canvas><b>${esc(n)}</b></button>${id ? `<button class="mais mal" aria-label="Apagar modelo ${esc(n)}" onclick="tiraModelo('${id}')">✕</button>` : ''}</div>`).join('')}</div>`);
  novaArte.l = l; document.querySelectorAll('#dlg canvas').forEach(c => pinta(c, l[c.dataset.m][1]));
}
function usaArte(i) { fecha(); poeTelas([comId(novaArte.l[i][1])]); vai('arte'); }
async function tiraModelo(id) { const m = CONF.modelos.find(x => x.id === id); if (await confirma('Apagar modelo', `"${m.nome}" sai da lista. As telas já criadas continuam.`, 'Apagar')) { CONF.modelos = CONF.modelos.filter(x => x !== m); if (CONF.tema === id) CONF.tema = 'azul'; salvaConf(); } novaArte(); }

function marcaVolta() { const j = JSON.stringify(tela()); if (E.volta[E.volta.length - 1] !== j) { E.volta.push(j); if (E.volta.length > 40) E.volta.shift(); } const b = $('vt'); if (b) b.disabled = false; }
function desfaz() { let j; const at = JSON.stringify(tela()); do j = E.volta.pop(); while (j === at); if (!j) { $('vt').disabled = true; return; } S.ap.telas[S.i] = JSON.parse(j); E.sel = Math.min(E.sel, tela().itens.length - 1); salva(); $('vt').disabled = !E.volta.length; painel(); pintaArte(); }
function pgArte() {
  E.ed = null;
  E.volta = []; E.forma = forma(poeNoLugar(tela())); E.sel = tela().itens.findIndex(i => i.t === 'txt'); E.aba = E.sel < 0 && !tela().itens.length ? 'fundo' : 'texto';
  poe(`<div class="cab"><button class="volta" aria-label="Voltar" onclick="saiArte()">‹</button><h1 class="meio">${S.ap.tema ? 'Tema: ' + esc(S.ap.nome) : S.ap.vers ? esc(S.ap.nome) + (S.ap.telas.length > 1 ? `, tela ${S.i + 1}` : '') : 'Tela ' + (S.i + 1)}</h1><button id="vt" disabled aria-label="Desfazer" style="font-size:22px" onclick="desfaz()">↶</button></div>
  <div class="palco1" id="st"><canvas class="tl" id="ca" style="border-radius:0"></canvas><div class="sel" id="sl" hidden><i class="d" data-a="d"></i><i class="q" data-a="q"></i></div></div><div class="acoes" id="ac"></div>
  <div class="fer">${[['texto', 'T', 'Texto'], ['foto', '▣', 'Foto'], ['fundo', '◐', 'Fundo'], ['logo', '★', 'Logo'], ['camadas', '☰', 'Camadas']].map(([k, s, n]) => `<button data-k="${k}" onclick="ferr('${k}')"><span><b>${s}</b>${n}</span></button>`).join('')}</div>
  <div class="corpo" id="pn"></div><div class="pe">${S.ap.tema ? '' : '<button onclick="viraModelo()">Guardar modelo</button>'}<button class="pro" onclick="saiArte()">${S.ap.tema ? 'Salvar tema' : 'Pronto'}</button></div>`);
  gestos($('st')); painel(); pintaArte();
}
const saiArte = () => { if ($('ed')) $('ed').blur(); $('aviso').className = ''; descarrega(); if (!S.ap.tema) segueVisual(tela()); if (!S.ap.tema && !S.ap.vers) return vai('seq'); if (S.ap.vers) voltaVers(); Object.assign(S, volta); volta = null; vai('verso'); };
// o que vem depois do cursor vira a tela seguinte, com o mesmo visual
function corta() {
  const c = $('ed') || $('ct'), v = c.value; let p = c.selectionStart; while (p && p < v.length && /\S/.test(v[p - 1]) && /\S/.test(v[p])) p--; /* nunca no meio da palavra */ let a = v.slice(0, p).trim(), b = v.slice(p).trim(); if (!a || !b) return avisa('Toque no texto, no ponto onde quer cortar'); if ((a.match(/\*/g) || []).length % 2) { a += '*'; b = '*' + b; }
  a = a.replace(/\*\s*\*$/, '').trim(); b = b.replace(/^\*\s*\*/, '').trim(); if (!a || !b) return avisa('Toque no texto, no ponto onde quer cortar');
  if ($('ed')) $('ed').blur(); const ap = S.ap, t = tela(), i = item(), era = v, n = comId(t); n.itens[t.itens.indexOf(i)].txt = b; i.txt = a; ap.telas.splice(S.i + 1, 0, n); poeNoLugar(t); salva(); painel(); pintaArte();
  avisa('O resto foi para a tela seguinte', 0, 'Desfazer', () => { const k = ap.telas.indexOf(n); if (k < 0 || !ap.telas.includes(t)) return; ap.telas.splice(k, 1); i.txt = era; salva(ap); if (S.ap === ap && S.v === 'arte') { painel(); pintaArte(); } else if (S.ap === ap && S.v === 'seq') pgSeq(); });
}
async function viraModelo() { const n = await pede('Nome do modelo', ''); if (!n) return; CONF.modelos.push({ id: novoId(), nome: n, tela: copia(tela()) }); salvaConf(); avisa('Modelo guardado: aparece em + Arte e nos temas da Bíblia'); }
let pedeQ = 0;
async function pintaArte(guias) { const t = tela(), cv = $('ca'); if (!t || !cv) return; if (idsDe(t).some(i => !E.im.has(i))) { const im = await pega(t); if (cv !== $('ca') || t !== tela()) return; E.im = im; } cancelAnimationFrame(pedeQ); pedeQ = requestAnimationFrame(() => { if (cv.isConnected) { desenha(cv, tela(), E.im, { oculta: E.ed }); contorno(guias); poeEd(); } }); }
function contorno(guias) {
  const s = $('sl'), i = item(), z = $('ca').clientWidth / LARG; document.querySelectorAll('.guia').forEach(g => g.remove());
  s.hidden = !i; if (!i) return; const c = mede(i), f = i.eRef ? 7 : 0; s.style.cssText = `left:${c.x * z - f}px;top:${c.y * z - f}px;width:${c.w * z + 2 * f}px;height:${c.h * z + 2 * f}px`; // a caixa da referência é justa: moldura com folga
  s.classList.toggle('baixa', c.h * z < 70); s.querySelector('.d').hidden = i.t !== 'txt' || !!i.eRef;
  if (guias) for (const [g, v] of guias) { const d = document.createElement('div'), h = g === 'h'; d.className = 'guia ' + g; d.style[h ? 'top' : 'left'] = `calc(${v / (h ? ALTU : LARG) * 100}% - ${v ? 1 : 0}px)`; $('st').append(d); }
}
// encaixa no começo, no meio ou no fim da tela, no que estiver mais perto; fora dessa faixa o item anda livre
const IMA = 24;
function encaixa(p, tam, total) { const l = [0, (total - tam) / 2, total - tam].map(v => [Math.abs(p - v), v]).sort((a, b) => a[0] - b[0])[0]; return l[0] < IMA ? l[1] : p; }
const reguas = (g, p, tam, total) => [[p, 0], [p + tam / 2, total / 2], [p + tam, total]].filter(([a, b]) => Math.abs(a - b) < .5).map(([, v]) => [g, v]);
function aumenta(i, o, k) { // o = como estava no começo do gesto
  if (i.t === 'txt') { k = prende(k, 24 / o.tam, 700 / o.tam); i.tam = o.tam * k; if (o.auto) i.h = prende(o.h * k, 100, 1400); } else k = prende(k, 40 / o.w, 6000 / o.w);
  i.w = o.w * k; if (i.t === 'img') i.h = o.h * k;
}
function gestos(st) {
  const ps = new Map(); let o, ini, ac, mexeu, toque;
  const pt = e => { const r = $('ca').getBoundingClientRect(), z = LARG / r.width; return { x: (e.clientX - r.left) * z, y: (e.clientY - r.top) * z }; };
  const comeca = () => { o = item() && copia(item()); const [a, b] = [...ps.values()]; ini = { a: { ...a }, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, m: b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null }; };
  st.onpointerdown = e => {
    if (e.target.id === 'ed') return;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (ps.size > 1) return; const p = pt(e); ps.set(e.pointerId, p); try { st.setPointerCapture(e.pointerId); } catch (x) { }
    if (ps.size === 1) {
      ac = e.target.dataset.a || 'm'; mexeu = false;
      if (ac === 'm') { const it = tela().itens, dentro = i => { const c = mede(i), f = 30; return p.x > c.x - f && p.x < c.x + c.w + f && p.y > c.y - f && p.y < c.y + c.h + f; }; let n = -1; for (let i = it.length - 1; i >= 0 && n < 0; i--) if (dentro(it[i])) n = i; if (E.sel >= 0 && item() && dentro(item()) && !(n >= 0 && it[n].eRef)) n = E.sel; const mudou = n !== E.sel; E.sel = n; if (mudou) { if (n >= 0 && E.aba !== 'camadas') E.aba = it[n].t === 'txt' ? 'texto' : 'foto'; painel(); pintaArte(); } }
      marcaVolta();
    }
    comeca();
  };
  st.onpointermove = e => {
    if (!ps.has(e.pointerId) || !o || !item()) return; ps.set(e.pointerId, pt(e)); const i = item(), [a, b] = [...ps.values()]; let guias = [];
    if (b) { const k = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, ini.d), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; aumenta(i, o, k); const f = i.w / o.w; i.x = m.x - (ini.m.x - o.x) * f; i.y = m.y - (ini.m.y - o.y) * f; }
    else {
      const dx = a.x - ini.a.x, dy = a.y - ini.a.y; if (!mexeu && Math.hypot(dx, dy) < 14) return;
      if (ac === 'q') { let k = (o.w + dx) / o.w; if (Math.abs(o.x + o.w * k - LARG) < IMA) k = (LARG - o.x) / o.w; else if (o.t === 'img' && Math.abs(o.y + o.h * k - ALTU) < IMA) k = (ALTU - o.y) / o.h; aumenta(i, o, k); }
      else if (ac === 'd') i.w = prende(Math.abs(o.x + o.w + dx - LARG) < IMA ? LARG - o.x : o.w + dx, 120, 3000);
      else { if (i.eRef) i.cola = ''; i.x = o.x + dx; i.y = o.y + dy; const c = mede(i); const fx = Math.min(60, c.w), fy = Math.min(60, c.h); i.x = prende(encaixa(i.x, c.w, LARG), fx - c.w, LARG - fx); i.y = prende(encaixa(i.y, c.h, ALTU), fy - c.h, ALTU - fy); }
      const f = mede(i); guias = [...reguas('v', f.x, f.w, LARG), ...reguas('h', f.y, f.h, ALTU)];
    }
    mexeu = true; pintaArte(guias);
  };
  st.onpointerup = st.onpointercancel = e => { if (!ps.delete(e.pointerId)) return; if (ps.size) return comeca(); if (mexeu) { salva(); painel(); } pintaArte(); };
  // o teclado do iPhone só abre dentro de um toque de verdade, por isso a edição começa no click
  st.onclick = e => {
    if (e.target.id === 'ed' || e.target.dataset.a || mexeu) return; const p = pt(e), it = tela().itens; let n = -1; for (let i = it.length - 1; i >= 0 && n < 0; i--) { const c = mede(it[i]); if (p.x > c.x - 30 && p.x < c.x + c.w + 30 && p.y > c.y - 30 && p.y < c.y + c.h + 30) n = i; }
    const duplo = toque && Date.now() - toque.t < 400 && Math.hypot(p.x - toque.p.x, p.y - toque.p.y) < 120; toque = duplo ? null : { t: Date.now(), p };
    if (n !== E.sel) { E.sel = n; if (n >= 0 && E.aba !== 'camadas') E.aba = it[n].t === 'txt' ? 'texto' : 'foto'; painel(); pintaArte(); }
    if (!duplo) return; if (n < 0) { const w = 1000; marcaVolta(); it.push(T('', prende(p.x - w / 2, 0, LARG - w), prende(p.y - 58, 0, ALTU - 116), w, 100, { ali: 'center' })); E.sel = it.length - 1; E.aba = 'texto'; painel(); escreve(1); } else if (it[n].t === 'txt') escreve();
  };
}

// ---------- escrever direto na tela ----------
function escreve(novo) {
  const i = item(); if (!i || i.t !== 'txt') return; if (E.ed) return $('ed').focus(); if (!novo) marcaVolta(); E.ed = i;
  const d = document.createElement('textarea'); d.id = 'ed'; d.maxLength = 3000; d.setAttribute('aria-label', 'Texto na tela'); d.value = i.txt; $('st').append(d); poeEd(); d.focus(); d.setSelectionRange(d.value.length, d.value.length); acoes(); pintaArte();
  d.oninput = () => { i.txt = d.value; poeNoLugar(tela()); if ($('ct')) $('ct').value = d.value; salva(); poeEd(); pintaArte(); }; d.onblur = fimEscreve; d.onkeydown = e => { if (e.key === 'Escape') d.blur(); };
}
// mesma letra e mesmas medidas do desenho, reduzidas juntas: a letra "de verdade" é grande e o iPhone não dá zoom
function poeEd() {
  const d = $('ed'), i = E.ed; if (!d || !i) return; const c = mede(i), z = $('ca').clientWidth / LARG;
  d.style.cssText = `width:${i.w}px;height:${c.ls.length * c.tam * c.ent + 8}px;transform:translate(${i.x * z}px,${c.topo * z}px) scale(${z});font:${letraDe(i, c.tam).replace('px ', `px/${c.ent} `)};color:${cor(i.cor)};caret-color:${cor(i.cor)};text-align:${['left', 'right'].includes(i.ali) ? i.ali : 'center'};text-transform:${i.caixa === 'A' ? 'uppercase' : 'none'};letter-spacing:${(i.letras || 0) / 100}em`;
}
function fimEscreve() { const d = $('ed'), i = E.ed; if (!d) return; if (i.verso && !i.txt.trim()) i.txt = 'Versículo'; d.onblur = null; E.ed = null; d.remove(); if (!i.txt.trim()) { const n = tela().itens.indexOf(i); if (n >= 0) tela().itens.splice(n, 1); E.sel = -1; } salva(); painel(); pintaArte(); }
function acoes() {
  const i = item(), b = (n, f, x = '') => `<button onpointerdown="event.preventDefault()" onclick="${f}" ${x}>${n}</button>`; if (!$('ac')) return;
  $('ac').innerHTML = E.ed ? b('Destacar', 'destaca()') + b('Pronto', "$('ed').blur()", 'class="pro"') : (i && i.t === 'txt' ? b('Escrever', 'escreve()') : b('+ Texto', "poeItem(T('',260,440,1400,140,{ali:'center'}));escreve(1)")) + b('Copiar', 'copiaItem()', i ? '' : 'disabled') + b('Colar', 'colaItem()') + b('Apagar', 'tiraItem()', i ? '' : 'disabled');
}
// Copiar guarda o item inteiro para outra tela e também manda o texto para o iPhone; Colar aceita o que veio de outros apps
const chaveArea = i => i.t === 'txt' ? i.txt.replace(/\*/g, '') : 'Imagem do app Projeção';
// cópia de versículo ou de referência é um texto comum: só um de cada por tela
const solto = i => { for (const k of ['verso', 'de', 'eRef', 'cola', 'vao', 'meu']) delete i[k]; return i; };
function copiaItem() { E.area = copia(item()); solto(E.area); if (navigator.clipboard) navigator.clipboard.writeText(chaveArea(E.area)).catch(() => { }); avisa('Copiado. Dá para colar em outra tela'); }
const colaItem = tenta(async () => {
  const t = tela(); let s = '', f = null; try { for (const x of await navigator.clipboard.read()) { const k = x.types.find(y => /^image\/(png|jpeg)$/.test(y)); if (k) f = await x.getType(k); else if (x.types.includes('text/plain')) s = await (await x.getType('text/plain')).text(); } } catch (e) { }
  if (tela() !== t || S.v !== 'arte') return; s = s.replace(/\r/g, '').trim();
  if (E.area && !f && (!s || s === chaveArea(E.area).replace(/\r/g, '').trim())) { const i = copia(E.area); if (t.itens.some(x => x.x === i.x && x.y === i.y)) { i.x += 60; i.y += 60; } return poeItem(i); }
  if (f) { const r = await guardaImg(f); if (tela() !== t || S.v !== 'arte') return; const c = cabe(r, 1000, 760); return poeItem({ t: 'img', img: r.id, x: (LARG - c.w) / 2, y: (ALTU - c.h) / 2, ...c, opa: 100 }); }
  if (!s) return avisa('Não há nada copiado, ou o iPhone não deixou colar'); poeItem(T(s.slice(0, 3000), 160, 120, 1600, 90, { ali: 'center', neg: 0, linhas: 130, auto: 1, h: 840 }));
});

// ---------- painéis ----------
function ferr(k) {
  const it = tela().itens;
  if (k === 'texto' && (!item() || item().t !== 'txt')) { const n = it.findIndex(i => i.t === 'txt'); if (n >= 0) E.sel = n; else { E.aba = k; return poeItem(T('Seu texto', 260, 440, 1400, 140, { ali: 'center' })); } }
  if (k === 'foto' && (!item() || item().t !== 'img')) { const n = it.findIndex(i => i.t === 'img'); if (n >= 0) E.sel = n; else { E.aba = k; painel(); pintaArte(); return poeFoto(); } }
  if (k === 'logo') return CONF.logo ? menu('Logo', [['Colocar nesta tela', () => poeLogo()], ['Trocar o logo', () => poeLogo(1)]]) : poeLogo(1);
  E.aba = k; painel(); pintaArte();
}
function poeItem(i) { marcaVolta(); tela().itens.push(i); E.sel = tela().itens.length - 1; E.aba = i.t === 'txt' ? 'texto' : 'foto'; salva(); painel(); pintaArte(); }
const cabe = (r, W, H) => { const z = Math.min(W / r.w, H / r.h); return { w: r.w * z, h: r.h * z }; };
const poeFoto = tenta(async () => { const t = tela(), f = await escolheArq('image/*'); if (!f) return; const r = await guardaImg(f); if (tela() !== t || S.v !== 'arte') return; const c = cabe(r, 1000, 760); poeItem({ t: 'img', img: r.id, x: (LARG - c.w) / 2, y: (ALTU - c.h) / 2, ...c, opa: 100 }); });
const poeLogo = tenta(async novo => { const t = tela(); if (novo) { const f = await escolheArq('image/*'); if (!f) return; CONF.logo = (await guardaImg(f)).id; await salvaConf(); } const m = await imagem(CONF.logo); if (!m) throw Error('Escolha o logo de novo'); if (tela() !== t || S.v !== 'arte') return; const c = cabe({ w: m.naturalWidth, h: m.naturalHeight }, 300, 180); poeItem({ t: 'img', img: CONF.logo, x: LARG - c.w - 90, y: 80, ...c, opa: 100 }); });
const fotoFundo = tenta(async () => { const t = tela(), f = await fundoDeFoto(); if (!f || tela() !== t || S.v !== 'arte') return; marcaVolta(); poeFundo(t, f); salva(); painel(); pintaArte(); });
const regua1 = (n, id, v, a, b) => `<div class="reg"><label for="${id}">${n}</label><input type="range" id="${id}" min="${a}" max="${b}" value="${Math.round(v)}"></div>`;
const paleta = (c, chave, nome) => `<div class="cores" role="group" aria-label="${nome}">${CORES.map(x => `<button aria-label="${nome} ${x}" class="${x === c ? 'on' : ''}" style="background:${x}" onclick="muda('${chave}','${x}',1)"></button>`).join('')}<label class="${CORES.includes(c) ? '' : 'on'}" style="background:${CORES.includes(c) ? '#262a37' : cor(c)}">+<input type="color" aria-label="${nome}, outra cor" data-k="${chave}" value="${cor(c)}"></label></div>`;
function muda(k, v, redesenha) { const alvo = k.startsWith('f.') ? tela().fundo : item(); if (!alvo) return; marcaVolta(); alvo[k.replace('f.', '')] = v; if (alvo.eRef && HERDA.includes(k)) { alvo.meu = { ...alvo.meu, [k]: 1 }; if (k === 'cor') alvo.opa = 100; } poeNoLugar(tela()); salva(); if (redesenha) painel(); pintaArte(); }
const poeRef = () => poeItem(REF(item().de || 'Referência'));
// nove lugares prontos, com folga da borda para a TV não cortar
const LUGARES = [['↖', 'Canto de cima, à esquerda'], ['↑', 'Em cima, no centro'], ['↗', 'Canto de cima, à direita'], ['←', 'Lateral esquerda'], ['●', 'Centro da tela'], ['→', 'Lateral direita'], ['↙', 'Canto de baixo, à esquerda'], ['↓', 'Embaixo, no centro'], ['↘', 'Canto de baixo, à direita']];
const lugar = (i, n) => { const c = mede(i), f = (tam, total, folga, k) => [folga, (total - tam) / 2, total - tam - folga][k]; return { x: f(c.w, LARG, 90, n % 3), y: f(c.h, ALTU, 70, Math.floor(n / 3)) }; };
function mudaLugar(n) { marcaVolta(); const i = item(); i.cola = ''; Object.assign(i, lugar(i, n)); salva(); painel(); pintaArte(); }
function vaiRef() { E.sel = tela().itens.findIndex(i => i.eRef); painel(); pintaArte(); $('pn').scrollTop = 0; }
function painel() {
  const p = $('pn'); if (!p) return; acoes(); const i = item(), f = tela().fundo, y = p.scrollTop; document.querySelectorAll('.fer button').forEach(b => b.classList.toggle('on', b.dataset.k === E.aba)); let h = '';
  const er = i && i.eRef, cola = er && tela().itens.some(x => x.verso) ? i.cola : '';
  if (E.aba === 'texto') h = i && i.t === 'txt' ? `${i.verso ? `<div class="lin" style="margin:12px 0 0">${tela().itens.some(x => x.eRef) ? '<button onclick="vaiRef()">Editar a referência</button>' : '<button onclick="poeRef()">+ Referência</button>'}</div>` : ''}${er ? `<div class="rot"><span>Junto do versículo</span></div><div class="lin seg" style="margin:0">${[['baixo', 'Embaixo dele'], ['cima', 'Em cima dele']].map(([v, n]) => `<button class="${cola === v ? 'on' : ''}" ${tela().itens.some(x => x.verso) ? '' : 'disabled'} onclick="muda('cola','${v}',1)">${n}</button>`).join('')}</div>${cola ? regua1('Distância', 'r_vao', i.vao ?? 58, 0, 300) : ''}<div class="rot"><span>Ou em outro lugar da tela (também dá para arrastar)</span></div><div class="lugares">${LUGARES.map(([s, n], k) => { const l = lugar(i, k); return `<button class="${!cola && Math.abs(l.x - i.x) < 2 && Math.abs(l.y - i.y) < 2 ? 'on' : ''}" aria-label="${n}" onclick="mudaLugar(${k})">${s}&#xFE0E;</button>`; }).join('')}</div>` : ''}<div style="margin-top:12px">${campoTexto(i.txt, er ? 1 : 3)}</div>${i.verso && !S.ap.tema ? '<div class="lin"><button onpointerdown="event.preventDefault()" onclick="corta()">Cortar aqui: o resto vai para outra tela</button></div>' : ''}<div class="lin"><button id="ft" style="flex:2;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400;font-family:'${esc(i.fonte)}'" onclick="escolheFonte()">${esc(i.fonte)} ▾</button><button class="liga ${i.neg ? 'on' : ''}" aria-label="Negrito" onclick="muda('neg',${i.neg ? 0 : 1},1)">N</button><button class="liga ${i.ita ? 'on' : ''}" aria-label="Itálico" onclick="muda('ita',${i.ita ? 0 : 1},1)"><i>I</i></button><button class="liga ${i.caixa === 'A' ? 'on' : ''}" aria-label="Maiúsculas" onclick="muda('caixa','${i.caixa === 'A' ? 'n' : 'A'}',1)">AA</button></div>
    ${er && !cola ? '' : `<div class="lin seg" style="margin-bottom:0">${[['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']].map(([v, n]) => `<button class="${i.ali === v ? 'on' : ''}" onclick="muda('ali','${v}',1)">${n}</button>`).join('')}</div>`}${regua1('Tamanho', 'r_tam', i.tam, 24, 400)}${paleta(i.cor, 'cor', 'Cor do texto')}<div class="rot"><span>Cor do destaque</span></div>${paleta(i.dest, 'dest', 'Cor do destaque')}${regua1('Entre letras', 'r_letras', i.letras || 0, -10, 60)}${regua1('Entre linhas', 'r_linhas', i.linhas, 80, 200)}${regua1('Sombra', 'r_sombra', i.sombra, 0, 100)}${regua1('Difusão', 'r_dif', difusao(i), 0, 100)}${regua1('Contorno', 'r_contorno', i.contorno, 0, 12)}<div class="lin"><button onclick="poeItem(T('Novo texto',260,700,1400,100,{ali:'center'}))">+ Outro texto</button><button class="mal" onclick="tiraItem()">Apagar este</button></div>` : '<div class="vazio">Toque em um texto da tela ou em <b>Texto</b>.</div>';
  if (E.aba === 'foto') h = (i && i.t === 'img' ? regua1('Tamanho', 'r_w', i.w, 60, 2600) + regua1('Força', 'r_opa', i.opa ?? 100, 5, 100) + '<div class="lin"><button onclick="encheTela()">Encher a tela</button><button class="mal" onclick="tiraItem()">Apagar esta</button></div>' : '') + '<div class="lin"><button onclick="poeFoto()">+ Colocar uma foto</button></div>';
  if (E.aba === 'fundo') h = `<div class="lin seg" style="margin-bottom:4px">${[['cor', 'Uma cor'], ['grad', 'Duas cores'], ['img', 'Foto']].map(([v, n]) => `<button class="${f.tipo === v ? 'on' : ''}" onclick="${v === 'img' ? 'fotoFundo()' : `muda('f.tipo','${v}',1)`}">${n}</button>`).join('')}</div>${f.tipo === 'img' ? '<div class="lin"><button onclick="fotoFundo()">Trocar a foto</button></div>' : `${paleta(f.c1, 'f.c1', 'Cor do fundo')}${f.tipo === 'grad' ? `<div class="rot"><span>Segunda cor</span></div>${paleta(f.c2, 'f.c2', 'Segunda cor')}` : ''}`}${regua1('Escurecer', 'r_escuro', f.escuro, 0, 90)}<div class="rot"><span>Meus fundos e prontos</span></div>${gradeFundos('fundoPronto')}${f.tipo === 'img' ? '' : '<div class="lin"><button onclick="guardaFundo(tela().fundo);painel()">Guardar este fundo</button></div>'}`;
  if (E.aba === 'camadas') h = `<div class="rot"><span>O de cima fica na frente</span></div>${tela().itens.map((x, n) => `<div class="cam"><button class="n ${n === E.sel ? 'on' : ''}" onclick="E.sel=${n};painel();pintaArte()">${x.t === 'txt' ? 'T&nbsp; ' + esc(x.txt.replace(/\*/g, '').slice(0, 40)) : '▣&nbsp; Imagem'}</button><button aria-label="Para frente" ${n === tela().itens.length - 1 ? 'disabled' : ''} onclick="ordemItem(${n},1)">↑</button><button aria-label="Para trás" ${n ? '' : 'disabled'} onclick="ordemItem(${n},-1)">↓</button><button aria-label="Duplicar" onclick="dupItem(${n})">＋</button><button class="mal" aria-label="Apagar" onclick="tiraItem(${n})">✕</button></div>`).reverse().join('') || '<div class="vazio">Só o fundo, por enquanto.</div>'}`;
  p.innerHTML = h; p.scrollTop = y;
  if (E.aba === 'fundo') pintaFundos(p);
  if ($('ct')) $('ct').oninput = e => muda('txt', e.target.value);
  p.querySelectorAll('input[type=color]').forEach(c => { c.oninput = c.onchange = () => { muda(c.dataset.k, c.value); const l = c.parentElement; l.style.background = c.value; l.parentElement.querySelectorAll('.on').forEach(x => x.classList.remove('on')); l.classList.add('on'); }; }); // sem refazer o painel: isso fecharia a caixa de cor do iPhone
  p.querySelectorAll('input[type=range]').forEach(r => r.oninput = () => { const k = r.id.slice(2), v = +r.value; if (k === 'escuro') return muda('f.escuro', v); if (k !== 'w') return muda(k, v); const x = item(), z = v / x.w, cx = x.x + x.w / 2, cy = x.y + x.h / 2; marcaVolta(); x.w = v; x.h *= z; x.x = cx - x.w / 2; x.y = cy - x.h / 2; salva(); pintaArte(); });
}
function fundoPronto(n) { marcaVolta(); poeFundo(tela(), todosFundos()[n].fundo); salva(); painel(); pintaArte(); }
function tiraItem(n = E.sel) { marcaVolta(); tela().itens.splice(n, 1); E.sel = -1; salva(); painel(); pintaArte(); }
function dupItem(n) { const i = solto(copia(tela().itens[n])); i.x += 60; i.y += 60; marcaVolta(); tela().itens.splice(n + 1, 0, i); E.sel = n + 1; salva(); painel(); pintaArte(); }
function ordemItem(n, d) { const l = tela().itens; marcaVolta(); [l[n], l[n + d]] = [l[n + d], l[n]]; E.sel = n + d; salva(); painel(); pintaArte(); }
function encheTela() { const i = item(), z = Math.max(LARG / i.w, ALTU / i.h); marcaVolta(); i.w *= z; i.h *= z; i.x = (LARG - i.w) / 2; i.y = (ALTU - i.h) / 2; salva(); painel(); pintaArte(); }
