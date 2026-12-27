'use strict';
// Usado pelo painel e pelas saídas: a prévia e o telão são o mesmo desenho.
const $ = i => document.getElementById(i);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const DADOS = location.hostname === '127.0.0.1' ? '' : 'https://dados.example'; // no vMix, a imagem vem do endereço interno
const cor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffffff';

// ---------- texto com negrito, itálico e marca: lista de letras com atributos ----------
function molde(h) { const t = document.createElement('template'); t.innerHTML = h; return t.content; }
function ler(raiz) {
  const o = [];
  (function anda(n, a) {
    for (const f of n.childNodes) {
      if (f.nodeType === 3) { for (const c of f.data.replace(/\r/g, '').replace(/\u00a0/g, ' ').split('')) o.push({ c, ...a }); continue; }
      if (f.nodeType !== 1) continue;
      const t = f.nodeName;
      if (t === 'BR') { if (!f.dataset.f) o.push({ c: '\n', ...a }); continue; }
      if (t === 'SCRIPT' || t === 'STYLE') continue;
      if ((t === 'DIV' || t === 'P') && o.length && o[o.length - 1].c !== '\n') o.push({ c: '\n', ...a });
      const b = { ...a };
      if (t === 'B' || t === 'STRONG') b.b = 1;
      if (t === 'I' || t === 'EM') b.i = 1;
      if (t === 'MARK') b.m = cor(f.dataset.c);
      anda(f, b);
    }
  })(raiz, {});
  return o;
}
function paraHtml(o) {
  let h = '';
  for (let i = 0; i < o.length;) {
    let j = i, t = ''; const a = o[i];
    while (j < o.length && o[j].b === a.b && o[j].i === a.i && o[j].m === a.m) t += o[j++].c;
    t = esc(t);
    if (a.b) t = `<b>${t}</b>`;
    if (a.i) t = `<i>${t}</i>`;
    if (a.m) t = `<mark data-c="${a.m}" style="--m:${a.m}">${t}</mark>`;
    h += t; i = j;
  }
  return h;
}
const limpa = h => paraHtml(ler(molde(h || '')));
const soTexto = h => ler(molde(h || '')).map(x => x.c).join('');

// ---------- telão (altura sempre 1080; a largura segue o monitor) ----------
function palco(caixa, W) {
  let p = caixa.firstElementChild;
  if (!p || p.className !== 'palco') { caixa.replaceChildren(p = document.createElement('div')); p.className = 'palco'; }
  p.style.width = W + 'px';
  const z = Math.min(caixa.clientWidth / W, caixa.clientHeight / 1080);
  p.style.left = (caixa.clientWidth - W * z) / 2 + 'px';
  p.style.transform = `scale(${z})`;
  return p;
}
const CAIXA = { n: 'none', A: 'uppercase', a: 'lowercase' };
function pintaTelao(caixa, c, W) {
  const p = palco(caixa, W);
  p.style.background = '#000';
  if (!c || !c.t || c.preta) { p.replaceChildren(); return; }
  const t = c.t, f = t.fundo, al = { left: 'flex-start', center: 'center', right: 'flex-end' };
  const fundo = f.tipo === 'img' && /^https:\/\/dados\.example\/imagens\/[\w.]+$/.test(f.img) ? `center/${f.cabe ? 'contain' : 'cover'} no-repeat url(${f.img.replace('https://dados.example', DADOS)})` : f.tipo === 'grad' ? `radial-gradient(circle at 50% 120%,${cor(f.c2)},${cor(f.c1)} 72%)` : cor(f.c1);
  let h = `<div style="position:absolute;inset:0;background:${fundo}"></div><div style="position:absolute;inset:0;background:#000;opacity:${(+f.escuro || 0) / 100}"></div>`;
  if (!c.vazio) {
    const ref = c.ref && t.refL !== 'n' ? `<div class="ref" style="font-size:${+t.refT}px">${esc(c.ref)}</div>` : '';
    h += `<div class="area" style="inset:${+t.margem}%;justify-content:${{ top: 'flex-start', middle: 'center', bottom: 'flex-end' }[t.alt] || 'center'}"><div class="cont" style="text-align:${al[t.ali] ? t.ali : 'center'};color:${cor(t.cor)};letter-spacing:${+t.letras / 100}em;line-height:${+t.linhas / 100};text-shadow:0 ${t.sombra * .06}px ${t.sombra * .16}px rgba(0,0,0,${Math.min(1, t.sombra / 60)});-webkit-text-stroke:${+t.contorno}px #000;--d:${cor(t.destaque)}">${t.refL === 'c' ? ref : ''}<div class="txt" style="text-transform:${CAIXA[t.caixa] || 'none'};font-weight:${t.neg ? 700 : 400};font-style:${t.ita ? 'italic' : 'normal'}">${limpa(c.html)}</div>${t.refL !== 'c' ? ref : ''}</div></div>`;
  }
  p.innerHTML = h;
  if (c.vazio) return;
  const area = p.querySelector('.area'), cont = p.querySelector('.cont'), txt = p.querySelector('.txt');
  cont.style.fontFamily = `"${String(t.fonte).replace(/["\\]/g, '')}","Segoe UI",sans-serif`;
  // texto comprido diminui até caber
  for (let z = +t.tam; ; z *= .94) {
    txt.style.fontSize = z + 'px';
    if (z < 18 || (cont.offsetHeight <= area.clientHeight && txt.scrollWidth <= txt.clientWidth + 1)) break;
  }
}

// ---------- teleprompter ----------
const relogio = (d, seg) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', ...(seg ? { second: '2-digit' } : {}) });
function tempo(ms) {
  const q = Math.max(0, Math.floor(ms / 1000)), d = n => String(n).padStart(2, '0'), h = Math.floor(q / 3600);
  return (h ? h + ':' : '') + d(Math.floor(q / 60) % 60) + ':' + d(q % 60);
}
const contado = (e, agora) => e.acum + (e.ini ? agora - e.ini : 0);
const pxSeg = v => 8 + v * 3;
function linhasTele(html) {
  const ls = [[]];
  for (const x of ler(molde(html || ''))) x.c === '\n' ? ls.push([]) : ls[ls.length - 1].push(x);
  return ls.map(l => {
    const s = l.length && l[0].c === '►';
    if (s) { l = l.slice(1); while (l.length && l[0].c === ' ') l.shift(); }
    return `<div class="ln">${s ? '<span class="seta">►</span>' : ''}${paraHtml(l) || '&nbsp;'}</div>`;
  }).join('');
}
function estiloTele(el, d) {
  el.style.cssText = `font-family:"${String(d.fonte).replace(/["\\]/g, '')}","Segoe UI",sans-serif;font-size:${+d.tam}px;letter-spacing:${+d.letras / 100}em;line-height:${+d.linhas / 100};text-align:${['left', 'center', 'right'].includes(d.ali) ? d.ali : 'left'};text-transform:${CAIXA[d.caixa] || 'none'};padding:40px ${d.ali === 'center' ? 1.4 : .6}em 0 1.4em`;
}
const claro = c => { const n = parseInt(cor(c).slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 140; };
function pintaTele(caixa, e, W, espelho) {
  const velho = caixa.querySelector('.rolo'); if (velho) velho.getAnimations().forEach(x => x.cancel());
  const p = palco(caixa, W);
  p.style.background = '#000';
  if (!e || !e.d) { p.replaceChildren(); return 0; }
  const d = e.d;
  if (espelho && d.espelho) p.style.transform += ` translateX(${W}px) scaleX(-1)`;
  p.innerHTML = `<div class="rolo">${linhasTele(e.html)}</div>${d.rel || d.cro ? `<div class="faixa"><div class="cxt" style="background:${cor(d.cor)};color:${claro(d.cor) ? '#111' : '#fff'}">${d.rel ? '<span class="rel"></span>' : ''}${d.cro ? '<span class="cro"></span>' : ''}</div></div>` : ''}`;
  const r = p.querySelector('.rolo');
  estiloTele(r, d);
  return Math.max(0, r.offsetHeight - 40 - d.tam * d.linhas / 100);
}
function posTele(e, max, agora) { return Math.max(0, Math.min(max, e.y0 + (e.rola ? pxSeg(e.d.vel) * (agora - e.t0) / 1000 : 0))); }
// a placa de vídeo faz a rolagem sozinha; o processador só trabalha quando algo muda
function rodaTele(caixa, e, max) {
  const r = caixa.querySelector('.rolo'); if (!r) return;
  r.getAnimations().forEach(a => a.cancel());
  const y = posTele(e, max, Date.now()), v = pxSeg(e.d.vel);
  r.style.transform = `translateY(${-(e.rola ? max : y)}px)`;
  if (e.rola && y < max) r.animate([{ transform: `translateY(${-y}px)` }, { transform: `translateY(${-max}px)` }], { duration: (max - y) / v * 1000 });
}
function horaTele(caixa, e) {
  const n = Date.now(), poe = (q, t) => { const x = caixa.querySelector(q); if (x && x.textContent !== t) x.textContent = t; };
  poe('.rel', relogio(new Date(n), e.d.seg)); poe('.cro', tempo(contado(e, n)));
}

// ---------- Bíblia ----------
const LIVROS = [];
[['#74502f', 'Gn Gênesis 50|Ex Êxodo 40|Lv Levítico 27|Nm Números 36|Dt Deuteronômio 34'],
['#a8640f', 'Js Josué 24|Jz Juízes 21|Rt Rute 4|1Sm 1 Samuel 31|2Sm 2 Samuel 24|1Rs 1 Reis 22|2Rs 2 Reis 25|1Cr 1 Crônicas 29|2Cr 2 Crônicas 36|Ed Esdras 10|Ne Neemias 13|Et Ester 10'],
['#b3302c', 'Jó Jó 42|Sl Salmos 150|Pv Provérbios 31|Ec Eclesiastes 12|Ct Cantares 8'],
['#7d3a86', 'Is Isaías 66|Jr Jeremias 52|Lm Lamentações 5|Ez Ezequiel 48|Dn Daniel 12|Os Oseias 14|Jl Joel 3|Am Amós 9|Ob Obadias 1|Jn Jonas 4|Mq Miqueias 7|Na Naum 3|Hc Habacuque 3|Sf Sofonias 3|Ag Ageu 2|Zc Zacarias 14|Ml Malaquias 4'],
['#3f55a8', 'Mt Mateus 28|Mc Marcos 16|Lc Lucas 24|Jo João 21'], ['#0b7a94', 'At Atos 28'],
['#1c7a50', 'Rm Romanos 16|1Co 1 Coríntios 16|2Co 2 Coríntios 13|Gl Gálatas 6|Ef Efésios 6|Fp Filipenses 4|Cl Colossenses 4|1Ts 1 Tessalonicenses 5|2Ts 2 Tessalonicenses 3|1Tm 1 Timóteo 6|2Tm 2 Timóteo 4|Tt Tito 3|Fm Filemom 1|Hb Hebreus 13|Tg Tiago 5|1Pe 1 Pedro 5|2Pe 2 Pedro 3|1Jo 1 João 5|2Jo 2 João 1|3Jo 3 João 1|Jd Judas 1'],
['#5f7d16', 'Ap Apocalipse 22']].forEach(([c, l]) => l.split('|').forEach(x => { const m = x.match(/^(\S+) (.+) (\d+)$/); LIVROS.push({ ab: m[1], nome: m[2], caps: +m[3], cor: c }); }));
const norma = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const junta = s => norma(s).replace(/[^a-z0-9]/g, '');
const APELIDOS = { canticos: 21, canticodoscanticos: 21, atosdosapostolos: 43, salmo: 18, filemon: 56 };
// busca pelo que o versículo diz: aceita palavras trocadas ou faltando, porque quase sempre é citado de memória
const COMUNS = new Set('a o e as os um uma de do da dos das em no na nos nas ao aos que se com por para pelo pela mas ou nao eu ele ela eles elas seu sua seus suas meu minha teu tua lhe me te como foi sao ser esta este isto isso aquele aquela todo toda todos porque pois quando'.split(' '));
const raizP = p => p.length > 6 ? p.slice(0, 5) : p.length > 4 ? p.slice(0, 4) : p;
const palavras = s => norma(s).split(/[^a-z0-9]+/).filter(Boolean);
let indice = null; // { de: a Bíblia, v: [[livro, cap, vers, ' raizes ']] }
function buscaTexto(biblia, q, max = 8) {
  const ps = palavras(q), u = [...new Set(ps.filter(p => p.length > 1 && !COMUNS.has(p)).map(raizP))]; if (!biblia || !u.length || u.join('').length < 4) return [];
  if (!indice || indice.de !== biblia) { indice = { de: biblia, v: [] }; biblia.livros.forEach((b, l) => b.forEach((c, i) => c.forEach((t, j) => { if (t) indice.v.push([l, i + 1, j + 1, ' ' + palavras(t).map(raizP).join(' ') + ' ']); }))); }
  const N = indice.v.length, nota = new Float32Array(N), tem = new Uint8Array(N); let total = 0;
  for (const p of u) { const a = [], alvo = p === raizP(ps[ps.length - 1]) ? ' ' + p : ' ' + p + ' '; for (let i = 0; i < N; i++) if (indice.v[i][3].includes(alvo)) a.push(i); if (!a.length) continue; const w = Math.log(1 + N / a.length); total += w; for (const i of a) { nota[i] += w; tem[i]++; } }
  // palavras vizinhas na mesma ordem valem mais; versículo curto desempata
  const rs = ps.map(raizP), pares = rs.slice(1).map((p, i) => ' ' + rs[i] + ' ' + p + ' '), minimo = u.length > 2 ? 2 : u.length, o = [];
  for (let i = 0; i < N; i++) if (tem[i] >= minimo && nota[i] >= total * .4) o.push([nota[i] / total + (pares.length ? pares.filter(p => indice.v[i][3].includes(p)).length / pares.length : 0) - indice.v[i][3].length / 9000, i]);
  return o.sort((a, b) => b[0] - a[0]).slice(0, max).map(([, i]) => { const [l, c, v] = indice.v[i]; return { l, c, vs: [v] }; });
}
function achaLivro(s, exato) {
  if (s.trim().toLowerCase().replace('.', '') === 'jó') return 17;
  const n = junta(s).replace(/^iii(?=[a-z])/, '3').replace(/^ii(?=[a-z])/, '2'); if (!n) return -1;
  if (n === 'jo') return 42;
  if (n in APELIDOS) return APELIDOS[n];
  let i = LIVROS.findIndex(l => junta(l.ab) === n || junta(l.nome) === n);
  if (i < 0 && !exato && n.replace(/^\d/, '').length > 1) i = LIVROS.findIndex(l => junta(l.nome).startsWith(n));
  return i;
}
// "joao 3 16", "1co 13:4-7", "sl 23" -> { l, c, vs } ou null
function lerRef(s) {
  const m = String(s).trim().match(/^([1-3]?\s*[^\d:.,-]+?)[.\s]*(\d+)(?:\s*[:.,\s]\s*(\d+)(?:\s*[-a]\s*(\d+))?)?$/);
  if (!m) return null;
  const l = achaLivro(m[1]); if (l < 0) return null;
  const c = +m[2]; if (c < 1 || c > LIVROS[l].caps) return null;
  const a = m[3] ? +m[3] : 1, b = m[4] ? +m[4] : a, vs = [];
  if (a < 1) return null;
  for (let v = a; v <= Math.min(Math.max(a, b), a + 19); v++) vs.push(v);
  return { l, c, vs };
}
function nomeRef(r) {
  const g = [];
  for (const v of [...r.vs].sort((a, b) => a - b)) { const u = g[g.length - 1]; if (u && u[1] === v - 1) u[1] = v; else g.push([v, v]); }
  const p = g.map(x => x[0] === x[1] ? x[0] : x[0] + '-' + x[1]), fim = p.pop(); // 1-3 | 1 e 5 | 1,5 e 7
  return `${LIVROS[r.l].nome} ${r.c}:${p.length ? p.join(',') + ' e ' : ''}${fim}`;
}
// Aceita JSON (lista de livros), XML (Zefania, OpenSong, Beblia) e TXT ("João 3:16 texto"). Devolve livros[66][cap][vers]
function lerBiblia(texto) {
  const L = LIVROS.map(() => []), poe = (l, c, v, t) => { t = String(t == null ? '' : t).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); if (l >= 0 && l < 66 && c > 0 && v > 0 && t) { (L[l][c - 1] = L[l][c - 1] || [])[v - 1] = t; } };
  texto = texto.trim();
  if (/^[[{]/.test(texto)) {
    let x = JSON.parse(texto); if (!Array.isArray(x)) x = x.livros || x.books || Object.values(x).find(Array.isArray);
    if (!x || x.length !== 66) throw Error('O arquivo não tem os 66 livros');
    x.forEach((b, l) => (Array.isArray(b) ? b : b.chapters || b.capitulos || []).forEach((c, i) => (Array.isArray(c) ? c : c.verses || c.versiculos || []).forEach((v, j) => typeof v === 'object' && v ? poe(l, i + 1, +(v.verse || v.number || v.numero || j + 1), v.text || v.texto) : poe(l, i + 1, j + 1, v))));
  } else if (/^</.test(texto)) {
    const d = new DOMParser().parseFromString(texto, 'text/xml'); if (d.querySelector('parsererror')) throw Error('O XML está com erro');
    const busca = (n, s) => { for (const q of s) { const r = [...n.getElementsByTagName(q)]; if (r.length) return r; } return []; };
    const num = (n, i) => { for (const a of ['bnumber', 'cnumber', 'vnumber', 'number', 'n']) { const v = parseInt(n.getAttribute(a)); if (v) return v; } return i + 1; };
    const bs = busca(d, ['BIBLEBOOK', 'book', 'b']); if (bs.length !== 66) throw Error('O arquivo não tem os 66 livros');
    bs.forEach((b, l) => busca(b, ['CHAPTER', 'chapter', 'c']).forEach((c, i) => busca(c, ['VERS', 'verse', 'v']).forEach((v, j) => poe(l, num(c, i), num(v, j), v.textContent))));
  } else for (const li of texto.split(/\r?\n/)) { const m = li.match(/^\s*(.+?)\s+(\d+)\s*[:.]\s*(\d+)\s*[-–]?\s+(.+)$/); if (m) poe(achaLivro(m[1], true), +m[2], +m[3], m[4]); }
  let n = 0; for (const b of L) for (let c = 0; c < b.length; c++) { b[c] = b[c] || []; for (let v = 0; v < b[c].length; v++) b[c][v] ? n++ : b[c][v] = ''; }
  if (!n) throw Error('Não achei versículos neste arquivo');
  return { livros: L, versiculos: n };
}
