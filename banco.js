// Nortgen · conversa com o banco (Supabase) sem biblioteca externa. Usado pelo site e pelos dois painéis.
'use strict';
window.NGB = (() => {
  const C = window.NG_BANCO || {}, url = String(C.url || '').trim().replace(/\/+$/, ''), chave = String(C.chave || '').trim();
  const secreta = /^sb_secret_/.test(chave) || (() => { try { return JSON.parse(atob(chave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; } })();
  if (secreta) console.error('Nortgen: esta é a chave SECRETA. O banco ficou desligado. Use a Publishable key e troque a secreta no Supabase.');
  const ligado = !!url && !!chave && !secreta, K = 'ng-banco-sessao';
  const guarda = [sessionStorage, localStorage];
  let S = null;
  if (ligado) for (const g of guarda) { try { const s = JSON.parse(g.getItem(K)); if (s && s.acesso && s.uid) { S = s; break; } } catch (e) {} }
  const escreve = (keep) => { try { guarda.forEach(g => g.removeItem(K)); if (S) { S.keep = keep ?? S.keep; (S.keep ? localStorage : sessionStorage).setItem(K, JSON.stringify(S)); } } catch (e) {} };
  class Erro extends Error { constructor(m, status) { super(m); this.status = status; } }
  async function pede(caminho, op = {}, token) {
    const h = { apikey: chave, 'Content-Type': 'application/json', ...op.headers };
    if (token) h.Authorization = 'Bearer ' + token; else if (chave.startsWith('eyJ')) h.Authorization = 'Bearer ' + chave;
    let r; const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
    try { r = await fetch(url + caminho, { method: op.method || 'GET', headers: h, body: op.body === undefined ? undefined : JSON.stringify(op.body), signal: ac.signal, cache: 'no-store' }); }
    catch (e) { throw new Erro('Sem conexão com o banco.', 0); } finally { clearTimeout(t); }
    const tx = await r.text(); let j = null; try { j = tx ? JSON.parse(tx) : null; } catch (e) {}
    if (!r.ok) throw new Erro((j && (j.message || j.msg || j.error_description)) || 'Erro ' + r.status, r.status);
    return j;
  }
  const recebe = (j) => Object.assign(S = S || {}, { acesso: j.access_token, renova: j.refresh_token, ate: Date.now() + (j.expires_in - 60) * 1000, uid: j.user.id });
  let renovando = null;
  async function token() {
    if (!S) return '';
    if (Date.now() < S.ate) return S.acesso;
    // outra aba pode já ter renovado
    try { const s = JSON.parse((S.keep ? localStorage : sessionStorage).getItem(K)); if (s && s.uid === S.uid && Date.now() < s.ate) { S = s; return S.acesso; } } catch (e) {}
    renovando = renovando || pede('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: S.renova } })
      .then(j => { recebe(j); escreve(); }).catch(e => { if (e.status >= 400 && e.status < 500 && e.status !== 429) { S = null; escreve(); throw new Erro('Sua entrada venceu. Entre de novo.', 401); } throw e; }).finally(() => { renovando = null; });
    await renovando; return S.acesso;
  }
  const api = async (c, op) => pede(c, op, await token());
  const rpc = (f, corpo = {}) => api('/rest/v1/rpc/' + f, { method: 'POST', body: corpo });
  async function ler(tabela, filtro = '', ordem = 'id') { // de 1000 em 1000, porque o Supabase corta nisso
    const tudo = []; for (let i = 0; ; i += 1000) { const l = await api(`/rest/v1/${tabela}?select=*${filtro ? '&' + filtro : ''}&order=${ordem}&limit=1000&offset=${i}`); tudo.push(...l); if (l.length < 1000) return tudo; }
  }
  const grava = async (tabela, linhas, chaveUnica = 'id') => { for (let i = 0; i < linhas.length; i += 500) await api(`/rest/v1/${tabela}?on_conflict=${chaveUnica}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: linhas.slice(i, i + 500) }); };
  const muda = (tabela, filtro, corpo) => api(`/rest/v1/${tabela}?${filtro}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: corpo });
  const apaga = async (tabela, ids) => { for (let i = 0; i < ids.length; i += 50) await api(`/rest/v1/${tabela}?id=in.(${ids.slice(i, i + 50).map(x => encodeURIComponent('"' + x + '"')).join(',')})`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); };
  async function entrar(email, senha, keep) {
    let j; try { j = await pede('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password: senha } }); }
    catch (e) { throw e.status === 400 ? new Erro('E-mail ou senha incorretos.', 400) : e.status === 429 ? new Erro('Muitas tentativas. Espere um pouco.', 429) : e; }
    S = null; recebe(j);
    try { const p = await ler('perfis', 'user_id=eq.' + S.uid, 'user_id'); if (!p.length) throw new Erro('Este login ainda não foi liberado pela Central.', 403); S.nome = p[0].nome; S.papel = p[0].papel; }
    catch (e) { S = null; escreve(); throw e; }
    escreve(!!keep); return S;
  }
  function sair() { const t = S && S.acesso; S = null; escreve(); if (t) pede('/auth/v1/logout?scope=local', { method: 'POST' }, t).catch(() => {}); }

  // Tela de entrada dos painéis (só equipe)
  function portao() {
    if (S && S.papel === 'equipe') return Promise.resolve(S);
    return new Promise(ok => {
      const d = document.createElement('div'); d.id = 'ngb-portao'; d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#081C35;display:grid;place-items:center;padding:16px';
      const cx = 'width:100%;min-height:46px;border:1.5px solid #E6E1D6;border-radius:10px;padding:0 12px;font:inherit;margin:6px 0 14px;box-sizing:border-box';
      d.innerHTML = `<form style="background:#fff;color:#0B1A2E;border-radius:16px;padding:26px;width:100%;max-width:380px;box-sizing:border-box;font:15px/1.45 Inter,system-ui,sans-serif"><h2 style="margin:0 0 4px;font:700 20px Montserrat,sans-serif;color:#081C35">Acesso da equipe</h2><p style="margin:0 0 18px;color:#5A6577">Entre para ver os dados.</p>
        <label>E-mail<input name="e" type="email" autocomplete="username" required style="${cx}"></label><label>Senha<input name="s" type="password" autocomplete="current-password" required style="${cx}"></label>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input name="k" type="checkbox"> Manter conectado neste aparelho</label><p role="alert" style="color:#9B2C1F;margin:0 0 12px" hidden></p>
        <button style="width:100%;min-height:46px;border:0;border-radius:10px;background:#B37D23;color:#fff;font:600 15px Inter,sans-serif;cursor:pointer">Entrar</button></form>`;
      document.body.appendChild(d); const f = d.firstElementChild, a = f.querySelector('[role=alert]'), b = f.querySelector('button'); f.e.focus();
      f.addEventListener('submit', async e => {
        e.preventDefault(); e.stopPropagation(); a.hidden = true; b.disabled = true; b.textContent = 'Entrando…';
        try { const s = await entrar(f.e.value, f.s.value, f.k.checked); if (s.papel !== 'equipe') { sair(); throw new Error('Este acesso é só da equipe.'); } d.remove(); ok(s); }
        catch (x) { a.textContent = x.message; a.hidden = false; } finally { b.disabled = false; b.textContent = 'Entrar'; }
      });
    });
  }

  // Mantém uma tela igual ao banco: manda só as linhas que mudaram e busca quando outra pessoa muda.
  // op: tabelas (na ordem de gravação), linhas() => {tabela: [linha com id]}, mostra(dados), pode() => livre para trocar a tela, avisa(texto), apagar: false = nunca apaga linha
  function espelho(op) {
    let base = {}, marca = '', indo = null, denovo = false, timer = 0, pend = false;
    const foto = (ls) => new Map(ls.map(l => [l.id, JSON.stringify(l)]));
    const situacao = (t) => op.situacao && op.situacao(t);
    async function busca() {
      const m = await rpc('marca_painel'), r = await Promise.all(op.tabelas.map(t => ler(t, '', op.ordem && op.ordem[t] || 'id')));
      const dados = {}; op.tabelas.forEach((t, i) => dados[t] = r[i]);
      if (pend || indo) return; // mudou algo aqui enquanto buscava: grava primeiro
      marca = m; op.mostra(dados); const l = op.linhas(); base = {}; op.tabelas.forEach(t => base[t] = foto(l[t])); return dados;
    }
    async function manda() {
      const l = op.linhas(), sobe = {}, some = {};
      op.tabelas.forEach(t => { const b = base[t] || new Map(), ids = new Set(l[t].map(x => x.id)); sobe[t] = l[t].filter(x => b.get(x.id) !== JSON.stringify(x)); some[t] = op.apagar === false ? [] : [...b.keys()].filter(i => !ids.has(i)); });
      const agora = {}; op.tabelas.forEach(t => agora[t] = foto(l[t]));
      for (const t of op.tabelas) if (sobe[t].length) await grava(t, sobe[t]);
      for (const t of [...op.tabelas].reverse()) if (some[t].length) await apaga(t, some[t]);
      base = agora;
    }
    function salva(tudoDeNovo) {
      if (tudoDeNovo === true) base = {};
      pend = true; clearTimeout(timer); situacao('Gravando…');
      if (indo) { denovo = true; return indo; }
      indo = manda().then(() => { pend = denovo; situacao('Tudo gravado no banco.'); }, async e => {
        if (e.status === 0 || e.status === 429 || e.status >= 500) { situacao('Sem conexão: ainda não gravado. Tentando de novo…'); timer = setTimeout(() => salva(), 8000); return; }
        if (e.status === 401 || e.status === 403) { situacao('Não gravado: entre de novo.'); op.avisa(e.message); if (!S) { await portao(); denovo = true; } return; }
        pend = denovo = false; op.avisa('Outra pessoa mudou estes dados. Atualizei a tela: confira e faça de novo.'); marca = '';
      }).finally(() => { indo = null; if (denovo) { denovo = false; salva(); } else if (!marca) olha(); });
      return indo;
    }
    async function olha() {
      if (pend || indo || document.hidden || !op.pode()) return;
      try { if (!S) await portao(); const m = await rpc('marca_painel'); if (m !== marca && !pend && !indo && op.pode()) await busca(); if (!pend) situacao('Tudo gravado no banco.'); }
      catch (e) { situacao(e.status === 401 ? 'Entre de novo para atualizar.' : 'Sem conexão com o banco no momento.'); }
    }
    addEventListener('beforeunload', e => { if (pend) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('visibilitychange', olha);
    return { busca, salva, inicia: async () => { const d = await busca(); setInterval(olha, 20000); return d; } };
  }
  async function foto(blob) { // envia a foto do anúncio e devolve o endereço público
    const nome = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + ".jpg", t = await token();
    let r; try { r = await fetch(`${url}/storage/v1/object/anuncios/${nome}`, { method: "POST", headers: { apikey: chave, Authorization: "Bearer " + t, "Content-Type": "image/jpeg" }, body: blob }); } catch (e) { throw new Erro("Sem conexão com o banco.", 0); }
    if (!r.ok) throw new Erro("A foto não foi aceita.", r.status);
    return `${url}/storage/v1/object/public/anuncios/${nome}`;
  }
  return { ligado, get sessao() { return S; }, entrar, sair, rpc, ler, foto, grava, muda, apaga, portao, espelho };
})();
