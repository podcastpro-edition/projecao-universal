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
  const { t, m } = marcas(i.caixa === 'A' ? i.txt.toUpperCase() : i.txt), ls = [], cabe = i.eRef ? 1e9 : i.w; // a referência não quebra: a caixa dela é que acompanha o texto
  regua.font = letraDe(i, tam); const larg = s => largura(regua, s, espaco(i, tam));
  let ini = 0;
  for (const par of t.split('\n')) {
    let a = ini, fim = ini + par.length;
    do {
      let b = fim;
      if (larg(t.slice(a, b)) > cabe) {
        b = a; const pal = /\s+|$/g; pal.lastIndex = 0; const resto = t.slice(a, fim); let x;
        while ((x = pal.exec(resto))) { if (x.index && larg(resto.slice(0, x.index)) > cabe) break; b = a + x.index; if (x.index >= resto.length) break; if (!x[0]) pal.lastIndex++; }
        if (b === a) { b = a + 1; while (b < fim && larg(t.slice(a, b + 1)) <= cabe) b++; } // palavra maior que a caixa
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
  let tam = i.tam, ls, h; const ent = (i.linhas || 125) / 100, [cima, baixo] = FOLGA.get(i) || [0, 0];
  for (; ; tam *= .94) { ls = quebra(i, tam); h = ls.length * tam * ent + cima + baixo; if (!i.auto || h <= i.h || tam < 18) break; }
  return { x: i.x, y: i.y, w: i.w, h: i.auto ? i.h : h, tam, ls, ent, topo: (i.auto ? i.y + (i.h - h) * ({ top: 0, bottom: 1 }[i.alt] ?? .5) : i.y) + cima };
}
// ---------- referência da Bíblia: um texto à parte, colado no versículo até ele arrastar ----------
const HERDA = ['fonte', 'cor', 'ali', 'ita', 'sombra', 'dif', 'contorno'], FOLGA = new WeakMap(); // FOLGA: espaço que o versículo reserva para ela
const lado = i => i.ali === 'left' ? 0 : i.ali === 'right' ? 1 : .5;
function poeNoLugar(t) {
  const r = t.itens.find(i => i.eRef), v = t.itens.find(i => i.verso); if (v) FOLGA.delete(v); if (!r) return t;
  if (v) for (const k of HERDA) if (!(r.meu || {})[k]) r[k] = v[k];
  const s = r.txt; regua.font = letraDe(r, r.tam); const w = Math.ceil(Math.max(40, ...marcas(r.caixa === 'A' ? s.toUpperCase() : s).t.split('\n').map(x => largura(regua, x, espaco(r, r.tam))))) + 2;
  if (r.cola && v) {
    const vao = r.tam * (r.vao ?? 58) / 100, b = mede(r).h + vao; FOLGA.set(v, r.cola === 'cima' ? [b, 0] : [0, b]); const c = mede(v);
    r.w = w; r.x = v.x + (v.w - w) * lado(r); r.y = r.cola === 'cima' ? c.topo - b : c.topo + c.ls.length * c.tam * c.ent + vao;
  } else { const m = (r.x + r.w / 2) / LARG; r.x += (r.w - w) * (m < .34 ? 0 : m > .66 ? 1 : .5); r.w = w; } // solta: num canto cresce para dentro da tela
  return t;
}
// telas de antes guardavam a referência dentro do versículo
function separaRef(t) {
  let ja = t.itens.some(i => i.eRef);
  t.itens = t.itens.flatMap(i => {
    if (i.ref == null) return [i]; const { ref, corRef, ...v } = i; if (!ref.trim()) return [v];
    const tam = Math.min(44, mede(v).tam * .62), r = REF(ref, { tam }); v.verso = 1; v.de = ref;
    if (ja) { poeNoLugar({ itens: [v, r] }); v.h -= (FOLGA.get(v) || [0, 0])[1]; FOLGA.delete(v); delete v.verso; delete r.eRef; delete r.cola; } ja = true; return [v, r];
  }); return t;
}
// telas antigas não têm difusão própria: continuam iguais, com ela presa à força da sombra
const difusao = i => i.dif ?? (i.sombra || 0) * .16 / .6;
function texto(g, i, z) {
  const c = mede(i), al = lado(i); let y = c.topo; g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  const risca = (s, x, y, corT) => {
    const som = () => { g.shadowColor = `rgba(0,0,0,${Math.min(1, (i.sombra || 0) / 60)})`; g.shadowBlur = (i.sombra ? difusao(i) * .6 : 0) * z; g.shadowOffsetY = (i.sombra || 0) * .06 * z; }; som();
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
}
function cobre(g, m, W) { const z = Math.max(W / m.naturalWidth, ALTU / m.naturalHeight), w = m.naturalWidth * z, h = m.naturalHeight * z; g.drawImage(m, (W - w) / 2, (ALTU - h) / 2, w, h); }
// W maior que 1920 só estica o fundo (iPhone deitado é mais comprido que a TV)
function desenha(cv, tela, im, { px = cv.clientWidth * Math.min(3, devicePixelRatio || 1), W = LARG, semFundo, oculta } = {}) {
  poeNoLugar(tela);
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
