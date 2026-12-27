'use strict';
// ---------- Exibir: tela cheia para espelhar na Apple TV ----------
const X = { i: 0, preto: false, luz: null };
async function acorda() { try { if (navigator.wakeLock && !X.luz) { X.luz = await navigator.wakeLock.request('screen'); X.luz.onrelease = () => X.luz = null; if ($('exibe').hidden && X.luz) X.luz.release(); } } catch (e) { } }
function exibe() {
  X.i = S.i; X.preto = false; const e = $('exibe'); e.hidden = false; $('app').inert = true;
  e.innerHTML = `<div id="pl"><div class="preto"></div></div><div class="ctl"><p><b>Deite o iPhone</b> para encher a tela.<br>Toque: próxima. Deslize: vai e volta. Dois dedos: tela preta.</p><p style="font-size:14px;color:#9aa1b5">Não girou? Desligue a trava de rotação na Central de Controle.</p><div class="lin"><button onclick="passa(-1)">‹ Anterior</button><span id="qe" style="min-width:64px;text-align:center"></span><button onclick="passa(1)">Próxima ›</button></div><div class="lin"><button id="bp" aria-pressed="false" onclick="preta()">Tela preta</button><button class="pro" onclick="saiExibe()">Sair</button></div></div>`;
  const pl = $('pl'), ps = new Set(); let x, y, dois;
  pl.onpointerdown = v => { ps.add(v.pointerId); if (ps.size === 1) { x = v.clientX; y = v.clientY; dois = false; } else if (!dois) { dois = true; preta(); } };
  pl.onpointerup = v => { if (!ps.delete(v.pointerId) || dois) return; const dx = v.clientX - x, dy = v.clientY - y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) passa(dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 14) passa(1); };
  pl.onpointercancel = v => ps.delete(v.pointerId); pl.oncontextmenu = v => v.preventDefault(); acorda(); mostraX();
}
function saiExibe() { const e = $('exibe'); e.hidden = true; e.innerHTML = ''; $('app').inert = false; if (X.luz) X.luz.release(); S.i = X.i; if (S.v === 'seq') pgSeq(); }
function preta() { X.preto = !X.preto; $('pl').querySelector('.preto').classList.toggle('on', X.preto); const b = $('bp'); b.className = X.preto ? 'preta' : ''; b.setAttribute('aria-pressed', X.preto); b.textContent = X.preto ? 'Tela preta ligada' : 'Tela preta'; }
function passa(d) { if (X.preto) return preta(); const n = X.i + d; if (n < 0 || n >= S.ap.telas.length) return; X.i = n; mostraX(1); }
let vezX = 0;
async function mostraX(suave) {
  const e = $('exibe'), pl = $('pl'); if (e.hidden) return; const vez = ++vezX, dei = innerWidth > innerHeight, r = innerWidth / innerHeight, t = S.ap.telas[X.i];
  e.classList.toggle('deitado', dei); const w = dei && r < 16 / 9 ? innerWidth : dei ? innerWidth : Math.min(innerWidth, 560), h = dei && r > 16 / 9 ? innerHeight : w * 9 / 16;
  pl.style.cssText = `width:${w}px;height:${h}px;margin:0 auto;flex:none`; $('qe').textContent = `${X.i + 1} de ${S.ap.telas.length}`;
  const im = await pega(t); if (vez !== vezX || e.hidden) return; const c = document.createElement('canvas'); desenha(c, t, im, { px: w * Math.min(3, devicePixelRatio || 1), W: Math.max(LARG, ALTU * w / h) });
  const velhos = [...pl.querySelectorAll('canvas')], limpa = () => velhos.forEach(v => { v.width = 0; v.remove(); }); pl.insertBefore(c, pl.querySelector('.preto'));
  if (suave && c.animate) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }).onfinish = limpa; else limpa();
  const px = S.ap.telas[X.i + 1]; if (px) pega(px); // a próxima já fica carregada
}
addEventListener('resize', () => { if (!$('exibe').hidden) mostraX(); }); addEventListener('visibilitychange', () => { if (!document.hidden && !$('exibe').hidden) acorda(); });
addEventListener('keydown', e => { if ($('exibe').hidden) return; if (e.key === 'Escape') return saiExibe(); if (e.target.closest && e.target.closest('button') && /^( |Enter)$/.test(e.key)) return; if (/^(ArrowRight|PageDown| )$/.test(e.key)) passa(1); else if (/^(ArrowLeft|PageUp)$/.test(e.key)) passa(-1); else if (/^b$/i.test(e.key)) preta(); });

// ---------- Exportar em JPG ou PNG, no próprio aparelho ----------
const O = { quais: 'todas', tipo: 'jpg', z: 1, sem: false, marc: new Set(), vez: 0, arqs: null };
const nomeArq = s => s.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Projeção';
function exporta() { Object.assign(O, { quais: 'todas', marc: new Set([S.i]) }); pgExporta(); }
function pgExporta() {
  O.vez++; O.arqs = null; const ts = S.ap.telas, seg = (k, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button class="${O[k] === v ? 'on' : ''}" onclick='O.${k}=${JSON.stringify(v)};pgExporta()'>${n}</button>`).join('')}</div>`, y = $('dlg').scrollTop;
  const d = janela(`<h2>Exportar</h2>${seg('quais', [['esta', 'Tela ' + (S.i + 1)], ['marcadas', 'Escolher'], ['todas', ts.length > 1 ? `Todas (${ts.length})` : 'Todas']])}${O.quais === 'marcadas' ? `<div class="tres" style="margin-bottom:14px">${ts.map((_, i) => `<button class="cel ${O.marc.has(i) ? 'on' : ''}" aria-pressed="${O.marc.has(i)}" onclick="O.marc.has(${i})?O.marc.delete(${i}):O.marc.add(${i});pgExporta()"><canvas class="tl" data-e="${i}"></canvas><span>${i + 1}</span></button>`).join('')}</div>` : ''}${seg('tipo', [['jpg', 'JPG'], ['png', 'PNG']])}${seg('z', [[1, '1920 x 1080'], [2, '4K']])}${O.tipo === 'png' ? `<label class="marcar"><input type="checkbox" id="sf" ${O.sem ? 'checked' : ''}> Fundo transparente</label>` : '<p>JPG é mais leve, bom para WhatsApp.</p>'}<div class="lin"><button onclick="fecha()">Cancelar</button><button class="pro" id="ge" onclick="geraImgs()" ${O.quais === 'marcadas' && !O.marc.size ? 'disabled' : ''}>Criar imagens</button></div>`);
  d.scrollTop = y; d.onclose = () => { O.vez++; O.arqs = null; }; if ($('sf')) $('sf').onchange = e => { O.sem = e.target.checked; O.vez++; O.arqs = null; const b = $('ge'); b.disabled = false; b.textContent = 'Criar imagens'; b.onclick = geraImgs; }; d.querySelectorAll('canvas').forEach(c => pinta(c, ts[c.dataset.e]));
}
// uma de cada vez, para não faltar memória; o menu do iPhone só abre com um toque depois de pronto
async function geraImgs() {
  const vez = ++O.vez, ts = S.ap.telas, l = O.quais === 'todas' ? ts.map((_, i) => i) : O.quais === 'esta' ? [S.i] : [...O.marc].sort((a, b) => a - b), b = $('ge'), arqs = [], nome = nomeArq(S.ap.nome), { tipo, z } = O, sem = tipo === 'png' && O.sem; b.disabled = true;
  try {
    for (const i of l) {
      b.textContent = `Criando ${arqs.length + 1} de ${l.length}`; const c = document.createElement('canvas'), im = await pega(ts[i]); desenha(c, ts[i], im, { px: LARG * z, semFundo: sem });
      const bl = await paraBlob(c, tipo === 'png' ? 'image/png' : 'image/jpeg', .93); c.width = 0; if (vez !== O.vez) return; arqs.push(new File([bl], `${nome} ${String(i + 1).padStart(2, '0')}.${tipo}`, { type: bl.type }));
    }
    O.arqs = arqs; b.disabled = false; b.textContent = arqs.length > 1 ? `Salvar ${arqs.length} imagens` : 'Salvar imagem'; b.onclick = () => entrega(arqs);
  } catch (e) { if (vez !== O.vez) return; b.disabled = false; b.textContent = 'Tentar de novo'; avisa(e.message, 1); }
}
async function entrega(arqs) {
  if (navigator.canShare && navigator.canShare({ files: arqs })) { try { await navigator.share({ files: arqs }); fecha(); } catch (e) { if (e.name !== 'AbortError') avisa('O menu de compartilhar não abriu. Toque de novo.', 1); } return; }
  for (const f of arqs) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); await new Promise(r => setTimeout(r, 250)); } fecha();
}

// ---------- cópia de segurança ----------
const emTexto = b => new Promise((r, x) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => x(f.error); f.readAsDataURL(b); });
const fazCopia = tenta(async () => {
  await descarrega(); if (!APS.length && !CONF.modelos.length && !CONF.fundos.length && !CONF.temas.length) return avisa('Ainda não há nada para guardar'); avisa('Juntando tudo…'); const ids = new Set([CONF.logo, ...APS.flatMap(a => a.telas.flatMap(idsDe)), ...CONF.modelos.flatMap(m => idsDe(m.tela)), ...CONF.fundos.map(f => f.fundo.img), ...CONF.temas.flatMap(m => idsDe(m.tela))].filter(Boolean)), ps = [`{"projecao":1,"aps":${JSON.stringify(APS)},"modelos":${JSON.stringify(CONF.modelos)},"fundos":${JSON.stringify(CONF.fundos)},"temas":${JSON.stringify(CONF.temas)},"logo":${JSON.stringify(CONF.logo)},"imgs":{`]; let n = 0;
  for (const id of ids) { const b = await le('img', id); if (b) ps.push(`${n++ ? ',' : ''}${JSON.stringify(id)}:${JSON.stringify(await emTexto(b))}`); } ps.push('}}');
  const f = new File(ps, `Projeção cópia ${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.json`, { type: 'application/json' });
  janela(`<h2>Cópia pronta</h2><p>${APS.length === 1 ? '1 apresentação' : APS.length + ' apresentações'}, ${(f.size / 1048576).toFixed(1).replace('.', ',')} MB. Guarde em Arquivos ou no iCloud.</p><p>As Bíblias e as fontes que você trouxe não entram na cópia.</p><div class="lin"><button onclick="fecha()">Cancelar</button><button class="pro" id="gc">Guardar</button></div>`); $('gc').onclick = () => entrega([f]);
});
// o arquivo pode ter sido mexido: só entra o que o app conhece
const num = (v, a, b, p) => Number.isFinite(+v) && v !== null ? prende(+v, a, b) : p, corOu = (c, p) => /^#[0-9a-f]{6}$/i.test(c) ? c : p;
function arruma(t, ids) {
  const f = (t && t.fundo) || {}, img = ids.get(f.img) || '';
  return separaRef({ id: novoId(), fundo: { tipo: f.tipo === 'img' && img ? 'img' : f.tipo === 'grad' ? 'grad' : 'cor', c1: corOu(f.c1, '#000000'), c2: corOu(f.c2, '#000000'), img, escuro: num(f.escuro, 0, 90, 0) }, itens: (Array.isArray(t && t.itens) ? t.itens : []).filter(Boolean).map(i => {
    const o = { t: i.t, x: num(i.x, -6000, 6000, 0), y: num(i.y, -6000, 6000, 0), w: num(i.w, 40, 6000, 800), opa: num(i.opa, 5, 100, 100) };
    if (i.t === 'img') return ids.has(i.img) ? { ...o, img: ids.get(i.img), h: num(i.h, 1, 20000, 450) } : null; if (i.t !== 'txt') return null;
    Object.assign(o, { txt: String(i.txt ?? '').slice(0, 3000), tam: num(i.tam, 18, 700, 80), fonte: String(i.fonte || 'Georgia').slice(0, 60), cor: corOu(i.cor, '#ffffff'), dest: corOu(i.dest, '#ffd27a'), ali: ['left', 'center', 'right'].includes(i.ali) ? i.ali : 'center', neg: i.neg ? 1 : 0, ita: i.ita ? 1 : 0, caixa: i.caixa === 'A' ? 'A' : 'n', linhas: num(i.linhas, 80, 200, 125), letras: num(i.letras, -10, 60, 0), sombra: num(i.sombra, 0, 100, 0), dif: i.dif == null ? undefined : num(i.dif, 0, 100, 0), contorno: num(i.contorno, 0, 12, 0) });
    if (i.ref) o.ref = String(i.ref).slice(0, 80); if (i.de) o.de = String(i.de).slice(0, 80); if (i.verso) o.verso = 1;
    if (i.eRef) { o.eRef = 1; o.cola = ['baixo', 'cima'].includes(i.cola) ? i.cola : ''; o.vao = num(i.vao, 0, 300, 58); o.meu = {}; for (const k of HERDA) if (i.meu && i.meu[k]) o.meu[k] = 1; } if (i.auto) { o.auto = 1; o.h = num(i.h, 100, 1400, 920); if (['top', 'bottom'].includes(i.alt)) o.alt = i.alt; } return o;
  }).filter(Boolean) });
}
async function guardaImgs(imgs) { const ids = new Map(); for (const [k, u] of Object.entries(imgs || {})) { const m = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(u); if (!m) continue; const n = novoId(); await grava('img', n, new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] })); ids.set(k, n); } return ids; }
const trazCopia = tenta(async () => {
  const f = await escolheArq('.json,application/json'); if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch (e) { } if (!d || d.projecao !== 1 || !Array.isArray(d.aps)) throw Error('Este arquivo não é uma cópia do app'); avisa('Trazendo…');
  const ids = await guardaImgs(d.imgs);
  for (const a of d.aps) { const n = { id: novoId(), nome: String((a && a.nome) || 'Sem nome').slice(0, 80), mudou: num(a && a.mudou, 0, Date.now(), 0), telas: (Array.isArray(a && a.telas) ? a.telas : []).map(t => arruma(t, ids)) }; await grava('ap', n.id, n); APS.push(n); }
  for (const m of Array.isArray(d.modelos) ? d.modelos : []) CONF.modelos.push({ id: novoId(), nome: String((m && m.nome) || 'Modelo').slice(0, 80), tela: arruma(m && m.tela, ids) }); for (const m of Array.isArray(d.temas) ? d.temas : []) CONF.temas.push({ id: novoId(), nome: String((m && m.nome) || 'Tema').slice(0, 80), tela: arruma(m && m.tela, ids) }); for (const f of Array.isArray(d.fundos) ? d.fundos : []) CONF.fundos.push({ id: novoId(), fundo: arruma(f, ids).fundo }); if (!CONF.logo && ids.has(d.logo)) CONF.logo = ids.get(d.logo); await salvaConf(); pgLista(); avisa(`${d.aps.length === 1 ? '1 apresentação trazida' : d.aps.length + ' apresentações trazidas'}. As que já estavam aqui continuam.`);
});
