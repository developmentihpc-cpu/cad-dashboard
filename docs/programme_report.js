/* programme_report.js — "Active programmes and investment" report, as PDF or Word.
 *
 * A visual briefing: every page leads with its message, then a chart, then a few short points.
 *   page 1      title page
 *   page 2      summary: main message, what we did, reports read, programmes by sector, key facts
 *   part 1      Active programmes: what funders publish (docs/data/programmes/{ISO3}.json), the studied programmes compared, one page each
 *   part 2      Country needs: one page a sector (two charts, the programmes at work, where money would help)
 *   part 3      Where a new funder adds most
 *   last page   who we looked at and the reports read
 * Each part opens with a full-page title that lists its pages.
 *
 * The wording comes from digest.brief in docs/data/digests/{ISO3}.json. The long research text in the same file is kept as the
 * record behind it and is not printed.
 *
 * buildProgrammeReport({ country, digest, register, fmt: 'pdf' | 'docx' }) → Blob
 * PrPen draws everything in mm over jsPDF. The same drawing code also runs on a canvas (PrCanvas), which gives the charts as pictures
 * for Word, so both files show identical charts. Text is real text in both. Icons come from repIcons() in index.html.
 * English only for now: all fixed wording is in PR_T so an Arabic set can be added.
 */
'use strict';

const PR_DOCX_URL = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';
// ODA brand colours (v1.3): deep blue for bands, titles and charts (user request, not the near-black ink), gold as the one accent, cream for numbers on deep blue and cream behind recommendations, status ramp for verdicts
const PR_C = { DEEP:'2F586E', RULE:'678CA5', GOLD:'AD833B', LINK:'2F586E', TILE:'F4F5F7', LINE:'E2E2E2', TEXT:'1A2B3D', MUTE:'4A4F54', BLUE:'2F586E', PALE:'AEC8D8', TRACK:'E5EDF2', WHITE:'FFFFFF', SOFT:'F1E7D6', SKY:'CBDCE6', good:'2F7D5C', mixed:'C28A2C', early:'8A9099', poor:'B14545' };
const PR_TICON = { good:'check', mixed:'trend', early:'clock', poor:'alert' };

const PR_T = {
  running: c => c.toUpperCase() + '  ·  ACTIVE PROGRAMMES AND INVESTMENTS',
  foot: d => 'Summaries in our own words; the links lead to the originals  ·  Sources read ' + d,
  title: c => c + ' active programmes and investments', coverT: 'Active programmes and investments', sumT: 'Summary', readT: n => 'The ' + n + ' main reports we read',
  tone: { good:'Working well', mixed:'Mixed results', early:'Too early to judge', poor:'Far behind' },
  didT: 'What we did', boardT: n => 'The ' + n + ' programmes we studied', factsT: 'Key facts to know', 
  found: [n => n + ' programmes', v => 'are active. Funders publish ' + v + ' of commitments to them.'], studied: [n => n + ' programmes', v => 'studied in depth. They cover every sector and are worth ' + v + '.'], bigSector: v => 'is the largest sector, with ' + v + ' of commitments', bigFunder: v => 'is the largest funder, with ' + v + ' of commitments',
  parts: [['Active programmes', 'What funders publish, and a closer look at the programmes that matter most.'], ['Country needs', 'What the evidence says, sector by sector, and which programmes are already at work.'], ['Funding opportunities', 'The gaps that the published results point to.']],
  today: 'Today', cols: ['Programme', 'Funder', 'Total funding', 'Share paid out', 'Start to end'], notPub: 'Not published', page: p => 'Page ' + p,
  openT: 'Where a new funder adds most', openS: 'Six gaps that the published results point to, and how to fill each one.', how: 'How', leave: 'Leave to others', commonT: 'What the programmes that work have in common',
  source: 'Source: ', workT: 'Programmes at work', gapT: 'Where more money would help', funding: (n, v) => 'Funders publish ' + n + ' active programmes here, worth ' + v,
  srcPT: 'Sources', srcPS: 'Who we looked at, and the reports behind these pages.',
  srcT: 'The reports behind these pages', srcCols: ['Report', 'Organisation', 'Date', 'Reliability'],
  what: 'What it is', facts: 'Key facts', steps: 'Timeline: done and still to come', good: 'What it has achieved', watch: 'What to watch', datesT: 'Colour of the start to end bars:', join: 'Aligned programme or investment opportunities', sources: 'Sources: ',
  whyT: n => 'Why we studied these ' + n + ' programmes', whyS: 'We chose them to cover every sector, not by size alone.', howT: 'How we chose them', cmpT: n => 'How they compare with the ' + n + ' largest programmes on page 4', leftT: 'What we left out, and why', leftCols: ['Programme', 'Why', 'In short'],
  cTitle: 'All active programmes reported by funders', cBigT: n => 'The ' + n + ' largest active programmes', cSub: (n, d) => 'What funders publish in the IATI and World Bank databases, collected on ' + d + '.',
  cTiles: ['active programmes published', 'in published commitments, before removing overlaps', 'largest sector by commitments', 'largest reporting funder'],
  cSector: 'Commitments by sector, US$ million', cFunders: 'Commitments by funder, US$ million',
  cNote: 'Read with care: these entries are not checked one by one. Joint programmes can be counted twice, many Gulf and private investments are missing, and some United States entries may have ended in 2025. “Spent” is the share of the commitment paid out so far; a dash means no spending is published yet. The total of these entries and the total of the programmes we studied are two separate counts.',
  cCols: ['Programme', 'Funder', 'Sector', 'US$M', 'Spent', 'Ends'],
};
const PR_ROWS = 15;                                       // programmes listed from the register
// OECD-DAC sector groups, as used by IATI
const PR_DAC = { 111:'Education', 112:'Basic education', 113:'Secondary education and skills', 114:'Higher education', 121:'Health', 122:'Basic health', 123:'Non-communicable diseases', 130:'Reproductive health',
  140:'Water and sanitation', 151:'Government and public finance', 152:'Peace and security', 160:'Social protection and services', 210:'Transport', 220:'Digital and communications', 230:'Energy', 231:'Energy policy and efficiency', 232:'Renewable energy', 233:'Power generation',
  234:'Power generation', 235:'Power generation', 236:'Power networks', 240:'Banking and finance', 250:'Business support', 311:'Agriculture', 312:'Forestry', 313:'Fishing', 321:'Industry', 322:'Mining', 323:'Construction', 331:'Trade policy', 332:'Tourism',
  410:'Environment', 430:'Multi-sector', 510:'Budget support', 520:'Food assistance', 530:'Commodity aid', 600:'Debt relief', 720:'Emergency response', 730:'Reconstruction', 740:'Disaster preparedness', 910:'Administration', 930:'Refugees in donor countries', 998:'Not specified' };
const PR_FUNDER = [[/European Commission/i, 'European Union'], [/BMZ|Federal Ministry for Economic Cooperation/i, 'Germany (BMZ)'], [/Federal Foreign Office/i, 'Germany (Foreign Office)'], [/^GIZ|Internationale Zusammenarbeit/i, 'Germany (GIZ)'], [/U\.?S\.? Agency for International/i, 'United States (USAID)'],
  [/Department of State/i, 'United States (State)'], [/^United States|U\.?S\.? Department/i, 'United States'], [/FCDO|UK - Foreign/i, 'United Kingdom'], [/^AFD|Agence fran/i, 'France (AFD)'], [/DFATD|Global Affairs Canada/i, 'Canada'], [/Swiss Agency|SDC/, 'Switzerland'], [/World Food Programme/i, 'WFP'], [/UNHCR|Commissioner for Refugees/i, 'UNHCR'],
  [/UNICEF/i, 'UNICEF'], [/Netherlands/i, 'Netherlands'], [/Sida|Sweden/i, 'Sweden'], [/Norad|Norw/i, 'Norway'], [/Denmark|Danida/i, 'Denmark'], [/AICS|Italian/i, 'Italy'], [/JICA|Japan/i, 'Japan'], [/KOICA|Korea/i, 'Korea'], [/DFAT|Australia/i, 'Australia'], [/Spain|AECID/i, 'Spain'],
  [/African Development Bank/i, 'African Development Bank'], [/Asian Development Bank/i, 'Asian Development Bank'], [/Reconstruction and Development \(EBRD|European Bank for/i, 'EBRD'], [/Global Fund/i, 'Global Fund'], [/Gavi/i, 'Gavi'], [/Islamic Development/i, 'Islamic Development Bank'], [/International Fund for Agri/i, 'IFAD'], [/International Finance Corp/i, 'IFC'],
  [/United Nations Development Programme/i, 'UNDP'], [/United Nations Population/i, 'UNFPA'], [/Food and Agriculture/i, 'FAO'], [/World Health Org/i, 'WHO'], [/International Labour/i, 'ILO'], [/Trust Funds/i, 'World Bank trust funds']];
const prFunder = f => { const m = PR_FUNDER.find(([re]) => re.test(f)); return m ? m[1] : String(f || '').replace(/\s*\([^)]*\)\s*$/, ''); };
const prUsd = v => v >= 1e9 ? 'US$' + (v / 1e9).toFixed(1).replace(/\.0$/, '') + 'bn' : 'US$' + Math.round(v / 1e6).toLocaleString('en-US') + 'M';
const prDate = iso => { const d = new Date(iso + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }); };
const prMonth = iso => { const d = new Date(iso + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { month:'short', year:'numeric', timeZone:'UTC' }); };
// The register (Part C) in display form: same sector or funder names added together. names = digest wording for titles published in
// another language. A zero spend shows as –: some funders publish payments late or only on the contracts underneath.
function prRegister(reg, names) {
  if (!reg || !(reg.rows || []).length) return null;
  const merge = (list, name) => { const m = new Map(); list.forEach(([k, n, usd]) => { const l = name(k), c = m.get(l) || [l, 0, 0]; c[1] += n; c[2] += usd; m.set(l, c); }); return [...m.values()].sort((a, b) => b[2] - a[2]); };
  const sectors = merge(reg.sectors || [], k => PR_DAC[k] || 'Other'), funders = merge(reg.funders || [], prFunder);
  const title = t => { t = String(t); return t === t.toUpperCase() && t.length > 12 ? t.charAt(0) + t.slice(1).toLowerCase() : t; };
  return { asOf: reg.asOf, count: reg.count, total: reg.total, sectors, funders, dac: reg.sectors || [],
    tiles: [String(reg.count), prUsd(reg.total), sectors[0][0], funders[0][0]].map((v, i) => [v, PR_T.cTiles[i]]),
    chart: { title: PR_T.cSector, bars: sectors.slice(0, 9).map(s => [s[0], Math.round(s[2] / 1e6), 0]), unit:'' },
    rows: reg.rows.map(r => ({ title: (names || {})[r.id] || title(r.title), funder: prFunder(r.funder), sector: PR_DAC[r.dac] || '', usd: Math.round(r.usd / 1e6).toLocaleString('en-US'),
      spent: !r.spent ? '–' : 100 * r.spent / r.usd < 1 ? '<1%' : Math.min(100, Math.round(100 * r.spent / r.usd)) + '%', end: prMonth(r.end), link: r.link })) };
}
const prCut = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
// source links by publisher; several pages of one publisher are numbered
const PR_SITES = [['worldbank.org', 'World Bank'], ['imf.org', 'IMF'], ['ifc.org', 'IFC'], ['miga.org', 'MIGA'], ['unhcr.org', 'UNHCR'], ['wfp.org', 'WFP'], ['unicef.org', 'UNICEF'], ['ifad.org', 'IFAD'], ['europa.eu', 'European Union'], ['mcc.gov', 'US MCC'], ['petra.gov.jo', 'Petra news agency'], ['jordantimes.com', 'Jordan Times'], ['railwaygazette.com', 'Railway Gazette']];
const prSources = links => { const name = u => { const h = u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], m = PR_SITES.find(([s]) => h === s || h.endsWith('.' + s)); return m ? m[1] : h; }, all = links.map(name), n = {};
  return links.map((u, i) => { const h = all[i]; n[h] = (n[h] || 0) + 1; return [h + (all.filter(x => x === h).length > 1 ? ' ' + n[h] : ''), u]; }); };
const prMY = iso => prMonth(iso + '-15');
const prYear = iso => { const [y, m] = iso.split('-').map(Number); return y + (m - 0.5) / 12; };
const prTone = t => PR_C[t] || PR_C.mixed;

async function buildProgrammeReport(opts) {
  const D = opts.digest, B = D.brief, reg = prRegister(opts.register, D.names);
  if (!B) throw new Error('The report content for this country is not ready yet');
  const R = D.reports;
  // programmes are listed by sector, in the order of the needs pages, and carry the icon of their sector
  const secOf = id => B.sectors.find(s => s.programmes.includes(id)) || {}, inSec = B.sectors.flatMap(s => s.programmes), D1 = D.programmes;
  const P = [...inSec.map(id => D1.find(p => p.id === id)).filter(Boolean), ...D1.filter(p => !inSec.includes(p.id))].map((p, i) => { const s = secOf(p.id), b = B.programmes[p.id]; return { p, b: Object.assign({}, b, { icon: s.icon || b.icon }), sector: s.name || '', n: i + 1 }; });
  // page numbers: cover, summary, then each part after its title page
  let pg = 4; const regPage = reg ? pg++ : 0, leftPage = pg++; P.forEach(x => { x.page = pg++; });
  const src = v => { if (Array.isArray(v)) return v; const r = R.find(q => q.id === v); return [r.org + ', ' + r.year, r.links[0]]; }, needPage = pg++;
  const S = B.sectors.map(s => { const d = reg ? reg.dac.filter(q => s.dac.includes(String(q[0]))) : [], n = d.reduce((a, q) => a + q[1], 0), v = d.reduce((a, q) => a + q[2], 0);
    return Object.assign({}, s, { page: pg++, charts: s.charts.map(c => Object.assign({}, c, { src: src(c.src) })), list: s.programmes.map(id => P.find(x => x.p.id === id)).filter(Boolean), funding: n ? PR_T.funding(n, prUsd(v)) : '' }); });
  const openDiv = pg++, openPage = pg++, srcPage = pg, part = (i, page, items) => ({ n: i + 1, t: PR_T.parts[i][0], s: PR_T.parts[i][1], page, items });
  const parts = [part(0, 3, [...(reg ? [{ icon:'trend', t: PR_T.cTitle, page: regPage }] : []), { icon:'check', t: PR_T.whyT(P.length), page: leftPage }, ...P.map(x => ({ icon: x.b.icon, t: x.p.name, page: x.page }))]),
    part(1, needPage, S.map(s => ({ icon: s.icon, t: s.name, page: s.page }))), part(2, openDiv, [{ icon:'coins', t: PR_T.openT, page: openPage }])];
  const steps = [['landmark', ...B.explored], ...(reg ? [['trend', PR_T.found[0](reg.count), PR_T.found[1](prUsd(reg.total))]] : []), ['check', PR_T.studied[0](P.length), PR_T.studied[1](B.studiedUsd)]];
  const facts = [...(reg ? [['coins', reg.funders[0][0], PR_T.bigFunder(prUsd(reg.funders[0][2]))], ['building', reg.sectors[0][0], PR_T.bigSector(prUsd(reg.sectors[0][2]))]] : []), ...B.keyFacts];
  const year = new Date(prLastDay(D.asOf) + (/^\d{4}-\d\d-\d\d$/.test(D.asOf) ? 'T12:00:00Z' : '')).getFullYear() || new Date().getFullYear();
  const icons = {}; if (typeof repIcons === 'function') for (const c of ['FFFFFF', PR_C.DEEP, PR_C.GOLD, PR_C.BLUE]) icons[c] = await repIcons(c).catch(() => ({}));
  const reads = R.map(x => ({ t: B.reading[x.id][0], s: x.org + ', ' + x.year + '  ·  ' + B.reading[x.id][1], link: x.links[0] }));
  const ctx = { reads, country: opts.country, D, B, R, P, reg, icons, S, parts, steps, facts, srcPage, asOf: D.asOf, from: year - 6, to: Math.min(year + 11, Math.max(...P.map(x => +x.b.end.slice(0, 4)))) + 1,
    now: year + (new Date().getFullYear() === year ? new Date().getMonth() / 12 : 0.9), maxUsd: Math.max(...P.map(x => x.b.usd)) };
  const fonts = await prLoadFonts();
  return opts.fmt === 'docx' ? prDocx(ctx) : prPdf(ctx, fonts);
}

// ═══════════════════════════════ Drawing ═══════════════════════════════
let _prFonts = null;
function prLoadFonts() {
  const one = f => Promise.race([fetch('fonts/' + f).then(r => { if (!r.ok) throw new Error('Report font missing'); return r.arrayBuffer(); }), new Promise((_, no) => setTimeout(() => no(new Error('The report font took too long to load')), 30000))])
    .then(buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); });
  if (!_prFonts) _prFonts = Promise.all([one('DejaVuSans.ttf'), one('DejaVuSans-Bold.ttf')]).catch(e => { _prFonts = null; throw e; });
  return _prFonts;
}

// A small drawing layer over jsPDF. Positions in mm, sizes in points; k.dry only measures.
class PrPen {
  constructor(doc) { this.d = doc; this.L = 15; this.R = 195; this.W = 180; this.top = 13; this.bottom = 280; this.s = 1; this.dry = false; }
  font(size, bold) { this.d.setFont('dv', bold ? 'bold' : 'normal'); this.d.setFontSize(size); }
  width(t, size, bold) { this.font(size, bold); return this.d.getTextWidth(t); }
  rgb(hex) { return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)); }
  rect(x, y, w, h, hex) { if (this.dry) return; this.d.setFillColor(...this.rgb(hex)); this.d.rect(x, y, w, h, 'F'); }
  line(x1, y, x2, hex, w) { if (this.dry) return; this.d.setDrawColor(...this.rgb(hex)); this.d.setLineWidth(w || 0.2); this.d.line(x1, y, x2, y); }
  put(t, x, y, size, bold, hex) { if (this.dry) return; this.font(size, bold); this.d.setTextColor(...this.rgb(hex || PR_C.TEXT)); this.d.text(t, x, y); }
  // Wrapped text. t = string or runs [[text, bold?], …]. y is the top of the block. Returns the y under it.
  text(t, x, y, w, size, o) {
    o = o || {}; const runs = Array.isArray(t) ? t : [[t, o.bold]], lh = size * 0.3528 * (o.lh || 1.36);
    const lines = [[]]; let cw = 0;
    runs.forEach(([txt, b]) => (String(txt).match(/\S+\s*|\s+/g) || []).forEach(tok => {
      let tw = this.width(tok, size, b); const bare = this.width(tok.trimEnd(), size, b);
      if (cw && cw + bare > w) { lines.push([]); cw = 0; if (!tok.trim()) return; }
      lines[lines.length - 1].push([tok, !!b, cw]); cw += tw;
    }));
    const n = o.max ? Math.min(o.max, lines.length) : lines.length;
    lines.slice(0, n).forEach((l, i) => {
      const segs = []; l.forEach(([tok, b, at]) => { const p = segs[segs.length - 1]; if (p && p[1] === b) p[0] += tok; else segs.push([tok, b, at]); });
      const lw = l.length ? l[l.length - 1][2] + this.width(l[l.length - 1][0].trimEnd(), size, l[l.length - 1][1]) : 0, dx = o.align === 'right' ? w - lw : 0;
      segs.forEach(([s, b, at]) => this.put(s.trimEnd(), x + dx + at, y + lh * (i + 0.5) + size * 0.3528 * 0.36, size, b, o.color));
    });
    this.lines = n;
    return y + n * lh;
  }
  head(t, x, y, w) { return this.text(t, x, y + 1.6 * this.s, w, 10.2 * this.s, { bold:true, color: PR_C.DEEP }) + 0.5 * this.s; }
  para(t, x, y, w) { return this.text(t, x, y, w, 8.8 * this.s); }
  bullets(list, x, y, w) {
    const z = 8.8 * this.s;
    list.forEach(b => { this.rect(x + 0.2, y + z * 0.3528 * 0.46, 1.5, 1.5, PR_C.TEXT); y = this.text(Array.isArray(b) ? [[b[0] + ' ', 1], [b[1]]] : b, x + 4.2, y, w - 4.2, z) + 0.8 * this.s; });
    return y;
  }
  // cols: [{ w, t: heading, bold?, color?, align? }], rows: arrays of strings or { t, link }
  table(cols, rows, x, y, o) {
    o = o || {}; const z = (o.size || 7.8) * this.s, pad = 1.3 * this.s, W = cols.reduce((a, c) => a + c.w, 0);
    const header = () => { const hh = z * 0.3528 * 1.36 + pad * 1.7; this.rect(x, y, W, hh, PR_C.DEEP); let cx = x;
      cols.forEach(c => { if (c.t) this.text(c.t, cx + 1.5, y + pad * 0.85, c.w - 3, z, { bold:true, color: PR_C.WHITE, align: c.align, max: 1 }); cx += c.w; }); y += hh; };
    header();
    rows.forEach((r, ri) => {
      const was = this.dry, cell = (c, i) => typeof r[i] === 'object' && r[i] ? r[i].t : r[i] == null ? '' : String(r[i]);
      const lay = (dry) => { this.dry = was || dry; let cx = x, h = 0;
        cols.forEach((c, i) => { const e = this.text(cell(c, i), cx + 1.5, y + pad * 0.8, c.w - 3, z, { bold: c.bold, color: c.color, align: c.align, max: o.max }) - y + pad * 0.8; h = Math.max(h, e); cx += c.w; });
        this.dry = was; return h; };
      const h = lay(true);
      if (o.onPage && y + h > this.bottom) { o.onPage(); y = this.top + 5; header(); }
      if (ri % 2) this.rect(x, y, W, h, PR_C.TILE);
      lay(false); this.line(x, y + h, x + W, PR_C.LINE, 0.2);
      if (!this.dry) { let cx = x; cols.forEach((c, i) => { const v = typeof r[i] === 'object' && r[i] || {}; if (v.link) this.d.link(cx, y, c.w, h, { url: v.link }); if (v.page) this.d.link(x, y, W, h, { pageNumber: v.page }); cx += c.w; }); }
      y += h;
    });
    return y;
  }
  icon(ctx, key, x, y, z, color) { const p = (ctx.icons[color] || {})[key]; if (p && !this.dry) this.d.addImage(p, 'PNG', x, y, z, z, key + color, 'FAST'); }
  badge(ctx, key, x, y, z, hex) { this.rect(x, y, z, z, hex); this.icon(ctx, key, x + z * 0.2, y + z * 0.2, z * 0.6, PR_C.WHITE); }
  poly(pts, hex) { if (this.dry) return; this.d.setFillColor(...this.rgb(hex)); this.d.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'F', true); }
  seg(x1, y1, x2, y2, hex, w) { if (this.dry) return; this.d.setDrawColor(...this.rgb(hex)); this.d.setLineWidth(w); this.d.line(x1, y1, x2, y2); }
  dot(x, y, r, hex) { if (this.dry) return; this.d.setFillColor(...this.rgb(hex)); this.d.circle(x, y, r, 'F'); }
  mid(t, cx, y, size, bold, hex) { this.put(t, cx - this.width(t, size, bold) / 2, y, size, bold, hex); }
  // largest size up to z at which t fits in w
  fitZ(t, w, z, bold, min) { while (z > (min || 6) && this.width(t, z, bold) > w) z -= 0.25; return z; }

  // ring with the share in the middle and its label underneath
  ring(g, x, y, w, h, hex) {
    const r = Math.min(w / 2 - 2, (h - 11) / 2), cx = x + w / 2, cy = y + r + 0.5, ri = r * 0.68, arc = (a, b, c) => { const p = [], n = Math.max(2, Math.ceil((b - a) * 72)); for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * 2 * Math.PI - Math.PI / 2; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
      for (let i = n; i >= 0; i--) { const t = (a + (b - a) * i / n) * 2 * Math.PI - Math.PI / 2; p.push([cx + ri * Math.cos(t), cy + ri * Math.sin(t)]); } this.poly(p, c); };
    arc(0, 0.9999, PR_C.TRACK); if (g[0] > 0) arc(0, Math.min(0.9999, g[0] / 100), hex || PR_C.BLUE);
    const z = this.fitZ(g[1], ri * 1.7, 15, true); this.mid(g[1], cx, cy + z * 0.127, z, true, PR_C.DEEP);
    let yy = cy + r + 1.4; this.wrap(g[2], w - 1, 7.3).slice(0, 2).forEach(l => { this.mid(l, cx, yy + 2.6, 7.3, false, PR_C.MUTE); yy += 3.5; });
  }
  wrap(t, w, z, bold) { const out = []; let c = ''; String(t).split(' ').forEach(s => { const n = c ? c + ' ' + s : s; if (c && this.width(n, z, bold) > w) { out.push(c); c = s; } else c = n; }); return c ? out.concat(c) : out; }

  // A chart inside the box x, y, w, h. v = { type: bars | cols | pairs | lines | steps, title, unit, items … }; item = [label, value, highlight, text?]
  visual(v, x, y, w, h) {
    const C = PR_C, z = 7.6, tz = 8.2; this.put(v.title, x, y + 3.2, this.fitZ(v.title, w - (v.legend ? this.width(v.legend.join(''), 7.3) + 18 : 0), tz, true), true, C.TEXT); const top = y + 6, H = h - 6, lab = it => it[3] || prVal(it[1], v.unit);
    if (v.type === 'bars') {
      const n = v.items.length, rh = Math.min(11.5, H / n), bh = Math.min(6, rh * 0.6), lw = Math.min(w * 0.46, Math.max(...v.items.map(i => this.width(i[0], z))) + 2.5), vw = Math.max(...v.items.map(i => this.width(lab(i), z, true))) + 2, bw = w - lw - vw;
      const max = v.progress ? 100 : Math.max(...v.items.map(i => i[1])) || 1;
      v.items.forEach((it, i) => { const cy = top + rh * (i + 0.5), b = Math.min(1, it[1] / max) * bw, lz = this.fitZ(it[0], lw - 2, z);
        this.put(it[0], x, cy + lz * 0.127, lz, false, C.TEXT); if (v.progress) this.rect(x + lw, cy - bh / 2, bw, bh, C.TRACK);
        if (it[1] > 0) this.rect(x + lw, cy - bh / 2, Math.max(0.5, b), bh, it[2] ? C.GOLD : C.BLUE);
        this.put(lab(it), v.progress ? x + lw + bw + 1.5 : x + lw + b + 1.5, cy + z * 0.127, z, true, C.DEEP); });
    } else if (v.type === 'cols') {
      const n = v.items.length, cw = w / n, bw = Math.min(17, cw * 0.56), max = Math.max(...v.items.map(i => i[1])) || 1, base = top + H - 4.6, ph = H - 4.6 - 5;
      v.items.forEach((it, i) => { const cx = x + cw * (i + 0.5), b = ph * it[1] / max; this.rect(cx - bw / 2, base - b, bw, b, it[2] ? C.GOLD : C.BLUE); this.mid(lab(it), cx, base - b - 1.3, 8.4, true, C.DEEP); this.mid(it[0], cx, base + 3.8, z, false, C.TEXT); });
      this.line(x, base, x + w, C.LINE, 0.25);
    } else if (v.type === 'pairs') {
      const hue = i => i === v.hi ? C.GOLD : C.PALE; let lx = x + w; [1, 0].forEach(i => { lx -= this.width(v.legend[i], 7.3); this.put(v.legend[i], lx, y + 3.1, 7.3, false, C.TEXT); lx -= 4; this.rect(lx, y + 0.6, 2.8, 2.8, hue(i)); lx -= 4; });
      const n = v.items.length, gh = Math.min(19, H / n), bh = Math.min(6, gh * 0.36), lw = Math.max(...v.items.map(i => this.width(i[0], z))) + 3, max = Math.max(...v.items.map(i => Math.max(i[1], i[2]))), bw = w - lw - Math.max(...v.items.map(i => this.width(prVal(Math.max(i[1], i[2]), v.unit), z, true))) - 2;
      v.items.forEach((it, i) => { const cy = top + gh * (i + 0.5); this.put(it[0], x, cy + z * 0.127, z, false, C.TEXT);
        [0, 1].forEach(j => { const yy = j ? cy + 0.2 : cy - 0.2 - bh, b = bw * it[1 + j] / max; this.rect(x + lw, yy, b, bh, hue(j)); this.put(prVal(it[1 + j], v.unit), x + lw + b + 1.4, yy + bh / 2 + z * 0.127, z, true, j === v.hi ? C.DEEP : C.MUTE); }); });
    } else if (v.type === 'lines') {
      const lw = Math.max(...v.series.map(s => this.width(s[0], z, true))) + 4, pw = w - lw - 8, base = top + H - 5, ph = H - 11, a = v.x[0], b = v.x[v.x.length - 1], max = Math.max(...v.series.flatMap(s => s[1]));
      const X = t => x + 5 + pw * (t - a) / (b - a), Y = q => base - ph * q / max; this.line(x, base, X(b) + 3, C.LINE, 0.25); v.x.forEach(t => this.mid(String(t), X(t), base + 3.8, z, false, C.TEXT));
      v.series.forEach(s => { const c = s[2] ? C.GOLD : C.BLUE; s[1].forEach((q, i) => { if (i) this.seg(X(v.x[i - 1]), Y(s[1][i - 1]), X(v.x[i]), Y(q), c, 0.8); }); s[1].forEach((q, i) => this.dot(X(v.x[i]), Y(q), 1.2, c));
        const e = s[1][s[1].length - 1]; this.put(prVal(e, v.unit), X(b) + 2.6, Y(e) + 0.2, 9, true, C.DEEP); this.put(s[0], X(b) + 2.6, Y(e) + 3.6, 7.2, false, C.TEXT); });
      this.mid(prVal(v.series[0][1][0], v.unit), X(a), Y(v.series[0][1][0]) - 2.4, 8, true, C.DEEP);
    } else if (v.type === 'steps') {
      const n = v.items.length, cw = w / n, cy = top + Math.min(17, H * 0.42), cx = i => x + cw * (i + 0.5);
      v.items.forEach((it, i) => { if (i) this.seg(cx(i - 1), cy, cx(i), cy, it[2] ? C.BLUE : C.LINE, 0.9); });
      v.items.forEach((it, i) => { this.dot(cx(i), cy, 2.7, it[2] ? C.BLUE : C.LINE); if (!it[2]) this.dot(cx(i), cy, 1.8, C.WHITE); else { this.seg(cx(i) - 1.1, cy + 0.1, cx(i) - 0.3, cy + 0.9, C.WHITE, 0.5); this.seg(cx(i) - 0.3, cy + 0.9, cx(i) + 1.2, cy - 0.8, C.WHITE, 0.5); }
        this.mid(it[0], cx(i), cy - 4.6, 8, true, C.DEEP); this.wrap(it[1], cw - 3, 7.4).forEach((l, j) => this.mid(l, cx(i), cy + 6.8 + j * 3.6, 7.4, false, C.TEXT)); });
    }
  }
  // one row of the overview: verdict and three bars, 7.6 mm high
  chip(t, x, y, w) { const s = PR_T.tone[t], z = this.fitZ(s, w - 2.5, 6.8, true); this.rect(x, y, w, 4.8, PR_C.WHITE); this.rect(x, y, 1.1, 4.8, prTone(t)); this.mid(s, x + w / 2 + 0.5, y + 2.4 + z * 0.127, z, true, PR_C.DEEP); }
  size(b, max, x, y, w) { this.put('US$' + (b.usd >= 1000 ? (b.usd / 1000).toFixed(1).replace(/\.0$/, '') + 'bn' : b.usd + 'M') + (b.usdNote ? ' ' + b.usdNote : ''), x, y + 3.2, 7.8, true, PR_C.DEEP); this.rect(x, y + 4.6, Math.max(0.5, w * b.usd / max), 2.3, PR_C.BLUE); }
  paid(b, x, y, w) { if (b.paid == null) { this.put(PR_T.notPub, x, y + 4.8, 6.8, false, PR_C.MUTE); return; }
    this.put(prVal(b.paid, '%') + (b.paidNote ? ' ' + b.paidNote : ''), x, y + 3.2, 7.8, true, PR_C.DEEP); this.rect(x, y + 4.6, w, 2.3, PR_C.TRACK); this.rect(x, y + 4.6, Math.max(0.5, w * b.paid / 100), 2.3, PR_C.BLUE); }
  span(ctx, b, hex, x, y, w) { const X = t => x + w * Math.max(0, Math.min(1, (t - ctx.from) / (ctx.to - ctx.from))), a = prYear(b.start), e = prYear(b.end);
    this.rect(x, y + 4.6, w, 2.3, PR_C.TRACK); this.rect(X(a), y + 4.6, X(e) - X(a), 2.3, hex); this.rect(X(ctx.now) - 0.2, y + 3.9, 0.4, 3.7, PR_C.TEXT);
    this.put(b.start.slice(0, 4) + '–' + b.end.slice(0, 4), x, y + 3.2, 7.4, true, PR_C.DEEP); }
}
// The jsPDF calls PrPen uses, on a canvas: gives the same drawing as a picture for Word
class PrCanvas {
  constructor(w, h, k) { this.k = k || 11; this.c = document.createElement('canvas'); this.c.width = Math.max(1, Math.round(w * this.k)); this.c.height = Math.max(1, Math.round(h * this.k)); this.g = this.c.getContext('2d'); this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, this.c.width, this.c.height); this.z = 8; this.b = ''; }
  f() { this.g.font = this.b + this.z * 0.3528 * this.k + 'px PrDejaVu, Verdana, sans-serif'; }
  setFont(n, s) { this.b = s === 'bold' ? 'bold ' : ''; this.f(); } setFontSize(z) { this.z = z; this.f(); } getTextWidth(t) { return this.g.measureText(t).width / this.k; }
  setFillColor(r, g, b) { this.fill = `rgb(${r},${g},${b})`; } setDrawColor(r, g, b) { this.str = `rgb(${r},${g},${b})`; } setTextColor(r, g, b) { this.txt = `rgb(${r},${g},${b})`; } setLineWidth(w) { this.lw = w; }
  rect(x, y, w, h) { const k = this.k; this.g.fillStyle = this.fill; this.g.fillRect(x * k, y * k, w * k, h * k); }
  line(a, b, c, d) { const k = this.k, g = this.g; g.strokeStyle = this.str; g.lineWidth = this.lw * k; g.beginPath(); g.moveTo(a * k, b * k); g.lineTo(c * k, d * k); g.stroke(); }
  lines(ds, x, y) { const k = this.k, g = this.g; g.fillStyle = this.fill; g.beginPath(); g.moveTo(x * k, y * k); ds.forEach(([dx, dy]) => { x += dx; y += dy; g.lineTo(x * k, y * k); }); g.closePath(); g.fill(); }
  circle(x, y, r) { const k = this.k, g = this.g; g.fillStyle = this.fill; g.beginPath(); g.arc(x * k, y * k, r * k, 0, 2 * Math.PI); g.fill(); }
  text(t, x, y) { this.f(); this.g.fillStyle = this.txt; this.g.fillText(t, x * this.k, y * this.k); }
  link() {} addImage() {}
}
const prVal = (v, unit) => { const n = Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }), u = String(unit || '').trim(), m = u.match(/^(US[$]|EUR|JO?D) ?(M|bn)?$/);
  return u === '%' ? n + '%' : m ? m[1] + (m[1] === 'US$' ? '' : ' ') + n + (m[2] || '') : u ? n + ' ' + u : n; };

// ═══════════════════════════════ PDF ═══════════════════════════════
async function prPdf(ctx, fonts) {
  const { jsPDF } = await Promise.race([pdfLoadJsPDF(), new Promise((_, no) => setTimeout(() => no(new Error('The PDF library took too long to load')), 30000))]);
  const doc = new jsPDF({ unit:'mm', format:'a4', compress:true });
  doc.addFileToVFS('dv.ttf', fonts[0]); doc.addFont('dv.ttf', 'dv', 'normal');
  doc.addFileToVFS('dvb.ttf', fonts[1]); doc.addFont('dvb.ttf', 'dv', 'bold');
  doc.setProperties({ title: PR_T.title(ctx.country), subject:'Active programmes and investment', creator:'Country Needs Dashboard' });
  const k = new PrPen(doc), { P } = ctx; let first = true;
  const page = () => { if (!first) doc.addPage(); first = false; prPdfFrame(k, ctx, doc.getNumberOfPages()); };
  const head = (t, s) => { let y = k.text(t, k.L, k.top, k.W, 16, { bold:true, color: PR_C.DEEP }); y = k.text(s, k.L, y + 0.2, k.W, 8.6, { color: PR_C.MUTE }) + 1.5; k.rect(k.L, y, k.W, 0.5, PR_C.GOLD); return y + 3.5; };
  const divider = i => { page(); prPdfDivider(k, ctx, ctx.parts[i]); };
  page(); prPdfCover(k, ctx); page(); prPdfSummary(k, ctx);
  divider(0); if (ctx.reg) { page(); prPdfRegister(k, ctx, head(PR_T.cTitle, PR_T.cSub(ctx.reg.count, prDate(ctx.reg.asOf)))); }
  page(); prPdfLeft(k, ctx, head(PR_T.whyT(P.length), PR_T.whyS));
  P.forEach(x => { page(); prPdfProgramme(k, ctx, x); });
  divider(1); ctx.S.forEach(s => { page(); prPdfSector(k, ctx, s); });
  divider(2); page(); prPdfOpen(k, ctx, head(PR_T.openT, PR_T.openS));
  page(); prPdfSources(k, ctx, head(PR_T.srcPT, PR_T.srcPS));
  return doc.output('blob');
}
function prPdfFrame(k, ctx, n) {
  k.rect(0, 0, 210, 9, PR_C.DEEP); k.put(PR_T.running(ctx.country), k.L, 5.9, 7.6, true, PR_C.WHITE);
  k.line(k.L, 288, k.R, PR_C.LINE, 0.2); k.put(PR_T.foot(ctx.asOf), k.L, 291.6, 6.6, false, PR_C.MUTE);
  const t = String(n); k.put(t, k.R - k.width(t, 6.6), 291.6, 6.6, false, PR_C.MUTE);
}
const prSub = (k, t, y, z) => k.text(t, k.L, y, k.W, z || 10.6, { bold:true, color: PR_C.DEEP }) + 1.6;
function prPdfCover(k, ctx) {
  const C = PR_C; k.rect(0, 0, 210, 297, C.DEEP); k.rect(0, 0, 6, 297, C.GOLD);
  const y = k.text(ctx.country, 22, 104, 166, k.fitZ(ctx.country, 166, 48, true), { bold:true, color: C.WHITE }); k.rect(22, y + 5, 34, 1.2, C.GOLD);
  k.text(PR_T.coverT, 22, y + 13, 166, 21, { color: C.WHITE, lh:1.3 }); k.put(prLastDay(ctx.asOf), 22, 270, 10.5, false, PR_C.SKY);
}
// summary, kept light: main message, what we did, reports read, programmes by sector, key facts
const prLastDay = s => String(s).replace(/^\d+ to /, "");   // "8 to 14 December 2026" gives the last day
function prPdfSummary(k, ctx) {
  const { B, P } = ctx, C = PR_C, G = 7, n = ctx.steps.length, w = (k.W - (n - 1) * 8) / n;
  let y = k.text(PR_T.sumT, k.L, k.top, k.W, 16, { bold:true, color: C.DEEP }) + 2;
  k.dry = true; const hh = k.text(B.headline, 0, 0, k.W - 14, 11.8, { bold:true, lh:1.36 }) + 7; k.dry = false;
  k.rect(k.L, y, k.W, hh, C.DEEP); k.rect(k.L, y, 2, hh, C.GOLD); k.text(B.headline, k.L + 8, y + 3.5, k.W - 14, 11.8, { bold:true, color: C.WHITE, lh:1.36 }); y += hh + G;
  y = prSub(k, PR_T.didT, y, 11); const z = Math.min(...ctx.steps.map(q => k.fitZ(q[1], w - 15, 14, true)));
  ctx.steps.forEach(([ic, big, t], i) => { const x = k.L + i * (w + 8); k.rect(x, y, w, 22.8, C.TILE); k.rect(x, y, w, 0.9, C.GOLD); k.icon(ctx, ic, x + 3.4, y + 3.4, 5.6, C.BLUE); k.put(big, x + 11.4, y + 7.9, z, true, C.DEEP); k.text(t, x + 3.4, y + 10.8, w - 5.5, 7.4, { lh:1.3 });
    if (i) k.poly([[x - 5.6, y + 8], [x - 2.4, y + 11], [x - 5.6, y + 14]], C.GOLD); }); y += 23.9;
  if (B.headlineNote) y = k.text(B.headlineNote, k.L, y, k.W, 6.6, { color: C.MUTE });
  y = prSub(k, PR_T.readT(ctx.reads.length), y + G - 1, 11); const half = Math.ceil(ctx.reads.length / 2), cw = (k.W - 6) / 2;
  ctx.reads.forEach((q, i) => { const x = k.L + (i < half ? 0 : cw + 6), yy = y + (i % half) * 7.1; k.line(x, yy, x + cw, C.LINE, 0.2); k.put(q.t, x, yy + 3.2, k.fitZ(q.t, cw, 7.6, true), true, C.LINK); k.put(q.s, x, yy + 6.3, k.fitZ(q.s, cw, 6.6), false, C.MUTE); k.d.link(x, yy, cw, 7.2, { url: q.link }); }); y += half * 7.1;
  y = prSub(k, PR_T.boardT(P.length), y + G, 11); if (B.selection) y = k.text(B.selection.line, k.L, y - 0.9, k.W, 7.2, { color: C.MUTE }) + 1.8;
  y = prPdfBoard(k, ctx, y);
  y = prSub(k, PR_T.factsT, y + G, 11); const fw = (k.W - (ctx.facts.length - 1) * 3) / ctx.facts.length, fz = Math.min(...ctx.facts.map(f => k.fitZ(f[1], fw - 5, 11.5, true)));
  ctx.facts.forEach(([, big, t], i) => { const x = k.L + i * (fw + 3); k.rect(x, y, fw, 18.5, C.TILE); k.rect(x, y, fw, 0.8, C.GOLD); k.put(big, x + 2.6, y + 6, fz, true, C.DEEP); k.text(t, x + 2.6, y + 7.8, fw - 4.4, 7, { lh:1.27 }); });
}
// full-page title before each part, with what is in it
function prPdfDivider(k, ctx, part) {
  const C = PR_C, rh = Math.min(13, 150 / part.items.length); k.rect(0, 0, 210, 297, C.DEEP); k.rect(0, 0, 6, 297, C.GOLD);
  k.put(String(part.n), 22, 58, 64, true, C.SOFT); k.text(part.t, 22, 68, 166, k.fitZ(part.t, 166, 30, true), { bold:true, color: C.WHITE }); let y = k.text(part.s, 22, 85, 150, 11, { color:PR_C.SKY, lh:1.45 }) + 9;
  part.items.forEach(it => { k.line(22, y, 188, PR_C.RULE, 0.25); const m = y + rh / 2; k.icon(ctx, it.icon, 22.5, m - 3, 6, C.WHITE); k.put(it.t, 33, m + 1.3, k.fitZ(it.t, 135, 10.5, true), true, C.WHITE);
    const p = String(it.page); k.put(p, 188 - k.width(p, 10.5, true), m + 1.3, 10.5, true, C.SOFT); k.d.link(22, y, 166, rh, { pageNumber: it.page }); y += rh; });
  k.line(22, y, 188, PR_C.RULE, 0.25);
}
// summary table: the studied programmes by sector, each with its sector above its name
const PR_BX = [15, 74, 103, 133, 164];                    // columns: programme, funder, funding, paid out, dates
function prPdfBoard(k, ctx, y) {
  const C = PR_C; PR_T.cols.forEach((c, i) => k.put(c, PR_BX[i], y + 1.8, 7.2, true, C.MUTE));
  const tx = PR_BX[4] + 31 - k.width(PR_T.today, 6.4); k.rect(tx - 1.4, y - 0.4, 0.4, 2.6, C.TEXT); k.put(PR_T.today, tx, y + 1.8, 6.4, false, C.MUTE); y += 3.4;
  const rh = Math.min(9.4, 90.5 / ctx.P.length);
  ctx.P.forEach((q, i) => { const first = !i || ctx.P[i - 1].sector !== q.sector; k.line(first ? k.L : k.L + 7.6, y, k.R, first ? C.MUTE : C.LINE, first ? 0.3 : 0.2); const m = y + (rh - 7.6) / 2, f = k.wrap(q.b.funder, 27, 7);
    k.icon(ctx, q.b.icon, k.L + 0.6, m + 1.2, 5, C.DEEP); k.put(q.sector, k.L + 7.6, m + 2.6, 6.4, false, C.MUTE); k.put(q.p.name, k.L + 7.6, m + 6.3, k.fitZ(q.p.name, 50, 7.9, true), true, C.DEEP);
    f.slice(0, 2).forEach((l, j) => k.put(l, PR_BX[1], m + (f.length > 1 ? 3 : 4.7) + j * 3.2, 7, false, C.TEXT)); k.size(q.b, ctx.maxUsd, PR_BX[2], m, 26); k.paid(q.b, PR_BX[3], m, 26); k.span(ctx, q.b, prTone(q.p.tone), PR_BX[4], m, 31); k.d.link(k.L, y, k.W, rh, { pageNumber: q.page }); y += rh; });
  k.line(k.L, y, k.R, C.LINE, 0.2); y += 2; let x = k.L; k.put(PR_T.datesT, x, y + 2.3, 6.8, true, C.MUTE); x += k.width(PR_T.datesT, 6.8, true) + 3;
  Object.keys(PR_T.tone).forEach(t => { const s = PR_T.tone[t]; k.rect(x, y + 0.2, 2.5, 2.5, prTone(t)); k.put(s, x + 3.6, y + 2.3, 6.8, false, C.TEXT); x += k.width(s, 6.8) + 8; }); return y + 2.8;
}
function prPdfOpen(k, ctx, y) {
  const C = PR_C, { B, P } = ctx, w = (k.W - 5) / 2, h = 50;
  B.openings.forEach((o, i) => { const x = k.L + (i % 2) * (w + 5), yy = y + Math.floor(i / 2) * (h + 5), q = P.find(p => p.p.id === o.id); k.rect(x, yy, w, h, C.TILE); k.badge(ctx, o.icon, x, yy, 11, C.DEEP);
    k.put(o.title, x + 14, yy + 7, k.fitZ(o.title, w - 16, 10, true), true, C.DEEP); k.put(o.big, x + 4, yy + 20.5, k.fitZ(o.big, w - 8, 18, true), true, C.GOLD);
    k.text(o.text, x + 4, yy + 24, w - 8, 8.2, {}); k.rect(x, yy + h - 10, w, 10, PR_C.SOFT); k.icon(ctx, 'plus', x + 3, yy + h - 7.2, 4.4, C.DEEP); k.put(o.how, x + 9, yy + h - 3.9, k.fitZ(o.how, w - 12, 8.2, true), true, C.DEEP);
    if (q) k.d.link(x, yy, w, h, { pageNumber: q.page }); });
  y += Math.ceil(B.openings.length / 2) * (h + 5) + 2;
  if (B.leave) { k.dry = true; const hh = k.text(B.leave, 0, 0, k.W - 44, 8.4) + 6; k.dry = false; k.rect(k.L, y, k.W, hh, PR_C.TILE); k.rect(k.L, y, 1.2, hh, C.MUTE); k.put(PR_T.leave, k.L + 5, y + 6.2, 9, true, C.TEXT); k.text(B.leave, k.L + 41, y + 3, k.W - 44, 8.4); y += hh + 7; }
  y = prSub(k, PR_T.commonT, y); const cw = (k.W - 12) / 4;
  B.common.forEach((c, i) => { const x = k.L + i * (cw + 4); k.badge(ctx, c[0], x, y, 9, c[0] === 'alert' ? C.poor : C.good); k.text(c[1], x, y + 11, cw, 9, { bold:true, color: C.DEEP }); k.text(c[2], x, y + 16, cw, 7.8, {}); });
}
// one page on one sector: numbers, two charts, the programmes at work, where money would help
function prPdfSector(k, ctx, s) {
  const C = PR_C, x = k.L, fw = (k.W - 9) / 4, lw = 50; let y = k.top;
  k.rect(x, y, k.W, 0.6, C.DEEP); k.badge(ctx, s.icon, x, y, 14, C.DEEP); k.put(s.name, x + 18, y + 6.6, k.fitZ(s.name, k.W - 20, 16, true), true, C.DEEP); if (s.funding) k.put(s.funding, x + 18, y + 12.4, k.fitZ(s.funding, k.W - 19, 8.2), false, C.MUTE);
  y += 18; k.put(s.msg, x, y + 4, k.fitZ(s.msg, k.W, 12, true), true, C.TEXT); y += 9.5;
  k.dry = true; const th = Math.max(...s.facts.map(f => k.text(f[1], 0, 0, fw - 4.5, 7.2, { lh:1.28 }))) + 11.6; k.dry = false;
  s.facts.forEach((f, i) => { const xx = x + i * (fw + 3); k.rect(xx, y, fw, th, C.TILE); k.rect(xx, y, fw, 0.8, C.GOLD); k.put(f[0], xx + 2.6, y + 7.6, k.fitZ(f[0], fw - 4.5, 13.5, true), true, C.DEEP); k.text(f[1], xx + 2.6, y + 9.8, fw - 4.5, 7.2, { lh:1.28 }); }); y += th + 7;
  const gapH = 15, listH = 7 + s.list.length * 12.5, ch = Math.min(70, (284 - gapH - 5 - listH - 5 - y) / 2 - 7);
  s.charts.forEach(c => { k.line(x, y, k.R, C.LINE, 0.25); const e = k.text(c.msg, x, y + 4, lw - 2, 10.4, { bold:true, color: C.DEEP, lh:1.34 }) + 1.6, t = PR_T.source + c.src[0], lines = k.wrap(t, lw - 2, 7); lines.forEach((l, i) => k.put(l, x, e + 3 + i * 3.4, 7, false, C.LINK)); k.d.link(x, e, lw, lines.length * 3.6, { url: c.src[1] }); k.visual(c.visual, x + lw + 5, y + 3.4, k.W - lw - 5, ch - 3.4); y += ch + 7; });
  y = k.text(PR_T.workT, x, y - 1, k.W, 9.6, { bold:true, color: C.DEEP }) + 1.4;
  s.list.forEach(q => { k.rect(x, y, k.W, 11, C.TILE); k.rect(x, y, 1, 11, prTone(q.p.tone)); k.icon(ctx, q.b.icon, x + 3.4, y + 2.7, 5.6, C.DEEP); k.put(q.p.name, x + 12, y + 4.6, 8.4, true, C.DEEP); k.put(q.b.msg, x + 12, y + 8.8, k.fitZ(q.b.msg, 122, 7.4), false, C.TEXT); k.chip(q.p.tone, k.R - 42, y + 3.1, 27); const t = PR_T.page(q.page); k.put(t, k.R - 2 - k.width(t, 6.8), y + 6.4, 6.8, false, C.LINK); k.d.link(x, y, k.W, 11, { pageNumber: q.page }); y += 12.5; });
  y += 2.5; k.rect(x, y, k.W, gapH, C.SOFT); k.rect(x, y, 1.2, gapH, C.GOLD); k.put(PR_T.gapT, x + 5, y + 5.8, 9, true, C.DEEP); k.put(s.gap, x + 5, y + 11, k.fitZ(s.gap, k.W - 8, 8.6), false, C.TEXT);
}
// who we looked at, and the reports read
function prPdfSources(k, ctx, y) {
  const C = PR_C, c = PR_T.srcCols;
  (ctx.B.entities || []).forEach(([t, list]) => { k.text(t, k.L, y + 0.5, 34, 7.6, { bold:true, color: C.MUTE, lh:1.25 }); let x = k.L + 37;
    list.forEach(n => { const cw = k.width(n, 7.6) + 4; if (x + cw > k.R) { x = k.L + 37; y += 6.2; } k.rect(x, y, cw, 5.2, C.TILE); k.put(n, x + 2, y + 3.6, 7.6, false, C.DEEP); x += cw + 1.6; }); y += 9; });
  y = prSub(k, PR_T.srcT, y + 4, 11.5);
  return k.table([{ w:86, t:c[0], color: C.LINK }, { w:44, t:c[1] }, { w:26, t:c[2] }, { w:24, t:c[3], bold:true, color: C.DEEP }], ctx.R.map(r => [{ t: r.title, link: r.links[0] }, r.org, r.year, r.reliability]), k.L, y, { size:7.8 });
}
// one page on one programme
function prPdfProgramme(k, ctx, { p, b }) {
  const C = PR_C, x = k.L, tone = prTone(p.tone), chip = PR_T.tone[p.tone], cw = k.width(chip, 9, true) + 12.5, by = b.by + '  ·  ' + b.start.slice(0, 4) + ' to ' + b.end.slice(0, 4), half = (k.W - 6) / 2, fw = (k.W - 9) / 4;
  const label = (t, xx, y, w) => k.text(t, xx, y, w, 9.6, { bold:true, color: C.DEEP }) + 1;
  const tall = f => { const was = k.dry; k.dry = true; const h = f(); k.dry = was; return h; };
  let y = k.top; k.rect(x, y, k.W, 0.6, tone); k.badge(ctx, b.icon, x, y, 14, tone); k.rect(k.R - cw, y, cw, 8, C.TRACK); k.rect(k.R - cw, y, 1.4, 8, tone); k.icon(ctx, PR_TICON[p.tone], k.R - cw + 3, y + 1.8, 4.4, C.DEEP); k.put(chip, k.R - cw + 9, y + 5.2, 9, true, C.DEEP);
  k.put(p.name, x + 18, y + 6.6, k.fitZ(p.name, k.W - cw - 21, 16, true), true, C.DEEP); k.put(by, x + 18, y + 12.4, k.fitZ(by, k.W - 19, 8.2), false, C.MUTE);
  y += 18; k.put(b.msg, x, y + 4, k.fitZ(b.msg, k.W, 12, true), true, C.TEXT); y += 9.5;
  // what it is, beside the key facts
  const gl = p.glance, fact = ([a, v], yy) => Math.max(k.text(a, x + 115, yy + 0.8, 21, 6.9, { color: C.MUTE, lh:1.22 }), k.text(v, x + 137, yy + 0.8, 43, 7.1, { bold:true, lh:1.22 })) + 0.8;
  const factsH = tall(() => gl.reduce((yy, g) => fact(g, yy), 0)), e = k.text(p.what, x, label(PR_T.what, x, y, 108), 106, 8.4, { lh:1.42 });
  let fy = label(PR_T.facts, x + 115, y, 65); gl.forEach(g => { k.line(x + 115, fy, k.R, C.LINE, 0.2); fy = fact(g, fy); }); y = Math.max(e, fy) + 4;
  // four numbers, each with its sentence
  const th = Math.max(...b.facts.map(f => tall(() => k.text(f[1], 0, 0, fw - 4.5, 7.2, { lh:1.28 })))) + 11.6;
  b.facts.forEach((f, i) => { const xx = x + i * (fw + 3); k.rect(xx, y, fw, th, C.TILE); k.rect(xx, y, fw, 0.8, C.GOLD); k.put(f[0], xx + 2.6, y + 7.6, k.fitZ(f[0], fw - 4.5, 13.5, true), true, C.DEEP); k.text(f[1], xx + 2.6, y + 9.8, fw - 4.5, 7.2, { lh:1.28 }); }); y += th + 5;
  // everything below is measured first, so that the charts get the space left over
  const join = yy => k.text(b.join, x + 5, yy, k.W - 10, 8.3, { lh:1.4 }), jh = tall(() => join(0)) + 11.5;
  const list = (a, xx, yy) => { a.forEach(t => { k.rect(xx + 3, yy + 1.5, 1.3, 1.3, C.MUTE); yy = k.text([[t[0] + ' ', 1], [t[1]]], xx + 6.4, yy, half - 9, 8.1, { lh:1.34 }) + 1.4; }); return yy; };
  const cols = [[PR_T.good, b.done, C.good, 'check'], [PR_T.watch, b.risks, C.poor, 'alert']], bh = tall(() => Math.max(...cols.map(c => list(c[1], 0, 0)))) + 9.6, sh = 30;
  const free = 283.5 - 5 - jh - 4 - bh - 4 - sh - 4 - y, vh = Math.min(62, free), air = Math.max(0, Math.min(4, (free - vh) / 4));
  k.ring(b.ring, x, y, 42, Math.min(vh, 52), C.BLUE); k.visual(b.visual, x + 50, y, k.W - 50, vh); y += vh + 4 + air;
  k.visual({ type:'steps', title: PR_T.steps, items: b.steps }, x, y, k.W, sh); y += sh + 4 + air;
  cols.forEach((c, i) => { const xx = x + i * (half + 6); k.rect(xx, y, half, bh, C.TILE); k.rect(xx, y, half, 7, c[2]); k.icon(ctx, c[3], xx + 2.4, y + 1.4, 4.2, C.WHITE); k.put(c[0], xx + 8.4, y + 4.8, 9, true, C.WHITE); list(c[1], xx, y + 8.8); }); y += bh + 4 + air;
  k.rect(x, y, k.W, jh, C.SOFT); k.rect(x, y, 1.2, jh, C.GOLD); k.put(PR_T.join, x + 5, y + 6, 9.6, true, C.DEEP); join(y + 8.4); y += jh + 4;
  let sx = x; k.put(PR_T.sources, sx, y, 7.2, false, C.MUTE); sx += k.width(PR_T.sources, 7.2);
  prSources(p.links).forEach(([t, u], i) => { const w = k.width(t, 7.2); if (i) { k.put(' · ', sx, y, 7.2, false, C.MUTE); sx += k.width(' · ', 7.2); } k.put(t, sx, y, 7.2, false, C.LINK); k.d.link(sx, y - 3, w, 4, { url: u }); sx += w; });
}
function prPdfLeft(k, ctx, y) {
  const c = PR_T.leftCols, C = PR_C, sel = ctx.B.selection, w = (k.W - 8) / 3;
  if (sel) { y = prSub(k, PR_T.howT, y + 2, 11);
    sel.how.forEach(([ic, t, d], i) => { const x = k.L + i * (w + 4); k.rect(x, y, w, 27, C.TILE); k.rect(x, y, w, 0.8, C.GOLD); k.icon(ctx, ic, x + 3.4, y + 3.6, 5.6, C.BLUE); k.put(t, x + 11.4, y + 7.8, k.fitZ(t, w - 14, 9.6, true), true, C.DEEP); k.text(d, x + 3.4, y + 11.4, w - 6, 7.6, { lh:1.32 }); }); y += 35;
    y = prSub(k, PR_T.cmpT(PR_ROWS), y, 11);
    sel.compare.forEach(([big, d], i) => { const x = k.L + i * (w + 4); k.rect(x, y, w, 29, C.TILE); k.rect(x, y, 1, 29, C.BLUE); k.put(big, x + 4.4, y + 8.6, 15, true, C.DEEP); k.text(d, x + 4.4, y + 12, w - 7, 7.6, { lh:1.32 }); }); y += 37;
    y = prSub(k, PR_T.leftT, y, 11); }
  k.table([{ w:64, t:c[0], bold:true, color: PR_C.DEEP }, { w:27, t:c[1], bold:true, color: PR_C.BLUE }, { w:89, t:c[2] }], ctx.B.considered, k.L, y, { size:8.3 });
}
const prRegVis = (r, key, title) => ({ type:'bars', title, unit:'', items: r[key].slice(0, 8).map(s => [s[0], Math.round(s[2] / 1e6), 0]) });
function prPdfRegister(k, ctx, y) {
  const r = ctx.reg, C = PR_C, kw = (k.W - 9) / 4, c = PR_T.cCols, rows = r.rows.slice(0, PR_ROWS);
  r.tiles.forEach((t, i) => { const x = k.L + i * (kw + 3); k.rect(x, y, kw, 18, C.TILE); k.rect(x, y, kw, 0.8, C.GOLD); k.put(t[0], x + 2.5, y + 8, k.fitZ(t[0], kw - 5, 14, true), true, C.DEEP); k.text(t[1], x + 2.5, y + 10.2, kw - 4, 7, { color: C.MUTE, lh:1.25 }); }); y += 22;
  k.visual(prRegVis(r, 'sectors', PR_T.cSector), k.L, y, 88, 50); k.visual(prRegVis(r, 'funders', PR_T.cFunders), k.L + 95, y, 85, 50); y = prSub(k, PR_T.cBigT(rows.length), y + 54);
  y = k.table([{ w:76, t:c[0], color: C.LINK }, { w:32, t:c[1] }, { w:30, t:c[2] }, { w:14, t:c[3], align:'right', bold:true, color: C.DEEP }, { w:12, t:c[4], align:'right' }, { w:16, t:c[5], align:'right' }], rows.map(x => [{ t: x.title, link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), k.L, y, { size:6.9 }) + 2;
  return k.text(PR_T.cNote, k.L, y, k.W, 6.9, { color: C.MUTE });
}

// ═══════════════════════════════ Word ═══════════════════════════════
let _prDocxLib = null;
function prLoadDocx() {
  if (window.docx) return Promise.resolve(window.docx);
  if (!_prDocxLib) _prDocxLib = new Promise((res, rej) => {
    const s = document.createElement('script'), fail = m => { _prDocxLib = null; rej(new Error(m)); }; s.src = PR_DOCX_URL;
    const t = setTimeout(() => fail('The Word library took too long to load'), 30000);
    s.onload = () => { clearTimeout(t); window.docx ? res(window.docx) : fail('The Word library did not load'); };
    s.onerror = () => { clearTimeout(t); fail('The Word library could not be downloaded'); };
    document.head.appendChild(s);
  });
  return _prDocxLib;
}
const prMm = mm => Math.round(mm * 56.6929);               // mm → twentieths of a point
let _prCanvasFont = null;
const prCanvasFont = () => _prCanvasFont || (_prCanvasFont = Promise.race([Promise.all([['DejaVuSans.ttf', 'normal'], ['DejaVuSans-Bold.ttf', 'bold']].map(([f, weight]) => new FontFace('PrDejaVu', 'url(fonts/' + f + ')', { weight }).load().then(x => document.fonts.add(x)))), new Promise(r => setTimeout(r, 15000))]).catch(() => {}));
async function prDocx(ctx) {
  const X = await prLoadDocx(); await prCanvasFont();
  const { B, R, P, reg, country } = ctx, C = PR_C, NONE = { style: X.BorderStyle.NONE, size:0, color:'FFFFFF' }, flat = { top: NONE, bottom: NONE, left: NONE, right: NONE }, noB = Object.assign({ insideHorizontal: NONE, insideVertical: NONE }, flat);
  const run = (t, z, o) => new X.TextRun(Object.assign({ text: String(t), size: Math.round(z * 2) }, o || {}));
  const sp = (b, a) => ({ spacing: { before: Math.round(b * 20), after: Math.round(a * 20) } });
  const para = (c, o) => new X.Paragraph(Object.assign({ children: c, spacing: { before:0, after:0 } }, o || {}));
  const gap = z => para([run('', 1)], { spacing: { before:0, after:0, line: Math.round(z * 20), lineRule: X.LineRuleType.EXACT } });
  const shade = hex => ({ type: X.ShadingType.CLEAR, color:'auto', fill: hex }), edge = (hex, size) => ({ style: X.BorderStyle.SINGLE, size, color: hex }), centre = { alignment: X.AlignmentType.CENTER };
  // m = cell margins in mm: top, right, bottom, left
  const cell = (children, w, o) => { o = o || {}; const m = o.m || [0.8, 1.2, 0.8, 1.8]; return new X.TableCell({ children, width: { size: prMm(w), type: X.WidthType.DXA }, margins: { top: prMm(m[0]), right: prMm(m[1]), bottom: prMm(m[2]), left: prMm(m[3]) }, borders: Object.assign({}, flat, o.borders), shading: o.fill ? shade(o.fill) : undefined, verticalAlign: o.mid ? X.VerticalAlign.CENTER : undefined, columnSpan: o.span }); };
  const tbl = (rows, widths) => new X.Table({ rows: rows.map(r => new X.TableRow({ cantSplit:true, tableHeader: !!r.head, height: r.h ? { value: prMm(r.h), rule: X.HeightRule.ATLEAST } : undefined, children: r.c || r })), columnWidths: widths.map(prMm), width: { size: widths.reduce((a, w) => a + prMm(w), 0), type: X.WidthType.DXA }, layout: X.TableLayoutType.FIXED, borders: noB });
  const link = (u, t, z, o) => new X.ExternalHyperlink({ link: u, children: [run(t, z, Object.assign({ color: C.LINK }, o))] }), jump = (id, t, z, o) => new X.InternalHyperlink({ anchor: id, children: [run(t, z, o)] });
  const px = mm => mm * 3.7795, b64 = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
  const icon = (key, mm, color) => { const p = (ctx.icons[color] || {})[key]; return p ? new X.ImageRun({ data: b64(p), transformation: { width: px(mm), height: px(mm) } }) : run('', 8); };
  // icon with a label on the same centre line; later lines of the label hang under its first word
  const up = (mm, z) => ({ position: Math.max(0, Math.round(mm * 1.417 - z * 0.36)) + 'pt' });
  const ic = (key, mm, color, t, z, o, id) => { const s = Object.assign({}, o, up(mm, z)); return [icon(key, mm, color), run('\t', z), id ? jump(id, t, z, s) : run(t, z, s)]; };
  const hang = (mm, b, a) => Object.assign({ indent: { left: prMm(mm), hanging: prMm(mm) }, tabStops: [{ type: X.TabStopType.LEFT, position: prMm(mm) }] }, sp(b || 0, a || 0));
  const pic = async (w, h, draw, alt) => { const cv = new PrCanvas(w, h); draw(new PrPen(cv)); return new X.ImageRun({ data: b64(cv.c.toDataURL('image/png')), transformation: { width: px(w), height: px(h) }, altText: { title: alt, description: alt, name:'chart' } }); };
  // a chart in words, as the picture's alternative text
  const say = v => v.title + ': ' + (v.type === 'lines' ? v.series.map(s => s[0] + ' ' + v.x.map((t, i) => t + ' ' + prVal(s[1][i], v.unit)).join(', ')) : v.items.map(i => v.type === 'pairs' ? i[0] + ' ' + v.legend[0] + ' ' + prVal(i[1], v.unit) + ', ' + v.legend[1] + ' ' + prVal(i[2], v.unit) : v.type === 'steps' ? i[0] + ' ' + i[1] : i[0] + ' ' + (i[3] || prVal(i[1], v.unit)))).join('; ');
  const NV = { bold:true, color: C.DEEP }, WH = { bold:true, color: C.WHITE }, MU = { color: C.MUTE }, W3 = [60, 60, 60], W4 = [45, 45, 45, 45], sep = i => i ? { left: edge(C.WHITE, 36) } : {};
  const kids = [], add = (...a) => kids.push(...a);
  const head = (t, s, id) => add(para([id ? new X.Bookmark({ id, children: [run(t, 15, NV)] }) : run(t, 15, NV)], Object.assign({ heading: X.HeadingLevel.HEADING_1, pageBreakBefore:true }, sp(0, 1))), para([run(s, 8.2, MU)], Object.assign({ border: { bottom: Object.assign(edge(C.GOLD, 10), { space:4 }) } }, sp(0, 7))));
  const brk = () => add(para([run('', 1)], { pageBreakBefore:true, spacing: { before:0, after:0, line:20, lineRule: X.LineRuleType.EXACT } }));
  const sub = (t, b, a) => para([run(t, 10, NV)], Object.assign({ keepNext:true, heading: X.HeadingLevel.HEADING_2 }, sp(b == null ? 8 : b, a == null ? 4 : a)));
  const grid = (cols, rows, z) => tbl([{ head:true, c: cols.map(c => cell([para([run(c.t, z, WH)], c.right ? { alignment: X.AlignmentType.RIGHT } : {})], c.w, { fill: C.DEEP, m:[0.7, 1.2, 0.7, 1.5] })) },
    ...rows.map((r, ri) => cols.map((c, i) => { const v = r[i]; return cell([para([typeof v === 'object' && v ? link(v.link, v.t, z) : run(v == null ? '' : v, z, { bold: !!c.bold, color: c.color || C.TEXT })], c.right ? { alignment: X.AlignmentType.RIGHT } : {})], c.w, { fill: ri % 2 ? C.TILE : C.WHITE, m:[0.6, 1.2, 0.6, 1.5], borders: { bottom: edge(C.LINE, 4) } }); }))], cols.map(c => c.w));

  // cover
  const lb = { left: edge(C.GOLD, 48) }, sc = PR_T.srcCols, lc = PR_T.leftCols, TOP = { top: edge(C.GOLD, 14) }, bd = { bottom: edge(C.LINE, 4) };
  add(tbl([{ h:250, c: [cell([para([run(country, country.length > 14 ? 30 : 44, WH)], Object.assign({ heading: X.HeadingLevel.TITLE }, sp(230, 14))), para([run(PR_T.coverT, 19, { color: C.WHITE })], sp(0, 22)), para([run(prLastDay(ctx.asOf), 10.5, { color:PR_C.SKY })])], 180, { fill: C.DEEP, m:[0, 8, 0, 11], borders: lb })] }], [180]));
  // summary, kept light: main message, what we did, reports read, programmes by sector, key facts
  add(para([run(PR_T.sumT, 15, NV)], Object.assign({ heading: X.HeadingLevel.HEADING_1, pageBreakBefore:true }, sp(0, 5))));
  add(tbl([[cell([para([run(B.headline, 11.4, WH)], { spacing: { before:0, after:0, line:280 } })], 180, { fill: C.DEEP, m:[2.8, 5, 2.8, 6], borders: lb })]], [180]), sub(PR_T.didT, 17, 4));
  add(tbl([ctx.steps.map(([i, big, t], j) => cell([para(ic(i, 5, C.BLUE, big, 12, NV), hang(7.5)), para([run(t, 7.2)], sp(3, 0))], 60, { fill: C.TILE, m:[1.6, 1.6, 1.4, 2.8], borders: Object.assign({}, TOP, sep(j)) }))], W3));
  if (B.headlineNote) add(para([run(B.headlineNote, 6.4, MU)], sp(3, 0)));
  const half = Math.ceil(ctx.reads.length / 2), rc = (q, i) => cell(q ? [para([link(q.link, q.t, 7.2, { bold:true })]), para([run(q.s, 6.1, MU)])] : [para([])], 90, { m:[0.5, 2, 0.5, i ? 2 : 0], borders: bd });
  add(sub(PR_T.readT(ctx.reads.length), 17, 3), tbl(ctx.reads.slice(0, half).map((q, i) => [rc(q, 0), rc(ctx.reads[i + half], 1)]), [90, 90]));
  const bw = [6, 52, 30, 30, 30, 32], rh = 7.4, rows = [PR_T.cols.map((c, i) => cell([para([run(c, 6.8, { bold:true, color: C.MUTE }), ...(i === 4 ? [run('   ▌', 5.5, { color: C.TEXT }), run(PR_T.today, 6, MU)] : [])])], i ? bw[i + 1] : 58, { span: i ? 1 : 2, m:[0, 0, 0.4, 0], borders: { bottom: edge(C.MUTE, 6) } }))];
  for (const [i, q] of P.entries()) { const nx = P[i + 1], o = { mid:true, m:[0.3, 0, 0.3, 0], borders: { bottom: nx && nx.sector === q.sector ? edge(C.LINE, 4) : edge(C.MUTE, 6) } };
    const im = [await pic(28, rh, k => k.size(q.b, ctx.maxUsd, 0, 0, 26), q.p.name + ': US$' + q.b.usd + 'M'), await pic(28, rh, k => k.paid(q.b, 0, 0, 26), q.b.paid == null ? PR_T.notPub : (q.b.paidNote || PR_T.cols[3]) + ' ' + q.b.paid + '%'), await pic(32, rh, k => k.span(ctx, q.b, prTone(q.p.tone), 0, 0, 31), q.b.start + ' to ' + q.b.end)];
    rows.push([cell([para([icon(q.b.icon, 4, C.DEEP)])], bw[0], o), cell([para([run(q.sector, 6, MU)]), para([jump('p' + q.n, q.p.name, q.p.name.length > 30 ? 6.5 : 7.3, NV)])], bw[1], o), cell([para([run(q.b.funder, 6.6)])], bw[2], Object.assign({}, o, { m:[0.3, 2, 0.3, 0] })), ...im.map((g, j) => cell([para([g])], bw[j + 3], o))]); }
  add(sub(PR_T.boardT(P.length), 18, 2), ...(B.selection ? [para([run(B.selection.line, 7, MU)], sp(0, 4))] : []), tbl(rows, bw), para([run(PR_T.datesT, 6.6, { bold:true, color: C.MUTE }), ...Object.keys(PR_T.tone).flatMap(t => [run('   ■ ', 8, { color: prTone(t) }), run(PR_T.tone[t], 6.6)])], sp(4, 0)), sub(PR_T.factsT, 18, 4), tbl([ctx.facts.map(([, big, t], i) => cell([para([run(big, big.length > 14 ? 9 : 10, NV)]), para([run(t, 6.8)], sp(1.5, 0))], 180 / ctx.facts.length, { fill: C.TILE, m:[1.2, 1, 1.2, 2.2], borders: Object.assign({}, TOP, sep(i)) }))], ctx.facts.map(() => 180 / ctx.facts.length)));

  // full-page title before each part
  const divider = part => { brk(); const D = PR_C.RULE, it = part.items;
    add(tbl([{ h:250, c: [cell([para([run(String(part.n), 60, { bold:true, color: C.SOFT })], sp(60, 0)), para([new X.Bookmark({ id:'part' + part.n, children: [run(part.t, part.t.length > 24 ? 21 : 28, WH)] })], Object.assign({ heading: X.HeadingLevel.HEADING_1 }, sp(8, 8))), para([run(part.s, 10.5, { color:PR_C.SKY })], sp(0, 26)),
      ...it.map(q => para([icon(q.icon, 5, C.WHITE), run('\t', 9.5), run(q.t, 9.5, Object.assign({}, WH, up(5, 9.5))), run('\t' + q.page, 9.5, Object.assign({ bold:true, color: C.SOFT }, up(5, 9.5)))], Object.assign({ tabStops: [[10, 'LEFT'], [160, 'RIGHT']].map(([p, t]) => ({ type: X.TabStopType[t], position: prMm(p) })), border: { top: Object.assign(edge(D, 4), { space:5 }), between: Object.assign(edge(D, 4), { space:5 }) } }, sp(6, 6))))], 180, { fill: C.DEEP, m:[0, 8, 0, 11], borders: { left: edge(C.GOLD, 48) } })] }], [180])); };
  divider(ctx.parts[0]);

  // what funders publish
  if (reg) { const s = prRegVis(reg, 'sectors', PR_T.cSector), f = prRegVis(reg, 'funders', PR_T.cFunders), c = PR_T.cCols, big = reg.rows.slice(0, PR_ROWS); head(PR_T.cTitle, PR_T.cSub(reg.count, prDate(reg.asOf)));
    add(tbl([reg.tiles.map((t, i) => cell([para([run(t[0], t[0].length > 12 ? 8.8 : 13, NV)]), para([run(t[1], 6.9, MU)], sp(1, 0))], 45, { fill: C.TILE, m:[1.5, 1, 1.5, 2.5], borders: Object.assign({}, TOP, sep(i)) }))], W4), gap(8),
      tbl([[cell([para([await pic(88, 52, k => k.visual(s, 0, 0, 87, 52), say(s))])], 93, { m:[0, 0, 0, 0] }), cell([para([await pic(86, 52, k => k.visual(f, 0, 0, 85, 52), say(f))])], 87, { m:[0, 0, 0, 0] })]], [93, 87]), sub(PR_T.cBigT(big.length)),
      grid([{ w:74, t:c[0] }, { w:33, t:c[1] }, { w:31, t:c[2] }, { w:14, t:c[3], right:true, bold:true, color: C.DEEP }, { w:12, t:c[4], right:true }, { w:16, t:c[5], right:true }], big.map(x => [{ t: prCut(x.title, 90), link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), 6.9), para([run(PR_T.cNote, 6.6, MU)], sp(5, 0))); }

  // looked at and left out
  head(PR_T.whyT(P.length), PR_T.whyS);
  if (B.selection) { const L = { left: edge(C.BLUE, 24) };
    add(sub(PR_T.howT, 4, 4), tbl([B.selection.how.map(([ico, t, d], i) => cell([para(ic(ico, 5, C.BLUE, t, 9, NV), hang(7.5)), para([run(d, 7.6)], sp(3, 0))], 60, { fill: C.TILE, m:[1.8, 2, 1.8, 3], borders: Object.assign({}, TOP, sep(i)) }))], W3),
      sub(PR_T.cmpT(PR_ROWS), 18, 4), tbl([B.selection.compare.map(([big, d], i) => cell([para([run(big, 13, NV)]), para([run(d, 7.6)], sp(3, 0))], 60, { fill: C.TILE, m:[1.8, 2, 1.8, 3], borders: i ? sep(i) : L }))], W3));
    add(sub(PR_T.leftT, 18, 4)); }
  add(grid([{ w:64, t:lc[0], bold:true, color: C.DEEP }, { w:27, t:lc[1], bold:true, color: C.BLUE }, { w:89, t:lc[2] }], B.considered, 8.2));

  // one page on each programme
  for (const { p, b, n } of P) { const tone = prTone(p.tone), vh = 56, top = { top: edge(tone, 8) }, st = { type:'steps', title: PR_T.steps, items: b.steps }; brk();
    const rg = await pic(42, vh, k => k.ring(b.ring, 0, 0, 42, vh), b.ring[1] + ' ' + b.ring[2]), im = await pic(129, vh, k => k.visual(b.visual, 0, 0, 128, vh), say(b.visual)), tl = await pic(180, 29, k => k.visual(st, 0, 0, 179, 29), say(st)), box = [[PR_T.good, b.done, C.good, 'check'], [PR_T.watch, b.risks, C.poor, 'alert']];
    add(tbl([[cell([para([icon(b.icon, 8, C.WHITE)], centre)], 14, { fill: tone, mid:true, m:[0, 0, 0, 0], borders: top }), cell([para([new X.Bookmark({ id:'p' + n, children: [run(p.name, p.name.length > 30 ? 13 : 15, NV)] })], { heading: X.HeadingLevel.HEADING_1 }), para([run(b.by + '  ·  ' + b.start.slice(0, 4) + ' to ' + b.end.slice(0, 4), 7, MU)], sp(1, 0))], 122, { m:[1, 0, 1, 3], borders: top }), cell([para([icon(PR_TICON[p.tone], 4, C.DEEP), run('  ' + PR_T.tone[p.tone], 8.2, Object.assign({}, NV, up(4, 8.2)))], centre)], 44, { fill: C.TRACK, mid:true, m:[0, 0, 0, 0], borders: Object.assign({ left: edge(tone, 36) }, top) })]], [14, 122, 44]),
      para([run(b.msg, b.msg.length > 68 ? 9.8 : 11.2, { bold:true })], sp(10, 9)),
      tbl([[cell([para([run(PR_T.what, 9.2, NV)], sp(0, 3)), para([run(p.what, 8.2)], { spacing: { before:0, after:0, line:272 } })], 112, { m:[0, 4, 0, 0] }), cell([para([run(PR_T.facts, 9.2, NV)], sp(0, 3)), tbl(p.glance.map(([a, v]) => [cell([para([run(a, 6.5, MU)])], 23, { m:[0.5, 0.5, 0.5, 0], borders: { top: edge(C.LINE, 4) } }), cell([para([run(v, 6.6, { bold:true })])], 45, { m:[0.5, 0, 0.5, 0.5], borders: { top: edge(C.LINE, 4) } })]), [23, 45]), gap(1)], 68, { m:[0, 0, 0, 0] })]], [112, 68]), gap(11),
      tbl([b.facts.map((t, j) => cell([para([run(t[0], t[0].length > 14 ? 9.2 : 12, NV)]), para([run(t[1], 7)], sp(2, 0))], 45, { fill: C.TILE, m:[1.2, 1, 1.4, 2.4], borders: Object.assign({ top: edge(C.GOLD, 14) }, sep(j)) }))], W4), gap(13),
      tbl([[cell([para([rg])], 50, { m:[0, 0, 0, 0] }), cell([para([im])], 130, { m:[0, 0, 0, 0] })]], [50, 130]), gap(9), para([tl]), gap(9),
      tbl([box.map((c, j) => cell([para(ic(c[3], 4, C.WHITE, c[0], 8.6, WH), hang(6))], 90, { fill: c[2], mid:true, m:[1, 1, 1, 2], borders: sep(j) })), box.map((c, j) => cell(c[1].map(t => para([run(t[0] + ' ', 8, { bold:true }), run(t[1], 8)], Object.assign({ numbering: { reference:'sq', level:0 } }, sp(0, 4)))), 90, { fill: C.TILE, m:[1.6, 2, 0.6, 2], borders: sep(j) }))], [90, 90]), gap(11),
      tbl([[cell([para([run(PR_T.join, 9, NV)], sp(0, 3)), para([run(b.join, 8.2)])], 180, { fill: C.SOFT, m:[1.8, 3, 1.8, 4], borders: { left: edge(C.GOLD, 24) } })]], [180]),
      para([run(PR_T.sources, 6.8, MU), ...prSources(p.links).flatMap(([t, u], j) => [...(j ? [run(' · ', 6.8, MU)] : []), link(u, t, 6.8)])], sp(6, 0))); }

  // the needs, one page a sector
  divider(ctx.parts[1]);
  for (const s of ctx.S) { const top = { top: edge(C.DEEP, 8) }, vh = s.list.length > 2 ? 62 : 72; brk();
    add(tbl([[cell([para([icon(s.icon, 8, C.WHITE)], centre)], 14, { fill: C.DEEP, mid:true, m:[0, 0, 0, 0], borders: top }), cell([para([run(s.name, 15, NV)], { heading: X.HeadingLevel.HEADING_1 }), ...(s.funding ? [para([run(s.funding, 7.2, MU)], sp(1, 0))] : [])], 166, { m:[1, 0, 1, 3], borders: top })]], [14, 166]),
      para([run(s.msg, s.msg.length > 68 ? 9.8 : 11.2, { bold:true })], sp(10, 9)),
      tbl([s.facts.map((t, j) => cell([para([run(t[0], t[0].length > 11 ? 10 : 12.5, NV)]), para([run(t[1], 7)], sp(2, 0))], 45, { fill: C.TILE, m:[1.2, 1, 1.4, 2.4], borders: Object.assign({}, TOP, sep(j)) }))], W4), gap(13));
    for (const c of s.charts) { const im = await pic(124, vh, k => k.visual(c.visual, 0, 0, 123, vh), say(c.visual)), t = { top: edge(C.LINE, 4) };
      add(tbl([[cell([para([run(c.msg, 10, NV)], sp(0, 4)), para([link(c.src[1], PR_T.source + c.src[0], 6.8)])], 54, { m:[2.5, 3, 0, 0], borders: t }), cell([para([im])], 126, { m:[2.5, 0, 0, 1], borders: t })]], [54, 126]), gap(8)); }
    add(sub(PR_T.workT, 2), tbl(s.list.map(q => [cell([para(ic(q.b.icon, 5, C.DEEP, q.p.name, 8.2, NV, 'p' + q.n), hang(8)), para([run(q.b.msg, 7.2)], Object.assign({ indent: { left: prMm(8) } }, sp(1, 0)))], 134, { fill: C.TILE, m:[1, 1, 1, 2.6], borders: { left: edge(prTone(q.p.tone), 24), bottom: edge(C.WHITE, 12) } }), cell([para([run(PR_T.tone[q.p.tone], 7.4, NV)]), para([run(PR_T.page(q.page), 6.8, { color: C.LINK })], sp(1, 0))], 46, { fill: C.TILE, mid:true, m:[1, 1, 1, 4], borders: { bottom: edge(C.WHITE, 12) } })]), [134, 46]), gap(9),
      tbl([[cell([para([run(PR_T.gapT, 8.8, NV)], sp(0, 2)), para([run(s.gap, 8)])], 180, { fill: C.SOFT, m:[1.8, 3, 1.8, 4], borders: { left: edge(C.GOLD, 24) } })]], [180])); }

  // where a new funder adds most
  divider(ctx.parts[2]); head(PR_T.openT, PR_T.openS, 'open'); const or = [];
  for (let i = 0; i < B.openings.length; i += 2) { const two = B.openings.slice(i, i + 2);
    or.push({ h:38, c: two.map((o, j) => cell([para(ic(o.icon, 7, C.DEEP, o.title, 9.8, NV), hang(10)), para([run(o.big, 19, { bold:true, color: C.GOLD })], sp(6, 4)), para([run(o.text, 8.5)])], 90, { fill: C.TILE, m:[2.5, 3, 1, 4], borders: sep(j) })) });
    or.push({ h:9, c: two.map((o, j) => cell([para(ic('plus', 4, C.DEEP, o.how, 8, NV), hang(5.6))], 90, { fill: C.SOFT, mid:true, m:[1, 2, 1, 4], borders: Object.assign({ bottom: edge(C.WHITE, 48) }, sep(j)) })) }); }
  add(tbl(or, [90, 90])); if (B.leave) add(gap(6), tbl([[cell([para([run(PR_T.leave, 8.6, { bold:true })])], 40, { fill:PR_C.TILE, m:[2.5, 1, 2.5, 4], borders: { left: edge(C.MUTE, 24) } }), cell([para([run(B.leave, 8)])], 140, { fill:PR_C.TILE, m:[2.5, 3, 2.5, 1] })]], [40, 140]));
  add(sub(PR_T.commonT, 14), tbl([B.common.map(c => cell([para([icon(c[0], 7, c[0] === 'alert' ? C.GOLD : C.BLUE)]), para([run(c[1], 8.6, NV)], sp(3, 2)), para([run(c[2], 8)])], 45, { m:[0, 3, 0, 0] }))], W4));

  // last page: who we looked at and the reports read
  head(PR_T.srcPT, PR_T.srcPS); add(tbl((B.entities || []).map(([t, l]) => [cell([para([run(t, 7.4, { bold:true, color: C.MUTE })])], 38, { m:[1.4, 1, 1.4, 0], borders: bd }), cell([para([run(l.join('  ·  '), 7.8, { color: C.DEEP })])], 142, { m:[1.4, 0, 1.4, 1], borders: bd })]), [38, 142]),
    sub(PR_T.srcT, 14), grid([{ w:86, t:sc[0] }, { w:44, t:sc[1] }, { w:26, t:sc[2] }, { w:24, t:sc[3], bold:true, color: C.DEEP }], R.map(r => [{ t: r.title, link: r.links[0] }, r.org, r.year, r.reliability]), 7.8));

  const full = { left: -prMm(15), right: -prMm(15), firstLine: prMm(15) }, h0 = { run: { font:'Verdana', color: C.DEEP, bold:true }, paragraph: { spacing: { before:0, after:0 } } };
  const doc = new X.Document({ title: PR_T.title(country), creator:'Country Needs Dashboard', description:'Active programmes and investment',
    styles: { default: { document: { run: { font:'Verdana', size:17, color: C.TEXT } }, heading1: h0, heading2: h0 } },
    numbering: { config: [{ reference:'sq', levels: [{ level:0, format: X.LevelFormat.BULLET, text:'■', alignment: X.AlignmentType.LEFT, style: { run: { font:'Arial', size:9, color: C.MUTE }, paragraph: { indent: { left:190, hanging:190 } } } }] }] },
    sections: [{ properties: { page: { size: { width: prMm(210), height: prMm(297) }, margin: { top: prMm(14), bottom: prMm(13), left: prMm(15), right: prMm(15), header:0, footer: prMm(5) } } },
      headers: { default: new X.Header({ children: [para([run(PR_T.running(country), 7.4, WH)], { shading: shade(C.DEEP), indent: full, spacing: { before:0, after:0, line:480, lineRule: X.LineRuleType.EXACT } })] }) },
      footers: { default: new X.Footer({ children: [para([run(PR_T.foot(ctx.asOf) + '\t', 6.4, MU), new X.TextRun({ children: [X.PageNumber.CURRENT], size:13, color: C.MUTE })], { tabStops: [{ type: X.TabStopType.RIGHT, position: prMm(180) }], border: { top: Object.assign(edge(C.LINE, 4), { space:4 }) } })] }) },
      children: kids }] });
  return X.Packer.toBlob(doc);
}

if (typeof window !== 'undefined') window.buildProgrammeReport = buildProgrammeReport;
