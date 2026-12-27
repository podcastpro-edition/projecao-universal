'use strict';
// Ponte entre o iPhone e o computador: um banco gratuito (Firebase) guarda o pacote até o outro lado buscar.
// Tudo vai criptografado; a ponte só vê endereços sorteados e texto embaralhado. Arquivo igual no programa e no app.
var PONTE = 'https://projecao-bd30c-default-rtdb.firebaseio.com'; // endereço do banco, sem barra no fim. Vazio: os botões de enviar não aparecem
const PT = (() => {
  const ALFA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', PARTE = 2.4e6, MAIOR = 6e7, MES = 2592e6, cru = new TextEncoder(), sub = () => crypto.subtle;
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const novoCodigo = () => { let s = ''; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 12) s += ALFA[b % 31]; return s; };
  const limpaCodigo = s => [...String(s).toUpperCase()].filter(c => ALFA.includes(c)).join('').slice(0, 12);
  const novaChave = () => b64(crypto.getRandomValues(new Uint8Array(32)));
  // de um segredo saem dois endereços (caixa do computador e do celular) e a chave que fecha os pacotes
  async function abre(bytes) {
    const h = await sub().importKey('raw', bytes, 'HKDF', false, ['deriveBits']), r = new Uint8Array(await sub().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: cru.encode('projecao-ponte-1') }, h, 576)), hex = u => [...u].map(x => x.toString(16).padStart(2, '0')).join('');
    return { pc: hex(r.subarray(0, 20)), cel: hex(r.subarray(20, 40)), chave: await sub().importKey('raw', r.subarray(40, 72), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }
  const guardadas = new Map(), daChave = k => { if (!guardadas.has(k)) guardadas.set(k, abre(de64(k))); return guardadas.get(k); };
  // o código é curto: a conta demorada de propósito impede quem tentar adivinhar
  const doCodigo = async c => abre(new Uint8Array(await sub().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cru.encode('projecao-codigo-1'), iterations: 400000 }, await sub().importKey('raw', cru.encode(c), 'PBKDF2', false, ['deriveBits']), 256)));
  async function fechaP(ch, onde, u) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await sub().encrypt({ name: 'AES-GCM', iv, additionalData: cru.encode(onde) }, ch, u)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
  async function abreP(ch, onde, s) { const u = de64(s); return new Uint8Array(await sub().decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: cru.encode(onde) }, ch, u.subarray(12))); }
  async function vai(cam, method = 'GET', v) {
    if (!PONTE) throw Error('A ponte ainda não foi criada');
    const c = new AbortController(), t = setTimeout(() => c.abort(), 90000); let r;
    try { r = await fetch(`${PONTE}/c/${cam}.json${method === 'PUT' ? '?print=silent' : ''}`, { method, cache: 'no-store', signal: c.signal, body: v === undefined ? undefined : JSON.stringify(v) }); if (r.ok) return method === 'GET' ? await r.json() : null; }
    catch (e) { throw Error('Sem internet agora. Tente de novo daqui a pouco.'); } finally { clearTimeout(t); }
    throw Error(r.status === 402 || r.status === 429 ? 'A ponte chegou ao limite gratuito. Tente mais tarde.' : `A ponte recusou (${r.status})`);
  }
  // o aviso é gravado por último: quem recebe nunca vê um pacote pela metade
  async function envia(k, para, obj, andou = () => { }) {
    const s = await daChave(k), cx = s[para], u = cru.encode(JSON.stringify(obj)), n = Math.ceil(u.length / PARTE), m = Date.now().toString(36).padStart(9, '0') + [...crypto.getRandomValues(new Uint8Array(8))].map(x => (x % 36).toString(36)).join('');
    if (u.length > MAIOR) throw Error('É grande demais para enviar de uma vez. Envie em partes.');
    try { for (let i = 0; i < n; i++) { andou(i / n); await vai(`${cx}/p/${m}/${i}`, 'PUT', await fechaP(s.chave, `${cx}/${m}/${i}/${n}`, u.subarray(i * PARTE, (i + 1) * PARTE))); } await vai(`${cx}/i/${m}`, 'PUT', `${n}.${Date.now()}`); }
    catch (e) { vai(`${cx}/p/${m}`, 'DELETE').catch(() => { }); throw e; }
    // pacotes que ninguém buscou em 30 dias não ficam ocupando a ponte
    vai(cx + '/i').then(async l => { for (const [x, v] of Object.entries(l || {})) if (Date.now() - +String(v).split('.')[1] > MES) { await vai(`${cx}/p/${x}`, 'DELETE'); await vai(`${cx}/i/${x}`, 'DELETE'); } }).catch(() => { });
  }
  // só apaga da ponte depois que "trata" guardou; se cair no meio, o pacote vem de novo com o mesmo número
  async function recebe(k, minha, trata) {
    const s = await daChave(k), cx = s[minha], l = await vai(cx + '/i') || {}; let n = 0;
    for (const m of Object.keys(l).sort()) {
      const tot = parseInt(l[m]), ps = []; let o = null;
      if (/^[a-z0-9]{10,30}$/.test(m) && tot > 0 && tot < 40) { for (let i = 0; i < tot; i++) ps.push(await vai(`${cx}/p/${m}/${i}`)); try { const us = []; for (let i = 0; i < tot; i++) us.push(await abreP(s.chave, `${cx}/${m}/${i}/${tot}`, ps[i])); o = JSON.parse(await new Blob(us).text()); } catch (e) { } }
      if (o) { await trata(o, m); n++; }
      await vai(`${cx}/p/${m}`, 'DELETE'); await vai(`${cx}/i/${m}`, 'DELETE');
    }
    return n;
  }
  // ligação: o computador deixa a chave de verdade, fechada com o código, e o celular pega
  async function ofereceChave(c, k, nome) { const s = await doCodigo(c); await vai(`${s.pc}/i/l`, 'PUT', await fechaP(s.chave, s.pc, cru.encode(JSON.stringify({ k, nome, ate: Date.now() + 6e5 })))); return () => vai(s.pc, 'DELETE'); }
  async function pegaChave(c) {
    const s = await doCodigo(c), v = await vai(`${s.pc}/i/l`); let o; if (v) try { o = JSON.parse(new TextDecoder().decode(await abreP(s.chave, s.pc, v))); } catch (e) { }
    if (!o || !(o.ate > Date.now())) throw Error('Código errado ou vencido. Confira no computador ou gere outro.');
    return { k: o.k, nome: String(o.nome || 'Computador').slice(0, 40) };
  }
  return { novoCodigo, limpaCodigo, novaChave, envia, recebe, ofereceChave, pegaChave, b64 };
})();
