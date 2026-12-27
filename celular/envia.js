'use strict';
// Conversa com o programa do computador, pela ponte (ponte.js).
const icPC = c => `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`;
const cartaoPC = () => !PONTE ? '' : `<div class="pc">${icPC(CONF.pc ? '#5fd08a' : '#9aa1b5')}<div><b>${CONF.pc ? esc(CONF.pc.nome) : 'Computador'}</b><small ${CONF.pc ? 'style="color:#5fd08a"' : ''}>${CONF.pc ? '● Ligado a este celular' : 'Ainda não ligado'}</small></div>${CONF.pc ? '<button class="mais" aria-label="Opções do computador" onclick="opcoesPC()">⋯</button>' : '<button onclick="vai(\'liga\')">Ligar</button>'}</div>`;
const chegadas = () => APS.filter(a => a.novo).map(a => `<div class="chegou"><div style="display:flex;gap:12px;align-items:center"><canvas class="tl" data-n="${a.id}" style="width:120px"></canvas><div style="min-width:0"><b>Chegou do computador</b><small>${esc(a.nome)}<br>${a.telas.length === 1 ? '1 tela' : a.telas.length + ' telas'}</small></div></div><div class="lin"><button onclick="descarta('${a.id}')">Descartar</button><button class="pro" onclick="guardaCheg('${a.id}')">Guardar</button></div></div>`).join('');
const pintaChegadas = () => document.querySelectorAll('canvas[data-n]').forEach(c => { const a = APS.find(x => x.id === c.dataset.n); if (a) pinta(c, a.telas[0]); });
function guardaCheg(id) { const a = APS.find(x => x.id === id); delete a.novo; salva(a); pgLista(); avisa('Guardada em Apresentações'); }
async function descarta(id) { const a = APS.find(x => x.id === id); if (!await confirma('Descartar', `"${a.nome}" não será guardada neste iPhone. No computador, continua.`, 'Descartar')) return; APS = APS.filter(x => x !== a); await some('ap', id); pgLista(); }
function opcoesPC() { menu(CONF.pc.nome, [['Procurar telas novas', async () => { try { if (!await confere(1)) avisa('Nada novo do computador'); } catch (e) { avisa(e.message, 1); } }], ['Desligar deste celular', async () => { if (!await confirma('Desligar', 'Para enviar de novo, será preciso digitar outro código. Suas telas continuam nos dois.', 'Desligar')) return; const k = CONF.pc.k; CONF.pc = null; await salvaConf(); pgLista(); PT.envia(k, 'pc', { k: 'tchau' }).catch(() => { }); }, 'mal']]); }

function pgLiga() {
  poe(`<div class="cab"><button class="volta" aria-label="Voltar" onclick="vai('lista')">‹</button><h1 class="meio">Ligar ao computador</h1><span style="width:44px"></span></div><div class="corpo"><p style="line-height:1.5">No programa do computador, abra <b>Celular</b> e digite aqui o código que aparece lá.</p><input type="text" id="cod" class="cod" aria-label="Código" placeholder="0000 0000 0000" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="20"><p class="rot" style="line-height:1.5;margin:16px 0">É uma vez só. Depois, celular e computador se reconhecem sozinhos.</p><div class="lin"><button class="pro" id="lg" disabled onclick="ligaPC()">Ligar</button></div></div>`);
  const c = $('cod'); c.oninput = () => { const v = PT.limpaCodigo(c.value); c.value = v.replace(/(.{4})(?=.)/g, '$1 '); $('lg').disabled = v.length !== 12; }; c.onkeydown = e => { if (e.key === 'Enter' && !$('lg').disabled) ligaPC(); }; c.focus();
}
async function ligaPC() {
  const b = $('lg'), aqui = () => b.isConnected; b.disabled = true; b.textContent = 'Ligando…';
  try {
    const { k, nome } = await PT.pegaChave(PT.limpaCodigo($('cod').value)); await PT.envia(k, 'pc', { k: 'oi', nome: 'iPhone' });
    // só vale quando o computador responde
    let ok = false; for (const fim = Date.now() + 25000; !ok && Date.now() < fim && aqui();) { await PT.recebe(k, 'cel', async o => { ok = ok || o.k === 'ok'; }); if (!ok) await new Promise(r => setTimeout(r, 1500)); }
    if (!aqui() && !ok) return; if (!ok) throw Error('O computador não respondeu. Deixe o programa aberto na aba Celular e tente de novo.');
    CONF.pc = { k, nome }; await salvaConf(); vai('lista'); avisa('Ligado a ' + nome);
  } catch (e) { if (aqui()) { b.disabled = false; b.textContent = 'Ligar'; avisa(e.message, 1); } }
}

// ---------- receber ----------
let vendo = null;
function confere() { if (!PONTE || !CONF.pc) return Promise.resolve(0); return vendo = vendo || PT.recebe(CONF.pc.k, 'cel', trataPC).finally(() => vendo = null).then(n => { if (n && S.v === 'lista' && !$('dlg').open) pgLista(); return n; }); }
async function trataPC(o, m) {
  if (o.k === 'tchau') { CONF.pc = null; await salvaConf(); return avisa('O computador foi desligado deste celular'); }
  if (o.k === 'biblia') { // a mesma sigla é trocada pela que chegou
    const n = String(o.nome || 'Do computador').replace(/\s+/g, ' ').trim().slice(0, 40), b = lerBiblia(JSON.stringify(o.livros || [])); await grava('conf', 'bib:' + n, b.livros); if (!CONF.bibs.includes(n)) CONF.bibs.push(n); CONF.bib = n; BIB = null; await salvaConf(); return avisa(`Chegou a Bíblia ${n}: ${b.versiculos.toLocaleString('pt-BR')} versículos`);
  }
  if (o.k !== 'telas' || APS.some(a => a.veio === m)) return;
  const ids = await guardaImgs(o.imgs), a = { id: novoId(), nome: String(o.nome || 'Do computador').slice(0, 80), mudou: Date.now(), novo: 1, veio: m, telas: (Array.isArray(o.telas) ? o.telas : []).slice(0, 300).map(t => arruma(t, ids)) };
  if (!a.telas.length) return; await grava('ap', a.id, a); APS.push(a);
}
const espia = () => { if (S.v === 'lista' && !document.hidden) confere().catch(() => { }); };
setInterval(espia, 20000); addEventListener('visibilitychange', espia);

// ---------- enviar ----------
function menuEnvia() {
  const a = S.ap, n = a.telas.length, pc = PONTE ? [[`Para o computador<small>${n === 1 ? 'a tela' : `as ${n} telas`}${CONF.pc ? ', para ' + esc(CONF.pc.nome) : ''}</small>`, () => enviaPC(a, a.telas)], ...(n > 1 ? [[`Só esta tela para o computador<small>tela ${S.i + 1}</small>`, () => enviaPC(a, [tela()])]] : [])] : [];
  pc.length ? menu('Enviar', [...pc, ['Exportar imagens<small>JPG ou PNG</small>', exporta]]) : exporta();
}
async function enviaPC(a, ts) {
  if (!CONF.pc) { vai('liga'); return avisa('Primeiro, ligue este celular ao computador'); } if (!ts.length) return avisa('Esta apresentação ainda não tem telas');
  const d = janela('<h2>Enviando</h2><p id="ev">Preparando…</p><p class="rot">Deixe o app aberto até terminar.</p>'), diz = t => { const e = d.querySelector('#ev'); e.textContent = t; }; d.oncancel = e => e.preventDefault(); d.onclick = null; ts = ts.map(copia);
  try {
    const telas = []; for (const t of ts) { diz(`Preparando ${telas.length + 1} de ${ts.length}`); const c = document.createElement('canvas'); desenha(c, t, await pega(t), { px: LARG }); const b = await paraBlob(c, 'image/jpeg', .9); c.width = 0; telas.push(PT.b64(new Uint8Array(await b.arrayBuffer()))); }
    await PT.envia(CONF.pc.k, 'pc', { k: 'telas', nome: a.nome, telas }, x => diz(`Enviando ${Math.round(x * 100)}%`)); d.close(); avisa(`Enviado para ${CONF.pc.nome}. Se ele estiver desligado, chega quando abrir.`, 0, 'OK', () => { });
  } catch (e) { d.close(); avisa(e.message, 1); }
}
