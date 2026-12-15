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
  const KIND = { hospital:'h', clinic:'c', school:'s', university:'u', college:'u' }, seen = {};
  for (const f of ['AS', 'AF', 'SA', 'CA', 'NA', 'AU', 'EU1', 'EU2', 'EU3', 'EU4', 'TR']) for (const t of ['h', 'ha', 's']) {
    const r = await fetch(`${base}${f}_${t}.ndj`); if (!r.ok) { bad.push(f + '_' + t); continue; }
    for (const ln of (await r.text()).split('\n')) { if (!ln) continue; const [x, y, am, nm, en] = JSON.parse(ln), k = KIND[am]; if (!k) continue;
      const hit = find(x, y); if (!hit || !hit[0]) continue;
      const n = cl(nm), e = cl(en); if ((k === 'h' || k === 'c') && NOT.test(n + ' ' + e)) continue;
      const row = [rd(hit[1]), rd(y)]; if (n || e) { row.push(n || e); if (e && e !== n) row.push(e); }
      // the same site is often mapped twice, as a point and as a building: keep one when the name matches or one of them has no name
      const S = seen[hit[0] + k] || (seen[hit[0] + k] = new Map()), gx = Math.round(x / .002), gy = Math.round(y / .002); let dup = false;
      for (let i = -1; i <= 1 && !dup; i++) for (let j = -1; j <= 1 && !dup; j++) for (const o of S.get((gx + i) + ',' + (gy + j)) || []) if (Math.hypot(o[0] - row[0], o[1] - row[1]) < .002 && (!row[2] || !o[2] || o[2] === row[2] || (o[3] || o[2]) === (row[3] || row[2]))) { dup = true; if (!o[2] && row[2]) { o[2] = row[2]; if (row[3]) o[3] = row[3]; } break; }
      if (dup) continue;
      const g = gx + ',' + gy; (S.get(g) || S.set(g, []).get(g)).push(row); out[hit[0]][k].push(row); } }
  const iso2 = {}, iso3 = {}; names.forEach(c => { if (COUNTRY_ISO2[c]) (iso2[COUNTRY_ISO2[c].toUpperCase()] = iso2[COUNTRY_ISO2[c].toUpperCase()] || []).push(c); iso3[ca_getIso(c)] = c; });
  const air = new Map(); (await (await fetch(base + 'air.json')).json()).forEach(a => { const o = air.get(a.airports_csv_ident); if (!o || (!o.airports_csv_iata_code && a.airports_csv_iata_code)) air.set(a.airports_csv_ident, a); });
  const usable = v => v && v !== '0' ? v : '';
  air.forEach(a => { const hit = find(a._x, a._y); if (hit && hit[0]) out[hit[0]].a.push([rd(hit[1]), rd(a._y), cl(a.airports_csv_name), usable(a.airports_csv_iata_code)]); });
  (await (await fetch(base + 'port.json')).json()).forEach(a => { const hit = find(a._x, a._y); if (hit && hit[0]) out[hit[0]].p.push([rd(hit[1]), rd(a._y), cl(a.Main_Port_Name)]); });
  (await (await fetch(base + 'power.json')).json()).forEach(a => { const hit = find(a._x, a._y); if (hit && hit[0]) out[hit[0]].w.push([rd(hit[1]), rd(a._y), cl(a.name), a.capacity_mw == null ? '' : Math.round(a.capacity_mw * 10) / 10, a.primary_fuel || '']); });
  const sum = {};
  for (const c of names) { const o = out[c], iso = ca_getIso(c), s = o.s; delete o.s;
    // very large lists of schools are saved without names, to keep the file small
    const sl = s.length > 20000 ? s.map(r => r.slice(0, 2)) : s;
    const put = async (n, v) => { const r = await fetch(save + n, { method:'PUT', body:JSON.stringify(v) }); if (!r.ok) bad.push(n); };
    await put(`gis_${iso}.json`, { asOf, asOfAr, ns:s.length, ...o }); await put(`gis_${iso}_s.json`, { asOf, s:sl });
    sum[c] = [o.h.length, o.c.length, s.length, o.u.length, o.a.length, o.p.length, o.w.length]; }
  return { bad, sum };
};
