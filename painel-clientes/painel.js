'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const num = (v) => v.toLocaleString('pt-BR');
const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const curto = (v) => v >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : v >= 1e4 ? 'R$ ' + num(Math.round(v / 1e3)) + ' mil' : brl(v);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const dBR = (s) => s ? s.split('-').reverse().join('/') : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (q, un) => q === 1 || un === 'kg' ? un : un === 'km rodado' ? un : un + 's';
const STS = ['Nova', 'Procurando', 'Conectada', 'Negociando', 'Fechada', 'Perdida'];
const aberta = (d) => d.st !== 'Fechada' && d.st !== 'Perdida';
const ligada = (d) => !!d.of && ['Conectada', 'Negociando', 'Fechada'].includes(d.st);

/* ---------- dados ---------- */
const CHAVE = 'ng-painel-clientes';
const achaCid = (n, uf) => CIDADES.find(c => c.n === n && c.uf === uf);
function inicial() {
  const db = { v: 1, pessoas: [], dem: [], of: [] };
  VEND0.forEach(([nome, cidade, uf, ps], i) => {
    const c = achaCid(cidade, uf);
    db.pessoas.push({ id: 'v' + i, tipo: 'v', nome, cidade, uf, lat: c.lat, lng: c.lng, exato: false, fone: '', obs: '', demo: true, prox: '', log: [] });
    ps.forEach(([tag, t, preco, qtd, un], k) => db.of.push({ id: `o${i}-${k}`, vend: 'v' + i, tag, t, preco, qtd, un: un || TAGS[tag][0] }));
  });
  CLI0.forEach(([nome, cidade, uf, ret, obs, ps], i) => {
    const c = achaCid(cidade, uf);
    db.pessoas.push({ id: 'c' + i, tipo: 'c', nome, cidade, uf, lat: c.lat, lng: c.lng, exato: false, fone: '', obs, demo: true, prox: ret == null ? '' : dia(ret), log: [{ d: dia(-5), t: 'Cliente cadastrado (exemplo)' }] });
    ps.forEach(([tag, qtd, st, vi], k) => db.dem.push({ id: `d${i}-${k}`, cli: 'c' + i, tag, qtd, un: TAGS[tag][0], st, of: vi == null ? '' : db.of.find(o => o.vend === 'v' + vi && o.tag === tag).id, data: dia(-5) }));
  });
  return db;
}
const valido = (d) => d && d.v === 1 && ['pessoas', 'dem', 'of'].every(k => Array.isArray(d[k])) && d.pessoas.every(p => p && p.id && p.nome && isFinite(p.lat) && isFinite(p.lng) && Array.isArray(p.log));
let DB, semGravar = false;
// NB = banco de dados ligado (../banco-config.js preenchido). null = os dados ficam neste navegador.
const NB = window.NGB && window.NGB.ligado ? window.NGB : null;
function ler() { try { const d = JSON.parse(localStorage.getItem(CHAVE)); return valido(d) ? d : null; } catch (e) { return null; } }
DB = NB ? { v: 1, pessoas: [], dem: [], of: [] } : ler() || inicial();
// guarda o dia em que cada procura entrou na situação atual (dst); stA = última situação vista
function marcaDatas() { DB.dem.forEach(d => { if (d.stA !== d.st) { d.dst = d.stA === undefined ? d.dst || d.data || dia() : dia(); d.stA = d.st; } }); }
marcaDatas();
function salvar() {
  marcaDatas();
  if (NB) { espelho.salva(); tudo(); return; }
  try { localStorage.setItem(CHAVE, JSON.stringify(DB)); semGravar = false; } catch (e) { semGravar = true; toast('Não consegui gravar neste navegador. Use "Salvar cópia dos dados".'); }
  tudo();
}
const P = (id) => DB.pessoas.find(p => p.id === id), O = (id) => DB.of.find(o => o.id === id);
const demDe = (id) => DB.dem.filter(d => d.cli === id), ofDe = (id) => DB.of.filter(o => o.vend === id);
const freteTipo = (tag) => (TAGS[tag] || ['', 'carga'])[1];

/* ---------- ligação comprador x vendedor ---------- */
function kmEntre(a, b) { // linha reta + 25% para aproximar a estrada
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(x)) * 1.25);
}
function frete(tag, km) { // mesmas regras do site
  const f = { gado: [10, 450, 250], maquina: [12, 600, 300], carga: [5, 180, 120] }[freteTipo(tag)];
  return !f ? null : km < 5 ? f[2] : Math.max(f[1], km * f[0]);
}
function opcao(d, o) {
  const c = P(d.cli), v = P(o.vend), km = kmEntre(c, v), mesmaUn = o.un === d.un;
  return { o, v, km, cobre: mesmaUn ? Math.min(1, o.qtd / d.qtd) : null, valor: o.preco && mesmaUn ? o.preco * d.qtd : 0, frete: frete(d.tag, km) };
}
const servico = (tag) => (TAGS[tag] || [])[0] === 'serviço';
// Primeiro quem atende a quantidade toda, depois o mais perto.
const opcoes = (d) => DB.of.filter(o => norm(o.tag) === norm(d.tag) && P(o.vend)).map(o => opcao(d, o))
  .sort((a, b) => ((b.cobre ?? 0) >= 1) - ((a.cobre ?? 0) >= 1) || a.km - b.km);
const melhor = (d) => { const o = ligada(d) && O(d.of); return o && P(o.vend) ? opcao(d, o) : opcoes(d)[0] || null; };

/* ---------- filtros ---------- */
const F = { st: 'abertas', uf: '', tag: '', so: '' };
let lugar = null, sel = null, aba = 'c', fundo = 'sat', movendo = null;
const atrasado = (p) => p.tipo === 'c' && p.prox && p.prox <= dia();
function demVis() {
  return DB.dem.filter(d => {
    const c = P(d.cli); if (!c) return false;
    if (F.st === 'abertas' ? !aberta(d) : F.st && d.st !== F.st) return false;
    if (F.tag && d.tag !== F.tag) return false;
    if (F.uf && c.uf !== F.uf) return false;
    if (F.so === 'sem' && (!aberta(d) || opcoes(d).length || ligada(d))) return false;
    if (F.so === 'ret' && !atrasado(c)) return false;
    return true;
  });
}
const filtrando = () => F.uf || F.tag || F.so || F.st !== 'abertas';
function cliVis(ds) {
  const s = new Set(ds.map(d => d.cli));
  return DB.pessoas.filter(p => p.tipo === 'c' && (s.has(p.id) || (F.so === 'ret' && atrasado(p)) || (!filtrando() && !demDe(p.id).length)));
}
function vendVis(ds) {
  if (!filtrando()) return DB.pessoas.filter(p => p.tipo === 'v');
  const s = new Set(); ds.forEach(d => { const m = melhor(d); if (m) s.add(m.v.id); });
  return DB.pessoas.filter(p => p.tipo === 'v' && (s.has(p.id) || (F.tag && !F.so && ofDe(p.id).some(o => o.tag === F.tag))));
}

/* ---------- mapa ---------- */
const map = L.map('map', { zoomControl: false, zoomSnap: .5, minZoom: 3, maxZoom: 18, worldCopyJump: true }).setView([-6.15, -38.7], 7);
L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);
L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
map.createPane('nomes').style.zIndex = 250; map.getPane('nomes').style.pointerEvents = 'none';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
L.tileLayer(ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { pane: 'nomes', maxZoom: 18 }).addTo(map);
let camadaFundo = null, pedido = 0;
const info = (t) => { $('#fundo-info').textContent = t; };
async function horaGoes() { // procura a imagem mais nova já publicada (saem de 10 em 10 minutos)
  for (let m = 20; m <= 180; m += 10) {
    const t = new Date(Math.floor((Date.now() - m * 6e4) / 6e5) * 6e5).toISOString().slice(0, 19) + 'Z';
    try {
      const r = await fetch(`${GIBS}GOES-East_ABI_GeoColor/default/${t}/GoogleMapsCompatible_Level7/3/4/3.png`);
      if (r.ok) return r.headers.get('layer-time-actual') || t;
    } catch (e) { return null; }
  }
  return null;
}
async function trocaFundo(f) {
  fundo = f; const n = ++pedido;
  $$('#seg-fundo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  let nova;
  if (f === 'sat') {
    nova = L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, maxNativeZoom: 17, attribution: 'Imagem: Esri, Maxar, Earthstar Geographics' });
    info('Mostra a fazenda de perto. É foto de arquivo, não é ao vivo.');
  } else if (f === 'vivo') {
    info('Buscando a imagem mais nova…');
    const t = await horaGoes(); if (n !== pedido) return;
    if (!t) { info('A imagem ao vivo não respondeu agora. Mostrando o satélite detalhado.'); toast('Satélite ao vivo fora do ar no momento.'); await trocaFundo('sat'); return; }
    nova = L.tileLayer(`${GIBS}GOES-East_ABI_GeoColor/default/${t}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`, { maxZoom: 18, maxNativeZoom: 7, attribution: 'Imagem: NOAA GOES-East / NASA GIBS' });
    info('Nuvens e tempo vistos às ' + new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '. Atualiza a cada 10 min. De perto fica borrada.');
  } else {
    const d = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    nova = L.tileLayer(`${GIBS}VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, { maxZoom: 18, maxNativeZoom: 9, attribution: 'Imagem: NASA GIBS / NOAA-20' });
    info('Foto de satélite de ' + dBR(d) + ', a última completa. Bom para ver a região seca ou verde.');
  }
  const velha = camadaFundo; camadaFundo = nova.addTo(map); if (velha) map.removeLayer(velha);
}
setInterval(() => { if (fundo === 'vivo' && !document.hidden) trocaFundo('vivo'); }, 6e5);

const gLin = L.layerGroup().addTo(map), gPin = L.layerGroup().addTo(map), gTag = L.layerGroup().addTo(map);
const ini = (n) => { const w = n.replace(/cliente exemplo/i, '').trim().split(/\s+/).filter(x => x.length > 2 || /\d/.test(x)); return ((w[0] || n)[0] + (w[0] && /\d/.test(w[0]) ? w[0][1] || '' : (w[1] || ' ')[0])).toUpperCase().trim(); };
const medir = (() => { const x = document.createElement('canvas').getContext('2d'); x.font = '600 12px Inter,sans-serif'; return (t) => x.measureText(t).width; })();
let posic = {};
function posicoes(ps) { // quem está no mesmo município é espalhado em volta do ponto
  const g = {}; posic = {};
  ps.forEach(p => (g[p.lat.toFixed(3) + p.lng.toFixed(3)] = g[p.lat.toFixed(3) + p.lng.toFixed(3)] || []).push(p));
  Object.values(g).forEach(a => a.forEach((p, i) => {
    const b = map.project([p.lat, p.lng]);
    if (a.length > 1) { const r = Math.max(20, a.length * 6), t = i / a.length * 2 * Math.PI - Math.PI / 2; b.x += r * Math.cos(t); b.y += r * Math.sin(t); }
    posic[p.id] = map.unproject(b);
  }));
}
function curva(a, b, k) {
  const p = map.project(a), q = map.project(b), dx = q.x - p.x, dy = q.y - p.y, cx = (p.x + q.x) / 2 - dy * k, cy = (p.y + q.y) / 2 + dx * k, r = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; r.push(map.unproject([u * u * p.x + 2 * u * t * cx + t * t * q.x, u * u * p.y + 2 * u * t * cy + t * t * q.y])); }
  return r;
}
function pares(ds) { // com alguém escolhido, mostra todas as opções; sem ninguém, só a melhor de cada procura
  const s = sel && P(sel), r = [];
  if (s && s.tipo === 'c') demDe(s.id).filter(d => aberta(d) || d.st === F.st).forEach(d => { const l = ligada(d) && melhor(d); (l ? [l] : opcoes(d)).forEach((m, i) => r.push({ d, m, lig: !!l, prim: i === 0 })); });
  else if (s) DB.dem.filter(d => aberta(d) && P(d.cli)).forEach(d => { const l = ligada(d); (l ? [melhor(d)] : opcoes(d)).filter(m => m && m.v.id === s.id).forEach(m => r.push({ d, m, lig: l, prim: true })); });
  else ds.forEach(d => { const m = melhor(d); if (m) r.push({ d, m, lig: ligada(d), prim: true }); });
  return r;
}
function desenhar() {
  gLin.clearLayers(); gPin.clearLayers(); gTag.clearLayers();
  const ds = demVis(), pr = pares(ds), s = sel && P(sel);
  const foco = s ? new Set([s.id, ...pr.flatMap(x => [x.d.cli, x.m.v.id])]) : null;
  const ps = [...new Set([...cliVis(ds), ...vendVis(ds), ...(foco ? [...foco].map(P) : [])])];
  posicoes(ps);
  pr.forEach(({ d, m, lig }, i) => {
    const pts = curva(posic[d.cli], posic[m.v.id], .12 + (i % 3) * .05), dash = lig ? null : '7 7';
    L.polyline(pts, { color: '#081C35', weight: lig ? 6 : 5, opacity: .55, interactive: false }).addTo(gLin);
    L.polyline(pts, { color: lig ? '#E2BE72' : '#fff', weight: lig ? 3.5 : 2, dashArray: dash, interactive: false }).addTo(gLin);
    L.polyline(pts, { weight: 16, opacity: 0 }).addTo(gLin).on('click', () => abrir(d.cli))
      .bindTooltip(`<b>${esc(d.tag)}</b>, ${num(d.qtd)} ${esc(plural(d.qtd, d.un))}<br>${esc(P(d.cli).nome)} → ${esc(m.v.nome)}<br>cerca de ${num(m.km)} km · ${lig ? 'já conectados' : 'sugestão'}`, { sticky: true });
  });
  const itens = [];
  ps.forEach(p => {
    const c = p.tipo === 'c', ab = c ? demDe(p.id).filter(aberta) : [], sem = ab.some(d => !melhor(d));
    let nomes = c ? ab.map(d => d.tag) : [...new Set(ofDe(p.id).map(o => o.tag))];
    const rel = c ? ab.filter(d => !melhor(d)).map(d => d.tag) : foco ? pr.filter(x => x.m.v.id === p.id).map(x => x.d.tag) : []; // o que importa agora vem primeiro
    nomes = [...new Set([...rel, ...nomes])];
    if (F.tag && nomes.includes(F.tag)) nomes = [F.tag, ...nomes.filter(n => n !== F.tag)];
    const fora = foco && !foco.has(p.id);
    const mk = L.marker(posic[p.id], { draggable: movendo === p.id, zIndexOffset: p.id === sel ? 1000 : c ? 200 : 0, title: '', alt: `${c ? 'Comprador' : 'Vendedor'} ${p.nome}`, keyboard: true,
      icon: L.divIcon({ className: '', iconSize: [30, 30], html: `<div class="pin ${p.tipo} ${sem ? 'sem' : ''} ${p.id === sel ? 'sel' : ''} ${fora ? 'apaga' : ''}">${esc(ini(p.nome))}</div>` }) }).addTo(gPin);
    mk.bindTooltip(`<b>${esc(p.nome)}</b><br>${c ? 'Comprador' : 'Vendedor'} · ${esc(p.cidade)}, ${esc(p.uf)}<br>${nomes.length ? (c ? 'Procura: ' : 'Tem: ') + nomes.map(esc).join(', ') : 'Nenhum produto em aberto'}`, { direction: 'top', offset: [0, -14] });
    mk.on('click', () => abrir(p.id));
    mk.on('dragend', () => { const ll = mk.getLatLng(); p.lat = +ll.lat.toFixed(6); p.lng = +ll.lng.toFixed(6); p.exato = true; movendo = null; salvar(); toast('Local da fazenda gravado.'); });
    if (nomes.length && !fora) itens.push({ p, c, sem, t: nomes[0] + (nomes.length > 1 ? ' +' + (nomes.length - 1) : ''), pt: map.latLngToContainerPoint(posic[p.id]) });
  });
  // etiquetas: compradores primeiro; só entram as que não batem em outra
  const caixas = ps.map(p => { const q = map.latLngToContainerPoint(posic[p.id]); return [q.x - 15, q.y - 15, q.x + 15, q.y + 15]; });
  itens.sort((a, b) => (b.p.id === sel) - (a.p.id === sel) || b.c - a.c).forEach(x => {
    const w = medir(x.t) + 32, h = 25, { x: X, y: Y } = x.pt;
    const lugar = [[19, -12], [-19 - w, -12], [-w / 2, 18], [-w / 2, -18 - h]].find(([a, b]) => { const r = [X + a, Y + b, X + a + w, Y + b + h]; return !caixas.some(k => r[0] < k[2] && r[2] > k[0] && r[1] < k[3] && r[3] > k[1]); });
    if (!lugar) return;
    caixas.push([X + lugar[0], Y + lugar[1], X + lugar[0] + w, Y + lugar[1] + h]);
    L.marker(posic[x.p.id], { interactive: false, keyboard: false, zIndexOffset: 500, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<span class="tag mt ${x.c ? x.sem ? 'sem' : '' : 'v'}" style="left:${lugar[0]}px;top:${lugar[1]}px">${esc(x.t)}</span>` }) }).addTo(gTag);
  });
}
map.on('zoomend', desenhar);
map.on('moveend', () => { if (!movendo) desenhar(); });
function enquadrar(ids) {
  const ps = ids.map(P).filter(Boolean); if (!ps.length) return;
  voar(L.latLngBounds(ps.map(p => [p.lat, p.lng])));
}

/* ---------- painel lateral ---------- */
const zap = (p, txt) => { let n = String(p.fone || '').replace(/\D/g, ''); if (n.length === 10 || n.length === 11) n = '55' + n; return n.length >= 12 ? `https://wa.me/${n}?text=${encodeURIComponent(txt)}` : ''; };
const btnZap = (p, txt, rot) => { const u = zap(p, txt); return u ? `<a class="b s" href="${esc(u)}" target="_blank" rel="noopener">${rot}</a>` : `<button class="b s" disabled title="Cadastre o WhatsApp em Editar">${rot}</button>`; };
const dataDem = (d) => `<span class="mu">${d.st === 'Fechada' || d.st === 'Perdida' ? 'em' : 'desde'} ${esc(dBR(d.dst))}</span>`;
const seloDem = (d) => { const m = melhor(d); return ligada(d) ? `<span class="st ok">${d.st}</span>` : !aberta(d) ? `<span class="st">${d.st}</span>` : m ? `<span class="st">${d.st}</span>` : '<span class="st no">Sem vendedor</span>'; };
function lista() {
  const ds = demVis(), cs = cliVis(ds).sort((a, b) => (a.prox || '9') < (b.prox || '9') ? -1 : 1), vs = vendVis(ds), ps = aba === 'c' ? cs : vs;
  return `<div class="sh"><div class="seg" style="box-shadow:none;background:var(--ivory)"><button data-aba="c" aria-pressed="${aba === 'c'}">Compradores (${cs.length})</button><button data-aba="v" aria-pressed="${aba === 'v'}">Vendedores (${vs.length})</button></div></div>
  <div class="sb">${ps.map(p => {
    const tg = p.tipo === 'c' ? demDe(p.id).filter(d => F.st !== 'abertas' || aberta(d)).map(d => `<span class="tag ${aberta(d) && !melhor(d) ? 'sem' : ''}">${esc(d.tag)}<i>${num(d.qtd)}</i></span>`) : ofDe(p.id).map(o => `<span class="tag v">${esc(o.tag)}</span>`);
    return `<button class="pi" data-p="${esc(p.id)}"><span class="l"><b>${esc(p.nome)}</b>${p.tipo === 'c' && p.prox ? `<span class="st ${atrasado(p) ? 'no' : ''}">${p.prox < dia() ? 'Retorno atrasado' : p.prox === dia() ? 'Retornar hoje' : 'Retorno ' + dBR(p.prox).slice(0, 5)}</span>` : ''}</span><small>${esc(p.cidade)}, ${esc(p.uf)}</small><span class="tags">${tg.join('')}</span></button>`; }).join('') || '<p class="nada">Ninguém com esses filtros.<br>Toque em Limpar filtros para ver todos.</p>'}</div>`;
}
const fazenda = (p) => movendo === p.id ? '<button class="b s g" data-a="parar">Arraste o ponto no mapa · Cancelar</button>' : `<button class="b s" data-a="mover">${p.exato ? 'Mudar local da fazenda' : 'Marcar local da fazenda'}</button>`;
function detalhe(p) {
  const c = p.tipo === 'c';
  let corpo;
  if (c) {
    const ds = demDe(p.id).sort((a, b) => aberta(b) - aberta(a));
    corpo = `<h3>O que procura</h3>${ds.map(d => {
      const lig = ligada(d), ops = lig ? [melhor(d)].filter(Boolean) : aberta(d) ? opcoes(d).slice(0, 3) : [];
      return `<div class="dm"><div class="l" style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag ${aberta(d) && !melhor(d) ? 'sem' : ''}">${esc(d.tag)}<i>${num(d.qtd)} ${esc(plural(d.qtd, d.un))}</i></span>
      <select data-st="${esc(d.id)}" aria-label="Situação de ${esc(d.tag)}">${STS.map(s => `<option ${s === d.st ? 'selected' : ''}>${s}</option>`).join('')}</select></div>${dataDem(d).replace('class="mu">', `class="mu">${esc(d.st)} `)}
      ${ops.map(m => `<div class="of ${lig ? 'lig' : ''}"><div class="l"><button class="lk" data-p="${esc(m.v.id)}">${esc(m.v.nome)}</button>${lig ? `<button class="b s" data-desl="${esc(d.id)}">Desligar</button>` : `<button class="b s n" data-lig="${esc(d.id)}" data-of="${esc(m.o.id)}">Conectar</button>`}</div>
        <span>${esc(m.o.t)} · ${esc(m.v.cidade)}, ${esc(m.v.uf)} · cerca de ${num(m.km)} km</span>
        <span>${m.valor ? `<b>${brl(m.valor)}</b>` : m.o.preco ? `<b>${brl(m.o.preco)}</b> por ${esc(m.o.un)}` : '<b>Sob consulta</b>'}${m.frete ? ' + frete estimado ' + brl(m.frete) : ''}</span>
        ${m.cobre != null && m.cobre < 1 && !servico(d.tag) ? `<span style="color:var(--bad)">Só tem ${num(m.o.qtd)} de ${num(d.qtd)}</span>` : ''}
        ${lig ? `<div class="ac">${btnZap(p, `Olá, ${p.nome}! Aqui é da Central Nortgen. Encontramos ${d.tag} para você (${num(d.qtd)} ${plural(d.qtd, d.un)}). Podemos conversar?`, 'WhatsApp do cliente')}${btnZap(m.v, `Olá! Aqui é da Central Nortgen. Temos um comprador interessado em ${d.tag} (${num(d.qtd)} ${plural(d.qtd, d.un)}). Ainda está disponível?`, 'WhatsApp do vendedor')}</div>` : ''}</div>`).join('') || (aberta(d) ? '<p class="mu">Nenhum vendedor tem este produto. Boa chance de buscar um fornecedor novo.</p>' : '')}</div>`; }).join('') || '<p class="mu">Nenhum produto cadastrado. Toque em Editar para incluir.</p>'}`;
  } else {
    corpo = `<h3>O que vende</h3>${ofDe(p.id).map(o => {
      const it = DB.dem.filter(d => aberta(d) && norm(d.tag) === norm(o.tag) && P(d.cli) && (!ligada(d) || d.of === o.id));
      return `<div class="dm"><span><span class="tag v">${esc(o.tag)}</span></span><span class="mu">${esc(o.t)} · ${o.preco ? brl(o.preco) + ' por ' + esc(o.un) : 'Sob consulta'} · tem ${num(o.qtd)}</span>
      ${it.map(d => `<div class="of ${ligada(d) ? 'lig' : ''}"><div class="l"><button class="lk" data-p="${esc(d.cli)}">${esc(P(d.cli).nome)}</button>${ligada(d) ? `<span class="st ok">${d.st}</span>` : `<button class="b s n" data-lig="${esc(d.id)}" data-of="${esc(o.id)}">Conectar</button>`}</div><span>Quer ${num(d.qtd)} ${esc(plural(d.qtd, d.un))} · ${esc(P(d.cli).cidade)}, ${esc(P(d.cli).uf)} · cerca de ${num(kmEntre(P(d.cli), p))} km</span></div>`).join('') || '<p class="mu">Nenhum comprador procurando agora.</p>'}</div>`; }).join('') || '<p class="mu">Nenhum produto cadastrado. Toque em Editar para incluir.</p>'}`;
  }
  return `<div class="sh"><button class="b s" data-a="voltar">Voltar</button><h2>${esc(p.nome)}</h2></div><div class="sb"><div class="det">
    <div><p>${c ? 'Comprador' : 'Vendedor'} · ${esc(p.cidade)}, ${esc(p.uf)}${p.demo ? ' · exemplo' : ''}</p><p class="mu">${p.fone ? 'WhatsApp ' + esc(p.fone) : 'Sem WhatsApp cadastrado'} · ${p.exato ? 'local exato da fazenda' : 'local aproximado (município)'}</p>${p.obs ? `<p style="margin-top:6px">${esc(p.obs)}</p>` : ''}</div>
    <div class="ac"><button class="b s" data-a="editar">Editar</button>${fazenda(p)}<button class="b s" data-a="perto">Ver de perto</button></div>
    ${corpo}
    ${c ? `<label class="fld">Próximo retorno<input type="date" id="prox" value="${esc(p.prox)}"></label>` : ''}
    <div><h3 style="margin-bottom:8px">Histórico</h3><form class="addl" id="addlog"><input id="nota" placeholder="Anotar conversa" aria-label="Anotar conversa" maxlength="300"><button class="b s n" style="min-height:38px">Anotar</button></form>
    <ul class="log" style="margin-top:10px">${p.log.slice().reverse().map(l => `<li><b>${dBR(l.d).slice(0, 5)}</b>${esc(l.t)}</li>`).join('') || '<li class="mu">Nada anotado ainda.</li>'}</ul></div></div></div>`;
}
function abrir(id, foca) { sel = id; lugar = null; gLug.clearLayers(); if (movendo !== id) movendo = null; lateral(); desenhar(); if (foca) enquadrar([id, ...pares([]).flatMap(x => [x.d.cli, x.m.v.id])]); }
let ultimo = null;
function lateral() { const p = sel && P(sel); if (!p) sel = null; const y = $('.sb') ? $('.sb').scrollTop : 0; $('#side').innerHTML = p ? detalhe(p) : lugar ? telaLugar() : lista(); $('.sb').scrollTop = ultimo === sel ? y : 0; ultimo = sel; mostraNome(); }

/* ---------- resumo, filtros, barras, tabela ---------- */
function resumo() {
  const ab = DB.dem.filter(d => aberta(d) && P(d.cli)), ms = ab.map(melhor), com = ms.filter(Boolean).length;
  const val = ms.reduce((s, m) => s + (m ? m.valor * Math.min(1, m.cobre ?? 1) : 0), 0), ret = DB.pessoas.filter(atrasado).length;
  const k = (t, v, s, so, al) => so ? `<button class="card kpi ${al && v ? 'al' : ''}" data-so="${so}" aria-pressed="${F.so === so}"><span>${t}</span><b>${v}</b><small>${s}</small></button>` : `<div class="card kpi"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  $('#kpis').innerHTML = k('Clientes com procura', new Set(ab.map(d => d.cli)).size, `de ${DB.pessoas.filter(p => p.tipo === 'c').length} cadastrados`)
    + k('Procuras em aberto', ab.length, 'produtos pedidos') + k('Com vendedor', com, `${ab.filter(ligada).length} já conectadas`)
    + k('Sem vendedor', ab.length - com, 'toque para ver', 'sem', 1) + k('Retornos pendentes', ret, 'hoje ou atrasados', 'ret', 1) + k('Valor possível', curto(val), 'sem frete');
}
function filtros() {
  $('#fst').innerHTML = `<option value="abertas">Em aberto</option><option value="">Todas as situações</option>` + STS.map(s => `<option>${s}</option>`).join(''); $('#fst').value = F.st;
  $('#fuf').innerHTML = '<option value="">Todos os estados</option>' + [...new Set(DB.pessoas.filter(p => p.tipo === 'c').map(p => p.uf))].sort().map(u => `<option>${esc(u)}</option>`).join(''); $('#fuf').value = F.uf;
  $('#limpa').hidden = !filtrando();
  $('#ftags').innerHTML = contagem().map(([t, n]) => `<button class="tag" data-tag="${esc(t)}" aria-pressed="${F.tag === t}">${esc(t)}<i>${n}</i></button>`).join('');
}
function contagem() { const c = {}; DB.dem.filter(d => aberta(d) && P(d.cli)).forEach(d => c[d.tag] = (c[d.tag] || 0) + 1); if (F.tag && !c[F.tag]) c[F.tag] = 0; return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')); }
function barras() {
  const c = contagem(), mx = Math.max(1, ...c.map(x => x[1]));
  $('#bars').innerHTML = c.map(([t, n]) => { const v = new Set(DB.of.filter(o => norm(o.tag) === norm(t)).map(o => o.vend)).size;
    return `<button class="br" data-tag="${esc(t)}" title="${esc(t)}: ${n} procura(s), ${v} vendedor(es)"><span>${esc(t)}</span><u style="--p:${n / mx}">${n}</u><em class="${v ? '' : 'no'}">${v ? v + (v > 1 ? ' vendedores' : ' vendedor') : 'sem vendedor'}</em></button>`; }).join('') || '<p class="nada">Nenhuma procura em aberto.</p>';
}
function tabela() {
  const ds = demVis();
  $('#tab').innerHTML = ds.length ? `<table><thead><tr><th>Cliente</th><th>Produto</th><th class="r">Quantidade</th><th>Vendedor</th><th class="r">Distância</th><th class="r">Valor</th><th>Situação</th></tr></thead><tbody>${ds.map(d => { const c = P(d.cli), m = melhor(d);
    return `<tr><td><button class="lk" data-p="${esc(c.id)}">${esc(c.nome)}</button><br><span class="mu">${esc(c.cidade)}, ${esc(c.uf)}</span></td><td><span class="tag ${m || !aberta(d) ? '' : 'sem'}">${esc(d.tag)}</span></td><td class="r">${num(d.qtd)} ${esc(plural(d.qtd, d.un))}</td><td>${m ? `${esc(m.v.nome)}<br><span class="mu">${ligada(d) ? 'ligado' : 'sugerido'}</span>` : '<span class="mu">Nenhum</span>'}</td><td class="r">${m ? num(m.km) + ' km' : ''}</td><td class="r">${m && m.valor ? brl(m.valor) : m ? 'Sob consulta' : ''}</td><td>${seloDem(d)}<br>${dataDem(d)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="nada">Nenhuma procura com esses filtros.</p>';
}
function tudo() {
  resumo(); filtros(); barras(); tabela(); lateral(); desenhar();
  const ex = DB.pessoas.some(p => p.tipo === 'c' && p.demo); $('#semex').hidden = !ex;
  $('#aviso').textContent = (ex ? 'Os clientes "exemplo" são inventados e os anúncios são demonstrativos. ' : '') + (NB ? situacaoBanco : 'Os dados ficam só neste navegador; salve uma cópia de vez em quando.');
  if (NB) botoesBanco();
}

/* ---------- cadastro ---------- */
let edt = null;
const linha = (v, x = {}) => `<div class="li ${v ? 'v' : ''}" data-id="${esc(x.id || '')}"><input data-k="tag" list="dl-tag" placeholder="Produto" aria-label="Produto" value="${esc(x.tag || '')}" maxlength="40"><input data-k="qtd" type="number" min="0" step="any" placeholder="Qtd." aria-label="Quantidade" value="${x.qtd ?? ''}"><input data-k="un" placeholder="Unidade" aria-label="Unidade" value="${esc(x.un || '')}" maxlength="20">${v ? `<input data-k="preco" type="number" min="0" step="any" placeholder="Preço R$" aria-label="Preço" value="${x.preco || ''}">` : ''}<button type="button" data-tira aria-label="Tirar produto">×</button></div>`;
function formulario(tipo, p, loc) {
  edt = { tipo, id: p ? p.id || null : null, loc, site: p && p.site }; const v = tipo === 'v', its = p && p.id ? (v ? ofDe(p.id) : demDe(p.id)) : [];
  $('#frm').innerHTML = `<h2>${p && p.id ? 'Editar' : 'Novo'} ${v ? 'vendedor' : 'cliente'}</h2>
  <div class="f2"><label class="fld">Nome<input name="nome" value="${esc(p ? p.nome : '')}" maxlength="80"></label><label class="fld">WhatsApp com DDD<input name="fone" inputmode="tel" value="${esc(p ? p.fone : '')}" maxlength="20"></label></div>
  <label class="fld">Cidade<input name="cidade" list="dl-cid" autocomplete="off" placeholder="Comece a digitar e escolha na lista" value="${p ? esc([p.cidade, p.uf].filter(Boolean).join(', ')) : loc ? esc(loc.cid) : ''}"></label>${loc && loc.ponto ? '<p class="mu">O local fica marcado no ponto exato do mapa.</p>' : ''}
  <div><h3 style="font-size:14px;margin-bottom:8px">${v ? 'Produtos que vende' : 'Produtos que procura'}</h3><div id="lis">${its.map(x => linha(v, x)).join('') || linha(v)}</div><button type="button" class="b s" id="mais">Incluir outro produto</button></div>
  <label class="fld">Observações<textarea name="obs" maxlength="600">${esc(p ? p.obs : '')}</textarea></label>
  <p class="err" id="ferr" role="alert" hidden></p>
  <div class="ac">${p && p.id ? '<button type="button" class="b r" id="apaga">Apagar</button>' : ''}<span style="flex:1"></span><button type="button" class="b" id="fecha">Cancelar</button><button class="b g">Salvar</button></div>`;
  $('#dlg').showModal();
}
const CIDX = CIDADES.map(c => ({ c, k: norm(c.n), l: c.n + ', ' + c.uf }));
$('#frm').addEventListener('input', e => {
  if (e.target.name === 'cidade') { const q = norm(e.target.value.split(',')[0]); $('#dl-cid').innerHTML = q.length < 2 ? '' : [...CIDX.filter(x => x.k.startsWith(q)), ...CIDX.filter(x => !x.k.startsWith(q) && x.k.includes(q))].slice(0, 15).map(x => `<option value="${esc(x.l)}">`).join(''); }
  if (e.target.dataset.k === 'tag') { const t = Object.keys(TAGS).find(k => norm(k) === norm(e.target.value)), u = $('[data-k=un]', e.target.parentNode); if (t) u.value = TAGS[t][0]; }
});
function removerPessoa(id) {
  const os = DB.of.filter(o => o.vend === id).map(o => o.id);
  soltar(os); DB.of = DB.of.filter(o => o.vend !== id); DB.dem = DB.dem.filter(d => d.cli !== id); DB.pessoas = DB.pessoas.filter(p => p.id !== id);
}
function soltar(os) { DB.dem.forEach(d => { if (os.includes(d.of)) { d.of = ''; if (d.st === 'Conectada' || d.st === 'Negociando') d.st = 'Procurando'; } }); }
$('#frm').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'fecha') $('#dlg').close();
  if (b.id === 'mais') { $('#lis').insertAdjacentHTML('beforeend', linha(edt.tipo === 'v')); $('#lis').lastElementChild.firstElementChild.focus(); }
  if ('tira' in b.dataset) b.parentNode.remove();
  if (b.id === 'apaga') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toque de novo para apagar'; return; } removerPessoa(edt.id); sel = null; $('#dlg').close(); salvar(); toast('Cadastro apagado.'); }
});
$('#frm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, erro = (t) => { $('#ferr').textContent = t; $('#ferr').hidden = false; }, v = edt.tipo === 'v';
  const nome = f.elements.nome.value.trim(), txt = norm(f.elements.cidade.value).replace(/\s*,\s*/, ', '), fone = f.elements.fone.value.trim();
  if (!nome) return erro('Preencha o nome.');
  const iguais = CIDX.filter(x => norm(x.l) === txt || x.k === txt);
  if (iguais.length !== 1) return erro(iguais.length ? 'Há mais de uma cidade com esse nome. Escolha na lista, com o estado.' : 'Cidade não encontrada. Escolha uma da lista.');
  const dig = fone.replace(/\D/g, ''); if (fone && ![10, 11, 12, 13].includes(dig.length)) return erro('Confira o WhatsApp: precisa ter o DDD e o número.');
  const linhas = $$('.li', f).map(l => { const g = (k) => ($(`[data-k=${k}]`, l) || { value: '' }).value.trim(); return { id: l.dataset.id, tag: g('tag'), qtd: +g('qtd'), un: g('un'), preco: +g('preco') || 0 }; }).filter(x => x.tag);
  if (linhas.some(x => !(x.qtd > 0))) return erro('Informe a quantidade de cada produto.');
  linhas.forEach(x => { const conhecidas = [...Object.keys(TAGS), ...DB.of.map(o => o.tag), ...DB.dem.map(d => d.tag)]; x.tag = conhecidas.find(k => norm(k) === norm(x.tag)) || x.tag; x.un = x.un || (TAGS[x.tag] || ['unidade'])[0]; });
  const c = iguais[0].c; let p = edt.id && P(edt.id);
  if (!p) { p = { id: uid(), tipo: edt.tipo, exato: false, demo: false, prox: v ? '' : dia(1), log: [{ d: dia(), t: edt.site ? 'Veio do pré-cadastro do site' : 'Cadastro feito no painel' }] }; DB.pessoas.push(p); }
  if (p.cidade !== c.n || p.uf !== c.uf) Object.assign(p, { cidade: c.n, uf: c.uf, lat: c.lat, lng: c.lng, exato: false });
  if (edt.loc && edt.loc.ponto && edt.loc.cid === iguais[0].l) Object.assign(p, { lat: +edt.loc.lat.toFixed(6), lng: +edt.loc.lng.toFixed(6), exato: true });
  Object.assign(p, { nome, fone, obs: f.elements.obs.value.trim() });
  if (v) {
    const antes = ofDe(p.id), novas = linhas.map(x => { const a = antes.find(o => o.id === x.id); return { id: a ? a.id : uid(), vend: p.id, tag: x.tag, t: a && a.tag === x.tag ? a.t : x.tag, preco: x.preco, qtd: x.qtd, un: x.un }; });
    soltar(antes.filter(o => !novas.some(n => n.id === o.id && n.tag === o.tag)).map(o => o.id));
    DB.of = DB.of.filter(o => o.vend !== p.id).concat(novas);
  } else {
    const antes = demDe(p.id), novas = linhas.map(x => { const a = antes.find(d => d.id === x.id); return a && a.tag === x.tag ? { ...a, qtd: x.qtd, un: x.un } : { id: uid(), cli: p.id, tag: x.tag, qtd: x.qtd, un: x.un, st: 'Nova', of: '', data: dia() }; });
    DB.dem = DB.dem.filter(d => d.cli !== p.id).concat(novas);
  }
  if (NB && edt.site) vistoSite(edt.site);
  $('#dlg').close(); sel = p.id; aba = p.tipo; salvar(); abrir(p.id, true); toast(`${v ? 'Vendedor' : 'Cliente'} salvo.`);
});

/* ---------- busca no estilo do Google Earth ---------- */
const UFS = { AC:'Acre',AL:'Alagoas',AM:'Amazonas',AP:'Amapá',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MG:'Minas Gerais',MS:'Mato Grosso do Sul',MT:'Mato Grosso',PA:'Pará',PB:'Paraíba',PE:'Pernambuco',PI:'Piauí',PR:'Paraná',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RO:'Rondônia',RR:'Roraima',RS:'Rio Grande do Sul',SC:'Santa Catarina',SE:'Sergipe',SP:'São Paulo',TO:'Tocantins' };
const SEDE = achaCid('Quixadá', 'CE');
CIDX.forEach(x => { x.km = kmEntre(SEDE, x.c); });
const icB = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IB = { lupa:'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-4-4', lugar:'M12 21c4-5 7-8 7-12a7 7 0 0 0-14 0c0 4 3 7 7 12zM12 6.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', tag:'M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8zM8.5 8.5h.01', hora:'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 8v4l3 2', mira:'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM12 2v3M12 19v3M2 12h3M19 12h3', alerta:'M12 4l9 16H3zM12 10v4M12 17h.01' };
const RB = 'ng-painel-buscas';
const recentes = () => { try { const r = JSON.parse(localStorage.getItem(RB)); return Array.isArray(r) ? r.filter(x => typeof x === 'string').slice(0, 5) : []; } catch (e) { return []; } };
const guardaBusca = (t) => { try { localStorage.setItem(RB, JSON.stringify([t, ...recentes().filter(x => x !== t)].slice(0, 5))); } catch (e) {} };
// aceita "-4.97, -39.01", "-4,97 -39,01" e o formato do Google Earth: 4°58'12"S 39°00'54"W
function coordenada(t) {
  let a, b, m = t.match(/^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*(?:[,;]\s*|\s+)(-?\d{1,3}(?:[.,]\d+)?)\s*$/);
  if (m) [a, b] = [m[1], m[2]].map(x => +x.replace(',', '.'));
  else {
    const g = [...t.matchAll(/(\d{1,3})\s*°\s*(?:(\d{1,2})\s*['’′]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*["”″]\s*)?([NSLEWO])/gi)]; if (g.length !== 2) return null;
    [a, b] = g.map(x => (+x[1] + (+x[2] || 0) / 60 + (+(x[3] || '0').replace(',', '.')) / 3600) * (/[SWO]/i.test(x[4]) ? -1 : 1));
  }
  return a >= -34 && a <= 6 && b >= -74 && b <= -32 ? { lat: a, lng: b } : null;
}
const nota = (k, q) => k === q ? 0 : k.startsWith(q) ? 1 : k.includes(' ' + q) ? 2 : k.includes(q) ? 3 : 9;
function erros(a, b) { // letras trocadas ou faltando, comparando com o começo do nome
  b = b.slice(0, a.length + 1); let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = n; }
  return Math.min(...p.slice(-3));
}
function procurar(txt) {
  const q = norm(txt).replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ');
  if (!q) {
    const at = [{ ic: 'mira', t: 'Minha localização', s: 'Ver quem está perto de mim', f: ondeEstou }, { ic: 'alerta', t: 'Procuras sem vendedor', s: 'Clientes que ninguém atende ainda', f: () => soFiltro('sem') }, { ic: 'hora', t: 'Retornos pendentes', s: 'Clientes para chamar hoje', f: () => soFiltro('ret') }];
    const rs = recentes().map(t => ({ ic: 'hora', t, s: '', rec: true }));
    return [...(rs.length ? [['Buscas recentes', rs]] : []), ['Atalhos', at]];
  }
  const co = coordenada(txt); if (co) return [['Coordenada', [lugarItem(pontoLugar(co.lat, co.lng))]]];
  const monta = (pt) => {
    const acha = (l, ks, max, item, ord = () => 0, peso = 0) => l.map(x => ({ x, n: Math.min(...ks(x).map((k, i) => pt(k) + i * peso)) })).filter(r => r.n < 9).sort((a, b) => a.n - b.n || ord(a.x, b.x)).slice(0, max).map(r => ({ ...item(r.x), n: r.n }));
    const tags = [...new Map([...DB.dem.map(d => d.tag), ...DB.of.map(o => o.tag)].map(t => [norm(t), t])).values()];
    const pes = (tp) => acha(DB.pessoas.filter(p => p.tipo === tp), p => [norm(p.nome), norm(p.cidade + ', ' + p.uf)], 4, p => ({ pin: p, t: p.nome, s: `${p.cidade}, ${p.uf} · ${(tp === 'c' ? demDe(p.id).filter(aberta).map(d => d.tag) : [...new Set(ofDe(p.id).map(o => o.tag))]).join(', ') || 'sem produto em aberto'}`, f: () => abrir(p.id, true) }), undefined, .5);
    return [
      ['Produtos', acha(tags, t => [norm(t)], 4, t => { const c = DB.dem.filter(d => aberta(d) && d.tag === t).length, v = new Set(DB.of.filter(o => norm(o.tag) === norm(t)).map(o => o.vend)).size; return { ic: 'tag', t, s: `${c} ${c === 1 ? 'procura' : 'procuras'} · ${v ? v + (v > 1 ? ' vendedores' : ' vendedor') : 'sem vendedor'}`, f: () => verProduto(t) }; })],
      ['Compradores', pes('c')], ['Vendedores', pes('v')],
      ['Lugares', [...acha(Object.entries(UFS), ([, n]) => [norm(n)], 1, ([uf, n]) => lugarItem({ n, sub: 'Estado', uf })), ...acha(CIDX, x => [x.k, norm(x.l)], 5, x => lugarItem({ n: x.l, sub: 'Município', lat: x.c.lat, lng: x.c.lng, cid: x.l }), (a, b) => a.km - b.km)].sort((a, b) => a.n - b.n).slice(0, 5)]
    ].filter(g => g[1].length).sort((a, b) => a[1][0].n - b[1][0].n);
  };
  const r = monta(k => nota(k, q));
  return r.length || q.length < 4 ? r : monta(k => { const e = erros(q, k); return e <= (q.length > 6 ? 2 : 1) ? e + 3 : 9; });
}
const lugarItem = (l) => ({ ic: 'lugar', t: l.n, s: l.sub, f: () => irLugar(l) });
function pontoLugar(lat, lng, n) {
  const c = CIDX.reduce((m, x) => { const d = (x.c.lat - lat) ** 2 + (x.c.lng - lng) ** 2; return d < m.d ? { d, x } : m; }, { d: 1e9 }).x;
  return { n: n || `${lat.toFixed(5)}, ${lng.toFixed(5)}`, sub: 'Perto de ' + c.l, lat, lng, cid: c.l, ponto: true };
}
const gLug = L.layerGroup().addTo(map);
function irLugar(l) {
  lugar = l; sel = null; movendo = null; gLug.clearLayers(); lateral(); desenhar();
  if (l.uf) voar(L.latLngBounds(CIDADES.filter(c => c.uf === l.uf).map(c => [c.lat, c.lng])));
  else {
    L.marker([l.lat, l.lng], { interactive: false, keyboard: false, zIndexOffset: 2000, icon: L.divIcon({ className: '', iconSize: [36, 44], iconAnchor: [18, 42], html: '<svg width="36" height="44" viewBox="0 0 36 44" aria-hidden="true"><path d="M18 42C28 29 33 23 33 16a15 15 0 0 0-30 0c0 7 5 13 15 26z" fill="#E2BE72" stroke="#081C35" stroke-width="2.500"/><circle cx="18" cy="16" r="5.500" fill="#081C35"/></svg>' }) }).addTo(gLug);
    voar([l.lat, l.lng], l.ponto ? 14 : 11);
  }
}
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function voar(alvo, z) {
  const o = { animate: !calmo, duration: 1.3 };
  if (z) calmo ? map.setView(alvo, z) : map.flyTo(alvo, z, o);
  else { const p = { paddingTopLeft: [60, innerWidth < 860 ? 130 : 80], paddingBottomRight: [60, 60], maxZoom: 10 }; calmo ? map.fitBounds(alvo, p) : map.flyToBounds(alvo, { ...p, ...o }); }
}
function verTodos() { const ds = demVis(); enquadrar([...cliVis(ds), ...vendVis(ds)].map(p => p.id)); }
function soFiltro(k) { limpaTudo(); F.so = k; aba = 'c'; redesenha(); verTodos(); }
function verProduto(t) { limpaTudo(); F.tag = t; redesenha(); verTodos(); }
function limpaTudo() { Object.assign(F, { st: 'abertas', uf: '', tag: '', so: '' }); sel = null; movendo = null; lugar = null; gLug.clearLayers(); }
function ondeEstou() {
  if (!navigator.geolocation) return toast('Este navegador não informa a localização.');
  toast('Procurando sua localização…');
  navigator.geolocation.getCurrentPosition(p => irLugar(pontoLugar(p.coords.latitude, p.coords.longitude, 'Você está aqui')), () => toast('Não consegui a localização. Libere o acesso no navegador.'), { timeout: 10000 });
}
map.on('contextmenu', e => irLugar(pontoLugar(e.latlng.lat, e.latlng.lng)));

if (innerWidth < 860) $('.leg').open = false;
let itens = [], ativo = -1;
const cx = $('#q'), lst = $('#sug');
const grifa = (t, q) => { const i = q ? norm(t).indexOf(q) : -1; return i < 0 || norm(t).length !== t.length ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
function mostra() {
  const gs = procurar(cx.value), q = norm(cx.value); itens = gs.flatMap(g => g[1]); ativo = q && itens.length ? 0 : -1; let i = 0;
  lst.innerHTML = gs.map(([t, l]) => `<div class="sg-t">${t}</div>` + l.map(x => `<button type="button" role="option" class="sg" id="sg${i}" data-sg="${i++}" tabindex="-1">${x.pin ? `<span class="pin ${x.pin.tipo}">${esc(ini(x.pin.nome))}</span>` : `<span class="sg-i">${icB(IB[x.ic])}</span>`}<span><b>${grifa(x.t, q)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span></button>`).join('')).join('')
    || '<p class="nada">Nada encontrado. Tente outro nome, uma cidade ou uma coordenada.</p>';
  lst.hidden = false; cx.setAttribute('aria-expanded', 'true'); $('#qx').hidden = !cx.value; marca();
}
function marca() { $$('.sg', lst).forEach((b, i) => b.setAttribute('aria-selected', i === ativo)); ativo >= 0 ? cx.setAttribute('aria-activedescendant', 'sg' + ativo) : cx.removeAttribute('aria-activedescendant'); const b = $('#sg' + ativo); if (b) b.scrollIntoView({ block: 'nearest' }); }
function fecha() { lst.hidden = true; cx.setAttribute('aria-expanded', 'false'); cx.removeAttribute('aria-activedescendant'); }
function escolhe(i) {
  const x = itens[i]; if (!x) return;
  if (x.rec) { cx.value = x.t; mostra(); const y = itens.findIndex(z => z.t === x.t); if (y < 0) return; return escolhe(y); }
  fecha(); cx.blur(); if (norm(cx.value)) guardaBusca(x.t); x.f(); mostraNome();
}
// a caixa sempre mostra o que está aberto no mapa
function mostraNome() { if (document.activeElement === cx) return; const p = sel && P(sel); cx.value = p ? p.nome : lugar ? lugar.n : F.tag || ''; $('#qx').hidden = !cx.value; }
cx.addEventListener('focus', () => { cx.select(); const v = cx.value; if (v) { cx.value = ''; mostra(); cx.value = v; $('#qx').hidden = false; } else mostra(); });
cx.addEventListener('input', mostra);
cx.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== cx) { fecha(); mostraNome(); } }, 120));
cx.addEventListener('keydown', e => {
  if (e.key === 'Escape') { fecha(); cx.blur(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (lst.hidden) return mostra(); const n = itens.length; if (n) { ativo = e.key === 'ArrowDown' ? (ativo + 1) % n : (ativo <= 0 ? n : ativo) - 1; marca(); } }
  else if (e.key === 'Enter') { e.preventDefault(); if (!lst.hidden && ativo >= 0) escolhe(ativo); }
});
lst.addEventListener('mousedown', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('#dlg').open) { e.preventDefault(); cx.focus(); } });
function telaLugar() {
  const l = lugar, linhaP = (p, km) => `<button class="pi" data-p="${esc(p.id)}"><span class="l"><b>${esc(p.nome)}</b><small>${km == null ? '' : km < 5 ? 'aqui' : 'cerca de ' + num(km) + ' km'}</small></span><small>${esc(p.cidade)}, ${esc(p.uf)}</small><span class="tags">${p.tipo === 'c' ? demDe(p.id).filter(aberta).map(d => `<span class="tag ${melhor(d) ? '' : 'sem'}">${esc(d.tag)}<i>${num(d.qtd)}</i></span>`).join('') : [...new Set(ofDe(p.id).map(o => o.tag))].map(t => `<span class="tag v">${esc(t)}</span>`).join('')}</span></button>`;
  const bloco = (tp) => { let ps = DB.pessoas.filter(p => p.tipo === tp); const h = tp === 'c' ? 'Compradores' : 'Vendedores';
    ps = l.uf ? ps.filter(p => p.uf === l.uf).map(p => [p, null]) : ps.map(p => [p, kmEntre(l, p)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    return `<h3 class="lt">${h} ${l.uf ? 'no estado' : 'mais perto'}</h3>${ps.map(x => linhaP(...x)).join('') || '<p class="nada">Nenhum cadastrado.</p>'}`; };
  return `<div class="sh"><button class="b s" data-a="voltar">Voltar</button><h2>${esc(l.n)}</h2></div><div class="sb"><div class="det" style="padding-bottom:4px"><p class="mu">${esc(l.sub)}</p>${l.uf ? '' : `<div class="ac"><button class="b s n" data-a="aqui-c">Cadastrar cliente aqui</button><button class="b s" data-a="aqui-v">Cadastrar vendedor aqui</button></div>`}</div>${bloco('c')}${bloco('v')}</div>`;
}

/* ---------- ações ---------- */
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 3500); }
const anota = (p, t) => p.log.push({ d: dia(), t });
const redesenha = () => { resumo(); filtros(); tabela(); lateral(); desenhar(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.closest('#dlg')) return; const s = b.dataset;
  if (s.sg) escolhe(+s.sg);
  else if (s.p) { abrir(s.p, true); if (b.closest('#tab')) $('.grid').scrollIntoView({ behavior: 'smooth' }); }
  else if (s.f) trocaFundo(s.f);
  else if (s.aba) { aba = s.aba; lateral(); }
  else if (s.tag) { F.tag = F.tag === s.tag ? '' : s.tag; sel = lugar = null; gLug.clearLayers(); redesenha(); if (F.tag) verTodos(); }
  else if (s.so) { F.so = F.so === s.so ? '' : s.so; sel = lugar = null; gLug.clearLayers(); aba = 'c'; redesenha(); }
  else if (s.lig) { const d = DB.dem.find(x => x.id === s.lig), o = O(s.of), c = P(d.cli), v = P(o.vend); d.of = o.id; d.st = 'Conectada'; anota(c, `${d.tag}: ligado a ${v.nome}`); anota(v, `${d.tag}: ligado a ${c.nome}`); salvar(); toast('Comprador e vendedor conectados.'); }
  else if (s.desl) { const d = DB.dem.find(x => x.id === s.desl), o = O(d.of); if (o) anota(P(d.cli), `${d.tag}: desligado de ${P(o.vend).nome}`); d.of = ''; d.st = 'Procurando'; salvar(); }
  else if (s.a === 'novo-c') formulario('c'); else if (s.a === 'novo-v') formulario('v');
  else if (s.a === 'editar') { const p = P(sel); formulario(p.tipo, p); }
  else if (s.a === 'voltar') { if (sel) sel = null; else { lugar = null; gLug.clearLayers(); } movendo = null; lateral(); desenhar(); }
  else if (s.a === 'aqui-c' || s.a === 'aqui-v') formulario(s.a.slice(-1), null, lugar);
  else if (s.a === 'cheia') document.fullscreenElement ? document.exitFullscreen() : $('.grid').requestFullscreen().catch(() => toast('Este navegador não abre em tela cheia.'));
  else if (s.a === 'limpa-busca') { limpaTudo(); cx.value = ''; redesenha(); cx.focus(); }
  else if (s.a === 'mover') { movendo = sel; const p = P(sel); trocaFundo('sat'); map.setView([p.lat, p.lng], Math.max(map.getZoom(), p.exato ? 15 : 12)); lateral(); desenhar(); toast('Arraste o ponto até a fazenda e solte.'); }
  else if (s.a === 'parar') { movendo = null; lateral(); desenhar(); }
  else if (s.a === 'perto') { const p = P(sel); map.setView([p.lat, p.lng], p.exato ? 16 : 13); }
  else if (s.a === 'tudo') { verTodos(); }
  else if (s.a === 'limpar') { limpaTudo(); redesenha(); }
  else if (s.a === 'levar') { DB = ler() || DB; marcaDatas(); salvar(); verTodos(); toast('Enviando os dados deste navegador para o banco.'); }
  else if (s.a === 'chegou') telaChegou();
  else if (s.a === 'sair') { NB.sair(); location.reload(); }
  else if (s.a === 'semex') { if (!s.ok) { s.ok = 1; b.textContent = 'Toque de novo para apagar os exemplos'; setTimeout(() => { delete s.ok; b.textContent = 'Apagar clientes de exemplo'; }, 5000); return; } DB.pessoas.filter(p => p.tipo === 'c' && p.demo).forEach(p => removerPessoa(p.id)); sel = null; salvar(); toast('Exemplos apagados.'); }
  else if (s.a === 'backup') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 1)], { type: 'application/json' })); a.download = `clientes-nortgen-${dia()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  else if (s.a === 'abrir') $('#arq').click();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'fst') { F.st = t.value; redesenha(); } else if (t.id === 'fuf') { F.uf = t.value; redesenha(); }
  else if (t.dataset.st) { const d = DB.dem.find(x => x.id === t.dataset.st), m = !d.of && opcoes(d)[0], c = P(d.cli); if (['Conectada', 'Negociando', 'Fechada'].includes(t.value) && m) d.of = m.o.id; if (['Nova', 'Procurando'].includes(t.value)) d.of = ''; d.st = t.value; anota(c, `${d.tag}: ${t.value}`); salvar(); }
  else if (t.id === 'prox') { P(sel).prox = t.value; salvar(); }
  else if (t.id === 'arq' && t.files[0]) { t.files[0].text().then(x => { let d = null; try { d = JSON.parse(x); } catch (er) {} t.value = ''; if (!valido(d)) return toast('Este arquivo não é uma cópia do painel.'); if (NB) ['pessoas', 'of', 'dem'].forEach(k => { const ids = new Set(d[k].map(x => x.id)); d[k].push(...DB[k].filter(x => !ids.has(x.id))); }); DB = d; sel = null; marcaDatas(); salvar(); toast(NB ? 'Cópia aberta e somada ao que está no banco.' : 'Cópia aberta: os dados do painel foram trocados.'); }); }
});
document.addEventListener('submit', e => { if (e.target.id !== 'addlog') return; e.preventDefault(); const t = $('#nota').value.trim(); if (!t) return; anota(P(sel), t); salvar(); });
document.addEventListener('fullscreenchange', () => { $('[data-a=cheia]').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; map.invalidateSize(); });
new ResizeObserver(() => map.invalidateSize()).observe($('#map'));
addEventListener('storage', e => { if (!NB && e.key === CHAVE && !$('#dlg').open) { DB = ler() || DB; marcaDatas(); tudo(); } }); // outra janela mudou os dados
const relogio = () => { $('#agora').textContent = new Date().toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); };
relogio(); setInterval(relogio, 3e4);
$('#dl-tag').innerHTML = Object.keys(TAGS).map(t => `<option value="${esc(t)}">`).join('');
/* ---------- banco de dados ---------- */
let situacaoBanco = 'Ligando ao banco…', chegou = [], bancoPronto = false;
const nada = (s) => s || '';
const espelho = NB && NB.espelho({
  tabelas: ['crm_pessoas', 'crm_ofertas', 'crm_procuras', 'crm_historico'], ordem: { crm_historico: 'ordem' },
  linhas: () => ({
    crm_pessoas: DB.pessoas.map(p => ({ id: p.id, tipo: p.tipo, nome: p.nome, cidade: p.cidade, uf: p.uf, lat: p.lat, lng: p.lng, exato: !!p.exato, fone: p.fone || '', obs: p.obs || '', prox: p.prox || null, demo: !!p.demo })),
    crm_ofertas: DB.of.map(o => ({ id: o.id, vend: o.vend, tag: o.tag, t: o.t, preco: o.preco || 0, qtd: o.qtd, un: o.un })),
    crm_procuras: DB.dem.map(d => ({ id: d.id, cli: d.cli, tag: d.tag, qtd: d.qtd, un: d.un, st: d.st, of_id: O(d.of) ? d.of : null, data: d.data || null, dst: d.dst || null })),
    crm_historico: DB.pessoas.flatMap(p => p.log.map(l => ({ id: l.id = l.id || uid(), pessoa: p.id, d: l.d, t: l.t })))
  }),
  mostra: (b) => {
    DB = { v: 1, pessoas: b.crm_pessoas.map(p => ({ id: p.id, tipo: p.tipo, nome: p.nome, cidade: p.cidade, uf: p.uf, lat: p.lat, lng: p.lng, exato: p.exato, fone: p.fone, obs: p.obs, demo: p.demo, prox: nada(p.prox), log: [] })),
      of: b.crm_ofertas.map(o => ({ id: o.id, vend: o.vend, tag: o.tag, t: o.t, preco: o.preco, qtd: o.qtd, un: o.un })),
      dem: b.crm_procuras.map(d => ({ id: d.id, cli: d.cli, tag: d.tag, qtd: d.qtd, un: d.un, st: d.st, of: nada(d.of_id), data: nada(d.data), dst: nada(d.dst), stA: d.st })) };
    const m = new Map(DB.pessoas.map(p => [p.id, p])); b.crm_historico.forEach(h => m.get(h.pessoa) && m.get(h.pessoa).log.push({ id: h.id, d: h.d, t: h.t }));
    bancoPronto = true; tudo(); buscaChegou();
  },
  pode: () => !$('#dlg').open && !movendo && !document.activeElement.matches('input:not(#q),textarea,select'),
  avisa: toast, situacao: (t) => { situacaoBanco = t; const ex = DB.pessoas.some(p => p.tipo === 'c' && p.demo); $('#aviso').textContent = (ex ? 'Os clientes "exemplo" são inventados e os anúncios são demonstrativos. ' : '') + t; }
});
function botoesBanco() {
  $('[data-a=sair]').hidden = false; $('[data-a=levar]').hidden = !(bancoPronto && !DB.pessoas.length && ler());
  const b = $('[data-a=chegou]'); b.hidden = !chegou.length; b.textContent = `Novos cadastros do site (${chegou.length})`;
}
async function buscaChegou() { try { chegou = await NB.ler('pessoas', 'no_painel=eq.false', 'criado_em.desc,id'); botoesBanco(); } catch (e) {} }
async function vistoSite(id) { chegou = chegou.filter(x => x.id !== id); botoesBanco(); try { await NB.muda('pessoas', 'id=eq.' + id, { no_painel: true }); } catch (e) { toast('Não consegui marcar o cadastro do site como visto.'); } }
function telaChegou() {
  $('#frm').innerHTML = `<h2>Novos cadastros do site</h2><p class="mu">Leve para o painel quem interessa. Os produtos você confirma na tela seguinte.</p>${chegou.map(r => `<div style="border-top:1px solid var(--line);padding:12px 0"><b>${esc(r.nome)}</b> <span class="mu">${esc([r.cidade, r.uf].filter(Boolean).join(', '))} · ${{ comprador: 'quer comprar', vendedor: 'quer vender', ambos: 'compra e vende' }[r.perfil]} · ${new Date(r.criado_em).toLocaleDateString('pt-BR')}</span><p class="mu">${esc(r.interesses.join(', '))}</p>
    <div class="ac" style="margin-top:8px"><button type="button" class="b s" data-dispensa="${esc(r.id)}">Dispensar</button>${r.perfil !== 'vendedor' ? `<button type="button" class="b s" data-leva="${esc(r.id)}" data-t="c">Levar como cliente</button>` : ''}${r.perfil !== 'comprador' ? `<button type="button" class="b s" data-leva="${esc(r.id)}" data-t="v">Levar como vendedor</button>` : ''}</div></div>`).join('')}<div class="ac"><span style="flex:1"></span><button type="button" class="b" id="fecha">Fechar</button></div>`;
  if (!$('#dlg').open) $('#dlg').showModal();
}
$('#frm').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dispensa) { await vistoSite(b.dataset.dispensa); chegou.length ? telaChegou() : $('#dlg').close(); }
  if (b.dataset.leva) {
    const r = chegou.find(x => x.id === b.dataset.leva), k = norm(r.cidade), c = CIDX.find(x => x.k === k && x.c.uf === r.uf);
    $('#dlg').close();
    formulario(b.dataset.t, { site: r.id, nome: r.nome, fone: r.whatsapp, cidade: c ? c.c.n : r.cidade || '', uf: r.uf || '', obs: [r.fazenda_empresa && 'Fazenda ou empresa: ' + r.fazenda_empresa, r.interesses.length && 'Interesses: ' + r.interesses.join(', '), r.tamanho_rebanho && 'Rebanho: ' + r.tamanho_rebanho, r.observacoes].filter(Boolean).join('\n').slice(0, 600) });
  }
});
trocaFundo('sat'); tudo();
if (NB) (async function liga() {
  await NB.portao();
  try { await espelho.inicia(); situacaoBanco = 'Tudo gravado no banco.'; tudo(); verTodos(); setInterval(() => { if (!document.hidden && !$('#dlg').open) buscaChegou(); }, 60000); }
  catch (e) { situacaoBanco = 'Sem conexão com o banco. Tentando de novo…'; tudo(); setTimeout(liga, 8000); }
})();

document.fonts && document.fonts.ready.then(desenhar);
