'use strict';
// Dados, lista de apresentações, sequência e Bíblia. Tudo fica gravado só neste aparelho.
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7).padEnd(5, '0');
const copia = x => JSON.parse(JSON.stringify(x));
const S = { v: 'lista', ap: null, i: 0, busca: '' };
let APS = [], CONF = { pc: null, ajuste: null, modelos: [], temas: [], fundos: [], fontes: [], logo: '', bib: '', bibs: [], tema: 'azul', div: '1' };
const tela = () => S.ap && S.ap.telas[S.i];

// ---------- avisos e caixas ----------
let tAv; function avisa(t, erro, bt, f) { const a = $('aviso'); a.textContent = t; a.className = 'on' + (erro ? ' erro' : ''); if (bt) { const b = document.createElement('button'); b.textContent = bt; b.onclick = () => { a.className = ''; f(); }; a.append(b); } clearTimeout(tAv); tAv = setTimeout(() => a.className = '', erro || bt ? 6500 : 2600); }
const tenta = f => async (...a) => { try { return await f(...a); } catch (e) { avisa(e && e.name === 'QuotaExceededError' ? 'O iPhone está sem espaço. Apague algo e tente de novo.' : (e && e.message) || String(e), 1); } };
addEventListener('unhandledrejection', e => avisa((e.reason && e.reason.message) || 'Algo deu errado', 1));
// caixa nova a cada vez: o aviso de "fechou" da anterior chega atrasado e cancelaria esta
function janela(h) { const v = $('dlg'), d = document.createElement('dialog'); d.id = 'dlg'; v.onclose = null; if (v.open) v.close(); v.replaceWith(d); d.innerHTML = h; d.onclick = e => { if (e.target === d) d.close(); }; d.showModal(); return d; }
const fecha = () => $('dlg').close();
function pede(titulo, valor, ok = 'Salvar') { return new Promise(r => { const d = janela(`<form method="dialog"><h2>${esc(titulo)}</h2><input type="text" id="pd" maxlength="80" aria-label="${esc(titulo)}" value="${esc(valor)}"><div class="lin"><button type="button" onclick="fecha()">Cancelar</button><button class="pro" value="ok">${ok}</button></div></form>`); d.returnValue = ''; $('pd').select(); d.onclose = () => r(d.returnValue === 'ok' ? $('pd').value.trim() : ''); }); }
function confirma(titulo, texto, ok) { return new Promise(r => { const d = janela(`<form method="dialog"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="lin"><button value="">Cancelar</button><button class="pro" value="ok">${ok}</button></div></form>`); d.returnValue = ''; d.onclose = () => r(d.returnValue === 'ok'); }); }
function menu(titulo, ops) { const d = janela(`<h2>${esc(titulo)}</h2><div class="menu">${ops.map((o, n) => `<button data-n="${n}" class="${o[2] || ''}">${o[0]}</button>`).join('')}<button onclick="fecha()">Cancelar</button></div>`); d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { fecha(); ops[b.dataset.n][1](); }); }
function escolheArq(aceita, varios) { return new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = aceita; i.multiple = !!varios; i.style.display = 'none'; document.body.append(i); i.onchange = () => { r(varios ? [...i.files] : i.files[0] || null); i.remove(); }; i.oncancel = () => { r(varios ? [] : null); i.remove(); }; i.click(); }); }

// ---------- gravação no aparelho ----------
let bd; const pedido = q => new Promise((r, x) => { q.onsuccess = () => r(q.result); q.onerror = () => x(q.error); });
function abreBD() { return new Promise((r, x) => { const q = indexedDB.open('projecao', 1); q.onupgradeneeded = () => ['ap', 'img', 'conf'].forEach(n => q.result.createObjectStore(n)); q.onsuccess = () => r(q.result); q.onerror = () => x(Error('Este navegador não deixou gravar. Saia da navegação privada.')); }); }
const le = (o, k) => pedido(bd.transaction(o).objectStore(o).get(k)), chaves = o => pedido(bd.transaction(o).objectStore(o).getAllKeys());
const grava = (o, k, v) => new Promise((r, x) => { const t = bd.transaction(o, 'readwrite'); t.objectStore(o).put(v, k); t.oncomplete = r; t.onerror = t.onabort = () => x(t.error || Error('Não consegui gravar')); });
const some = (o, k) => pedido(bd.transaction(o, 'readwrite').objectStore(o).delete(k));
let tG; const sujas = new Set();
let confSuja = false;
function salva(a = S.ap) { if (a.vers) return; if (a.tema) { const t = CONF.temas.find(x => x.id === a.tema); if (t) t.tela = copia(a.telas[0]); confSuja = true; clearTimeout(tG); tG = setTimeout(descarrega, 350); return; } a.mudou = Date.now(); sujas.add(a); clearTimeout(tG); tG = setTimeout(descarrega, 350); }
async function descarrega() { clearTimeout(tG); if (confSuja) { confSuja = false; await salvaConf(); } for (const a of [...sujas]) { sujas.delete(a); try { await grava('ap', a.id, copia(a)); } catch (e) { sujas.add(a); avisa('Não consegui gravar: ' + (e.message || e.name), 1); } } }
const salvaConf = () => grava('conf', 'conf', copia(CONF)).catch(e => avisa('Não consegui gravar: ' + (e.message || e.name), 1));
addEventListener('visibilitychange', () => { if (document.hidden) descarrega(); }); addEventListener('pagehide', descarrega);

// ---------- imagens ----------
const abreImg = u => new Promise((r, x) => { const m = new Image(); m.onload = () => r(m); m.onerror = () => x(Error('Não consegui abrir esta imagem')); m.src = u; });
const cacheImg = new Map();
async function imagem(id) {
  if (cacheImg.has(id)) { const m = cacheImg.get(id); cacheImg.delete(id); cacheImg.set(id, m); return m; }
  const b = await le('img', id); if (!b) return null;
  const u = URL.createObjectURL(b); try { const m = await abreImg(u); cacheImg.set(id, m); if (cacheImg.size > 24) cacheImg.delete(cacheImg.keys().next().value); return m; } catch (e) { return null; } finally { URL.revokeObjectURL(u); }
}
const idsDe = t => [t.fundo.tipo === 'img' && t.fundo.img, ...t.itens.map(i => i.t === 'img' && i.img)].filter(Boolean);
async function pega(t) { const m = new Map(); for (const id of idsDe(t)) m.set(id, await imagem(id)); return m; }
async function pinta(cv, t, op) { const n = cv._n = (cv._n || 0) + 1, im = await pega(t); if (cv._n === n && (cv.isConnected || op)) desenha(cv, t, im, op); }
const paraBlob = (c, tipo, q) => new Promise((r, x) => c.toBlob(b => b ? r(b) : x(Error('Faltou memória para a imagem. Tente em 1920 x 1080.')), tipo, q));
// foto de celular é grande demais: guarda com no máximo 2560 de lado
async function guardaImg(f) {
  const u = URL.createObjectURL(f); let m; try { m = await abreImg(u); } finally { URL.revokeObjectURL(u); }
  const z = Math.min(1, 2560 / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, m.naturalWidth * z); c.height = Math.max(1, m.naturalHeight * z); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height);
  const b = await paraBlob(c, /png|webp|gif|svg/.test(f.type) ? 'image/png' : 'image/jpeg', .9), id = novoId(), r = { id, w: c.width, h: c.height }; c.width = 0; await grava('img', id, b); return r;
}

// ---------- telas prontas ----------
const F = (c1, c2, o) => ({ tipo: c2 ? 'grad' : 'cor', c1, c2: c2 || c1, img: '', escuro: 0, ...o });
const T = (txt, x, y, w, tam, o) => ({ t: 'txt', txt, x, y, w, tam, fonte: 'Georgia', cor: '#ffffff', dest: '#ffd27a', ali: 'left', neg: 1, ita: 0, caixa: 'n', linhas: 115, sombra: 20, contorno: 0, opa: 100, ...o });
const TEMAS = [['azul', F('#0a1a38', '#2c5fa8'), 'Helvetica Neue'], ['vinho', F('#1c0510', '#7a1a45'), 'Georgia'], ['sol', F('#2b1d38', '#c9704f'), 'Georgia'], ['verde', F('#04201f', '#14695f'), 'Verdana'], ['roxo', F('#1a1036', '#6b4fb0'), 'Helvetica Neue'], ['cinza', F('#14171d', '#4a5568'), 'Verdana'], ['preto', F('#000000'), 'Arial'], ['claro', F('#f1ede4'), 'Georgia', '#22242c', '#b3302c']].map(([id, fundo, fonte, c, d]) => ({ id, fundo, est: { fonte, cor: c || '#ffffff', dest: d || '#ffc43d', neg: 0, sombra: c ? 0 : 35 } }));
const PRONTOS = [['Em branco', { fundo: F('#0a1a38', '#2c5fa8'), itens: [] }],
['Aviso', { fundo: F('#1d2736', '#475a78'), itens: [T('Aviso', 160, 190, 1600, 150), T('Escreva aqui o recado', 160, 430, 1600, 84, { neg: 0, linhas: 130 })] }],
['Frase', { fundo: F('#1c0510', '#7a1a45'), itens: [T('Escreva a frase\n*com destaque*', 160, 340, 1600, 150, { ali: 'center' })] }],
['Data e hora', { fundo: F('#2a1030', '#c2571a'), itens: [T('Nome do evento', 140, 250, 1640, 170), T('Quinta-feira, 20h', 140, 700, 1640, 90, { neg: 0 })] }]];
const comId = t => ({ ...copia(t), id: novoId() });
const temaDe = id => { const p = CONF.temas.find(x => x.id === id); if (p) return { id, nome: p.nome, tela: p.tela }; const u = CONF.fundos.find(x => x.id === id); if (u) return { id, fundo: u.fundo, est: TEMAS[0].est }; const m = CONF.modelos.find(x => x.id === id); if (m && m.tela.itens.some(x => x.verso)) return { id, nome: m.nome, tela: m.tela }; if (m) { const i = m.tela.itens.find(x => x.t === 'txt'); return { id, fundo: m.tela.fundo, est: i ? { fonte: i.fonte, cor: i.cor, dest: i.dest, neg: i.neg, ita: i.ita, sombra: i.sombra, dif: i.dif, contorno: i.contorno, caixa: i.caixa, letras: i.letras || 0 } : TEMAS[0].est }; } return TEMAS.find(x => x.id === id) || TEMAS[0]; };
// tema criado por ele é uma tela inteira: só o texto e a referência mudam, o resto (logo, posição, fonte) fica
const telaVerso = (txt, ref, tema) => {
  if (!tema.tela) return versoSimples(txt, ref, tema); const t = copia(tema.tela), v = t.itens.find(x => x.verso), r = t.itens.find(x => x.eRef), n = versoSimples(txt, ref, TEMAS[0]).itens;
  if (v) Object.assign(v, { txt, de: ref }); else t.itens.push(n[0]); if (r) r.txt = ref; else if (!v) t.itens.push(n[1]); return t; // versículo sem referência: ele apagou de propósito
};
const REF = (txt, o) => T(txt, 135, 940, 400, 44, { ali: 'center', neg: 0, linhas: 125, opa: 90, eRef: 1, cola: 'baixo', ...o });
const versoSimples = (txt, ref, tema) => ({ fundo: copia(tema.fundo), itens: [T(txt, 135, 80, 1650, 84, { ali: 'center', linhas: 135, ...tema.est, de: ref, auto: 1, verso: 1, h: 920 }), REF(ref)] });

// ---------- desenho das páginas ----------
const mini = (i, x = '') => `<canvas class="tl" data-t="${i}" ${x}></canvas>`;
function pintaTodas(lista) { document.querySelectorAll('#app canvas[data-t]').forEach(c => lista[c.dataset.t] && pinta(c, lista[c.dataset.t])); }
function poe(h, b) { const a = $('app'); a.className = b ? 'b' : ''; a.innerHTML = h; }
function vai(v) { S.v = v; mostra(); }
function mostra() { ({ lista: pgLista, seq: pgSeq, verso: pgVerso, arte: () => pgArte(), liga: () => pgLiga() })[S.v](); }
const instalado = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches, noIphone = () => /iPhone|iPad/.test(navigator.userAgent);

function pgLista() {
  poe(`<div class="cab"><h1>Apresentações</h1><button onclick="novaAp()">+ Nova</button></div><div class="corpo">${chegadas()}${APS.length > 3 ? `<input type="search" id="bl" placeholder="Procurar" aria-label="Procurar apresentação" value="${esc(S.busca)}">` : ''}<div id="ls"></div>${cartaoPC()}
  ${noIphone() && !instalado() ? '<div class="dica"><b>Para ficar em tela cheia:</b> no Safari, toque em Compartilhar e em <b>Adicionar à Tela de Início</b>. Depois abra sempre pelo ícone. O que você criar aqui no Safari não passa para o ícone.</div>' : ''}
  <div class="lin" style="margin-top:24px"><button onclick="fazCopia()">Cópia de segurança</button><button onclick="trazCopia()">Trazer cópia</button></div></div>`);
  if ($('bl')) $('bl').oninput = e => { S.busca = e.target.value; cartoes(); }; cartoes(); pintaChegadas();
}
function cartoes() {
  const q = norma(APS.length > 3 ? S.busca : ''), l = APS.filter(a => !a.novo && norma(a.nome).includes(q)).sort((a, b) => b.mudou - a.mudou);
  $('ls').innerHTML = l.length ? `<div class="duas">${l.map((a, n) => `<div class="ap"><button class="cel" onclick="abreAp('${a.id}')">${mini(n)}<b>${esc(a.nome)}</b><span>${a.telas.length === 1 ? '1 tela' : a.telas.length + ' telas'}</span></button><button class="mais" aria-label="Opções de ${esc(a.nome)}" onclick="opcoesAp('${a.id}')">⋯</button></div>`).join('')}</div>` : `<div class="vazio">${APS.length ? 'Nenhuma com esse nome.' : 'Toque em <b>+ Nova</b> para montar a primeira apresentação.'}</div>`;
  pintaTodas(l.map(a => a.telas[0]));
}
async function novaAp() { const n = await pede('Nome da apresentação', '', 'Criar'); if (!n) return; const a = { id: novoId(), nome: n, telas: [], mudou: 0 }; APS.push(a); salva(a); S.ap = a; S.i = 0; vai('seq'); }
function abreAp(id) { S.ap = APS.find(a => a.id === id); S.i = 0; vai('seq'); }
function opcoesAp(id) {
  const a = APS.find(x => x.id === id);
  menu(a.nome, [...(PONTE ? [['Enviar para o computador', () => enviaPC(a, a.telas)]] : []), ['Exportar imagens', () => { S.ap = a; S.i = 0; exporta(); }], ['Mudar o nome', () => renomeia(a)], ['Duplicar', () => { const n = { ...copia(a), id: novoId(), nome: a.nome + ' (cópia)' }; n.telas.forEach(t => t.id = novoId()); APS.push(n); salva(n); pgLista(); }],
  ['Apagar', async () => { if (!await confirma('Apagar apresentação', `"${a.nome}" e suas telas serão apagadas deste iPhone. Não dá para desfazer.`, 'Apagar')) return; sujas.delete(a); await some('ap', a.id); APS = APS.filter(x => x !== a); pgLista(); }, 'mal']]);
}
async function renomeia(a = S.ap) { const n = await pede('Nome da apresentação', a.nome); if (n) { a.nome = n; salva(a); mostra(); } }

// ---------- sequência ----------
function pgSeq() {
  const a = S.ap, n = a.telas.length; S.i = Math.max(0, Math.min(S.i, n - 1));
  poe(`<div class="cab"><button class="volta" aria-label="Voltar" onclick="vai('lista')">‹</button><button class="meio" style="color:#e7e9f0" onclick="renomeia()">${esc(a.nome)}</button><button ${n ? '' : 'disabled'} onclick="menuEnvia()">${PONTE ? 'Enviar' : 'Exportar'}</button></div>
  <div class="corpo">${n ? `${mini(S.i, 'id="gr" onclick="vai(\'arte\')"')}<div class="lin"><button onclick="vai('arte')">Editar</button><button onclick="escolheFundo()">Fundo</button><button onclick="dupTela()">Duplicar</button><button onclick="apagaTela()">Apagar</button></div><div class="rot"><span>${n === 1 ? '1 tela' : n + ' telas'}</span><span>segure e arraste para mudar a ordem</span></div>
  <div class="tres" id="gd">${a.telas.map((t, i) => `<button class="cel ${i === S.i ? 'on' : ''}" data-id="${t.id}" aria-label="Tela ${i + 1}">${mini(i)}<span>${i + 1}</span></button>`).join('')}</div>` : '<div class="vazio">Coloque um versículo, uma arte ou uma imagem para começar.</div>'}</div>
  <div class="pe duplo"><button onclick="abreVerso()">+ Versículo</button><button onclick="novaArte()">+ Arte</button><button onclick="novaImagem()">+ Imagem</button><button class="pro" ${n ? '' : 'disabled'} onclick="exibe()">▶&#xFE0E; Exibir</button></div>`);
  pintaTodas(a.telas); if (n) ordena($('gd'));
}
function seleciona(i) { S.i = i; $('gd').querySelectorAll('.cel').forEach((c, n) => c.classList.toggle('on', n === i)); $('gr').dataset.t = i; pinta($('gr'), tela()); }
function poeTelas(ts) { const a = S.ap, p = a.telas.length ? S.i + 1 : 0; a.telas.splice(p, 0, ...ts); S.i = p; salva(); }
function dupTela() { poeTelas([comId(tela())]); pgSeq(); }
function apagaTela() { const a = S.ap, i = S.i, t = a.telas.splice(i, 1)[0]; salva(); pgSeq(); avisa('Tela apagada', 0, 'Desfazer', () => { a.telas.splice(i, 0, t); salva(a); if (S.v === 'seq' && S.ap === a) { S.i = i; pgSeq(); } else if (S.v === 'lista') pgLista(); }); }
let levando = null; document.addEventListener('touchmove', e => { if (levando) e.preventDefault(); }, { passive: false });
function ordena(g) {
  let tm, c, x, y, pulou;
  const solta = ok => { clearTimeout(tm); if (levando) { levando.classList.remove('leva'); levando = null; pulou = Date.now(); if (ok) { const at = tela().id, o = [...g.children].map(b => b.dataset.id); S.ap.telas.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id)); S.i = S.ap.telas.findIndex(t => t.id === at); salva(); } pgSeq(); } c = null; };
  g.onpointerdown = e => { c = e.target.closest('.cel'); if (!c || !e.isPrimary) return; x = e.clientX; y = e.clientY; tm = setTimeout(() => { levando = c; c.classList.add('leva'); if (c.releasePointerCapture && c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId); }, 350); };
  g.onpointermove = e => { if (!c || !e.isPrimary) return; if (!levando) { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) { clearTimeout(tm); c = null; } return; } const p = document.elementFromPoint(e.clientX, e.clientY), a = p && p.closest('#gd .cel'); if (a && a !== levando) { const bs = [...g.children]; bs.indexOf(a) > bs.indexOf(levando) ? a.after(levando) : a.before(levando); } };
  g.onpointerup = () => solta(1); g.onpointercancel = () => solta(0); g.oncontextmenu = e => e.preventDefault();
  g.onclick = e => { const b = e.target.closest('.cel'); if (b && !(Date.now() - pulou < 400)) seleciona([...g.children].indexOf(b)); };
}

// ---------- Bíblia ----------
let BIB = null, V = { passo: 'livro', l: 42, c: 1, vs: [], txt: null, p: 0 };
async function carregaBib() {
  if (CONF.bib && CONF.bibs.includes(CONF.bib)) { const l = await le('conf', 'bib:' + CONF.bib); if (l) { BIB = { nome: CONF.bib, livros: l }; return; } }
  if (!window.BLIVRE) await new Promise((r, x) => { const s = document.createElement('script'); s.src = 'biblia.js'; s.onload = r; s.onerror = () => { s.remove(); x(Error('A Bíblia ainda não foi baixada. Abra uma vez com internet.')); }; document.head.append(s); });
  BIB = { nome: 'Bíblia Livre', livros: window.BLIVRE };
}
const abreVerso = tenta(async () => { if (!BIB) await carregaBib(); V = { passo: 'livro', l: 42, c: 1, vs: [], txt: null, p: 0 }; vai('verso'); });
const versos = () => (BIB.livros[V.l] && BIB.livros[V.l][V.c - 1]) || [];
const textoV = () => { const o = [...V.vs].sort((a, b) => a - b), v = versos(); return o.map(n => v[n - 1] || '').join(' ').trim(); };
// mesma divisão do programa do PC: perto do meio, de preferência depois de uma pontuação; o destaque continua na outra tela
function divide(s, div) {
  const { t, m } = marcas(s), N = t.length, n = div === 'a' ? Math.ceil(N / 190) : +div || 1, k = [0];
  for (let j = 1; j < n; j++) { let b = 0, nota = 1e9; for (let i = k[j - 1] + 1; i < N; i++) if (/\s/.test(t[i])) { const x = Math.abs(i - j * N / n) - (/[.;:!?]/.test(t[i - 1]) ? .65 : t[i - 1] === ',' ? .55 : 0) * N / n; if (x < nota) { nota = x; b = i; } } if (!b) break; k.push(b); }
  return k.map((a, i) => { let o = '', d = 0; for (let j = a; j < (k[i + 1] ?? N); j++) { if (!!m[j] !== !!d) { o += '*'; d = m[j]; } o += t[j]; } return (o + (d ? '*' : '')).trim(); }).filter(x => x && x !== '**');
}
const telasV = () => { const r = V.ref ?? nomeRef(V), t = temaAgora(); return (V.partes || divide(V.txt ?? textoV(), CONF.div)).map(x => telaVerso(x, r, t)); };
function voltaV() { if (V.passo === 'livro') return vai('seq'); V.passo = V.passo === 'vers' && LIVROS[V.l].caps > 1 ? 'cap' : 'livro'; pgVerso(); }
function pgVerso() {
  const L = LIVROS[V.l], tit = V.passo === 'livro' ? 'Bíblia' : V.passo === 'cap' ? L.nome : `${L.nome} ${V.c}`;
  poe(`<div class="cab"><button class="volta" aria-label="Voltar" onclick="voltaV()">‹</button><h1 style="flex:1;font-size:21px">${tit}</h1><button onclick="escolheBib()">${esc(BIB.nome)} ▾</button></div>
  <div class="corpo"><input type="search" id="bv" placeholder="João 3 16 ou um trecho" aria-label="Procurar versículo" enterkeyhint="search" autocorrect="off"><div class="res" id="rs"></div><div id="cv">${V.passo === 'livro' ? `<div class="gl">${LIVROS.map((l, i) => `<button aria-label="${l.nome}" style="background:${l.cor}" onclick="livroV(${i})">${l.ab}</button>`).join('')}</div>` : V.passo === 'cap' ? `<div class="gn">${Array.from({ length: L.caps }, (_, i) => `<button style="background:${L.cor}" onclick="capV(${i + 1})">${i + 1}</button>`).join('')}</div>` : `<canvas class="tl" id="pv" onclick="V.p++;previaV()"></canvas><div class="lin"><button onclick="escolheTema()">Tema</button><button onclick="editaV()">Editar</button><select id="dv" aria-label="Dividir em telas" style="flex:1.3;padding:10px 8px">${[['1', 'Em 1 tela'], ['a', 'Se for longo'], ['2', 'Em 2 telas'], ['3', 'Em 3 telas'], ['4', 'Em 4 telas'], ['5', 'Em 5 telas']].map(([v, n]) => `<option value="${v}" ${CONF.div === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="lin" id="aj"></div><div class="rot"><span id="qt"></span><span>segure para juntar vários</span></div><div class="gn" id="gv">${versos().map((_, i) => `<button data-v="${i + 1}">${i + 1}</button>`).join('')}</div>`}</div></div>
  ${V.passo === 'vers' ? '<div class="pe"><button class="pro" id="cl" onclick="colocaV()">Colocar na apresentação</button></div>' : ''}`, 1);
  const bv = $('bv'); let tb; bv.oninput = () => { clearTimeout(tb); tb = setTimeout(buscaV, 160); }; bv.onkeydown = e => { if (e.key === 'Enter') { clearTimeout(tb); buscaV(); const b = $('rs').firstElementChild; if (b && b.onclick) b.click(); bv.blur(); } };
  if (V.passo === 'vers') { $('dv').onchange = e => { CONF.div = e.target.value; if (V.partes) { V.txt = V.partes.join(' '); V.partes = null; } V.p = 0; salvaConf(); previaV(); }; gradeV(); previaV(); const m = $('gv').querySelector('.on'); if (m) m.scrollIntoView({ block: 'nearest' }); }
}
function livroV(l) { V.l = l; if (LIVROS[l].caps === 1) return capV(1); V.passo = 'cap'; pgVerso(); }
function capV(c) { if (!((BIB.livros[V.l] || [])[c - 1] || []).length) return avisa('Esta Bíblia não tem esse capítulo', 1); V.c = c; irV({ l: V.l, c, vs: [1] }); }
function irV(r) { const n = ((BIB.livros[r.l] || [])[r.c - 1] || []).length, vs = r.vs.filter(v => v <= n); if (!vs.length) return avisa('Não achei esse versículo', 1); V = { passo: 'vers', l: r.l, c: r.c, vs, txt: null, p: 0 }; pgVerso(); }
function buscaV() {
  const q = $('bv').value.trim(), rs = $('rs'), r = q && lerRef(q), li = q.length > 1 && !r ? achaLivro(q) : -1, o = [];
  if (r) { const t = r.vs.map(v => ((BIB.livros[r.l][r.c - 1] || [])[v - 1])).filter(Boolean).join(' '); if (t) o.push([r, t]); } else buscaTexto(BIB, q, 8).forEach(x => o.push([x, BIB.livros[x.l][x.c - 1][x.vs[0] - 1]]));
  $('cv').hidden = !!q; rs.innerHTML = o.map(([x, t]) => `<button><b>${nomeRef(x)}</b> ${esc(t.slice(0, 170))}${t.length > 170 ? '…' : ''}</button>`).join('') + (li >= 0 ? `<button><b>${LIVROS[li].nome}</b> abrir o livro</button>` : '') + (q && !o.length && li < 0 ? '<div class="vazio">Nada parecido. Tente outras palavras.</div>' : '');
  [...rs.querySelectorAll('button')].forEach((b, i) => b.onclick = () => o[i] ? irV(o[i][0]) : livroV(li));
}
function gradeV() {
  const g = $('gv'); let tm, segurou = 0;
  const marca = () => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', V.vs.includes(+b.dataset.v)));
  const muda = vs => { V.vs = vs; original(); marca(); previaV(); };
  g.onpointerdown = e => { const b = e.target.closest('button'); clearTimeout(tm); if (b) tm = setTimeout(() => { segurou = Date.now(); const v = +b.dataset.v, s = V.vs.includes(v) ? V.vs.filter(x => x !== v) : [...V.vs, v]; if (s.length) muda(s.sort((a, c) => a - c)); }, 400); };
  g.onpointerup = g.onpointercancel = g.onpointerleave = () => { clearTimeout(tm); if (segurou) segurou = Date.now(); }; g.oncontextmenu = e => e.preventDefault();
  g.onclick = e => { const b = e.target.closest('button'); if (b && Date.now() - segurou > 350) muda([+b.dataset.v]); segurou = 0; }; marca();
}
function previaV() { const ts = telasV(); if (!ts.length) return; V.p %= ts.length; pinta($('pv'), ts[V.p]); $('qt').textContent = ts.length > 1 ? `Tela ${V.p + 1} de ${ts.length}: toque para ver` : nomeRef(V); $('aj').innerHTML = (CONF.ajuste ? '<button onclick="CONF.ajuste=null;salvaConf();previaV()">Voltar ao visual do tema</button>' : '') + (V.txt || V.partes || V.ref != null ? '<button onclick="original();previaV()">Texto original</button>' : ''); }
function colocaV() { const ts = telasV().map(comId); if (!ts.length) return; poeTelas(ts); vai('seq'); avisa(ts.length > 1 ? ts.length + ' telas colocadas' : 'Tela colocada'); }
// o editor completo, já no versículo: o texto mexido vale para este; o visual (letra, posição, referência, fundo) segue para os próximos
function editaV() { const ts = telasV().map(comId); if (!ts.length) return; volta = { ap: S.ap, i: S.i }; S.ap = { vers: 1, nome: nomeRef(V), telas: ts }; S.i = Math.min(V.p, ts.length - 1); E.antes = ts.map(textoDe).join('\n\n'); vai('arte'); }
const textoDe = t => (t.itens.find(i => i.verso) || { txt: '' }).txt.trim();
// só o visual: sem o que muda de um versículo para outro
const forma = t => JSON.stringify([t.fundo, t.itens.map(i => i.verso ? { ...i, txt: '', de: '' } : i.eRef ? { ...i, txt: '', w: 0, x: i.cola ? 0 : Math.round(i.x + i.w * lado(i)), y: i.cola ? 0 : i.y } : i)]);
function segueVisual(t) { if (E.forma && t.itens.some(i => i.verso) && forma(t) !== E.forma) { CONF.ajuste = copia(t); salvaConf(); } }
function voltaVers() { const ts = S.ap.telas, ps = ts.map(textoDe).filter(Boolean), r = tela().itens.find(i => i.eRef); if (ps.join('\n\n') !== E.antes) V.partes = ps.length ? ps : null; if (r) V.ref = r.txt === nomeRef(V) ? null : r.txt; V.p = S.i; }
const temaAgora = () => CONF.ajuste ? { tela: CONF.ajuste } : temaDe(CONF.tema);
const original = () => { V.txt = V.partes = V.ref = null; V.p = 0; };
const campoTexto = (v, l) => `<textarea id="ct" rows="${l}" maxlength="3000" aria-label="Texto">${esc(v)}</textarea><div class="lin"><button onpointerdown="event.preventDefault()" onclick="destaca()">Destacar o trecho selecionado</button></div>`;
function destaca() {
  const c = $('ed') || $('ct'); let a = c.selectionStart, b = c.selectionEnd; const v = c.value; while (a < b && /\s/.test(v[a])) a++; while (b > a && /\s/.test(v[b - 1])) b--; if (a === b) return avisa('Selecione no texto o trecho que quer destacar');
  if (v[a - 1] === '*' && v[b] === '*') { a--; b++; } const s = v.slice(a, b), n = s.includes('*') ? s.replace(/\*/g, '') : `*${s}*`; c.value = v.slice(0, a) + n + v.slice(b); c.dispatchEvent(new Event('input'));
}
function escolheTema() {
  const n = CONF.temas.length, ts = [...[...CONF.temas, ...CONF.fundos, ...CONF.modelos].map(m => temaDe(m.id)), ...TEMAS];
  const d = janela(`<h2>Tema</h2><div class="lin" style="margin:0 0 14px"><button class="pro" onclick="novoTema()">+ Novo tema</button></div><div class="duas">${ts.map((t, i) => `<div class="ap"><button class="cel ${t.id === CONF.tema ? 'on' : ''}" ${i < n ? '' : `aria-label="Tema ${t.id}"`} onclick="usaTema('${t.id}')"><canvas class="tl" data-d="${i}"></canvas>${i < n ? `<b>${esc(t.nome)}</b>` : ''}</button>${i < n ? `<button class="mais" style="bottom:-14px" aria-label="Opções de ${esc(t.nome)}" onclick="opcoesTema('${t.id}')">⋯</button>` : ''}</div>`).join('')}</div><p class="rot">Seus fundos e modelos de arte também aparecem aqui.</p>`);
  d.style.setProperty('--c', '#4a90f0'); d.querySelectorAll('canvas').forEach(c => pinta(c, telaVerso('Porque Deus *amou*', 'João 3:16', ts[c.dataset.d])));
}
function usaTema(id) { CONF.tema = id; CONF.ajuste = null; salvaConf(); fecha(); previaV(); }
// começa do tema que está em uso, com o versículo da vez de exemplo
async function novoTema() { const n = await pede('Nome do tema', '', 'Criar'); if (!n) return; const id = novoId(); CONF.temas.unshift({ id, nome: n, tela: telaVerso(...exemploV(), temaAgora()) }); CONF.tema = id; CONF.ajuste = null; salvaConf(); editaTema(id); }
const exemploV = () => [(V.partes || divide(V.txt ?? textoV(), CONF.div))[0] || 'Porque Deus *amou* o mundo', nomeRef(V)];
let volta = null;
function editaTema(id) { const t = CONF.temas.find(x => x.id === id); volta = { ap: S.ap, i: S.i }; S.ap = { tema: id, nome: t.nome, telas: [telaVerso(...exemploV(), temaDe(id))] }; S.i = 0; vai('arte'); }
function opcoesTema(id) {
  const t = CONF.temas.find(x => x.id === id), fica = () => { salvaConf(); previaV(); escolheTema(); };
  menu(t.nome, [['Editar', () => { CONF.tema = id; CONF.ajuste = null; salvaConf(); editaTema(id); }], ['Mudar o nome', async () => { const n = await pede('Nome do tema', t.nome); if (n) t.nome = n; fica(); }], ['Duplicar', () => { CONF.temas.splice(CONF.temas.indexOf(t) + 1, 0, { ...copia(t), id: novoId(), nome: t.nome + ' (cópia)' }); fica(); }],
  ['Apagar', async () => { if (await confirma('Apagar tema', `"${t.nome}" sai da lista. As telas já criadas continuam.`, 'Apagar')) { CONF.temas = CONF.temas.filter(x => x !== t); if (CONF.tema === id) CONF.tema = 'azul'; } fica(); }, 'mal']]);
}
function escolheBib() {
  const usa = tenta(async n => { CONF.bib = n; BIB = null; await carregaBib(); salvaConf(); original(); if (V.passo === 'vers' && !versos().length) V.passo = 'livro'; pgVerso(); });
  menu('Bíblia', [['Bíblia Livre', () => usa('')], ...CONF.bibs.map(n => [esc(n), () => usa(n)]), ['+ Trazer outra de um arquivo', tenta(async () => {
    const f = await escolheArq('.json,.xml,.txt,application/json,text/xml,text/plain'); if (!f) return; const b = lerBiblia((await f.text()).replace(/^\uFEFF/, '')), n = f.name.replace(/\.\w+$/, '').slice(0, 40);
    await grava('conf', 'bib:' + n, b.livros); if (!CONF.bibs.includes(n)) CONF.bibs.push(n); await usa(n); avisa(`${n}: ${b.versiculos.toLocaleString('pt-BR')} versículos`);
  })], ...(CONF.bib ? [[`Tirar ${esc(CONF.bib)} deste iPhone`, async () => { const n = CONF.bib; if (!await confirma('Tirar Bíblia', `"${n}" sai deste iPhone. As telas já criadas continuam.`, 'Tirar')) return; CONF.bibs = CONF.bibs.filter(x => x !== n); await usa(''); await some('conf', 'bib:' + n); }, 'mal']] : [])]);
  $('dlg').insertAdjacentHTML('beforeend', '<p class="rot">Bíblia Livre (2018), de Diego Santos, Mario Sérgio e Marco Teles. Licença CC BY 3.0 BR.</p>');
}

// ---------- início ----------
addEventListener('load', tenta(async () => {
  bd = await abreBD(); CONF = { ...CONF, ...(await le('conf', 'conf')) }; APS = await pedido(bd.transaction('ap').objectStore('ap').getAll());
  for (const n of CONF.fontes) try { await ligaFonte(n, await le('conf', 'fonte:' + n)); } catch (e) { }
  // o desenho mede as letras: espera as nossas, mas não prende o app se a internet estiver ruim na primeira vez
  const letras = Promise.allSettled([...document.fonts].map(f => f.load())); let tarde = 0; await Promise.race([letras, new Promise(r => setTimeout(() => { tarde = 1; r(); }, 2500))]); [...APS.flatMap(a => a.telas), ...CONF.modelos.map(m => m.tela), ...CONF.temas.map(m => m.tela)].forEach(separaRef); letras.then(() => { if (tarde && S.v !== 'verso' && !E.ed && !$('dlg').open) mostra(); }); mostra();
  // fotos que nenhuma tela usa mais: some só com as de mais de um dia, para não pegar algo em uso
  const usa = new Set([CONF.logo, ...APS.flatMap(a => a.telas.flatMap(idsDe)), ...CONF.modelos.flatMap(m => idsDe(m.tela)), ...CONF.fundos.map(f => f.fundo.img), ...CONF.temas.flatMap(m => idsDe(m.tela)), ...(CONF.ajuste ? idsDe(CONF.ajuste) : [])]);
  for (const k of await chaves('img')) if (!usa.has(k) && Date.now() - parseInt(k.slice(0, -5), 36) > 864e5) some('img', k);
  espia();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
}));
addEventListener('resize', () => { if (S.v === 'arte') pintaArte(); });
