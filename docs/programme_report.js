/* programme_report.js — "Active programmes and investment" report, as PDF or Word.
 *
 * One page per item, in the style of the Somaliland water digest the report is modelled on:
 *   page 1   contents and the points the reports agree on
 *   Part A   key international reports, one page each       ┐ researched, docs/data/digests/{ISO3}.json
 *   Part B   programmes and investments with evidence       ┘
 *   Part C   register of every large active programme         collected monthly, docs/data/programmes/{ISO3}.json
 *
 * buildProgrammeReport({ country, digest, register, fmt: 'pdf' | 'docx' }) → Blob
 * The PDF is drawn with jsPDF as real text with working links (DejaVu Sans, docs/fonts/). The Word file is built with
 * the docx library and uses Verdana, which has almost the same letter widths and is on every Windows and Mac computer.
 * English only for now: all fixed wording is in PR_T so an Arabic set can be added.
 */
'use strict';

const PR_DOCX_URL = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';
const PR_C = { NAVY:'14365A', ORANGE:'F5722E', LINK:'1B74C5', TILE:'F1F5FB', LINE:'C9CED6', TEXT:'1A1A1A', MUTE:'5A5F66', BLUE:'2079D8', WHITE:'FFFFFF',
  good:'0A7D28', mixed:'B86A00', early:'4A6785', poor:'B3261E' };

const PR_T = {
  running: c => c.toUpperCase() + '  ·  ACTIVE PROGRAMMES AND INVESTMENT  ·  ONE PAGE EACH',
  foot: d => "Summaries are in this digest's own words; consult the originals for exact wording  ·  Sources read " + d,
  title: c => c + ': active programmes and investment',
  intro: (a, b, c) => [['Part A', 1], [' summarises ' + a + ' reports from international organisations and government, one page each: what the report is, its main numbers, findings and recommendations, what it means for a funder, and how far to rely on it. '],
    ['Part B', 1], [' gives one page to each of ' + b + ' programmes and investments that are running now and have published evidence behind them. '],
    ...(c ? [['Part C', 1], [' lists the largest active programmes that funders report to open databases. ']] : []), ['Every page carries links to the originals.']],
  page:'Page', partA:'Part A: report', org:'Organisation', year:'Year', rel:'Reliability', partB:'Part B: programme', funders:'Funders', verdict:'Verdict', partC:'Part C: register', partCrow:'Active programmes reported by funders', partCorg:'IATI and World Bank databases',
  agree: n => n + ' things the reports agree on',
  what:'What it is and how it was done', findings:'Main findings', data:'Key data', recommends:'What the report recommends', funder:'What it means for a funder', limits:'Reliability and limits',
  bTitle:'Part B  Active programmes and investments',
  bIntro:"A programme earns a page if it is running now, has a credible funder, operates at meaningful scale, and has published results or milestones that can be checked against at least one other source. A page is not an endorsement: some programmes here are too new to judge and some are behind. The verdict is this digest's own judgement from those sources, so each page lists weaknesses as well.",
  programme:'Programme', scale:'Scale', runningNow:'Running now', evidence:'Evidence', considered:'Considered and not given a page', whyNot:'Why not', common:'What the working programmes have in common',
  does:'What it does', results:'Results to date', why:'Why it counts as working', glance:'At a glance', weak:'Weaknesses and open questions', plugin:'How a new funder could plug in',
  cTitle:'Part C  Register of active programmes',
  cIntro: (c, d) => 'Programmes that funders themselves publish as under way in ' + c + ', collected on ' + d + ' from the International Aid Transparency Initiative (IATI, through d-portal.org) and the World Bank project database. Only programmes wholly in the country, with a published commitment and an end date still ahead, are counted.',
  cTiles: ['active programmes published', 'in published commitments, before removing overlaps', 'largest sector by commitments', 'largest reporting funder'],
  cSector:'Commitments by main sector, US$ million', cFunders:'Largest funders', cCount:'Programmes', cCommit:'Commitments',
  cNoteHead:'How to read it',
  cNotes: ['Published by the funders and not checked one by one. Private investment and Gulf funds that do not report to IATI are missing.',
    'A joint programme can be reported by both its funder and its implementer, so totals are indicative and should not be quoted as aid received.',
    'Spending is what the database shows on the day and can lag the programme pages; a dash means none is published yet.',
    'United States entries may be out of date: many awards were ended in 2025 and the published records do not always show it.'],
  cTable: n => 'The ' + n + ' largest, by commitment', cCols: ['Programme', 'Funder', 'Sector', 'US$M', 'Spent', 'Ends'],
  nums: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen'],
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
const prTone = t => PR_C[t] || PR_C.mixed;
const prNum = (n, cap) => { const w = PR_T.nums[n] || String(n); return cap ? w : w.toLowerCase(); };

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
// Page number of every item (one page each)
function prPages(D, reg) {
  const a = D.reports.map((r, i) => 2 + i), bo = 2 + D.reports.length, b = D.programmes.map((p, i) => bo + 1 + i);
  return { a, bo, b, c: reg ? bo + 1 + D.programmes.length : null };
}

async function buildProgrammeReport(opts) {
  const D = opts.digest, reg = prRegister(opts.register, D.names);
  const ctx = { country: opts.country, D, reg, pages: prPages(D, reg), asOf: D.asOf };
  const pdf = await prPdf(ctx);                          // also finds the text size at which each page fits
  return opts.fmt === 'docx' ? prDocx(ctx, pdf.scales) : pdf.doc.output('blob');
}

// ═══════════════════════════════ PDF ═══════════════════════════════
let _prFonts = null;
function prLoadFonts() {
  const one = f => Promise.race([fetch('fonts/' + f).then(r => { if (!r.ok) throw new Error('Report font missing'); return r.arrayBuffer(); }), new Promise((_, no) => setTimeout(() => no(new Error('The report font took too long to load')), 30000))])
    .then(buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); });
  if (!_prFonts) _prFonts = Promise.all([one('DejaVuSans.ttf'), one('DejaVuSans-Bold.ttf')]).catch(e => { _prFonts = null; throw e; });
  return _prFonts;
}
async function prPdf(ctx) {
  const [{ jsPDF }, fonts] = await Promise.all([Promise.race([pdfLoadJsPDF(), new Promise((_, no) => setTimeout(() => no(new Error('The PDF library took too long to load')), 30000))]), prLoadFonts()]);
  const doc = new jsPDF({ unit:'mm', format:'a4', compress:true });
  doc.addFileToVFS('dv.ttf', fonts[0]); doc.addFont('dv.ttf', 'dv', 'normal');
  doc.addFileToVFS('dvb.ttf', fonts[1]); doc.addFont('dvb.ttf', 'dv', 'bold');
  doc.setProperties({ title: PR_T.title(ctx.country), subject:'Active programmes and investment', creator:'Country Needs Dashboard' });
  const k = new PrPen(doc), scales = {}, { D, reg, pages } = ctx;
  let first = true;
  const page = () => { if (!first) doc.addPage(); first = false; k.frame(ctx, doc.getNumberOfPages()); };
  // draw at the largest text size that still fits on one page
  const fit = (key, max, draw) => {
    let s = max; for (; s > 0.66; s -= 0.02) { k.dry = true; k.s = s; if (draw() <= k.bottom) break; }
    k.dry = false; k.s = s; scales[key] = s; page(); draw();
  };
  fit('front', 1.06, () => prPdfFront(k, ctx));
  D.reports.forEach((r, i) => fit('a' + i, 1.1, () => prPdfReport(k, r, 'A' + (i + 1))));
  fit('bo', 1.06, () => prPdfOpener(k, ctx));
  D.programmes.forEach((p, i) => fit('b' + i, 1.1, () => prPdfProgramme(k, p, 'B' + (i + 1))));
  if (reg) { k.dry = false; k.s = 1; page(); prPdfRegister(k, ctx, page); }
  return { doc, scales };
}

// A small drawing layer over jsPDF. Positions in mm, sizes in points; k.s scales text and spacing; k.dry only measures.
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
  tiles(list, y) {
    const w = this.W / 4, s = this.s, h = Math.max(...list.map(t => this.tile(t, 0, 0, w, true)));
    this.rect(this.L, y, this.W, 0.6, PR_C.ORANGE); y += 0.6;
    list.forEach((t, i) => { this.rect(this.L + i * w, y, w - (i < 3 ? 0.7 : 0), h, PR_C.TILE); this.tile(t, this.L + i * w, y, w); });
    return y + h + 1.2 * s;
  }
  tile(t, x, y, w, measure) {
    const was = this.dry; if (measure) this.dry = true;
    let z = 13.5 * this.s; while (z > 8 && this.width(t[0], z, true) > w - 5) z -= 0.3;
    this.text(t[0], x + 2.2, y + 1.6, w - 4, z, { bold:true, color: PR_C.NAVY });
    const e = this.text(t[1], x + 2.2, y + 1.6 + 13.5 * this.s * 0.3528 * 1.3, w - 4.4, 7.2 * this.s, { color: PR_C.MUTE }) + 1.8;
    this.dry = was; return e - y;
  }
  links(list, y) { const z = 7 * this.s;
    (list || []).forEach(u => { let t = u.replace(/^https?:\/\/(www\.)?/, ''); while (this.width(t, z) > this.W && t.length > 20) t = t.slice(0, -4) + '…';
      const e = this.text(t, this.L, y, this.W + 5, z, { color: PR_C.LINK }); if (!this.dry) this.d.link(this.L, y, Math.min(this.W, this.width(t, z)), e - y, { url: u }); y = e; });
    return y + 0.6; }
  chart(c, x, y, w) {
    const s = this.s, z = 6.8 * s; y = this.text(c.title, x, y + 1, w, 7.8 * s, { bold:true }) + 1;
    const lw = Math.min(w * 0.5, Math.max(...c.bars.map(b => this.width(b[0], z))) + 2), max = Math.max(...c.bars.map(b => Math.abs(b[1]))) || 1, bw = w - lw - 2 - Math.max(...c.bars.map(b => this.width(prVal(b[1], c.unit), z))), rh = 4.6 * s;
    c.bars.forEach(b => { const n = this.dry ? 0 : 1; let t = b[0]; while (this.width(t, z) > lw - 1.5 && t.length > 6) t = t.slice(0, -2).trimEnd() + '…';
      if (n) { this.put(t, x + lw - 1.5 - this.width(t, z), y + rh * 0.66, z, false, PR_C.MUTE); this.rect(x + lw, y + rh * 0.18, bw * Math.abs(b[1]) / max, rh * 0.64, b[2] ? PR_C.ORANGE : PR_C.BLUE);
        this.put(prVal(b[1], c.unit), x + lw + bw * Math.abs(b[1]) / max + 1, y + rh * 0.66, z, false, PR_C.TEXT); }
      y += rh; });
    if (c.caption) y = this.text(c.caption, x, y + 1, w, 6.8 * s, { color: PR_C.MUTE });
    return y + 1;
  }
  frame(ctx, n) {
    this.rect(0, 0, 210, 9, PR_C.NAVY); this.put(PR_T.running(ctx.country), this.L, 5.9, 7.6, true, PR_C.WHITE);
    this.line(this.L, 286, this.R, PR_C.LINE, 0.2); this.put(PR_T.foot(ctx.asOf), this.L, 289.6, 6.6, false, PR_C.MUTE);
    const t = String(n); this.put(t, this.R - this.width(t, 6.6), 289.6, 6.6, false, PR_C.MUTE);
  }
}
const prVal = (v, unit) => { const n = Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }), u = String(unit || '').trim(), m = u.match(/^(US[$]|EUR|JO?D) ?(M|bn)?$/);
  return u === '%' ? n + '%' : m ? m[1] + (m[1] === 'US$' ? '' : ' ') + n + (m[2] || '') : u ? n + ' ' + u : n; };

function prPdfFront(k, ctx) {
  const { D, reg, pages } = ctx, N = PR_C.NAVY; let y = k.top;
  y = k.text(PR_T.title(ctx.country), k.L, y, k.W, 16.5, { bold:true, color: N }) + 1;
  y = k.para(PR_T.intro(prNum(D.reports.length), prNum(D.programmes.length), !!reg), k.L, y, k.W) + 1.5;
  y = k.table([{ w:13, t: PR_T.page, bold:true, color:N }, { w:84, t: PR_T.partA }, { w:38, t: PR_T.org }, { w:22, t: PR_T.year }, { w:23, t: PR_T.rel }],
    D.reports.map((r, i) => [{ t: String(pages.a[i]), page: pages.a[i] }, r.title, r.org, r.year, r.reliability]), k.L, y, { size:7.4 }) + 2;
  y = k.table([{ w:13, t: PR_T.page, bold:true, color:N }, { w:60, t: PR_T.partB }, { w:66, t: PR_T.funders }, { w:41, t: PR_T.verdict }],
    D.programmes.map((p, i) => [{ t: String(pages.b[i]), page: pages.b[i] }, p.name, p.funders, p.verdict]), k.L, y, { size:7.4 }) + 2;
  if (reg) y = k.table([{ w:13, t: PR_T.page, bold:true, color:N }, { w:60, t: PR_T.partC }, { w:107, t:'' }], [[{ t: String(pages.c), page: pages.c }, PR_T.partCrow, PR_T.partCorg]], k.L, y, { size:7.4 }) + 1;
  y = k.head(PR_T.agree(prNum(D.agree.length, true)), k.L, y, k.W);
  return k.bullets(D.agree, k.L, y, k.W);
}
function prPdfItemHead(k, code, over, title, sub, links) {
  let y = k.top; const x = k.L + 13.5, w = k.W - 13.5;
  k.rect(k.L, y, 10, 10, PR_C.ORANGE); const z = code.length > 2 ? 10 : 13; k.put(code, k.L + 5 - k.width(code, z, true) / 2, y + 5 + z * 0.127, z, true, PR_C.WHITE);
  y = k.text(over.toUpperCase(), x, y - 0.4, w, 7.6, { bold:true, color: PR_C.ORANGE }) + 0.3;
  let tz = 13; while (tz > 10.5 && k.width(title, tz, true) > w) tz -= 0.25;
  y = k.text(title, x, y, w, tz, { bold:true, color: PR_C.NAVY, lh:1.25 }) + 0.3;
  y = Math.max(k.top + 10, k.text(sub, x, y, w, 7.8, { color: PR_C.MUTE })) + 1;
  k.rect(k.L, y, k.W, 0.45, PR_C.ORANGE);
  return k.links(links, y + 1.2);
}
const PR_LW = 100, PR_RX = 119, PR_RW = 76;              // the two columns of an item page
function prPdfGlance(k, title, rows, y) { return k.table([{ w:34, t: title }, { w: PR_RW - 34, t:'', bold:true, color: PR_C.NAVY }], rows, PR_RX, y + 2.2 * k.s, {}) + 1.5 * k.s; }
function prPdfReport(k, r, code) {
  let y = prPdfItemHead(k, code, r.org, r.title, r.type, r.links);
  y = k.para(r.what, k.L, k.head(PR_T.what, k.L, y, k.W), k.W) + 1.6 * k.s;
  y = k.tiles(r.tiles, y);
  let l = k.bullets(r.findings, k.L, k.head(PR_T.findings, k.L, y, PR_LW), PR_LW);
  l = k.bullets(r.recommends, k.L, k.head(PR_T.recommends, k.L, l, PR_LW), PR_LW);
  let q = prPdfGlance(k, r.dataTitle || PR_T.data, r.data, y);
  if (r.chart) q = k.chart(r.chart, PR_RX, q, PR_RW);
  y = Math.max(l, q);
  y = k.para(r.funder, k.L, k.head(PR_T.funder, k.L, y, k.W), k.W);
  return k.para([[r.reliability + '. ', 1], [r.limits]], k.L, k.head(PR_T.limits, k.L, y, k.W), k.W);
}
function prPdfProgramme(k, p, code) {
  let y = prPdfItemHead(k, code, p.funders, p.title, p.meta, p.links);
  const vh = 6.2 * k.s; k.rect(k.L, y, k.W, vh, prTone(p.tone)); k.put((PR_T.verdict + ': ' + p.verdict).toUpperCase(), k.L + 2.2, y + vh / 2 + 1.1, 7.9 * k.s, true, PR_C.WHITE); y += vh;
  y = k.para(p.what, k.L, k.head(PR_T.does, k.L, y, k.W), k.W) + 1.6 * k.s;
  y = k.tiles(p.tiles, y);
  let l = k.bullets(p.results, k.L, k.head(PR_T.results, k.L, y, PR_LW), PR_LW);
  l = k.bullets(p.why, k.L, k.head(p.whyHead || PR_T.why, k.L, l, PR_LW), PR_LW);
  let q = prPdfGlance(k, PR_T.glance, p.glance, y);
  if (p.chart) q = k.chart(p.chart, PR_RX, q, PR_RW);
  q = k.bullets(p.weak, PR_RX, k.head(PR_T.weak, PR_RX, q - 1, PR_RW), PR_RW);
  y = Math.max(l, q);
  return k.para(p.plugin, k.L, k.head(PR_T.plugin, k.L, y, k.W), k.W);
}
function prPdfOpener(k, ctx) {
  const { D, pages } = ctx, N = PR_C.NAVY; let y = k.text(PR_T.bTitle, k.L, k.top, k.W, 15, { bold:true, color: N }) + 1;
  y = k.para(PR_T.bIntro, k.L, y, k.W) + 1.5;
  y = k.table([{ w:48, t: PR_T.programme, bold:true, color:N }, { w:38, t: PR_T.scale }, { w:29, t: PR_T.runningNow }, { w:35, t: PR_T.evidence }, { w:30, t: PR_T.verdict }],
    D.programmes.map((p, i) => [{ t: p.name, page: pages.b[i] }, p.scale, p.running, p.evidenceNote, p.verdict]), k.L, y, { size:7.5 });
  y = k.head(PR_T.considered, k.L, y, k.W);
  y = k.table([{ w:62, t: PR_T.programme, bold:true, color:N }, { w:118, t: PR_T.whyNot }], D.considered.map(c => [c.name, c.why]), k.L, y, { size:7.5 });
  return k.bullets(D.common, k.L, k.head(PR_T.common, k.L, y, k.W), k.W);
}
function prPdfRegister(k, ctx, newPage) {
  const r = ctx.reg, N = PR_C.NAVY; let y = k.text(PR_T.cTitle, k.L, k.top, k.W, 15, { bold:true, color:N }) + 1;
  y = k.tiles(r.tiles, k.para(PR_T.cIntro(ctx.country, prDate(r.asOf)), k.L, y, k.W) + 2);
  const l = k.chart(r.chart, k.L, y + 1, PR_LW - 2);
  const q = k.table([{ w:36, t: PR_T.cFunders, }, { w:19, t: PR_T.cCount, align:'right' }, { w:21, t: PR_T.cCommit, align:'right' }], r.funders.slice(0, 8).map(f => [f[0], f[1], prUsd(f[2])]), PR_RX, y + 2, { size:7 });
  y = k.bullets(PR_T.cNotes, k.L, k.head(PR_T.cNoteHead, k.L, Math.max(l, q), k.W), k.W);
  y = k.head(PR_T.cTable(r.rows.length), k.L, y, k.W);
  const c = PR_T.cCols;
  k.table([{ w:75, t:c[0], color: PR_C.LINK }, { w:33, t:c[1] }, { w:29, t:c[2] }, { w:13, t:c[3], align:'right', bold:true, color:N }, { w:13, t:c[4], align:'right' }, { w:17, t:c[5], align:'right' }],
    r.rows.map(x => [{ t: x.title, link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), k.L, y, { size:6.9, onPage: newPage });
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
const PR_WORD = 1.06;                                     // Word text size against the PDF's: Word sets lines tighter, so a little larger still fits one page
const prMm = mm => Math.round(mm * 56.6929);               // mm → twentieths of a point
async function prDocx(ctx, scales) {
  const X = await prLoadDocx(), { D, reg, pages, country } = ctx, C = PR_C, NONE = { style: X.BorderStyle.NONE, size: 0, color:'FFFFFF' };
  const noB = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
  let s = 1;                                              // text scale of the current page
  const run = (t, z, o) => new X.TextRun(Object.assign({ text: String(t), size: Math.round(z * 2) }, o || {}));
  const runs = (t, z, o) => Array.isArray(t) ? t.map(([x, b]) => run(x, z, Object.assign({}, o, b ? { bold:true } : {}))) : [run(t, z, o)];
  const P = (children, o) => new X.Paragraph(Object.assign({ children, spacing: { before:0, after:0 } }, o || {}));
  const sp = (b, a) => ({ spacing: { before: Math.round(b * 20), after: Math.round(a * 20) } });
  const shade = hex => ({ type: X.ShadingType.CLEAR, color:'auto', fill: hex });
  const head = t => P([run(t, 10 * s, { bold:true, color: C.NAVY })], Object.assign({ keepNext:true, heading: X.HeadingLevel.HEADING_2 }, sp(5 * s, 1.5 * s)));
  const para = t => P(runs(t, 8.6 * s), sp(0, 4 * s));
  const bullets = list => list.map(b => P(Array.isArray(b) ? [run(b[0] + ' ', 8.6 * s, { bold:true }), run(b[1], 8.6 * s)] : [run(b, 8.6 * s)], Object.assign({ numbering: { reference:'sq', level:0 } }, sp(0, 2 * s))));
  const gap = z => P([run('', z || 2)], { spacing: { before:0, after:0, line: Math.round((z || 2) * 20), lineRule: X.LineRuleType.EXACT } });
  const url = (u, t, z) => new X.ExternalHyperlink({ link: u, children: [run(t, z, { color: C.LINK })] });
  const jump = (id, t, z, o) => new X.InternalHyperlink({ anchor: id, children: [run(t, z, o)] });
  const cell = (children, w, o) => new X.TableCell(Object.assign({ children, width: { size: prMm(w), type: X.WidthType.DXA }, margins: { top:30, bottom:30, left:85, right:85 } }, o || {}));
  const tableOf = (rows, widths, o) => new X.Table(Object.assign({ rows, columnWidths: widths.map(prMm), width: { size: widths.reduce((a, w) => a + prMm(w), 0), type: X.WidthType.DXA }, layout: X.TableLayoutType.FIXED, borders: noB }, o || {}));
  const navy = { style: X.BorderStyle.SINGLE, size:4, color: C.NAVY };
  const rule = { top: NONE, left: NONE, right: NONE, bottom: { style: X.BorderStyle.SINGLE, size:4, color: C.LINE } };
  const table = (cols, rows, z0) => { const z = (z0 || 7.4) * s, al = c => c.align === 'right' ? { alignment: X.AlignmentType.RIGHT } : {},
      last = c => !cols[cols.length - 1].t && c === cols[cols.length - 2];   // an untitled last column shares the heading before it
    return tableOf([new X.TableRow({ tableHeader:true, cantSplit:true, children: cols.filter(c => c.t).map(c => cell([P([run(c.t, z, { bold:true, color: C.WHITE })], al(c))], c.w + (last(c) ? cols[cols.length - 1].w : 0), { columnSpan: last(c) ? 2 : 1, shading: shade(C.NAVY), borders: { top:navy, left:navy, right:navy, bottom:navy } })) }),
      ...rows.map((r, ri) => new X.TableRow({ cantSplit:true, children: cols.map((c, i) => { const v = r[i], o = { bold: c.bold, color: c.color || C.TEXT }, t = v && typeof v === 'object' ? v.t : v == null ? '' : String(v);
        return cell([P([typeof v === 'object' && v && v.link ? url(v.link, t, z) : typeof v === 'object' && v && v.to ? jump(v.to, t, z, o) : run(t, z, o)], al(c))], c.w, { borders: rule, shading: shade(ri % 2 ? C.TILE : C.WHITE) }); }) }))], cols.map(c => c.w)); };
  const tiles = list => tableOf([new X.TableRow({ cantSplit:true, children: list.map(t => cell([
      P([run(t[0], (t[0].length > 22 ? 8.5 : t[0].length > 12 ? 10.5 : 13) * s, { bold:true, color: C.NAVY })]), P([run(t[1], 7 * s, { color: C.MUTE })], sp(1, 2))], 45,
      { shading: shade(C.TILE), margins: { top:60, bottom:40, left:110, right:80 }, borders: { top: { style: X.BorderStyle.SINGLE, size:14, color: C.ORANGE }, bottom: NONE, left: { style: X.BorderStyle.SINGLE, size:12, color: C.WHITE }, right: { style: X.BorderStyle.SINGLE, size:12, color: C.WHITE } } })) })], [45, 45, 45, 45]);
  const two = (left, right, lw) => { lw = lw || 102; const z = { borders: { top:NONE, bottom:NONE, left:NONE, right:NONE } };
    return tableOf([new X.TableRow({ children: [cell(left, lw, Object.assign({ margins: { top:0, bottom:0, left:0, right:120 } }, z)), cell(right, 180 - lw, Object.assign({ margins: { top:60, bottom:0, left:0, right:0 } }, z))] })], [lw, 180 - lw]); };
  const chart = async (c, wmm) => { const im = await prChartPng(c, wmm); return [P([new X.ImageRun({ data: im.buf, transformation: { width: wmm * 3.7795 * Math.min(1, s), height: im.hmm * 3.7795 * Math.min(1, s) }, altText: { title: c.title, description: c.title + ': ' + c.bars.map(b => b[0] + ' ' + prVal(b[1], c.unit)).join('; '), name:'chart' } })], sp(3, 1)),
    ...(c.caption ? [P([run(c.caption, 6.8 * s, { color: C.MUTE })], sp(0, 2))] : [])]; };
  const title = (t, id, brk) => P([new X.Bookmark({ id, children: [run(t, 15, { bold:true, color: C.NAVY })] })], Object.assign({ heading: X.HeadingLevel.HEADING_1, pageBreakBefore: !!brk }, sp(0, 4)));
  const itemHead = (id, code, over, ttl, sub, links) => [
    P([run('', 1)], { pageBreakBefore:true, spacing: { before:0, after:0, line:20, lineRule: X.LineRuleType.EXACT } }),
    tableOf([new X.TableRow({ cantSplit:true, children: [
      cell([P([run(code, code.length > 2 ? 10 : 13, { bold:true, color: C.WHITE })], { alignment: X.AlignmentType.CENTER })], 12, { shading: shade(C.ORANGE), verticalAlign: X.VerticalAlign.CENTER, margins: { top:0, bottom:0, left:0, right:0 }, borders: { top:NONE, left:NONE, right:NONE, bottom: { style: X.BorderStyle.SINGLE, size:10, color: C.ORANGE } } }),
      cell([P([run(over.toUpperCase(), 7.4, { bold:true, color: C.ORANGE })]),
        P([new X.Bookmark({ id, children: [run(ttl, ttl.length > 62 ? 11 : 13, { bold:true, color: C.NAVY })] })], { heading: X.HeadingLevel.HEADING_1 }), P([run(sub, 7.6, { color: C.MUTE })])], 168,
        { margins: { top:0, bottom:50, left:170, right:0 }, borders: { top:NONE, left:NONE, right:NONE, bottom: { style: X.BorderStyle.SINGLE, size:10, color: C.ORANGE } } })] })], [12, 168]),
    ...(links || []).map((u, i) => { const t = u.replace(/^https?:\/\/(www\.)?/, ''); return P([url(u, t.length > 125 ? t.slice(0, 122) + '…' : t, 6.8 * s)], sp(i ? 0 : 2, 0)); })];
  const glance = (t, rows, rw) => table([{ w:32, t }, { w: rw - 32, t:'', bold:true, color: C.NAVY }], rows, 7.4);

  const kids = [], rw = 78;
  // page 1
  s = scales.front * PR_WORD;
  kids.push(title(PR_T.title(country), 'top'), para(PR_T.intro(prNum(D.reports.length), prNum(D.programmes.length), !!reg)),
    table([{ w:13, t: PR_T.page, bold:true, color:C.NAVY }, { w:82, t: PR_T.partA }, { w:38, t: PR_T.org }, { w:22, t: PR_T.year }, { w:25, t: PR_T.rel }], D.reports.map((r, i) => [{ t: String(pages.a[i]), to:'a' + i }, { t: r.title, to:'a' + i }, r.org, r.year, r.reliability]), 7.1), gap(5),
    table([{ w:13, t: PR_T.page, bold:true, color:C.NAVY }, { w:60, t: PR_T.partB }, { w:66, t: PR_T.funders }, { w:41, t: PR_T.verdict }], D.programmes.map((p, i) => [{ t: String(pages.b[i]), to:'b' + i }, { t: p.name, to:'b' + i }, p.funders, p.verdict]), 7.1), gap(5));
  if (reg) kids.push(table([{ w:13, t: PR_T.page, bold:true, color:C.NAVY }, { w:60, t: PR_T.partC }, { w:107, t:'' }], [[{ t: String(pages.c), to:'c' }, { t: PR_T.partCrow, to:'c' }, PR_T.partCorg]], 7.1));
  kids.push(head(PR_T.agree(prNum(D.agree.length, true))), ...bullets(D.agree));
  // Part A
  for (let i = 0; i < D.reports.length; i++) { const r = D.reports[i]; s = scales['a' + i] * PR_WORD;
    const left = [head(PR_T.findings), ...bullets(r.findings), head(PR_T.recommends), ...bullets(r.recommends)];
    const right = [glance(r.dataTitle || PR_T.data, r.data, rw), ...(r.chart ? await chart(r.chart, rw - 2) : []), gap()];
    kids.push(...itemHead('a' + i, 'A' + (i + 1), r.org, r.title, r.type, r.links), head(PR_T.what), para(r.what), tiles(r.tiles), gap(), two(left, right), head(PR_T.funder), para(r.funder), head(PR_T.limits), para([[r.reliability + '. ', 1], [r.limits]]));
  }
  // Part B
  s = scales.bo * PR_WORD;
  kids.push(title(PR_T.bTitle, 'bo', true), para(PR_T.bIntro),
    table([{ w:48, t: PR_T.programme, bold:true, color:C.NAVY }, { w:38, t: PR_T.scale }, { w:29, t: PR_T.runningNow }, { w:35, t: PR_T.evidence }, { w:30, t: PR_T.verdict }], D.programmes.map((p, i) => [{ t: p.name, to:'b' + i }, p.scale, p.running, p.evidenceNote, p.verdict]), 7.2),
    head(PR_T.considered), table([{ w:62, t: PR_T.programme, bold:true, color:C.NAVY }, { w:118, t: PR_T.whyNot }], D.considered.map(c => [c.name, c.why]), 7.2), head(PR_T.common), ...bullets(D.common));
  for (let i = 0; i < D.programmes.length; i++) { const p = D.programmes[i]; s = scales['b' + i] * PR_WORD;
    const left = [head(PR_T.results), ...bullets(p.results), head(p.whyHead || PR_T.why), ...bullets(p.why)];
    const right = [glance(PR_T.glance, p.glance, rw), ...(p.chart ? await chart(p.chart, rw - 2) : []), head(PR_T.weak), ...bullets(p.weak)];
    kids.push(...itemHead('b' + i, 'B' + (i + 1), p.funders, p.title, p.meta, p.links),
      P([run(' ' + (PR_T.verdict + ': ' + p.verdict).toUpperCase(), 8 * s, { bold:true, color: C.WHITE })], { shading: shade(prTone(p.tone)), spacing: { before:120, after:60 }, border: { top: { style: X.BorderStyle.SINGLE, size:12, space:1, color: prTone(p.tone) }, bottom: { style: X.BorderStyle.SINGLE, size:12, space:1, color: prTone(p.tone) } } }),
      head(PR_T.does), para(p.what), tiles(p.tiles), gap(), two(left, right), head(PR_T.plugin), para(p.plugin));
  }
  // Part C
  if (reg) { s = 0.96; const c = PR_T.cCols;
    kids.push(title(PR_T.cTitle, 'c', true), para(PR_T.cIntro(country, prDate(reg.asOf))), tiles(reg.tiles), gap(4),
      two(await chart(reg.chart, 96), [table([{ w:31, t: PR_T.cFunders }, { w:22, t: PR_T.cCount, align:'right' }, { w:25, t: PR_T.cCommit, align:'right' }], reg.funders.slice(0, 8).map(f => [f[0], f[1], prUsd(f[2])]), 6.9), gap()]),
      head(PR_T.cNoteHead), ...bullets(PR_T.cNotes), head(PR_T.cTable(reg.rows.length)),
      table([{ w:74, t:c[0] }, { w:33, t:c[1] }, { w:29, t:c[2] }, { w:13, t:c[3], align:'right', bold:true, color:C.NAVY }, { w:13, t:c[4], align:'right' }, { w:18, t:c[5], align:'right' }], reg.rows.map(x => [{ t: x.title, link: x.link }, x.funder, x.sector, x.usd, x.spent, x.end]), 6.8));
  }
  const full = { left: -prMm(15), right: -prMm(15), firstLine: prMm(15) };
  const h0 = { run: { font:'Verdana', color: C.NAVY, bold:true }, paragraph: { spacing: { before:0, after:0 } } };
  const doc = new X.Document({ title: PR_T.title(country), creator:'Country Needs Dashboard', description:'Active programmes and investment',
    styles: { default: { document: { run: { font:'Verdana', size:17, color: C.TEXT } }, heading1: h0, heading2: h0 } },
    numbering: { config: [{ reference:'sq', levels: [{ level:0, format: X.LevelFormat.BULLET, text:'■', alignment: X.AlignmentType.LEFT, style: { run: { font:'Arial', size:13 }, paragraph: { indent: { left:240, hanging:240 } } } }] }] },
    sections: [{ properties: { page: { size: { width: prMm(210), height: prMm(297) }, margin: { top: prMm(14), bottom: prMm(14), left: prMm(15), right: prMm(15), header:0, footer: prMm(6) } } },
      headers: { default: new X.Header({ children: [P([run(PR_T.running(country), 7.4, { bold:true, color: C.WHITE })], { shading: shade(C.NAVY), indent: full, spacing: { before:0, after:0, line:480, lineRule: X.LineRuleType.EXACT } })] }) },
      footers: { default: new X.Footer({ children: [P([run(PR_T.foot(ctx.asOf) + '\t', 6.4, { color: C.MUTE }), new X.TextRun({ children: [X.PageNumber.CURRENT], size:13, color: C.MUTE })],
        { tabStops: [{ type: X.TabStopType.RIGHT, position: prMm(180) }], border: { top: { style: X.BorderStyle.SINGLE, size:4, color: C.LINE, space:4 } } })] }) },
      children: kids }] });
  return X.Packer.toBlob(doc);
}
// The bar chart as a picture (Word)
async function prChartPng(c, wmm) {
  const k = 12, rh = 4.8, hmm = 6 + c.bars.length * rh + 1, cv = document.createElement('canvas'); cv.width = wmm * k; cv.height = hmm * k;
  const g = cv.getContext('2d'), f = (z, b) => { g.font = (b ? 'bold ' : '') + z * k + 'px Verdana, "DejaVu Sans", sans-serif'; };
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.textBaseline = 'middle';
  let tz = 2.8; f(tz, true); while (tz > 1.8 && g.measureText(c.title).width > cv.width) { tz -= 0.1; f(tz, true); }
  g.fillStyle = '#' + PR_C.TEXT; g.fillText(c.title, 0, 2.4 * k);
  f(2.4); const lw = Math.min(wmm * 0.5, Math.max(...c.bars.map(b => g.measureText(b[0]).width)) / k + 2), max = Math.max(...c.bars.map(b => Math.abs(b[1]))) || 1, bw = wmm - lw - 2 - Math.max(...c.bars.map(b => g.measureText(prVal(b[1], c.unit)).width)) / k;
  c.bars.forEach((b, i) => { const y = 6 + i * rh, v = bw * Math.abs(b[1]) / max; let t = b[0]; while (g.measureText(t).width > (lw - 1.5) * k && t.length > 6) t = t.slice(0, -2).trimEnd() + '…';
    g.fillStyle = '#' + PR_C.MUTE; g.fillText(t, (lw - 1.5) * k - g.measureText(t).width, (y + rh / 2) * k);
    g.fillStyle = '#' + (b[2] ? PR_C.ORANGE : PR_C.BLUE); g.fillRect(lw * k, (y + rh * 0.18) * k, v * k, rh * 0.64 * k);
    g.fillStyle = '#' + PR_C.TEXT; g.fillText(prVal(b[1], c.unit), (lw + v + 1) * k, (y + rh / 2) * k); });
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  return { buf: await blob.arrayBuffer(), hmm };
}

if (typeof window !== 'undefined') window.buildProgrammeReport = buildProgrammeReport;
