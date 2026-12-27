'use strict';
// Um desenho só para miniatura, edição, exibição e exportação. A tela mede sempre 1920 x 1080.
const LARG = 1920, ALTU = 1080;
const regua = document.createElement('canvas').getContext('2d');
// "Deus *amou o mundo*": o trecho entre asteriscos sai na cor de destaque
function marcas(s) { let t = '', m = [], u = 0; for (const x of s.matchAll(/\*([^*]+)\*/g)) { const a = s.slice(u, x.index); t += a + x[1]; for (let i = 0; i < a.length; i++) m.push(0); for (let i = 0; i < x[1].length; i++) m.push(1); u = x.index + x[0].length; } t += s.slice(u); while (m.length < t.length) m.push(0); return { t, m }; }
const letraDe = (i, tam) => `${i.ita ? 'italic ' : ''}${i.neg ? 700 : 400} ${tam}px "${String(i.fonte).replace(/["\\]/g, '')}", "Helvetica Neue", "Segoe UI", sans-serif`;
// espaço entre letras feito à mão: nem todo iPhone tem isso pronto no desenho
const espaco = (i, tam) => (i.letras || 0) / 100 * tam;
const largura = (g, s, e) => g.measureText(s).width + (e ? Math.max(0, Array.from(s).length - 1) * e : 0);
function quebra(i, tam) {
  const { t, m } = marcas(i.caixa === 'A' ? i.txt.toUpperCase() : i.txt), ls = []; regua.font = letraDe(i, tam); const larg = s => largura(regua, s, espaco(i, tam));
  let ini = 0;
  for (const par of t.split('\n')) {
    let a = ini, fim = ini + par.length;
    do {
      let b = fim;
      if (larg(t.slice(a, b)) > i.w) {
        b = a; const pal = /\s+|$/g; pal.lastIndex = 0; const resto = t.slice(a, fim); let x;
        while ((x = pal.exec(resto))) { if (x.index && larg(resto.slice(0, x.index)) > i.w) break; b = a + x.index; if (x.index >= resto.length) break; if (!x[0]) pal.lastIndex++; }
        if (b === a) { b = a + 1; while (b < fim && larg(t.slice(a, b + 1)) <= i.w) b++; } // palavra maior que a caixa
      }
      ls.push({ s: t.slice(a, b), m: m.slice(a, b) }); a = b; while (a < fim && t[a] === ' ') a++;
    } while (a < fim);
    ini = fim + 1;
  }
  return ls;
}
// Devolve as linhas e a caixa ocupada. Versículo (auto) diminui até caber na altura.
function mede(i) {
  if (i.t === 'img') return { x: i.x, y: i.y, w: i.w, h: i.h };
  let tam = i.tam, ls, h, r; const ent = (i.linhas || 125) / 100;
  for (; ; tam *= .94) { ls = quebra(i, tam); r = i.ref ? Math.min(44, tam * .62) : 0; h = ls.length * tam * ent + r * 1.9; if (!i.auto || h <= i.h || tam < 18) break; }
  return { x: i.x, y: i.y, w: i.w, h: i.auto ? i.h : h, tam, ls, r, ent, topo: i.auto ? i.y + (i.h - h) / 2 : i.y };
}
function texto(g, i, z) {
  const c = mede(i), al = i.ali === 'left' ? 0 : i.ali === 'right' ? 1 : .5; let y = c.topo; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const risca = (s, x, y, corT) => {
    const som = () => { g.shadowColor = `rgba(0,0,0,${Math.min(1, (i.sombra || 0) / 60)})`; g.shadowBlur = (i.sombra || 0) * .16 * z; g.shadowOffsetY = (i.sombra || 0) * .06 * z; }; som();
    if (i.contorno) { g.lineWidth = i.contorno * 2; g.strokeStyle = '#000'; g.strokeText(s, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = corT; g.fillText(s, x, y); g.shadowColor = 'transparent';
  };
  const e = espaco(i, c.tam);
  for (const l of c.ls) {
    g.font = letraDe(i, c.tam); const x0 = i.x + (i.w - largura(g, l.s, e)) * al, meio = y + c.tam * c.ent / 2;
    for (let a = 0; a < l.s.length;) { let b = a; while (b < l.s.length && l.m[b] === l.m[a]) b++; const tinta = cor(l.m[a] ? i.dest : i.cor);
      if (!e) risca(l.s.slice(a, b), x0 + g.measureText(l.s.slice(0, a)).width, meio, tinta);
      else for (let k = a; k < b;) { const ch = String.fromCodePoint(l.s.codePointAt(k)); if (ch !== ' ') risca(ch, x0 + g.measureText(l.s.slice(0, k)).width + Array.from(l.s.slice(0, k)).length * e, meio, tinta); k += ch.length; }
      a = b; }
    y += c.tam * c.ent;
  }
  if (i.ref) { g.font = letraDe({ ...i, neg: 0 }, c.r); g.globalAlpha *= .9; risca(i.ref, i.x + (i.w - g.measureText(i.ref).width) * al, y + c.r * 1.2, cor(i.cor)); }
}
function cobre(g, m, W) { const z = Math.max(W / m.naturalWidth, ALTU / m.naturalHeight), w = m.naturalWidth * z, h = m.naturalHeight * z; g.drawImage(m, (W - w) / 2, (ALTU - h) / 2, w, h); }
// W maior que 1920 só estica o fundo (iPhone deitado é mais comprido que a TV)
function desenha(cv, tela, im, { px = cv.clientWidth * Math.min(3, devicePixelRatio || 1), W = LARG, semFundo, oculta } = {}) {
  const z = Math.max(1, Math.round(px)) / W; cv.width = Math.round(W * z); cv.height = Math.round(ALTU * z); const g = cv.getContext('2d'); g.scale(z, z); g.imageSmoothingQuality = 'high';
  if (!semFundo) {
    const f = tela.fundo; g.fillStyle = cor(f.c1);
    if (f.tipo === 'grad') { const d = g.createRadialGradient(W / 2, ALTU * 1.2, 0, W / 2, ALTU * 1.2, Math.hypot(W / 2, ALTU * 1.2)); d.addColorStop(0, cor(f.c2)); d.addColorStop(.72, cor(f.c1)); g.fillStyle = d; }
    g.fillRect(0, 0, W, ALTU);
    if (f.tipo === 'img' && im.get(f.img)) cobre(g, im.get(f.img), W);
    if (f.escuro) { g.fillStyle = `rgba(0,0,0,${f.escuro / 100})`; g.fillRect(0, 0, W, ALTU); }
  }
  g.translate((W - LARG) / 2, 0);
  for (const i of tela.itens) { if (i === oculta) continue; g.save(); g.globalAlpha = (i.opa ?? 100) / 100; if (i.t === 'txt') texto(g, i, z); else if (im.get(i.img)) g.drawImage(im.get(i.img), i.x, i.y, i.w, i.h); g.restore(); }
}
