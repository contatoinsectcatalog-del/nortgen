// Atualiza noticias.json (preços do agro) e aovivo.json (canais ao vivo).
// Roda no GitHub Actions (.github/workflows/atualizar.yml). Node 20+, sem dependências.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const UA = 'Mozilla/5.0 (compatible; NortgenNoticias/1.0)';
const DIAS = 7, MAX = 60;

// Temas: nome, busca no Google Notícias, palavras que identificam o tema
const TEMAS = [
  ['Reposição', 'bezerro OR "boi magro" OR reposição preço gado', /bezerr|boi magro|reposi[çc]|garrote|novilh/i],
  ['Boi gordo', '"arroba do boi" OR "boi gordo" preço', /arroba|boi gordo|@/i],
  ['Leite', '"preço do leite" produtor', /leite/i],
  ['Grãos', '"preço do milho" OR "preço da soja" OR "saca de milho"', /milho|soja|sorgo|trigo|saca|arroz|feij[ãa]o|caf[ée]|algod[ãa]o/i],
  ['Insumos', 'preço fertilizantes OR ração OR silagem OR "sal mineral"', /fertiliz|ra[çc][ãa]o|silagem|sal mineral|insumo|adubo|diesel/i],
  ['Nordeste', 'pecuária preço Ceará OR Nordeste OR Bahia OR Pernambuco', /ceará|nordeste|bahia|pernambuco|piauí|paraíba|semiárido/i]
];
const FEEDS = [['Canal Rural', 'https://www.canalrural.com.br/feed/'], ['Compre Rural', 'https://www.comprerural.com/feed/'],
  ['Farmnews', 'https://www.farmnews.com.br/feed/'], ['Forbes Agro', 'https://forbes.com.br/forbesagro/feed/']];
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const PRECO = /pre[çc]o|cota[çc]|arroba|indicador|mercado|valoriz|desvaloriz|queda|alta|recua|sobe|cai |saca|R\$/i;

// Canais ao vivo no YouTube. Para pôr o canal da Central, acrescente uma linha com central: true.
const CANAIS = [
  { id: 'UCcmbSgSpK0dQhw3IBaBGo-g', nome: 'Canal Rural', desc: 'Notícias, mercado e cotações do agro, 24 horas.' },
  { id: 'UCg7OGZm5onXJ-RDeGW6c7YQ', nome: 'Canal Terraviva', desc: 'Programação do agro da Band, com mercado e pecuária.' },
  { id: 'UCTQ3gFTy-6jTITsWXsYuMnA', nome: 'TV Leilão Oficial', desc: 'Leilões de gado de corte e elite transmitidos ao vivo.' },
  { id: 'UCumKvcgpO2MCQ45pi-fXf_g', nome: 'Canal do Boi', desc: 'Pecuária, mercado do boi, clima e leilões.' }
];

const ent = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? ent(m[1]) : ''; };

async function get(url, ua = UA) {
  const r = await fetch(url, { headers: { 'User-Agent': ua, 'Accept-Language': 'pt-BR,pt;q=0.9', 'Cookie': 'CONSENT=YES+1; SOCS=CAI' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  // Respeita a codificação da página (sites antigos usam ISO-8859-1)
  const buf = await r.arrayBuffer();
  let cs = ((r.headers.get('content-type') || '').match(/charset=["']?([\w-]+)/i) || [])[1];
  if (!cs) cs = (new TextDecoder('latin1').decode(buf.slice(0, 5000)).match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1];
  try { return new TextDecoder(cs || 'utf-8').decode(buf); } catch (e) { return new TextDecoder('utf-8').decode(buf); }
}
const unq = (s) => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?38;/g, '&');
function imgDe(x) {
  const m = x.match(/<media:content[^>]*url="([^"]+)"/i) || x.match(/<media:thumbnail[^>]*url="([^"]+)"/i) ||
    x.match(/<enclosure[^>]*url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i) || unq(x).match(/<img[^>]*src="([^"]+)"/i);
  return m ? unq(m[1]) : '';
}
function itens(xml) {
  return (xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []).map(x => ({
    t: tag(x, 'title'), link: tag(x, 'link'), data: new Date(tag(x, 'pubDate')), fonte: tag(x, 'source'), resumo: tag(x, 'description'), img: imgDe(x)
  })).filter(i => i.t && i.link && !isNaN(i.data));
}

// Link do Google Notícias -> link original da matéria
async function linkOriginal(gl) {
  const id = (gl.match(/\/articles\/([^?]+)/) || [])[1];
  if (!id) return gl;
  const html = await get(`https://news.google.com/rss/articles/${id}`, BROWSER);
  const sg = (html.match(/data-n-a-sg="([^"]+)"/) || [])[1], ts = (html.match(/data-n-a-ts="([^"]+)"/) || [])[1];
  if (!sg || !ts) return gl;
  const req = [[['Fbv4je', JSON.stringify(['garturlreq', [['X', 'X', ['X', 'X'], null, null, 1, 1, 'US:en', null, 1, null, null, null, null, null, 0, 1], 'X', 'X', 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0], id, +ts, sg]), null, 'generic']]];
  const r = await fetch('https://news.google.com/_/DotsSplashUi/data/batchexecute', { method: 'POST', signal: AbortSignal.timeout(20000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': BROWSER }, body: 'f.req=' + encodeURIComponent(JSON.stringify(req)) });
  const m = (await r.text()).match(/garturlres\\",\\"(https?:[^\\"]+)/);
  return m ? m[1] : gl;
}
// Foto de capa e resumo da página da matéria (og:image / og:description)
const meta = (html, p) => unq((html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)`, 'i')) ||
  html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i')) || [])[1]);
async function previa(n) {
  if (/news\.google\.com/.test(n.link)) n.link = await linkOriginal(n.link);
  if (n.img && n.resumo) return;
  const html = (await get(n.link, BROWSER)).slice(0, 300000);
  n.img = n.img || meta(html, 'og:image') || meta(html, 'twitter:image');
  n.resumo = n.resumo || ent(meta(html, 'og:description') || meta(html, 'description'));
}
async function emLotes(arr, fn, n = 6) { for (let i = 0; i < arr.length; i += n) await Promise.all(arr.slice(i, i + n).map(x => fn(x).catch(() => {}))); }
const temaDe = (txt, padrao) => (TEMAS.find(([, , re]) => re.test(txt)) || [padrao || 'Mercado'])[0];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').slice(0, 70);

async function noticias() {
  const limite = Date.now() - DIAS * 864e5, todas = [], erros = [];
  for (const [nome, q, re] of TEMAS) {
    try {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:3d')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
      for (const i of itens(await get(url)).slice(0, 25)) {
        let t = i.t, fonte = i.fonte;
        const m = t.match(/^(.*) - ([^-]+)$/); if (m) { t = m[1].trim(); fonte = fonte || m[2].trim(); }
        if (!PRECO.test(t)) continue;
        todas.push({ t, fonte: fonte || 'Google Notícias', link: i.link, data: i.data, tema: temaDe(t, re.test(t) ? nome : 'Mercado') });
      }
    } catch (e) { erros.push(nome + ': ' + e.message); }
  }
  for (const [fonte, url] of FEEDS) {
    try {
      for (const i of itens(await get(url))) {
        if (!PRECO.test(i.t)) continue;
        todas.push({ t: i.t, fonte, link: i.link, data: i.data, tema: temaDe(i.t + ' ' + i.resumo), resumo: i.resumo, img: i.img });
      }
    } catch (e) { erros.push(fonte + ': ' + e.message); }
  }
  const vistos = new Set();
  const lista = todas.filter(n => n.data.getTime() >= limite && n.data.getTime() <= Date.now() + 36e5)
    .sort((a, b) => b.data - a.data)
    .filter(n => { const k = norm(n.t); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .slice(0, MAX).map(n => ({ ...n, data: n.data.toISOString() }));
  return { lista, erros };
}

// Vídeos mais recentes do canal (RSS do YouTube: funciona a partir do servidor, ao contrário da página /live)
async function recentes(id) {
  const xml = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`);
  // Sem Shorts (vídeos curtos verticais): só vídeos e transmissões
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].filter(m => !/youtube\.com\/shorts\//.test(m[1])).map(m => ({
    v: (m[1].match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/) || [])[1], t: tag(m[1], 'title'), d: tag(m[1], 'published')
  })).filter(x => x.v && x.t).slice(0, 6);
}

async function aoVivo() {
  const out = [];
  for (const c of CANAIS) {
    const item = { ...c, live: null, video: '', titulo: '' };
    try {
      const html = await get(`https://www.youtube.com/channel/${c.id}/live`, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36');
      const can = (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/) || [])[1];
      if (!/"isLiveNow"/.test(html)) throw new Error('sem status'); // YouTube não respondeu de verdade: status desconhecido
      item.live = false;
      if (can && /"isLiveNow":true/.test(html)) {
        item.live = true; item.video = can;
        item.titulo = ent((html.match(/<meta name="title" content="([^"]*)"/) || [, ''])[1]);
      }
    } catch (e) { item.erro = e.message; }
    try { item.recentes = await recentes(c.id); } catch (e) { item.erroRss = e.message; }
    out.push(item);
  }
  return out;
}

const agora = new Date().toISOString();
let { lista, erros } = await noticias();
const antigo = existsSync('noticias.json') ? JSON.parse(readFileSync('noticias.json', 'utf8')) : null;
// Prévia (link original, foto e resumo): reaproveita o que já foi buscado nas rodadas anteriores
const PREV = 2; // aumente para refazer todas as prévias
const cache = new Map((antigo?.itens || []).filter(n => n.prev === PREV).map(n => [norm(n.t), n]));
for (const n of lista) { const c = cache.get(norm(n.t)); if (c) Object.assign(n, { link: c.link, img: c.img || n.img, resumo: c.resumo || n.resumo, prev: PREV }); }
await emLotes(lista.filter(n => !n.prev), async (n) => { await previa(n); n.prev = PREV; });
// Só veículos brasileiros ou .com/.org/.net (descarta sites de outros países, como .vn, .pt, .ar)
lista = lista.filter(n => { try { const tld = new URL(n.link).hostname.split('.').pop(); return tld === 'br' || tld.length > 2; } catch (e) { return false; } });
for (const n of lista) {
  n.img = /^https:\/\//.test(n.img || '') ? n.img : '';
  n.resumo = (n.resumo || '').replace(/\s*(The post|O post) .*$/i, '').replace(/\s*\[(…|\.\.\.)\]\s*$/, '…');
  if (n.resumo.length > 300) n.resumo = n.resumo.slice(0, 297).replace(/\s+\S*$/, '') + '…';
  if (norm(n.resumo).startsWith(norm(n.t).slice(0, 40))) n.resumo = ''; // resumo que só repete o título
}
console.log(`Prévias: ${lista.filter(n => n.img).length} com foto, ${lista.filter(n => n.resumo).length} com resumo, ${lista.filter(n => !/news\.google/.test(n.link)).length} com link original`);
// Se todas as fontes falharem, mantém as notícias anteriores em vez de apagar a aba
if (lista.length || !antigo) writeFileSync('noticias.json', JSON.stringify({ atualizado: agora, itens: lista, erros }, null, 1));
writeFileSync('aovivo.json', JSON.stringify({ atualizado: agora, canais: await aoVivo() }, null, 1));
console.log(`Notícias: ${lista.length} · erros: ${erros.join(' | ') || 'nenhum'}`);
