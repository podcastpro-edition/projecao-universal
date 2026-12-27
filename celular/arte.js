'use strict';
// Editor de uma tela: arrastar com um dedo, aumentar com dois.
const E = { sel: -1, aba: 'texto', volta: [], im: new Map() };
const FONTES = ['Helvetica Neue', 'Avenir Next', 'Arial', 'Verdana', 'Futura', 'Gill Sans', 'Trebuchet MS', 'Arial Rounded MT Bold', 'Georgia', 'Baskerville', 'Didot', 'Bodoni 72', 'Palatino', 'Times New Roman', 'Copperplate', 'American Typewriter', 'Rockwell', 'Marker Felt', 'Snell Roundhand', 'Courier New'];
const CORES = ['#ffffff', '#ffd27a', '#ff7a59', '#7fd8ff', '#12141b'];
const item = () => tela().itens[E.sel], prende = (v, a, b) => Math.max(a, Math.min(b, v));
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
  E.volta = []; E.sel = tela().itens.findIndex(i => i.t === 'txt'); E.aba = E.sel < 0 && !tela().itens.length ? 'fundo' : 'texto';
  poe(`<div class="cab"><button class="volta" aria-label="Voltar" onclick="saiArte()">‹</button><h1 class="meio">Tela ${S.i + 1}</h1><button id="vt" disabled aria-label="Desfazer" style="font-size:22px" onclick="desfaz()">↶</button></div>
  <div class="palco1" id="st"><canvas class="tl" id="ca" style="border-radius:0"></canvas><div class="sel" id="sl" hidden><i class="d" data-a="d"></i><i class="q" data-a="q"></i></div></div>
  <div class="fer">${[['texto', 'T', 'Texto'], ['foto', '▣', 'Foto'], ['fundo', '◐', 'Fundo'], ['logo', '★', 'Logo'], ['camadas', '☰', 'Camadas']].map(([k, s, n]) => `<button data-k="${k}" onclick="ferr('${k}')"><span><b>${s}</b>${n}</span></button>`).join('')}</div>
  <div class="corpo" id="pn"></div><div class="pe"><button onclick="viraModelo()">Guardar modelo</button><button class="pro" onclick="saiArte()">Pronto</button></div>`);
  gestos($('st')); painel(); pintaArte();
}
const saiArte = () => { descarrega(); vai('seq'); };
async function viraModelo() { const n = await pede('Nome do modelo', ''); if (!n) return; CONF.modelos.push({ id: novoId(), nome: n, tela: copia(tela()) }); salvaConf(); avisa('Modelo guardado: aparece em + Arte e nos temas da Bíblia'); }
let pedeQ = 0;
async function pintaArte(guias) { const t = tela(), cv = $('ca'); if (!t || !cv) return; if (idsDe(t).some(i => !E.im.has(i))) { const im = await pega(t); if (cv !== $('ca') || t !== tela()) return; E.im = im; } cancelAnimationFrame(pedeQ); pedeQ = requestAnimationFrame(() => { if (cv.isConnected) { desenha(cv, tela(), E.im); contorno(guias); } }); }
function contorno(guias) {
  const s = $('sl'), i = item(), z = $('ca').clientWidth / LARG; document.querySelectorAll('.guia').forEach(g => g.remove());
  s.hidden = !i; if (!i) return; const c = mede(i); s.style.cssText = `left:${c.x * z}px;top:${c.y * z}px;width:${c.w * z}px;height:${c.h * z}px`; s.classList.toggle('baixa', c.h * z < 70); s.querySelector('.d').hidden = i.t !== 'txt';
  if (guias) for (const g of guias) { const d = document.createElement('div'); d.className = 'guia ' + g; $('st').append(d); }
}
function aumenta(i, o, k) { // o = como estava no começo do gesto
  if (i.t === 'txt') { k = prende(k, 24 / o.tam, 700 / o.tam); i.tam = o.tam * k; if (o.auto) i.h = prende(o.h * k, 100, 1400); } else k = prende(k, 40 / o.w, 6000 / o.w);
  i.w = o.w * k; if (i.t === 'img') i.h = o.h * k;
}
function gestos(st) {
  const ps = new Map(); let o, ini, ac, mexeu, toque;
  const pt = e => { const r = $('ca').getBoundingClientRect(), z = LARG / r.width; return { x: (e.clientX - r.left) * z, y: (e.clientY - r.top) * z }; };
  const comeca = () => { o = item() && copia(item()); const [a, b] = [...ps.values()]; ini = { a: { ...a }, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, m: b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null }; };
  st.onpointerdown = e => {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (ps.size > 1) return; const p = pt(e); ps.set(e.pointerId, p); try { st.setPointerCapture(e.pointerId); } catch (x) { }
    if (ps.size === 1) {
      ac = e.target.dataset.a || 'm'; mexeu = false;
      if (ac === 'm') { const it = tela().itens, dentro = i => { const c = mede(i), f = 30; return p.x > c.x - f && p.x < c.x + c.w + f && p.y > c.y - f && p.y < c.y + c.h + f; }; let n = -1; for (let i = it.length - 1; i >= 0 && n < 0; i--) if (dentro(it[i])) n = i; if (E.sel >= 0 && item() && dentro(item()) && n !== E.sel && !(Date.now() - toque < 350)) n = E.sel; const mudou = n !== E.sel; E.sel = n; if (mudou) { if (n >= 0 && E.aba !== 'camadas') E.aba = it[n].t === 'txt' ? 'texto' : 'foto'; painel(); pintaArte(); } }
      marcaVolta();
    }
    comeca();
  };
  st.onpointermove = e => {
    if (!ps.has(e.pointerId) || !o || !item()) return; ps.set(e.pointerId, pt(e)); const i = item(), [a, b] = [...ps.values()]; let guias = [];
    if (b) { const k = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, ini.d), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; aumenta(i, o, k); const f = i.w / o.w; i.x = m.x - (ini.m.x - o.x) * f; i.y = m.y - (ini.m.y - o.y) * f; }
    else {
      const dx = a.x - ini.a.x, dy = a.y - ini.a.y; if (!mexeu && Math.hypot(dx, dy) < 14) return;
      if (ac === 'q') aumenta(i, o, (o.w + dx) / o.w); else if (ac === 'd') i.w = prende(o.w + dx, 120, 3000);
      else { i.x = o.x + dx; i.y = o.y + dy; const c = mede(i); if (Math.abs(c.x + c.w / 2 - LARG / 2) < 16) { i.x = LARG / 2 - c.w / 2; guias.push('v'); } if (Math.abs(c.y + c.h / 2 - ALTU / 2) < 16) { i.y = ALTU / 2 - c.h / 2; guias.push('h'); } const c2 = mede(i); i.x = prende(i.x, 60 - c2.w, LARG - 60); i.y = prende(i.y, 60 - c2.h, ALTU - 60); }
    }
    mexeu = true; pintaArte(guias);
  };
  st.onpointerup = st.onpointercancel = e => { if (!ps.delete(e.pointerId)) return; if (ps.size) return comeca(); if (mexeu) { salva(); painel(); } else toque = Date.now(); pintaArte(); };
}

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
const fotoFundo = tenta(async () => { const t = tela(), f = await escolheArq('image/*'); if (!f) return; const r = await guardaImg(f); if (tela() !== t || S.v !== 'arte') return; marcaVolta(); Object.assign(t.fundo, { tipo: 'img', img: r.id, escuro: t.fundo.escuro || 35 }); salva(); painel(); pintaArte(); });
const regua1 = (n, id, v, a, b) => `<div class="reg"><label for="${id}">${n}</label><input type="range" id="${id}" min="${a}" max="${b}" value="${Math.round(v)}"></div>`;
const paleta = (c, chave, nome) => `<div class="cores" role="group" aria-label="${nome}">${CORES.map(x => `<button aria-label="${nome} ${x}" class="${x === c ? 'on' : ''}" style="background:${x}" onclick="muda('${chave}','${x}',1)"></button>`).join('')}<label class="${CORES.includes(c) ? '' : 'on'}" style="background:${CORES.includes(c) ? '#262a37' : cor(c)}">+<input type="color" aria-label="${nome}, outra cor" data-k="${chave}" value="${cor(c)}"></label></div>`;
function muda(k, v, redesenha) { const alvo = k.startsWith('f.') ? tela().fundo : item(); if (!alvo) return; marcaVolta(); alvo[k.replace('f.', '')] = v; salva(); if (redesenha) painel(); pintaArte(); }
function painel() {
  const p = $('pn'); if (!p) return; const i = item(), f = tela().fundo, y = p.scrollTop; document.querySelectorAll('.fer button').forEach(b => b.classList.toggle('on', b.dataset.k === E.aba)); let h = '';
  if (E.aba === 'texto') h = i && i.t === 'txt' ? `<div style="margin-top:12px">${campoTexto(i.txt, 3)}</div><div class="lin"><select id="ft" aria-label="Fonte" style="flex:2;min-width:0">${[...new Set([i.fonte, ...FONTES])].map(x => `<option ${x === i.fonte ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="liga ${i.neg ? 'on' : ''}" aria-label="Negrito" onclick="muda('neg',${i.neg ? 0 : 1},1)">N</button><button class="liga ${i.ita ? 'on' : ''}" aria-label="Itálico" onclick="muda('ita',${i.ita ? 0 : 1},1)"><i>I</i></button><button class="liga ${i.caixa === 'A' ? 'on' : ''}" aria-label="Maiúsculas" onclick="muda('caixa','${i.caixa === 'A' ? 'n' : 'A'}',1)">AA</button></div>
    <div class="lin seg" style="margin-bottom:0">${[['left', 'Esquerda'], ['center', 'Centro'], ['right', 'Direita']].map(([v, n]) => `<button class="${i.ali === v ? 'on' : ''}" onclick="muda('ali','${v}',1)">${n}</button>`).join('')}</div>${regua1('Tamanho', 'r_tam', i.tam, 24, 400)}${paleta(i.cor, 'cor', 'Cor do texto')}<div class="rot"><span>Cor do destaque</span></div>${paleta(i.dest, 'dest', 'Cor do destaque')}${regua1('Linhas', 'r_linhas', i.linhas, 80, 200)}${regua1('Sombra', 'r_sombra', i.sombra, 0, 100)}${regua1('Contorno', 'r_contorno', i.contorno, 0, 12)}${i.ref ? `<div class="rot"><span>Referência</span></div><input type="text" id="rf" maxlength="80" aria-label="Referência" value="${esc(i.ref)}">` : ''}<div class="lin"><button onclick="poeItem(T('Novo texto',260,700,1400,100,{ali:'center'}))">+ Outro texto</button><button class="mal" onclick="tiraItem()">Apagar este</button></div>` : '<div class="vazio">Toque em um texto da tela ou em <b>Texto</b>.</div>';
  if (E.aba === 'foto') h = (i && i.t === 'img' ? regua1('Tamanho', 'r_w', i.w, 60, 2600) + regua1('Força', 'r_opa', i.opa ?? 100, 5, 100) + '<div class="lin"><button onclick="encheTela()">Encher a tela</button><button class="mal" onclick="tiraItem()">Apagar esta</button></div>' : '') + '<div class="lin"><button onclick="poeFoto()">+ Colocar uma foto</button></div>';
  if (E.aba === 'fundo') h = `<div class="lin seg" style="margin-bottom:4px">${[['cor', 'Uma cor'], ['grad', 'Duas cores'], ['img', 'Foto']].map(([v, n]) => `<button class="${f.tipo === v ? 'on' : ''}" onclick="${v === 'img' ? 'fotoFundo()' : `muda('f.tipo','${v}',1)`}">${n}</button>`).join('')}</div>${f.tipo === 'img' ? '<div class="lin"><button onclick="fotoFundo()">Trocar a foto</button></div>' : `${paleta(f.c1, 'f.c1', 'Cor do fundo')}${f.tipo === 'grad' ? `<div class="rot"><span>Segunda cor</span></div>${paleta(f.c2, 'f.c2', 'Segunda cor')}` : ''}`}${regua1('Escurecer', 'r_escuro', f.escuro, 0, 90)}<div class="rot"><span>Prontos</span></div><div class="tres">${TEMAS.map((t, n) => `<button class="cel" aria-label="Fundo ${t.id}" onclick="fundoPronto(${n})"><canvas class="tl" data-f="${n}"></canvas></button>`).join('')}</div>`;
  if (E.aba === 'camadas') h = `<div class="rot"><span>O de cima fica na frente</span></div>${tela().itens.map((x, n) => `<div class="cam"><button class="n ${n === E.sel ? 'on' : ''}" onclick="E.sel=${n};painel();pintaArte()">${x.t === 'txt' ? 'T&nbsp; ' + esc(x.txt.replace(/\*/g, '').slice(0, 40)) : '▣&nbsp; Imagem'}</button><button aria-label="Para frente" ${n === tela().itens.length - 1 ? 'disabled' : ''} onclick="ordemItem(${n},1)">↑</button><button aria-label="Para trás" ${n ? '' : 'disabled'} onclick="ordemItem(${n},-1)">↓</button><button aria-label="Duplicar" onclick="dupItem(${n})">＋</button><button class="mal" aria-label="Apagar" onclick="tiraItem(${n})">✕</button></div>`).reverse().join('') || '<div class="vazio">Só o fundo, por enquanto.</div>'}`;
  p.innerHTML = h; p.scrollTop = y;
  p.querySelectorAll('canvas[data-f]').forEach(c => pinta(c, { fundo: TEMAS[c.dataset.f].fundo, itens: [] }));
  if ($('ct')) $('ct').oninput = e => muda('txt', e.target.value); if ($('rf')) $('rf').oninput = e => muda('ref', e.target.value || ' '); if ($('ft')) $('ft').onchange = e => muda('fonte', e.target.value);
  p.querySelectorAll('input[type=color]').forEach(c => { c.oninput = () => muda(c.dataset.k, c.value); c.onchange = () => muda(c.dataset.k, c.value, 1); });
  p.querySelectorAll('input[type=range]').forEach(r => r.oninput = () => { const k = r.id.slice(2), v = +r.value; if (k === 'escuro') return muda('f.escuro', v); if (k !== 'w') return muda(k, v); const x = item(), z = v / x.w, cx = x.x + x.w / 2, cy = x.y + x.h / 2; marcaVolta(); x.w = v; x.h *= z; x.x = cx - x.w / 2; x.y = cy - x.h / 2; salva(); pintaArte(); });
}
function fundoPronto(n) { marcaVolta(); tela().fundo = copia(TEMAS[n].fundo); salva(); painel(); pintaArte(); }
function tiraItem(n = E.sel) { marcaVolta(); tela().itens.splice(n, 1); E.sel = -1; salva(); painel(); pintaArte(); }
function dupItem(n) { const i = copia(tela().itens[n]); i.x += 60; i.y += 60; marcaVolta(); tela().itens.splice(n + 1, 0, i); E.sel = n + 1; salva(); painel(); pintaArte(); }
function ordemItem(n, d) { const l = tela().itens; marcaVolta(); [l[n], l[n + d]] = [l[n + d], l[n]]; E.sel = n + d; salva(); painel(); pintaArte(); }
function encheTela() { const i = item(), z = Math.max(LARG / i.w, ALTU / i.h); marcaVolta(); i.w *= z; i.h *= z; i.x = (LARG - i.w) / 2; i.y = (ALTU - i.h) / 2; salva(); painel(); pintaArte(); }
