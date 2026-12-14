/* programme_report.js — "Active programmes and investment" report, as PDF or Word.
 *
 * A visual briefing: every page leads with its message, then a chart, then a few short points.
 *   page 1      key takeaways, verdict overview, best openings
 *   page 2      all programmes compared: size, money paid out, dates, verdict
 *   page 3      where a new funder adds most
 *   then        the need in charts (three reports a page) and the source list
 *   then        the programmes (two a page) and those looked at but left out
 *   last page   register of the largest active programmes, collected monthly: docs/data/programmes/{ISO3}.json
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
const PR_C = { NAVY:'14365A', ORANGE:'F5722E', LINK:'1B74C5', TILE:'F1F5FB', LINE:'C9CED6', TEXT:'1A1A1A', MUTE:'5A5F66', BLUE:'2079D8', PALE:'A3B8D1', TRACK:'DFE7F1', WHITE:'FFFFFF', SOFT:'DDEFE1', good:'0A7D28', mixed:'B86A00', early:'4A6785', poor:'B3261E' };
const PR_TONES = ['good', 'mixed', 'early', 'poor'];
const PR_TICON = { good:'check', mixed:'trend', early:'clock', poor:'alert' };

const PR_T = {
  running: c => c.toUpperCase() + '  ·  ACTIVE PROGRAMMES AND INVESTMENT',
  foot: d => 'Summaries in our own words; the links lead to the originals  ·  Sources read ' + d,
  title: c => c + ': active programmes and investment', sub: d => 'Key takeaways  ·  ' + d,
  tone: { good:'Working well', mixed:'Mixed results', early:'Too early to judge', poor:'Far behind' },
  six: 'What the evidence says', verdicts: (n) => 'How the ' + n + ' main programmes are doing', best: 'Best openings for a new funder', more: p => 'All openings on page ' + p,
  boardT: 'The programmes at a glance', boardS: 'Size, money paid out and dates. Our verdict comes from published results.',
  today: 'Today', cols: ['Programme', 'Total funding', 'Share paid out', 'Start to end'], notPub: 'Not published', page: p => 'Page ' + p,
  openT: 'Where a new funder adds most', openS: 'Six gaps that the published results point to, and how to fill each one.', how: 'How', leave: 'Leave to others', commonT: 'What the programmes that work have in common',
  needT: 'The need in charts', needS: 'What the main reports say, one message each.', so: 'What it means', open: 'Open the source',
  srcT: 'The reports behind these pages', srcCols: ['Report', 'Organisation', 'Date', 'Reliability'],
  progT: 'The programmes', progS: 'What each one has achieved, what to watch and how to join.',
  good: 'Going well', watch: 'Watch', join: 'How to join', sources: 'Sources: ',
  leftT: 'Looked at and left out', leftCols: ['Programme', 'Why', 'In short'],
  cTitle: 'All active programmes reported by funders', cSub: (n, d) => 'What funders publish to the IATI and World Bank databases, collected on ' + d + '.',
  cTiles: ['active programmes published', 'in published commitments, before removing overlaps', 'largest sector by commitments', 'largest reporting funder'],
  cSector: 'Commitments by sector, US$ million', cFunders: 'Commitments by funder, US$ million',
  cNote: 'Read with care: these entries are not checked one by one. Joint programmes can be counted twice, many Gulf and private investments are missing, and some United States entries may have ended in 2025. “Spent” is the share of the commitment paid out so far; a dash means no spending is published yet. The total is a separate count from the one on page 1.',
  cTable: n => 'The ' + n + ' largest', cCols: ['Programme', 'Funder', 'Sector', 'US$M', 'Spent', 'Ends'],
};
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
  return { asOf: reg.asOf, count: reg.count, total: reg.total, sectors, funders,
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
  const R = D.reports.map(r => ({ r, b: B.reports[r.id] })), P = D.programmes.map((p, i) => ({ p, b: B.programmes[p.id], n: i + 1 }));
  const rp = Math.ceil(R.length / 3), srcOwn = R.length % 3 === 0, first = 4 + rp + (srcOwn ? 1 : 0);
  const pp = Math.ceil(P.length / 2), leftOwn = P.length % 2 === 0;
  P.forEach((x, i) => { x.page = first + Math.floor(i / 2); });
  const year = new Date(D.asOf + (/^\d{4}-\d\d-\d\d$/.test(D.asOf) ? 'T12:00:00Z' : '')).getFullYear() || new Date().getFullYear();
  const icons = {}; if (typeof repIcons === 'function') for (const c of ['FFFFFF', PR_C.NAVY, PR_C.ORANGE, PR_C.BLUE]) icons[c] = await repIcons(c).catch(() => ({}));
  const ctx = { country: opts.country, D, B, R, P, reg, icons, srcOwn, leftOwn, asOf: D.asOf, regPage: first + pp + (leftOwn ? 1 : 0), from: year - 6, to: Math.min(year + 11, Math.max(...P.map(x => +x.b.end.slice(0, 4)))) + 1,
    now: year + (new Date().getFullYear() === year ? new Date().getMonth() / 12 : 0.9), maxUsd: Math.max(...P.map(x => x.b.usd)), board: PR_TONES.map(t => [t, P.filter(x => x.p.tone === t)]).filter(g => g[1].length) };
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
  head(t, x, y, w) { return this.text(t, x, y + 1.6 * this.s, w, 10.2 * this.s, { bold:true, color: PR_C.NAVY }) + 0.5 * this.s; }
  para(t, x, y, w) { return this.text(t, x, y, w, 8.8 * this.s); }
  bullets(list, x, y, w) {
    const z = 8.8 * this.s;
    list.forEach(b => { this.rect(x + 0.2, y + z * 0.3528 * 0.46, 1.5, 1.5, PR_C.TEXT); y = this.text(Array.isArray(b) ? [[b[0] + ' ', 1], [b[1]]] : b, x + 4.2, y, w - 4.2, z) + 0.8 * this.s; });
    return y;
  }
  // cols: [{ w, t: heading, bold?, color?, align? }], rows: arrays of strings or { t, link }
  table(cols, rows, x, y, o) {
    o = o || {}; const z = (o.size || 7.8) * this.s, pad = 1.3 * this.s, W = cols.reduce((a, c) => a + c.w, 0);
    const header = () => { const hh = z * 0.3528 * 1.36 + pad * 1.7; this.rect(x, y, W, hh, PR_C.NAVY); let cx = x;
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
    const z = this.fitZ(g[1], ri * 1.7, 15, true); this.mid(g[1], cx, cy + z * 0.127, z, true, PR_C.NAVY);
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
        if (it[1] > 0) this.rect(x + lw, cy - bh / 2, Math.max(0.5, b), bh, it[2] ? C.ORANGE : C.BLUE);
        this.put(lab(it), v.progress ? x + lw + bw + 1.5 : x + lw + b + 1.5, cy + z * 0.127, z, true, C.NAVY); });
    } else if (v.type === 'cols') {
      const n = v.items.length, cw = w / n, bw = Math.min(17, cw * 0.56), max = Math.max(...v.items.map(i => i[1])) || 1, base = top + H - 4.6, ph = H - 4.6 - 5;
      v.items.forEach((it, i) => { const cx = x + cw * (i + 0.5), b = ph * it[1] / max; this.rect(cx - bw / 2, base - b, bw, b, it[2] ? C.ORANGE : C.BLUE); this.mid(lab(it), cx, base - b - 1.3, 8.4, true, C.NAVY); this.mid(it[0], cx, base + 3.8, z, false, C.TEXT); });
      this.line(x, base, x + w, C.LINE, 0.25);
    } else if (v.type === 'pairs') {
      const hue = i => i === v.hi ? C.ORANGE : C.PALE; let lx = x + w; [1, 0].forEach(i => { lx -= this.width(v.legend[i], 7.3); this.put(v.legend[i], lx, y + 3.1, 7.3, false, C.TEXT); lx -= 4; this.rect(lx, y + 0.6, 2.8, 2.8, hue(i)); lx -= 4; });
      const n = v.items.length, gh = Math.min(19, H / n), bh = Math.min(6, gh * 0.36), lw = Math.max(...v.items.map(i => this.width(i[0], z))) + 3, max = Math.max(...v.items.map(i => Math.max(i[1], i[2]))), bw = w - lw - Math.max(...v.items.map(i => this.width(prVal(Math.max(i[1], i[2]), v.unit), z, true))) - 2;
      v.items.forEach((it, i) => { const cy = top + gh * (i + 0.5); this.put(it[0], x, cy + z * 0.127, z, false, C.TEXT);
        [0, 1].forEach(j => { const yy = j ? cy + 0.2 : cy - 0.2 - bh, b = bw * it[1 + j] / max; this.rect(x + lw, yy, b, bh, hue(j)); this.put(prVal(it[1 + j], v.unit), x + lw + b + 1.4, yy + bh / 2 + z * 0.127, z, true, j === v.hi ? C.NAVY : C.MUTE); }); });
    } else if (v.type === 'lines') {
      const lw = Math.max(...v.series.map(s => this.width(s[0], z, true))) + 4, pw = w - lw - 8, base = top + H - 5, ph = H - 11, a = v.x[0], b = v.x[v.x.length - 1], max = Math.max(...v.series.flatMap(s => s[1]));
      const X = t => x + 5 + pw * (t - a) / (b - a), Y = q => base - ph * q / max; this.line(x, base, X(b) + 3, C.LINE, 0.25); v.x.forEach(t => this.mid(String(t), X(t), base + 3.8, z, false, C.TEXT));
      v.series.forEach(s => { const c = s[2] ? C.ORANGE : C.BLUE; s[1].forEach((q, i) => { if (i) this.seg(X(v.x[i - 1]), Y(s[1][i - 1]), X(v.x[i]), Y(q), c, 0.8); }); s[1].forEach((q, i) => this.dot(X(v.x[i]), Y(q), 1.2, c));
        const e = s[1][s[1].length - 1]; this.put(prVal(e, v.unit), X(b) + 2.6, Y(e) + 0.2, 9, true, C.NAVY); this.put(s[0], X(b) + 2.6, Y(e) + 3.6, 7.2, false, C.TEXT); });
      this.mid(prVal(v.series[0][1][0], v.unit), X(a), Y(v.series[0][1][0]) - 2.4, 8, true, C.NAVY);
    } else if (v.type === 'steps') {
      const n = v.items.length, cw = w / n, cy = top + Math.min(17, H * 0.42), cx = i => x + cw * (i + 0.5);
      v.items.forEach((it, i) => { if (i) this.seg(cx(i - 1), cy, cx(i), cy, it[2] ? C.BLUE : C.LINE, 0.9); });
      v.items.forEach((it, i) => { this.dot(cx(i), cy, 2.7, it[2] ? C.BLUE : C.LINE); if (!it[2]) this.dot(cx(i), cy, 1.8, C.WHITE); else { this.seg(cx(i) - 1.1, cy + 0.1, cx(i) - 0.3, cy + 0.9, C.WHITE, 0.5); this.seg(cx(i) - 0.3, cy + 0.9, cx(i) + 1.2, cy - 0.8, C.WHITE, 0.5); }
        this.mid(it[0], cx(i), cy - 4.6, 8, true, C.NAVY); this.wrap(it[1], cw - 3, 7.4).forEach((l, j) => this.mid(l, cx(i), cy + 6.8 + j * 3.6, 7.4, false, C.TEXT)); });
    }
  }
  // the three bars of a row in the overview
  size(b, max, x, y, w) { this.put('US$' + (b.usd >= 1000 ? (b.usd / 1000).toFixed(1).replace(/\.0$/, '') + 'bn' : b.usd + 'M') + (b.usdNote ? ' ' + b.usdNote : ''), x, y + 3.6, 8.6, true, PR_C.NAVY); this.rect(x, y + 5.4, Math.max(0.5, w * b.usd / max), 3, PR_C.BLUE); }
  paid(b, x, y, w) { if (b.paid == null) { this.put(PR_T.notPub, x, y + 5.6, 7.2, false, PR_C.MUTE); return; }
    this.put(prVal(b.paid, '%') + (b.paidNote ? ' ' + b.paidNote : ''), x, y + 3.6, 8.6, true, PR_C.NAVY); this.rect(x, y + 5.4, w, 3, PR_C.TRACK); this.rect(x, y + 5.4, Math.max(0.5, w * b.paid / 100), 3, PR_C.BLUE); }
  span(ctx, b, hex, x, y, w) { const X = t => x + w * Math.max(0, Math.min(1, (t - ctx.from) / (ctx.to - ctx.from))), a = prYear(b.start), e = prYear(b.end);
    this.rect(x, y + 5.4, w, 3, PR_C.TRACK); this.rect(X(a), y + 5.4, X(e) - X(a), 3, hex); this.rect(X(ctx.now) - 0.2, y + 4.3, 0.4, 5.2, PR_C.ORANGE);
    this.put(b.start.slice(0, 4) + '–' + b.end.slice(0, 4), x, y + 3.6, 8, true, PR_C.NAVY); }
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
  const k = new PrPen(doc), { R, P } = ctx; let first = true, y;
  const page = () => { if (!first) doc.addPage(); first = false; prPdfFrame(k, ctx, doc.getNumberOfPages()); };
  const head = (t, s) => { let y = k.text(t, k.L, k.top, k.W, 16, { bold:true, color: PR_C.NAVY }); y = k.text(s, k.L, y + 0.2, k.W, 8.6, { color: PR_C.MUTE }) + 1.5; k.rect(k.L, y, k.W, 0.5, PR_C.ORANGE); return y + 3.5; };
  // cards of equal height, `per` to a page; returns the y under the last one
  const flow = (list, per, t, s, card) => { let y = 0, h = 0; list.forEach((x, i) => { if (i % per === 0) { page(); y = i ? k.top : head(t, s); h = (k.bottom + 4 - y - (per - 1) * 6) / per; } card(x, y, h); y += h + 6; }); return y; };
  page(); prPdfKey(k, ctx);
  page(); prPdfBoard(k, ctx, head(PR_T.boardT, PR_T.boardS));
  page(); prPdfOpen(k, ctx, head(PR_T.openT, PR_T.openS));
  y = flow(R, 3, PR_T.needT, PR_T.needS, (x, y0, h) => prPdfReport(k, ctx, x, y0, h)); if (ctx.srcOwn) { page(); y = k.top; } prPdfSources(k, ctx, y);
  y = flow(P, 2, PR_T.progT, PR_T.progS, (x, y0, h) => prPdfProgramme(k, ctx, x, y0, h)); if (ctx.leftOwn) { page(); y = k.top; } prPdfLeft(k, ctx, y);
  if (ctx.reg) { page(); prPdfRegister(k, ctx, head(PR_T.cTitle, PR_T.cSub(ctx.reg.count, prDate(ctx.reg.asOf)))); }
  return doc.output('blob');
}
function prPdfFrame(k, ctx, n) {
  k.rect(0, 0, 210, 9, PR_C.NAVY); k.put(PR_T.running(ctx.country), k.L, 5.9, 7.6, true, PR_C.WHITE);
  k.line(k.L, 288, k.R, PR_C.LINE, 0.2); k.put(PR_T.foot(ctx.asOf), k.L, 291.6, 6.6, false, PR_C.MUTE);
  const t = String(n); k.put(t, k.R - k.width(t, 6.6), 291.6, 6.6, false, PR_C.MUTE);
}
const prSub = (k, t, y) => k.text(t, k.L, y, k.W, 10.6, { bold:true, color: PR_C.NAVY }) + 1.6;
function prPdfKey(k, ctx) {
  const { B, P } = ctx, C = PR_C, w = (k.W - 8) / 3, ch = 40, ttl = PR_T.title(ctx.country);
  let y = k.text(ttl, k.L, k.top, k.W, k.fitZ(ttl, k.W, 18, true), { bold:true, color: C.NAVY });
  y = k.text(PR_T.sub(ctx.asOf), k.L, y + 0.2, k.W, 8.8, { color: C.MUTE }) + 2.5;
  k.dry = true; const hh = k.text(B.headline, 0, 0, k.W - 14, 12.4, { bold:true, lh:1.4 }) + (B.headlineNote ? 5 : 0) + 8; k.dry = false;
  k.rect(k.L, y, k.W, hh, C.NAVY); k.rect(k.L, y, 2, hh, C.ORANGE);
  const e = k.text(B.headline, k.L + 8, y + 4, k.W - 14, 12.4, { bold:true, color: C.WHITE, lh:1.4 }); if (B.headlineNote) k.text(B.headlineNote, k.L + 8, e + 1, k.W - 14, 7, { color:'C9D6E6' });
  y = prSub(k, PR_T.six, y + hh + 5);
  B.takeaways.forEach((t, i) => { const x = k.L + (i % 3) * (w + 4), yy = y + Math.floor(i / 3) * (ch + 4); k.rect(x, yy, w, ch, C.TILE); k.rect(x, yy, w, 0.8, C.ORANGE); k.icon(ctx, t.icon, x + 3, yy + 4, 8, C.BLUE);
    const z = k.fitZ(t.big, w - 16, 16, true); k.put(t.big, x + 13.5, yy + 8 + z * 0.127, z, true, C.NAVY); const a = k.text(t.title, x + 3, yy + 14, w - 5, 8.6, { bold:true }); k.text(t.text, x + 3, a + 0.6, w - 5, 7.8, { color: C.MUTE }); });
  y = prSub(k, PR_T.verdicts(P.length), y + Math.ceil(B.takeaways.length / 3) * (ch + 4) + 2);
  const g = ctx.board, gw = (k.W - (g.length - 1) * 3) / g.length, gh = 9.5 + Math.max(...g.map(q => q[1].length)) * 8.6 + 1;
  g.forEach(([t, list], i) => { const x = k.L + i * (gw + 3), n = String(list.length); k.rect(x, y, gw, gh, C.TILE); k.rect(x, y, gw, 8, prTone(t)); k.icon(ctx, PR_TICON[t], x + 2.2, y + 2, 4, C.WHITE);
    k.put(PR_T.tone[t], x + 8, y + 5.1, k.fitZ(PR_T.tone[t], gw - 17, 8.6, true), true, C.WHITE); k.put(n, x + gw - 3 - k.width(n, 12, true), y + 5.6, 12, true, C.WHITE);
    list.forEach((q, j) => { const yy = y + 10 + j * 8.6, two = k.width(q.p.name, 7.8) > gw - 9.5; k.icon(ctx, q.b.icon, x + 2.2, yy + 1, 4.6, C.NAVY); k.text(q.p.name, x + 8.4, yy + (two ? 0 : 1.6), gw - 9.5, 7.8, { lh:1.25, max:2 }); k.d.link(x, yy - 0.6, gw, 8.4, { pageNumber: q.page }); }); });
  y = prSub(k, PR_T.best, y + gh + 5); const bh = Math.min(46, 278 - y);
  B.openings.slice(0, 3).forEach((o, i) => { const x = k.L + i * (w + 4); k.rect(x, y, 0.8, bh, C.good); k.icon(ctx, o.icon, x + 4, y + 1, 6, C.NAVY); k.text(o.title, x + 12, y + 0.6, w - 13, 8.8, { bold:true, color: C.NAVY }); k.put(o.big, x + 4, y + 15.5, k.fitZ(o.big, w - 5, 14, true), true, C.ORANGE); const a = k.text(o.text, x + 4, y + 18.8, w - 5, 7.8, {}); k.text(o.how, x + 4, a + 1.4, w - 5, 7.8, { bold:true, color: C.good }); });
  k.put(PR_T.more(3), k.L, y + bh + 5, 7.8, true, C.LINK); k.d.link(k.L, y + bh + 1.5, 60, 5, { pageNumber: 3 });
}
const PR_BX = [15, 79, 117, 151];                         // overview columns: programme, size, paid out, running
function prPdfBoard(k, ctx, y) {
  const C = PR_C, rh = 13.2, w = (k.W - 8) / 3; PR_T.cols.forEach((c, i) => k.put(c, PR_BX[i], y + 2.4, 7.8, true, C.MUTE)); y += 4.5;
  ctx.board.forEach(([t, list]) => { k.rect(k.L, y, k.W, 5.8, prTone(t)); k.icon(ctx, PR_TICON[t], k.L + 1.6, y + 1, 3.8, C.WHITE); k.put(PR_T.tone[t], k.L + 7, y + 4, 8.2, true, C.WHITE); y += 5.8;
    list.forEach((q, i) => { if (i) k.line(k.L, y, k.R, C.LINE, 0.2); k.icon(ctx, q.b.icon, k.L + 1, y + 2.6, 6.4, C.NAVY);
      k.put(q.p.name, k.L + 10, y + 5.2, k.fitZ(q.p.name, 52, 8.6, true), true, C.NAVY); k.put(PR_T.page(q.page), k.L + 10, y + 9, 7, false, C.LINK); k.d.link(k.L, y, 62, rh, { pageNumber: q.page });
      k.size(q.b, ctx.maxUsd, PR_BX[1], y + 1, 33); k.paid(q.b, PR_BX[2], y + 1, 28); k.span(ctx, q.b, prTone(t), PR_BX[3], y + 1, 44); y += rh; }); y += 1.2; });
  k.rect(PR_BX[3], y + 1.2, 0.4, 3, C.ORANGE); k.put(PR_T.today, PR_BX[3] + 1.6, y + 3.6, 7, false, C.MUTE); y += 8;
  const h = Math.min(31, 283 - y); ctx.B.reads.slice(0, 3).forEach((r, i) => { const x = k.L + i * (w + 4); k.rect(x, y, w, h, C.TILE); k.rect(x, y, w, 0.8, C.ORANGE); k.put(r[0], x + 3, y + 10.5, 19, true, C.NAVY); k.text(r[1], x + 3, y + 14, w - 5, 8.2, {}); });
}
function prPdfOpen(k, ctx, y) {
  const C = PR_C, { B, P } = ctx, w = (k.W - 5) / 2, h = 50;
  B.openings.forEach((o, i) => { const x = k.L + (i % 2) * (w + 5), yy = y + Math.floor(i / 2) * (h + 5), q = P.find(p => p.p.id === o.id); k.rect(x, yy, w, h, C.TILE); k.badge(ctx, o.icon, x, yy, 11, C.NAVY);
    k.put(o.title, x + 14, yy + 7, k.fitZ(o.title, w - 16, 10, true), true, C.NAVY); k.put(o.big, x + 4, yy + 20.5, k.fitZ(o.big, w - 8, 18, true), true, C.ORANGE);
    k.text(o.text, x + 4, yy + 24, w - 8, 8.2, {}); k.rect(x, yy + h - 10, w, 10, PR_C.SOFT); k.icon(ctx, 'plus', x + 3, yy + h - 7.2, 4.4, C.NAVY); k.put(o.how, x + 9, yy + h - 3.9, k.fitZ(o.how, w - 12, 8.2, true), true, C.good);
    if (q) k.d.link(x, yy, w, h, { pageNumber: q.page }); });
  y += Math.ceil(B.openings.length / 2) * (h + 5) + 2;
  if (B.leave) { k.dry = true; const hh = k.text(B.leave, 0, 0, k.W - 44, 8.4) + 6; k.dry = false; k.rect(k.L, y, k.W, hh, 'F3F3F3'); k.rect(k.L, y, 1.2, hh, C.MUTE); k.put(PR_T.leave, k.L + 5, y + 6.2, 9, true, C.TEXT); k.text(B.leave, k.L + 41, y + 3, k.W - 44, 8.4); y += hh + 7; }
  y = prSub(k, PR_T.commonT, y); const cw = (k.W - 12) / 4;
  B.common.forEach((c, i) => { const x = k.L + i * (cw + 4); k.badge(ctx, c[0], x, y, 9, c[0] === 'alert' ? C.poor : C.good); k.text(c[1], x, y + 11, cw, 9, { bold:true, color: C.NAVY }); k.text(c[2], x, y + 16, cw, 7.8, {}); });
}
function prPdfReport(k, ctx, { r, b }, y, h) {
  const C = PR_C, x = k.L, lw = 54, sh = 9, open = PR_T.open, ow = k.width(open, 7.4), over = (r.org + '  ·  ' + r.year).toUpperCase(); k.rect(x, y, k.W, 0.5, C.NAVY); k.badge(ctx, b.icon, x, y, 10, C.NAVY);
  k.put(over, x + 13, y + 4, k.fitZ(over, k.W - 20 - ow, 7, true), true, C.ORANGE); k.put(open, k.R - ow, y + 4, 7.4, false, C.LINK); k.d.link(k.R - ow, y + 1, ow, 4.5, { url: r.links[0] });
  k.put(b.msg, x + 13, y + 9.4, k.fitZ(b.msg, k.W - 14, 12, true), true, C.NAVY);
  k.put(b.hero[0], x, y + 23.5, k.fitZ(b.hero[0], lw, 23, true), true, C.NAVY); let e = k.text(b.hero[1], x, y + 26.5, lw, 8.2, {}) + 2.6;
  b.stats.forEach(s => { k.line(x, e - 1, x + lw, C.LINE, 0.2); k.put(s[0], x, e + 4, k.fitZ(s[0], lw, 10.5, true), true, C.BLUE); e = k.text(s[1], x, e + 5.4, lw, 7.4, { color: C.MUTE }) + 2; });
  k.visual(b.visual, x + lw + 9, y + 15, k.W - lw - 9, h - 15 - sh - 4);
  const sw = k.width(PR_T.so, 8.2, true) + 7, sy = y + h - sh / 2 + 1.1; k.rect(x, y + h - sh, k.W, sh, C.SOFT); k.put(PR_T.so, x + 3, sy, 8.2, true, C.good); k.put(b.so, x + sw, sy, k.fitZ(b.so, k.W - sw - 2, 8.2), false, C.TEXT);
}
function prPdfSources(k, ctx, y) {
  y = k.text(PR_T.srcT, k.L, y + 2, k.W, 12, { bold:true, color: PR_C.NAVY }) + 2; const c = PR_T.srcCols;
  k.table([{ w:86, t:c[0], color: PR_C.LINK }, { w:44, t:c[1] }, { w:26, t:c[2] }, { w:24, t:c[3], bold:true, color: PR_C.NAVY }], ctx.R.map(({ r }) => [{ t: r.title, link: r.links[0] }, r.org, r.year, r.reliability]), k.L, y, { size:7.5 });
}
function prPdfProgramme(k, ctx, { p, b }, y, h) {
  const C = PR_C, x = k.L, y1 = y + h, tone = prTone(p.tone), kw = (k.W - 6) / 3, chip = PR_T.tone[p.tone], cw = k.width(chip, 8, true) + 10, by = b.by + '  ·  ' + b.start.slice(0, 4) + ' to ' + b.end.slice(0, 4);
  k.rect(x, y, k.W, 0.5, tone); k.badge(ctx, b.icon, x, y, 12, tone); k.rect(k.R - cw, y + 0.4, cw, 7, tone); k.icon(ctx, PR_TICON[p.tone], k.R - cw + 1.8, y + 1.9, 4, C.WHITE); k.put(chip, k.R - cw + 7.2, y + 4.9, 8, true, C.WHITE);
  k.put(p.name, x + 15, y + 5.6, k.fitZ(p.name, k.W - cw - 18, 12.5, true), true, C.NAVY); k.put(by, x + 15, y + 10.8, k.fitZ(by, k.W - 16, 7.8), false, C.MUTE);
  y += 14.5; k.put(b.msg, x, y + 4, k.fitZ(b.msg, k.W, 11.4, true), true, C.TEXT); y += 7.5;
  b.kpis.forEach((t, i) => { const xx = x + i * (kw + 3); k.rect(xx, y, kw, 14.5, C.TILE); k.put(t[0], xx + 3, y + 6.8, k.fitZ(t[0], kw - 6, 14, true), true, C.NAVY); k.put(t[1], xx + 3, y + 11.8, k.fitZ(t[1], kw - 5, 7.6), false, C.MUTE); }); y += 17.5;
  const cols = [[PR_T.good, b.good, C.good, 'check'], [PR_T.watch, b.watch, C.poor, 'alert'], [PR_T.join, b.join, C.BLUE, 'plus']];
  const list = (a, xx, yy) => { a.forEach(t => { k.rect(xx + 3, yy + 1.5, 1.2, 1.2, C.MUTE); yy = k.text(t, xx + 6, yy, kw - 8, 8, { lh:1.32 }) + 1; }); return yy; };
  k.dry = true; const bh = 9.3 + Math.max(...cols.map(c => list(c[1], 0, 0))); k.dry = false;
  const y2 = y1 - 5 - bh, vh = y2 - y - 3; k.ring(b.ring, x, y, 40, vh, C.BLUE); k.visual(b.visual, x + 48, y, k.W - 48, vh);
  cols.forEach((c, i) => { const xx = x + i * (kw + 3); k.rect(xx, y2, kw, bh, C.TILE); k.rect(xx, y2, kw, 6.5, c[2]); k.icon(ctx, c[3], xx + 2, y2 + 1.2, 4, C.WHITE); k.put(c[0], xx + 7.6, y2 + 4.4, 8.6, true, C.WHITE); list(c[1], xx, y2 + 8.2); });
  let sx = x; const sy = y1 - 1.2; k.put(PR_T.sources, sx, sy, 7.2, false, C.MUTE); sx += k.width(PR_T.sources, 7.2);
  prSources(p.links).forEach(([t, u], i) => { const w = k.width(t, 7.2); if (i) { k.put(' · ', sx, sy, 7.2, false, C.MUTE); sx += k.width(' · ', 7.2); } k.put(t, sx, sy, 7.2, false, C.LINK); k.d.link(sx, sy - 3, w, 4, { url: u }); sx += w; });
}
function prPdfLeft(k, ctx, y) {
  y = k.text(PR_T.leftT, k.L, y + 2, k.W, 12, { bold:true, color: PR_C.NAVY }) + 2; const c = PR_T.leftCols;
  k.table([{ w:66, t:c[0], bold:true, color: PR_C.NAVY }, { w:24, t:c[1], bold:true, color: PR_C.mixed }, { w:90, t:c[2] }], ctx.B.considered, k.L, y, { size:8 });
}
const prRegVis = (r, key, title) => ({ type:'bars', title, unit:'', items: r[key].slice(0, 8).map(s => [s[0], Math.round(s[2] / 1e6), 0]) });
function prPdfRegister(k, ctx, y) {
  const r = ctx.reg, C = PR_C, kw = (k.W - 9) / 4, c = PR_T.cCols, rows = r.rows.slice(0, 15);
  r.tiles.forEach((t, i) => { const x = k.L + i * (kw + 3); k.rect(x, y, kw, 19, C.TILE); k.rect(x, y, kw, 0.8, C.ORANGE); k.put(t[0], x + 2.5, y + 8, k.fitZ(t[0], kw - 5, 14, true), true, C.NAVY); k.text(t[1], x + 2.5, y + 10.4, kw - 4, 7.2, { color: C.MUTE }); }); y += 24;
  k.visual(prRegVis(r, 'sectors', PR_T.cSector), k.L, y, 88, 56); k.visual(prRegVis(r, 'funders', PR_T.cFunders), k.L + 95, y, 85, 56); y = prSub(k, PR_T.cTable(rows.length), y + 60);
  y = k.table([{ w:76, t:c[0], color: C.LINK }, { w:32, t:c[1] }, { w:30, t:c[2] }, { w:14, t:c[3], align:'right', bold:true, color: C.NAVY }, { w:12, t:c[4], align:'right' }, { w:16, t:c[5], align:'right' }], rows.map(x => [{ t: x.title, link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), k.L, y, { size:7 }) + 2;
  k.text(PR_T.cNote, k.L, y, k.W, 7.2, { color: C.MUTE });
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
  const link = (u, t, z) => new X.ExternalHyperlink({ link: u, children: [run(t, z, { color: C.LINK })] }), jump = (id, t, z, o) => new X.InternalHyperlink({ anchor: id, children: [run(t, z, o)] });
  const px = mm => mm * 3.7795, b64 = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
  const icon = (key, mm, color) => { const p = (ctx.icons[color] || {})[key]; return p ? new X.ImageRun({ data: b64(p), transformation: { width: px(mm), height: px(mm) } }) : run('', 8); };
  // icon with a label on the same centre line; later lines of the label hang under its first word
  const up = (mm, z) => ({ position: Math.max(0, Math.round(mm * 1.417 - z * 0.36)) + 'pt' });
  const ic = (key, mm, color, t, z, o, id) => { const s = Object.assign({}, o, up(mm, z)); return [icon(key, mm, color), run('\t', z), id ? jump(id, t, z, s) : run(t, z, s)]; };
  const hang = (mm, b, a) => Object.assign({ indent: { left: prMm(mm), hanging: prMm(mm) }, tabStops: [{ type: X.TabStopType.LEFT, position: prMm(mm) }] }, sp(b || 0, a || 0));
  const pic = async (w, h, draw, alt) => { const cv = new PrCanvas(w, h); draw(new PrPen(cv)); return new X.ImageRun({ data: b64(cv.c.toDataURL('image/png')), transformation: { width: px(w), height: px(h) }, altText: { title: alt, description: alt, name:'chart' } }); };
  // a chart in words, as the picture's alternative text
  const say = v => v.title + ': ' + (v.type === 'lines' ? v.series.map(s => s[0] + ' ' + v.x.map((t, i) => t + ' ' + prVal(s[1][i], v.unit)).join(', ')) : v.items.map(i => v.type === 'pairs' ? i[0] + ' ' + v.legend[0] + ' ' + prVal(i[1], v.unit) + ', ' + v.legend[1] + ' ' + prVal(i[2], v.unit) : v.type === 'steps' ? i[0] + ' ' + i[1] : i[0] + ' ' + (i[3] || prVal(i[1], v.unit)))).join('; ');
  const NV = { bold:true, color: C.NAVY }, WH = { bold:true, color: C.WHITE }, MU = { color: C.MUTE }, W3 = [60, 60, 60], W4 = [45, 45, 45, 45], sep = i => i ? { left: edge(C.WHITE, 36) } : {};
  const kids = [], add = (...a) => kids.push(...a);
  const head = (t, s, id) => add(para([id ? new X.Bookmark({ id, children: [run(t, 15, NV)] }) : run(t, 15, NV)], Object.assign({ heading: X.HeadingLevel.HEADING_1, pageBreakBefore:true }, sp(0, 1))), para([run(s, 8.2, MU)], Object.assign({ border: { bottom: Object.assign(edge(C.ORANGE, 10), { space:4 }) } }, sp(0, 7))));
  const brk = () => add(para([run('', 1)], { pageBreakBefore:true, spacing: { before:0, after:0, line:20, lineRule: X.LineRuleType.EXACT } }));
  const sub = (t, b) => para([run(t, 10, NV)], Object.assign({ keepNext:true, heading: X.HeadingLevel.HEADING_2 }, sp(b == null ? 8 : b, 4)));
  const grid = (cols, rows, z) => tbl([{ head:true, c: cols.map(c => cell([para([run(c.t, z, WH)], c.right ? { alignment: X.AlignmentType.RIGHT } : {})], c.w, { fill: C.NAVY, m:[0.7, 1.2, 0.7, 1.5] })) },
    ...rows.map((r, ri) => cols.map((c, i) => { const v = r[i]; return cell([para([typeof v === 'object' && v ? link(v.link, v.t, z) : run(v == null ? '' : v, z, { bold: !!c.bold, color: c.color || C.TEXT })], c.right ? { alignment: X.AlignmentType.RIGHT } : {})], c.w, { fill: ri % 2 ? C.TILE : C.WHITE, m:[0.6, 1.2, 0.6, 1.5], borders: { bottom: edge(C.LINE, 4) } }); }))], cols.map(c => c.w));

  // page 1: key takeaways
  const ttl = PR_T.title(country), tk = [], gw = 180 / ctx.board.length;
  add(para([run(ttl, ttl.length > 50 ? 14 : 16, NV)], { heading: X.HeadingLevel.HEADING_1 }), para([run(PR_T.sub(ctx.asOf), 8.6, MU)], sp(1, 6)));
  add(tbl([[cell([para([run(B.headline, 12.4, WH)], { spacing: { before:0, after:0, line:300 } }), ...(B.headlineNote ? [para([run(B.headlineNote, 6.8, { color:'C9D6E6' })], sp(3, 0))] : [])], 180, { fill: C.NAVY, m:[3.5, 5, 3.5, 6], borders: { left: edge(C.ORANGE, 48) } })]], [180]), sub(PR_T.six));
  for (let i = 0; i < B.takeaways.length; i += 3) tk.push({ h:41, c: B.takeaways.slice(i, i + 3).map((t, j) => cell([para(ic(t.icon, 7, C.BLUE, t.big, t.big.length > 13 ? 12 : t.big.length > 8 ? 13 : 17, NV), hang(9.5)), para([run(t.title, 8.8, { bold:true })], sp(4, 2)), para([run(t.text, 8, MU)])], 60, { fill: C.TILE, m:[2.5, 1.5, 1.5, 3], borders: Object.assign({ top: edge(C.ORANGE, 14), bottom: edge(C.WHITE, 24) }, sep(j)) })) });
  add(tbl(tk, W3), sub(PR_T.verdicts(P.length), 8));
  add(tbl([ctx.board.map(([t, l], i) => cell([para(ic(PR_TICON[t], 3.8, C.WHITE, PR_T.tone[t] + '  ' + l.length, 7.8, WH), hang(5.2))], gw, { fill: prTone(t), mid:true, m:[1.3, 0.3, 1.3, 1.8], borders: sep(i) })),
    ctx.board.map(([, l], i) => cell(l.map(q => para(ic(q.b.icon, 4.2, C.NAVY, q.p.name, 7.5, { color: C.TEXT }, 'p' + q.n), hang(5.8, 3, 3))), gw, { fill: C.TILE, m:[1, 1.6, 1, 1.8], borders: sep(i) }))], ctx.board.map(() => gw)), sub(PR_T.best, 11));
  add(tbl([B.openings.slice(0, 3).map(o => cell([para(ic(o.icon, 5.4, C.NAVY, o.title, 8.8, NV), hang(7.5)), para([run(o.big, 14, { bold:true, color: C.ORANGE })], sp(4, 2)), para([run(o.text, 8)]), para([run(o.how, 8, { bold:true, color: C.good })], sp(3, 0))], 60, { m:[0.5, 2, 0.5, 3], borders: { left: edge(C.good, 18) } }))], W3), para([jump('open', PR_T.more(3), 7.6, { bold:true, color: C.LINK })], sp(6, 0)));

  // page 2: all programmes compared
  head(PR_T.boardT, PR_T.boardS); const bw = [64, 39, 33, 44], rows = [PR_T.cols.map((c, i) => cell([para([run(c, 7.4, { bold:true, color: C.MUTE })])], bw[i], { m:[0, 0, 1, i ? 0 : 1.5] }))], bd = { bottom: edge(C.LINE, 4) }, rh = 12.4;
  for (const [t, l] of ctx.board) { rows.push([cell([para(ic(PR_TICON[t], 3.8, C.WHITE, PR_T.tone[t], 8.2, WH), hang(6))], 180, { span:4, fill: prTone(t), mid:true, m:[0.7, 1, 0.7, 1.5] })]);
    for (const q of l) { const im = [await pic(35, rh, k => k.size(q.b, ctx.maxUsd, 0, 1.6, 33), q.p.name + ': US$' + q.b.usd + 'M'), await pic(29, rh, k => k.paid(q.b, 0, 1.6, 28), q.b.paid == null ? PR_T.notPub : (q.b.paidNote || PR_T.cols[2]) + ' ' + q.b.paid + '%'), await pic(44, rh, k => k.span(ctx, q.b, prTone(t), 0, 1.6, 43.5), q.b.start + ' to ' + q.b.end)];
      rows.push([cell([para(ic(q.b.icon, 5.6, C.NAVY, q.p.name, q.p.name.length > 30 ? 7.2 : 8.3, NV), hang(8)), para([jump('p' + q.n, PR_T.page(q.page), 7, { color: C.LINK })], { indent: { left: prMm(8) } })], 64, { mid:true, borders: bd, m:[0.4, 0, 0.4, 1.5] }), ...im.map((g, i) => cell([para([g])], bw[i + 1], { mid:true, borders: bd, m:[0.6, 0, 0.4, 0] }))]); } }
  add(tbl(rows, bw), para([run('▌', 7, { color: C.ORANGE }), run(PR_T.today, 6.8, MU)], Object.assign({ indent: { left: prMm(136) } }, sp(3, 6))));
  add(tbl([B.reads.slice(0, 3).map((r, i) => cell([para([run(r[0], 18, NV)]), para([run(r[1], 8.2)], sp(2, 0))], 60, { fill: C.TILE, m:[2, 2, 2, 3], borders: Object.assign({ top: edge(C.ORANGE, 14) }, sep(i)) }))], W3));

  // page 3: openings
  head(PR_T.openT, PR_T.openS, 'open'); const or = [];
  for (let i = 0; i < B.openings.length; i += 2) { const two = B.openings.slice(i, i + 2);
    or.push({ h:38, c: two.map((o, j) => cell([para(ic(o.icon, 7, C.NAVY, o.title, 9.8, NV), hang(10)), para([run(o.big, 19, { bold:true, color: C.ORANGE })], sp(6, 4)), para([run(o.text, 8.5)])], 90, { fill: C.TILE, m:[2.5, 3, 1, 4], borders: sep(j) })) });
    or.push({ h:9, c: two.map((o, j) => cell([para(ic('plus', 4, C.NAVY, o.how, 8, { bold:true, color: C.good }), hang(5.6))], 90, { fill: C.SOFT, mid:true, m:[1, 2, 1, 4], borders: Object.assign({ bottom: edge(C.WHITE, 48) }, sep(j)) })) }); }
  add(tbl(or, [90, 90])); if (B.leave) add(gap(6), tbl([[cell([para([run(PR_T.leave, 8.6, { bold:true })])], 40, { fill:'F3F3F3', m:[2.5, 1, 2.5, 4], borders: { left: edge(C.MUTE, 24) } }), cell([para([run(B.leave, 8)])], 140, { fill:'F3F3F3', m:[2.5, 3, 2.5, 1] })]], [40, 140]));
  add(sub(PR_T.commonT, 14), tbl([B.common.map(c => cell([para([icon(c[0], 7, c[0] === 'alert' ? C.ORANGE : C.BLUE)]), para([run(c[1], 8.6, NV)], sp(3, 2)), para([run(c[2], 8)])], 45, { m:[0, 3, 0, 0] }))], W4));

  // the need in charts
  for (let i = 0; i < R.length; i++) { const { r, b } = R[i], vh = 57, img = await pic(116, vh, k => k.visual(b.visual, 0, 0, 115, vh), say(b.visual)), top = { top: edge(C.NAVY, 8) }; if (i === 0) head(PR_T.needT, PR_T.needS); else if (i % 3 === 0) brk(); else add(gap(15));
    add(tbl([[cell([para([icon(b.icon, 6, C.WHITE)], centre)], 11, { fill: C.NAVY, mid:true, m:[0, 0, 0, 0], borders: top }), cell([para([run((r.org + '  ·  ' + r.year).toUpperCase(), 6.6, { bold:true, color: C.ORANGE }), run('     ', 6.6), link(r.links[0], PR_T.open, 7)]), para([run(b.msg, b.msg.length > 60 ? 9.4 : 11, NV)], sp(1, 0))], 169, { m:[0.8, 0, 0.8, 2.5], borders: top })]], [11, 169]), gap(5),
      tbl([[cell([para([run(b.hero[0], b.hero[0].length > 8 ? 17 : 22, NV)]), para([run(b.hero[1], 8.2)], sp(2, 7)), ...b.stats.flatMap(s => [para([run(s[0], 10.4, { bold:true, color: C.BLUE })], Object.assign({ border: { top: Object.assign(edge(C.LINE, 4), { space:2 }) } }, sp(3, 1))), para([run(s[1], 7.5, MU)], sp(0, 6))])], 60, { m:[0, 5, 0, 0] }), cell([para([img])], 120, { m:[0, 0, 0, 2] })]], [60, 120]), gap(4),
      tbl([[cell([para([run(PR_T.so + '   ', 7.8, { bold:true, color: C.good }), run(b.so, b.so.length > 85 ? 7.1 : 7.8)])], 180, { fill: C.SOFT, mid:true, m:[1.6, 1, 1.6, 3] })]], [180])); }
  if (ctx.srcOwn) brk(); else add(gap(8)); const sc = PR_T.srcCols, lc = PR_T.leftCols;
  add(sub(PR_T.srcT), grid([{ w:86, t:sc[0] }, { w:44, t:sc[1] }, { w:26, t:sc[2] }, { w:24, t:sc[3], bold:true, color: C.NAVY }], R.map(({ r }) => [{ t: r.title, link: r.links[0] }, r.org, r.year, r.reliability]), 7.8));

  // the programmes
  for (let i = 0; i < P.length; i++) { const { p, b, n } = P[i], tone = prTone(p.tone), vh = i < 2 ? 52 : 59, top = { top: edge(tone, 8) }; if (i === 0) head(PR_T.progT, PR_T.progS); else if (i % 2 === 0) brk(); else add(gap(15));
    const rg = await pic(40, vh, k => k.ring(b.ring, 0, 0, 40, vh), b.ring[1] + ' ' + b.ring[2]), im = await pic(131, vh, k => k.visual(b.visual, 0, 0, 130, vh), say(b.visual)), box = [[PR_T.good, b.good, C.good, 'check'], [PR_T.watch, b.watch, C.poor, 'alert'], [PR_T.join, b.join, C.BLUE, 'plus']];
    add(tbl([[cell([para([icon(b.icon, 7, C.WHITE)], centre)], 12, { fill: tone, mid:true, m:[0, 0, 0, 0], borders: top }), cell([para([new X.Bookmark({ id:'p' + n, children: [run(p.name, 12, NV)] })], { heading: X.HeadingLevel.HEADING_2 }), para([run(b.by + '  ·  ' + b.start.slice(0, 4) + ' to ' + b.end.slice(0, 4), 7, MU)], sp(1, 0))], 126, { m:[0.8, 0, 0.8, 3], borders: top }), cell([para([icon(PR_TICON[p.tone], 3.8, C.WHITE), run('  ' + PR_T.tone[p.tone], 7.8, Object.assign({}, WH, up(3.8, 7.8)))], centre)], 42, { fill: tone, mid:true, m:[0, 0, 0, 0], borders: top })]], [12, 126, 42]),
      para([run(b.msg, b.msg.length > 68 ? 9.4 : 10.8, { bold:true })], sp(6, 5)),
      tbl([b.kpis.map((t, j) => cell([para([run(t[0], 12.5, NV)]), para([run(t[1], t[1].length > 36 ? 6.4 : 7.2, MU)], sp(1, 0))], 60, { fill: C.TILE, m:[1.2, 0.5, 1.2, 3], borders: sep(j) }))], W3), gap(6),
      tbl([[cell([para([rg])], 47, { m:[0, 0, 0, 0] }), cell([para([im])], 133, { m:[0, 0, 0, 0] })]], [47, 133]), gap(5),
      tbl([box.map((c, j) => cell([para(ic(c[3], 3.8, C.WHITE, c[0], 8.2, WH), hang(5.6))], 60, { fill: c[2], mid:true, m:[0.9, 1, 0.9, 2], borders: sep(j) })), box.map((c, j) => cell(c[1].map(t => para([run(t, 7.9)], Object.assign({ numbering: { reference:'sq', level:0 } }, sp(0, 2)))), 60, { fill: C.TILE, m:[1.4, 1.5, 0.6, 2], borders: sep(j) }))], W3),
      para([run(PR_T.sources, 6.8, MU), ...prSources(p.links).flatMap(([t, u], j) => [...(j ? [run(' · ', 6.8, MU)] : []), link(u, t, 6.8)])], sp(4, 0))); }
  if (ctx.leftOwn) brk(); else add(gap(12));
  add(sub(PR_T.leftT), grid([{ w:66, t:lc[0], bold:true, color: C.NAVY }, { w:24, t:lc[1], bold:true, color: C.mixed }, { w:90, t:lc[2] }], B.considered, 8.2));

  // last page: register
  if (reg) { head(PR_T.cTitle, PR_T.cSub(reg.count, prDate(reg.asOf))); const s = prRegVis(reg, 'sectors', PR_T.cSector), f = prRegVis(reg, 'funders', PR_T.cFunders), c = PR_T.cCols, big = reg.rows.slice(0, 15);
    add(tbl([reg.tiles.map((t, i) => cell([para([run(t[0], t[0].length > 12 ? 8.8 : 13, NV)]), para([run(t[1], 6.9, MU)], sp(1, 0))], 45, { fill: C.TILE, m:[1.5, 1, 1.5, 2.5], borders: Object.assign({ top: edge(C.ORANGE, 14) }, sep(i)) }))], W4), gap(8),
      tbl([[cell([para([await pic(88, 54, k => k.visual(s, 0, 0, 87, 54), say(s))])], 93, { m:[0, 0, 0, 0] }), cell([para([await pic(86, 54, k => k.visual(f, 0, 0, 85, 54), say(f))])], 87, { m:[0, 0, 0, 0] })]], [93, 87]), sub(PR_T.cTable(big.length)),
      grid([{ w:74, t:c[0] }, { w:33, t:c[1] }, { w:31, t:c[2] }, { w:14, t:c[3], right:true, bold:true, color: C.NAVY }, { w:12, t:c[4], right:true }, { w:16, t:c[5], right:true }], big.map(x => [{ t: prCut(x.title, 90), link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), 7), para([run(PR_T.cNote, 6.9, MU)], sp(5, 0))); }

  const full = { left: -prMm(15), right: -prMm(15), firstLine: prMm(15) }, h0 = { run: { font:'Verdana', color: C.NAVY, bold:true }, paragraph: { spacing: { before:0, after:0 } } };
  const doc = new X.Document({ title: ttl, creator:'Country Needs Dashboard', description:'Active programmes and investment',
    styles: { default: { document: { run: { font:'Verdana', size:17, color: C.TEXT } }, heading1: h0, heading2: h0 } },
    numbering: { config: [{ reference:'sq', levels: [{ level:0, format: X.LevelFormat.BULLET, text:'■', alignment: X.AlignmentType.LEFT, style: { run: { font:'Arial', size:9, color: C.MUTE }, paragraph: { indent: { left:190, hanging:190 } } } }] }] },
    sections: [{ properties: { page: { size: { width: prMm(210), height: prMm(297) }, margin: { top: prMm(14), bottom: prMm(13), left: prMm(15), right: prMm(15), header:0, footer: prMm(5) } } },
      headers: { default: new X.Header({ children: [para([run(PR_T.running(country), 7.4, WH)], { shading: shade(C.NAVY), indent: full, spacing: { before:0, after:0, line:480, lineRule: X.LineRuleType.EXACT } })] }) },
      footers: { default: new X.Footer({ children: [para([run(PR_T.foot(ctx.asOf) + '\t', 6.4, MU), new X.TextRun({ children: [X.PageNumber.CURRENT], size:13, color: C.MUTE })], { tabStops: [{ type: X.TabStopType.RIGHT, position: prMm(180) }], border: { top: Object.assign(edge(C.LINE, 4), { space:4 }) } })] }) },
      children: kids }] });
  return X.Packer.toBlob(doc);
}

if (typeof window !== 'undefined') window.buildProgrammeReport = buildProgrammeReport;
