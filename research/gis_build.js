// Builds docs/data/gis/{ISO3}.json and {ISO3}_s.json. Runs in the dashboard page (it needs COUNTRY_LATLNG,
// loadWorld, geoName, ca_getIso, COUNTRY_ISO2), on raw files fetched by research/gis_fetch.sh.
// Every site goes to the country whose 10m Natural Earth outline contains it, or is within about 4 km of it (coasts, islands).
window.gisBuild = async (base, save, asOf, asOfAr) => {
  const geo = await loadWorld('10m'), names = Object.keys(COUNTRY_LATLNG), CS = [], bad = [];
  const inRing = (x, y, r) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
  // every country, tracked or not, so that a site just over the border is not given to a neighbour
  const byGeo = {}; names.forEach(c => { byGeo[geoName(c)] = c; });
  geo.features.forEach(f => { const ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, c = byGeo[f.properties.name] || null;
    ps.forEach(p => { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; p[0].forEach(q => { a = Math.min(a, q[0]); d = Math.max(d, q[0]); b = Math.min(b, q[1]); e = Math.max(e, q[1]); }); CS.push({ c, p, a, b, d, e }); }); });
  names.filter(c => !geo.features.some(f => f.properties.name === geoName(c))).forEach(c => bad.push(c));
  const grid = new Map();   // 2° cells → candidate outlines
  CS.forEach(s => { for (let i = Math.floor((s.a - .1) / 2); i <= Math.floor((s.d + .1) / 2); i++) for (let j = Math.floor((s.b - .1) / 2); j <= Math.floor((s.e + .1) / 2); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(s); } });
  const at = (x, y) => { for (const X of [x, x + 360]) for (const s of grid.get(Math.floor(X / 2) + ',' + Math.floor(y / 2)) || []) if (X >= s.a && X <= s.d && y >= s.b && y <= s.e && inRing(X, y, s.p[0]) && !s.p.slice(1).some(h => inRing(X, y, h))) return [s, X]; return null; };
  const near = (x, y) => { for (const r of [.015, .035]) for (let k = 0; k < 8; k++) { const t = at(x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)); if (t) return [t[0], x + (t[1] > 180 && x < 0 ? 360 : 0)]; } return null; };
  const small = bad.map(c => [c, COUNTRY_LATLNG[c]]);
  const find = (x, y) => { const t = at(x, y) || near(x, y); if (t) return [t[0].c, t[1]]; const s = small.find(([, ll]) => Math.hypot(ll[0] - y, ll[1] - x) < 2.5); return s ? [s[0], x] : null; };
  const out = {}; names.forEach(c => { out[c] = { h:[], c:[], s:[], u:[], a:[], p:[], w:[] }; });
  const rd = v => Math.round(v * 1e4) / 1e4, cl = s => (s || '').replace(/\s+/g, ' ').trim().slice(0, 90);
  const NOT = /pharmac|farmac|apotek|صيدل|veterin|بيطر/i;   // pharmacies and vets tagged as hospitals or clinics by mistake
  // details of hospitals and clinics ({area}_hd/_had.ndj, from gis_fetch_osm_details.sh), keyed by position: o = who runs it, em = emergency department, sp = speciality, b = beds
  const DET = new Map();
  for (const f of ['AS', 'AF', 'SA', 'CA', 'NA', 'AU', 'EU1', 'EU2', 'EU3', 'EU4', 'TR']) for (const t of ['hd', 'had']) {
    const r = await fetch(`${base}${f}_${t}.ndj`); if (!r.ok) { bad.push(f + '_' + t); continue; }
    for (const ln of (await r.text()).split('\n')) { if (!ln) continue; const [x, y, op, em, sp, cap] = JSON.parse(ln), d = {};
      if (cl(op)) d.o = cl(op).slice(0, 60);
      if (/^(yes|no)$/i.test(em || '')) d.em = /yes/i.test(em) ? 1 : 0;
      if (cl(sp)) d.sp = cl(sp).toLowerCase().slice(0, 60);
      const b = parseInt(String(cap || '').replace(/[ ,]/g, ''), 10); if (b > 0 && b < 6000 && /^\s*\d[\d ,]*\s*$/.test(cap || '')) d.b = b;
      if (Object.keys(d).length) DET.set(x + ',' + y, d); } }
  const pad = (row, d) => { while (row.length < 4) row.push(''); row[4] = Object.assign(row[4] || {}, d); return row; };
  const KIND = { hospital:'h', clinic:'c', school:'s', university:'u', college:'u' }, seen = {};
  for (const f of ['AS', 'AF', 'SA', 'CA', 'NA', 'AU', 'EU1', 'EU2', 'EU3', 'EU4', 'TR']) for (const t of ['h', 'ha', 's']) {
    const r = await fetch(`${base}${f}_${t}.ndj`); if (!r.ok) { bad.push(f + '_' + t); continue; }
    for (const ln of (await r.text()).split('\n')) { if (!ln) continue; const [x, y, am, nm, en] = JSON.parse(ln), k = KIND[am]; if (!k) continue;
      const hit = find(x, y); if (!hit || !hit[0]) continue;
      const n = cl(nm), e = cl(en); if ((k === 'h' || k === 'c') && NOT.test(n + ' ' + e)) continue;
      const row = [rd(hit[1]), rd(y)]; if (n || e) { row.push(n || e); if (e && e !== n) row.push(e); }
      const det = k === 'h' || k === 'c' ? DET.get(x + ',' + y) : null; if (det) pad(row, det);
      // the same site is often mapped twice, as a point and as a building: keep one when the name matches or one of them has no name
      const S = seen[hit[0] + k] || (seen[hit[0] + k] = new Map()), gx = Math.round(x / .002), gy = Math.round(y / .002); let dup = false;
      for (let i = -1; i <= 1 && !dup; i++) for (let j = -1; j <= 1 && !dup; j++) for (const o of S.get((gx + i) + ',' + (gy + j)) || []) if (Math.hypot(o[0] - row[0], o[1] - row[1]) < .002 && (!row[2] || !o[2] || o[2] === row[2] || (o[3] || o[2]) === (row[3] || row[2]))) { dup = true; if (!o[2] && row[2]) { o[2] = row[2]; if (row[3]) o[3] = row[3]; } if (row[4]) pad(o, row[4]); break; }
      if (dup) continue;
      const g = gx + ',' + gy; (S.get(g) || S.set(g, []).get(g)).push(row); out[hit[0]][k].push(row); } }
  const iso2 = {}, iso3 = {}; names.forEach(c => { if (COUNTRY_ISO2[c]) (iso2[COUNTRY_ISO2[c].toUpperCase()] = iso2[COUNTRY_ISO2[c].toUpperCase()] || []).push(c); iso3[ca_getIso(c)] = c; });
  const air = new Map(); (await (await fetch(base + 'air.json')).json()).forEach(a => { const o = air.get(a.airports_csv_ident); if (!o || (!o.airports_csv_iata_code && a.airports_csv_iata_code)) air.set(a.airports_csv_ident, a); });
  // Wikidata (gis_fetch_details.sh): text/tab-separated, values like "7837501"^^<…decimal>, "2022-01-01T00:00:00Z"^^<…>, "Point(35.9 31.7)"^^<…>, "Name"@en
  const tsv = async n => { const r = await fetch(base + n); if (!r.ok) { bad.push(n); return []; } return (await r.text()).split('\n').filter(l => l && l[0] !== '?').map(l => l.split('\t').map(v => v.replace(/^"([\s\S]*)"(\^\^<[^>]*>|@[\w-]+)?$/, '$1'))); };
  const yr = t => { const m = /^(\d{4})/.exec(t || ''); return m ? +m[1] : 0; };
  const pax = new Map(); (await tsv('wd_air.tsv')).forEach(([iata, n, t]) => { const v = Math.round(+n), y = yr(t); if (!(v > 0) || !y) return; const o = pax.get(iata); if (!o || y > o.y || (y === o.y && v > o.v)) pax.set(iata, { v, y }); });
  // beds (hospitals) and students (universities): the latest figure per item; joined to the nearest mapped site of that kind within about 600 m, or added as a site when none is near
  // Wikidata gives students for schools too: for universities keep only names that read as a university, college or institute
  const UNI = /univ|colleg|institut|polytechn|politécn|politecn|politeknik|academ|faculty|hochschule|escuela superior|sekolah tinggi|đại học|大学|学院|جامعة|كلية|معهد|أكاديمية|دانشگاه|üniversite/i, SCH = /high school|secondary|primary|elementary|lycée|liceo|colegio|sekolah menengah|ecole|école|escola|escuela(?! superior)|مدرسة|ثانوية/i;
  const wdJoin = async (file, kind, key) => { const by = new Map();
    (await tsv(file)).forEach(([iso, u, n, t, c, en, ar]) => { const v = Math.round(+n), y = yr(t), m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(c || ''); if (!(v > 0) || !m) return;
      if (kind === 'u') { const s = (cl(en) + ' ' + cl(ar)); if (!UNI.test(s) || SCH.test(s) || v > 500000) return; }
      if (kind === 'h' && v > 6000) return;
      const o = by.get(u); if (!o || y > o.y) by.set(u, { iso, v, y, x:+m[1], lat:+m[2], en:cl(en), ar:cl(ar) }); });
    let joined = 0, added = 0;
    by.forEach(w => { const cs = (iso2[w.iso] || []); const hit = find(w.x, w.lat); const c = hit && cs.includes(hit[0]) ? hit[0] : cs.length === 1 && !hit ? cs[0] : null; if (!c) return;
      const X = hit ? hit[1] : w.x; let best = null, bd = .0055;
      for (const r of out[c][kind]) { const dd = Math.hypot(r[0] - X, r[1] - w.lat); if (dd < bd) { bd = dd; best = r; } }
      const d = { [key]:w.v }; if (w.y) d[key + 'y'] = w.y;
      if (best) { pad(best, d); joined++; }
      else { const r = [rd(X), rd(w.lat), w.ar || w.en || '']; if (w.en && w.en !== r[2]) r.push(w.en); out[c][kind].push(pad(r, d)); added++; } });
    return [joined, added]; };
  const usable = v => v && v !== '0' ? v : '';
  // World Port Index: harbour size and type, channel depth, longest ship, terminals marked "Yes" (0 and "Unknown" mean not recorded)
  const portDet = a => { const d = {}, n = v => (typeof v === 'number' && v > 0 ? v : 0);
    if (a.Harbor_Size) d.sz = a.Harbor_Size; if (a.Harbor_Type) d.ty = a.Harbor_Type;
    if (n(a.Channel_Depth__m_)) d.cd = a.Channel_Depth__m_; if (n(a.Maximum_Vessel_Length__m_)) d.ml = a.Maximum_Vessel_Length__m_;
    const f = [['Facilities___Container', 'ct'], ['Facilities___Oil_Terminal', 'oil'], ['Facilities___LNG_Terminal', 'lng'], ['Facilities___Solid_Bulk', 'bulk'], ['Facilities___Ro_Ro', 'roro']].filter(([k]) => a[k] === 'Yes').map(x => x[1]);
    if (f.length) d.f = f; return d; };

  air.forEach(a => { const hit = find(a._x, a._y); if (!hit || !hit[0]) return; const i = usable(a.airports_csv_iata_code), r = [rd(hit[1]), rd(a._y), cl(a.airports_csv_name), i], q = i && pax.get(i); if (q) r.push({ px:q.v, pxy:q.y }); out[hit[0]].a.push(r); });
  (await (await fetch(base + 'port.json')).json()).forEach(a => { const hit = find(a._x, a._y); if (hit && hit[0]) out[hit[0]].p.push([rd(hit[1]), rd(a._y), cl(a.Main_Port_Name), portDet(a)]); });
  (await (await fetch(base + 'power.json')).json()).forEach(a => { const hit = find(a._x, a._y); if (hit && hit[0]) out[hit[0]].w.push([rd(hit[1]), rd(a._y), cl(a.name), a.capacity_mw == null ? '' : Math.round(a.capacity_mw * 10) / 10, a.primary_fuel || '']); });
  const wjB = await wdJoin('wd_beds.tsv', 'h', 'wb'), wjS = await wdJoin('wd_stud.tsv', 'u', 'st');
  const sum = {};
  for (const c of names) { const o = out[c], iso = c === 'Somaliland' ? 'SML' : ca_getIso(c), s = o.s; delete o.s;
    // very large lists of schools are saved without names, to keep the file small
    const sl = s.length > 20000 ? s.map(r => r.slice(0, 2)) : s;
    const put = async (n, v) => { const r = await fetch(save + n, { method:'PUT', body:JSON.stringify(v) }); if (!r.ok) bad.push(n); };
    await put(`gis_${iso}.json`, { asOf, asOfAr, ns:s.length, ...o }); await put(`gis_${iso}_s.json`, { asOf, s:sl });
    sum[c] = [o.h.length, o.c.length, s.length, o.u.length, o.a.length, o.p.length, o.w.length]; }
  return { bad, sum, wjB, wjS, det:DET.size, pax:pax.size };
};
