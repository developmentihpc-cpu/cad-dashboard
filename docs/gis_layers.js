// ══════════════════════════════════════════════════════════════════════════
// MAP LAYERS — explore one country on the Countries map: roads, railways, rivers,
// towns, hospitals, clinics, schools, universities, airports, ports, power plants.
// · Roads, railways, water, buildings and place names: OpenFreeMap vector tiles (OpenStreetMap),
//   drawn by MapLibre inside the Leaflet map. Loaded only when the layers are first opened.
// · Facilities: saved per country in data/gis/{ISO3}.json ({ISO3}_s.json = schools), see CLAUDE.md.
// Uses from index.html: map, mapSel, mapCountries, COUNTRY_LATLNG, loadWorld, geoName, ca_getIso,
// tr, isAr, cN, byName, exEsc, mapJumpTo, colorMapPins.
// ══════════════════════════════════════════════════════════════════════════
const GIS_LAYERS = [
  { id:'road',   grp:0, en:'Roads',            ar:'الطرق',             col:'#B4692B', line:true },
  { id:'rail',   grp:0, en:'Railways',         ar:'السكك الحديدية',     col:'#5B5F66', line:true, dash:true },
  { id:'a',      grp:0, en:'Airports',         ar:'المطارات',          col:'#5A3E9B' },
  { id:'p',      grp:0, en:'Ports',            ar:'الموانئ',           col:'#0E7490' },
  { id:'h',      grp:1, en:'Hospitals',        ar:'المستشفيات',        col:'#C62F3A' },
  { id:'c',      grp:1, en:'Clinics',          ar:'العيادات',          col:'#EE8A8F' },
  { id:'s',      grp:2, en:'Schools',          ar:'المدارس',           col:'#2F7D5C' },
  { id:'u',      grp:2, en:'Universities and colleges', ar:'الجامعات والكليات', col:'#7DBB3F' },
  { id:'w',      grp:3, en:'Power plants',     ar:'محطات الكهرباء',     col:'#D99A00' },
  { id:'water',  grp:3, en:'Rivers and lakes', ar:'الأنهار والبحيرات',   col:'#5B9BD5', line:true },
  { id:'place',  grp:4, en:'Towns and place names', ar:'المدن وأسماء الأماكن', col:'#33475B', text:true },
  { id:'build',  grp:4, en:'Buildings (zoom in)', ar:'المباني (عند التكبير)', col:'#C9BFB2' },
];
const GIS_GROUPS = [['Transport', 'النقل'], ['Health', 'الصحة'], ['Education', 'التعليم'], ['Energy and water', 'الطاقة والمياه'], ['Background', 'الخلفية']];
const GIS_FUEL = { Hydro:'كهرومائية', Solar:'شمسية', Gas:'غاز', Oil:'نفط', Coal:'فحم', Wind:'رياح', Nuclear:'نووية', Biomass:'كتلة حيوية', Geothermal:'حرارة أرضية', Waste:'نفايات', Cogeneration:'توليد مشترك', Petcoke:'فحم الكوك البترولي', Storage:'تخزين', 'Wave and Tidal':'أمواج ومدّ', Other:'أخرى' };
const GIS = { open:false, c:null, on:new Set(['road', 'h', 'water', 'place']), sat:false, data:{}, schools:{}, layer:null, gl:null, ready:false, msg:'', tip:null, min:false };
const gisOpen = () => GIS.open;
const GIS_CDN = 'https://cdn.jsdelivr.net/npm/';

// ── loading ──
const gisKey = c => c === 'Somaliland' ? 'SML' : ca_getIso(c);   // Somaliland shares the code SOM with Somalia, so its sites have their own file
function gisFetch(url, ms = 20000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { signal: ctl.signal }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).finally(() => clearTimeout(t));
}
function gisScript(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'), t = setTimeout(() => no(new Error('timeout')), 25000);
    s.src = src; s.onload = () => { clearTimeout(t); ok(); }; s.onerror = () => { clearTimeout(t); no(new Error('load')); }; document.head.appendChild(s); });
}
let gisLib = null;
function gisLoadLib() {
  if (!gisLib) gisLib = (async () => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = GIS_CDN + 'maplibre-gl@4.7.1/dist/maplibre-gl.css'; document.head.appendChild(css);
    await gisScript(GIS_CDN + 'maplibre-gl@4.7.1/dist/maplibre-gl.js');
    await gisScript(GIS_CDN + '@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js');
    try { maplibregl.setRTLTextPlugin(GIS_CDN + '@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js', true); } catch (e) {}   // joins Arabic letters in map labels
  })().catch(e => { gisLib = null; throw e; });
  return gisLib;
}
const gisData = c => { const iso = gisKey(c);
  if (!GIS.data[c]) GIS.data[c] = gisFetch(`data/gis/${iso}.json`).catch(() => { delete GIS.data[c]; return null; });
  return GIS.data[c]; };
const gisSchools = c => { const iso = gisKey(c);
  if (!GIS.schools[c]) GIS.schools[c] = gisFetch(`data/gis/${iso}_s.json`, 40000).catch(() => { delete GIS.schools[c]; return null; });
  return GIS.schools[c]; };

// ── map style ──
function gisStyle() {
  const nm = isAr() ? ['coalesce', ['get', 'name:ar'], ['get', 'name']] : ['coalesce', ['get', 'name:en'], ['get', 'name']];
  const z = (...s) => ['interpolate', ['linear'], ['zoom'], ...s], cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const F = ['Noto Sans Regular'], FB = ['Noto Sans Bold'], hal = { 'text-halo-color':'rgba(255,255,255,.92)', 'text-halo-width':1.4 };
  const T = { source:'t' };
  const line = (id, sl, filter, color, width, minzoom, dash) => ({ id, type:'line', ...T, 'source-layer':sl, filter, minzoom: minzoom || 0, layout:{ 'line-cap': dash ? 'butt' : 'round', 'line-join':'round' }, paint:{ 'line-color':color, 'line-width':width, ...(dash ? { 'line-dasharray':dash } : {}) } });
  const col = id => GIS_LAYERS.find(l => l.id === id).col;
  const pt = (id, r) => ({ id:'pt_' + id, type:'circle', source:'f', filter:['==', ['get', 'k'], id], paint:{ 'circle-color':col(id), 'circle-radius':z(4, r * 0.5, 8, r * 0.85, 12, r * 1.5, 15, r * 2), 'circle-stroke-color':'#FFFFFF', 'circle-stroke-width':z(4, 0.4, 8, 0.9, 12, 1.5) } });
  const txt = id => ({ id:'lb_' + id, type:'symbol', source:'f', minzoom: id === 'a' || id === 'p' ? 7 : 12, filter:['==', ['get', 'k'], id], layout:{ 'text-field':['get', isAr() ? 'n' : 'e'], 'text-font':F, 'text-size':11, 'text-offset':[0, 1.1], 'text-anchor':'top', 'text-max-width':9, 'text-optional':true }, paint:{ 'text-color':col(id), ...hal } });
  const PT = [['s', 3], ['c', 3], ['u', 4], ['w', 4], ['h', 4.2], ['p', 5], ['a', 5.5]];
  const none = { type:'geojson', data:{ type:'FeatureCollection', features:[] } };
  return { version:8, glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{
      t:{ type:'vector', url:'https://tiles.openfreemap.org/planet' },
      sat:{ type:'raster', tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize:256, maxzoom:17 },
      f:none, mask:none, edge:none,
      nb:{ type:'geojson', data:{ type:'FeatureCollection', features: Object.entries(COUNTRY_LATLNG).map(([c, ll]) => ({ type:'Feature', geometry:{ type:'Point', coordinates:[ll[1], ll[0]] }, properties:{ c, n:cN(c) } })) } },
    },
    layers:[
      { id:'bg', type:'background', paint:{ 'background-color':'#F6F4EF' } },
      { id:'bg_green', type:'fill', ...T, 'source-layer':'landcover', filter:cls('wood', 'grass', 'farmland'), paint:{ 'fill-color':'#E3EBDA', 'fill-opacity':0.6 } },
      { id:'bg_urban', type:'fill', ...T, 'source-layer':'landuse', filter:cls('residential'), paint:{ 'fill-color':'#E9E4DA' } },
      { id:'bg_sea', type:'fill', ...T, 'source-layer':'water', filter:cls('ocean'), paint:{ 'fill-color':'#DCE9F4' } },
      { id:'sat', type:'raster', source:'sat', layout:{ visibility:'none' } },
      { id:'water_area', type:'fill', ...T, 'source-layer':'water', filter:['!', cls('ocean')], paint:{ 'fill-color':'#A9CDEA' } },
      line('water_line', 'waterway', ['all'], '#5B9BD5', z(5, 0.7, 10, 1.4, 14, 2.6)),
      { id:'build_area', type:'fill', ...T, 'source-layer':'building', minzoom:13, paint:{ 'fill-color':'#D8CFC2', 'fill-outline-color':'#C4B8A8' } },
      line('road_minor', 'transportation', cls('minor', 'service', 'track'), '#CDBFAE', z(11, 0.5, 14, 1.8, 17, 5), 11),
      line('road_tert', 'transportation', cls('tertiary'), '#D3B48F', z(9, 0.6, 12, 1.4, 16, 5), 9),
      line('road_sec', 'transportation', cls('secondary'), '#D3A06B', z(7, 0.6, 10, 1.4, 14, 4), 7),
      line('road_prim', 'transportation', cls('primary'), '#C98245', z(5, 0.6, 8, 1.4, 12, 3, 16, 7)),
      line('road_main', 'transportation', cls('motorway', 'trunk'), '#B4692B', z(4, 0.8, 7, 1.8, 12, 4, 16, 9)),
      line('rail_line', 'transportation', ['all', cls('rail'), ['!', ['has', 'service']]], '#5B5F66', z(5, 0.9, 10, 1.6, 14, 2.6), 0, [3, 2]),
      { id:'mask', type:'fill', source:'mask', paint:{ 'fill-color':'#EEF2F6', 'fill-opacity':0.72, 'fill-antialias':false } },
      { id:'edge', type:'line', source:'edge', layout:{ 'line-join':'round' }, paint:{ 'line-color':'#2F586E', 'line-width':z(4, 1.2, 8, 2, 12, 2.6) } },
      { id:'road_name', type:'symbol', ...T, 'source-layer':'transportation_name', minzoom:12, layout:{ 'symbol-placement':'line', 'text-field':nm, 'text-font':F, 'text-size':10.5 }, paint:{ 'text-color':'#7A5330', ...hal } },
      ...PT.map(([id, r]) => pt(id, r)),
      { id:'place_vill', type:'symbol', ...T, 'source-layer':'place', minzoom:11, filter:cls('village', 'suburb'), layout:{ 'text-field':nm, 'text-font':F, 'text-size':10.5 }, paint:{ 'text-color':'#5F7183', ...hal } },
      { id:'place_town', type:'symbol', ...T, 'source-layer':'place', minzoom:8, filter:cls('town'), layout:{ 'text-field':nm, 'text-font':F, 'text-size':z(8, 10.5, 13, 14) }, paint:{ 'text-color':'#41566B', ...hal } },
      { id:'place_city', type:'symbol', ...T, 'source-layer':'place', filter:cls('city'), layout:{ 'text-field':nm, 'text-font':FB, 'text-size':z(4, 10.5, 10, 15) }, paint:{ 'text-color':'#1F3346', ...hal } },
      ...PT.map(([id]) => txt(id)),
      { id:'nb', type:'symbol', source:'nb', layout:{ visibility:'none', 'text-field':['get', 'n'], 'text-font':F, 'text-size':11.5, 'text-letter-spacing': isAr() ? 0 : 0.08, 'text-variable-anchor':['center', 'top', 'bottom', 'left', 'right'], 'text-radial-offset':1 }, paint:{ 'text-color':'#7C8C9B', ...hal } },
    ] };
}
const gisLayerOn = id => { const k = id.split('_');
  if (id === 'sat') return GIS.sat;
  if (k[0] === 'pt' || k[0] === 'lb') return GIS.on.has(k[1]);
  return ['road', 'rail', 'water', 'place', 'build'].includes(k[0]) ? GIS.on.has(k[0]) : true; };
function gisApply() {
  if (!GIS.ready) return;
  GIS.gl.getStyle().layers.forEach(l => GIS.gl.setLayoutProperty(l.id, 'visibility', gisLayerOn(l.id) ? 'visible' : 'none'));
  GIS.gl.setPaintProperty('mask', 'fill-opacity', GIS.sat ? 0.45 : 0.72);
  GIS.gl.setPaintProperty('edge', 'line-color', GIS.sat ? '#FFD66B' : '#2F586E');
}
async function gisOutline(c) {   // country outline (fine where available), and everything outside it, which is faded
  let g; for (const r of ['10m', '50m']) { try { g = (await loadWorld(r)).features.find(f => f.properties.name === geoName(c)); } catch (e) { delete WORLD_GEO[r]; } if (g) break; }
  if (!g) return { edge:[], mask:[] };
  const polys = g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates;
  const w = polys.some(p => p[0].some(q => q[0] > 180)) ? 0 : -180;   // exactly one turn of the globe, wider would wrap round and cover the country
  return { edge:[{ type:'Feature', properties:{}, geometry:g.geometry }],
    mask:[{ type:'Feature', properties:{}, geometry:{ type:'Polygon', coordinates:[[[w, -85], [w + 360, -85], [w + 360, 85], [w, 85], [w, -85]], ...polys.map(p => p[0])] } }] };
}
async function gisPush() {   // facilities of the chosen country → map source
  const c = GIS.c, d = await gisData(c), sc = GIS.on.has('s') ? await gisSchools(c) : null;
  if (GIS.c !== c) return;
  GIS.msg = d && (sc || !GIS.on.has('s')) ? '' : tr('Some sites could not be loaded. Choose the country again to retry.', 'تعذّر تحميل بعض المواقع. اختر الدولة مجدداً لإعادة المحاولة.');
  GIS.cur = d;
  if (GIS.ready) {
    // rows: h c s u [lng, lat, name, English name, details]; a [.., name, IATA, details]; p [.., name, details]; w [.., name, MW, fuel]
    const fs = [], add = (k, rows) => (rows || []).forEach(r => { const two = 'hcsu'.includes(k), det = k === 'p' ? r[3] : k === 'w' ? null : r[4];
      fs.push({ type:'Feature', geometry:{ type:'Point', coordinates:[r[0], r[1]] }, properties:{ k, n:r[2] || r[3] || '', e:(two && r[3]) || r[2] || '',
        x: k === 'a' ? r[3] || '' : k === 'w' && r[3] != null ? r[3] : '', y: k === 'w' && r[4] != null ? r[4] : '',
        d: det && typeof det === 'object' && Object.keys(det).length ? JSON.stringify(det) : '' } }); });
    if (d) ['c', 'u', 'w', 'h', 'p', 'a'].forEach(k => add(k, d[k]));
    if (sc) add('s', sc.s);
    GIS.gl.getSource('f').setData({ type:'FeatureCollection', features:fs });
  }
  gisPanel();
}

// ── open, choose a country, close ──
function gisShow(c) {
  GIS.open = true; GIS.min = false;
  document.querySelector('#view-countries .map-wrap').classList.add('gis-on');
  if (c) gisGo(c); else gisPanel();
}
async function gisGo(c) {
  GIS.open = true; if (GIS.c !== c) GIS.cur = null; GIS.c = c; mapSel = c; GIS.msg = '';
  document.getElementById('drawer').classList.remove('open');
  gisTipHide(); gisPanel();
  const o = mapCountries[c], side = map.getSize().x > 760 ? 290 : 24;   // keep the country clear of the panel
  if (o && o.layer) map.fitBounds(o.layer.getBounds(), { maxZoom:10, paddingTopLeft:[isAr() ? side : 24, 24], paddingBottomRight:[isAr() ? 24 : side, 24] });
  else map.setView(COUNTRY_LATLNG[c], 9);
  try {
    if (!GIS.layer) { GIS.busy = true; gisPanel(); await gisLoadLib(); if (!GIS.open) return; if (!GIS.layer) gisMount(); }
    const ol = await gisOutline(c); if (GIS.c !== c) return;
    GIS.ol = ol; gisSetOutline();
  } catch (e) { GIS.busy = false; GIS.msg = tr('The detailed map could not be loaded in this browser. Check the connection and try again.', 'تعذّر تحميل الخريطة التفصيلية في هذا المتصفح. تحقّق من الاتصال وحاول مجدداً.'); gisPanel(); return; }
  gisPush();
}
function gisSetOutline() { if (!GIS.ready || !GIS.ol) return;
  GIS.gl.getSource('edge').setData({ type:'FeatureCollection', features:GIS.ol.edge });
  GIS.gl.setFilter('nb', ['!=', ['get', 'c'], GIS.c || '']);   // names of the other countries
  GIS.gl.getSource('mask').setData({ type:'FeatureCollection', features:GIS.ol.mask }); }
function gisMount() {
  if (!map.getPane('gis')) { const p = map.createPane('gis'); p.style.zIndex = 450; p.style.pointerEvents = 'none'; }
  GIS.ready = false;
  GIS.layer = L.maplibreGL({ style:gisStyle(), pane:'gis', interactive:false, attributionControl:false }).addTo(map);
  const gl = GIS.gl = GIS.layer.getMaplibreMap();
  gl.on('load', () => { if (GIS.gl !== gl) return; GIS.ready = true; GIS.busy = false; gisApply(); gisSetOutline(); if (GIS.c) gisPush(); });
  if (!GIS.wired) { GIS.wired = true;
    map.on('mousemove', e => { if (GIS.open) gisHover(e.latlng); });
    map.on('click', e => { if (GIS.open) gisHover(e.latlng); });
    map.on('movestart zoomstart', gisTipHide); map.getContainer().addEventListener('mouseleave', gisTipHide); }
}
function gisUnmount() { if (GIS.layer) { try { map.removeLayer(GIS.layer); } catch (e) {} } GIS.layer = GIS.gl = null; GIS.ready = GIS.busy = false; }
function gisClose(profile) {
  const c = GIS.c; GIS.open = false; GIS.c = null; GIS.ol = null; GIS.msg = ''; gisTipHide(); gisUnmount();
  document.querySelector('#view-countries .map-wrap').classList.remove('gis-on');
  const p = document.getElementById('gis-panel'); if (p) p.hidden = true;
  map.getContainer().style.cursor = ''; mapSel = null;
  if (profile && c) mapJumpTo(c); else { colorMapPins(); if (c) map.setView([12, 25], 3); }
}
function gisToggle(id) {
  if (GIS.on.has(id)) GIS.on.delete(id); else GIS.on.add(id);
  gisTipHide(); gisApply(); if (id === 's' && GIS.on.has('s')) gisPush(); else gisPanel();
}
function gisSat(on) { GIS.sat = on; gisApply(); gisPanel(); }
function gisLang() { if (!GIS.open) return; gisTipHide(); GIS.msg = ''; if (GIS.layer) { gisUnmount(); gisMount(); } gisPanel(); }

// ── name of the place under the pointer ──
function gisHit(ll) {
  if (!GIS.ready) return null;
  const p = GIS.gl.project([ll.lng, ll.lat]), ids = ['a', 'p', 'h', 'w', 'u', 'c', 's'].filter(k => GIS.on.has(k)).map(k => 'pt_' + k);
  if (!ids.length) return null;
  const f = GIS.gl.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers:ids });
  return f.length ? f[0] : null;
}
const GIS_ONE = { a:['Airport', 'مطار'], p:['Port', 'ميناء'], h:['Hospital', 'مستشفى'], c:['Clinic', 'عيادة'], s:['School', 'مدرسة'], u:['University or college', 'جامعة أو كلية'], w:['Power plant', 'محطة كهرباء'] };
// ── details of a site (only what the sources record; each figure says what it counts and when) ──
const GIS_SPEC = { general:['general', 'عام'], ophthalmology:['eyes', 'العيون'], paediatrics:['children', 'الأطفال'], pediatrics:['children', 'الأطفال'], gynaecology:['women’s health', 'أمراض النساء'], obstetrics:['maternity', 'التوليد'], maternity:['maternity', 'الأمومة'], orthopaedics:['bones and joints', 'العظام'], cardiology:['heart', 'القلب'], dentistry:['dental', 'الأسنان'], oncology:['cancer', 'الأورام'], psychiatry:['mental health', 'الطب النفسي'], surgery:['surgery', 'الجراحة'], internal:['internal medicine', 'الباطنية'], emergency:['emergency', 'الطوارئ'], dermatology:['skin', 'الجلدية'], otolaryngology:['ear, nose and throat', 'الأنف والأذن والحنجرة'], urology:['urology', 'المسالك البولية'], nephrology:['kidneys', 'الكلى'], neurology:['nervous system', 'الأعصاب'], radiology:['scans and X-rays', 'الأشعة'], rehabilitation:['rehabilitation', 'إعادة التأهيل'], physiotherapy:['physiotherapy', 'العلاج الطبيعي'], vaccination:['vaccination', 'التطعيم'], blood_check:['blood tests', 'تحاليل الدم'], biology:['laboratory', 'المختبر'], community:['community health', 'صحة المجتمع'], fertility:['fertility', 'الخصوبة'], hiv:['HIV', 'فيروس نقص المناعة'], tuberculosis:['tuberculosis', 'السل'], infectious_diseases:['infectious diseases', 'الأمراض المعدية'], trauma:['injuries', 'الإصابات'], plastic_surgery:['plastic surgery', 'الجراحة التجميلية'], gastroenterology:['digestive system', 'الجهاز الهضمي'], endocrinology:['hormones and diabetes', 'الغدد والسكري'], pulmonology:['lungs', 'الرئة'], geriatrics:['older people', 'كبار السن'], neonatology:['newborns', 'حديثو الولادة'] };
const GIS_PTYPE = { Coastal:'ساحلي', River:'نهري', 'Open Roadstead':'مرسى مفتوح', 'Canal or Lake':'قناة أو بحيرة', 'Lake or Canal':'بحيرة أو قناة', Natural:'طبيعي', Breakwater:'محمي بحاجز أمواج', 'Tide Gates':'ببوابات مدّ', Basin:'حوض' };
const GIS_TERM = { ct:['containers', 'الحاويات'], oil:['oil', 'النفط'], lng:['liquefied gas', 'الغاز المسال'], bulk:['dry bulk', 'البضائع السائبة الجافة'], roro:['roll-on roll-off', 'الدحرجة'] };
function gisNum(v) { return v >= 1e6 ? tr(`${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)} million`, `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)} مليون`) : Math.round(v).toLocaleString('en-US'); }
function gisDetails(k, d) {
  const L = [], src = new Set();
  if (k === 'a' && d.px) { L.push(tr(`${gisNum(d.px)} passengers in ${d.pxy}`, `${gisNum(d.px)} مسافر في ${d.pxy}`)); src.add('Wikidata'); }
  if ((k === 'h' || k === 'c') && d.o) { L.push(tr('Run by: ', 'الجهة المشغّلة: ') + d.o); src.add('OpenStreetMap'); }
  if ((k === 'h' || k === 'c') && d.em != null) { L.push(d.em ? tr('Has an emergency department', 'يضم قسماً للطوارئ') : tr('No emergency department', 'لا يضم قسماً للطوارئ')); src.add('OpenStreetMap'); }
  if ((k === 'h' || k === 'c') && d.sp) { const s = [...new Set(d.sp.split(/[;,]/).map(x => x.trim()).filter(Boolean).map(x => GIS_SPEC[x] ? tr(GIS_SPEC[x][0], GIS_SPEC[x][1]) : x.replace(/_/g, ' ')))]; if (s.length) { L.push(tr('Treats: ', 'التخصص: ') + s.slice(0, 4).join(tr(', ', '، '))); src.add('OpenStreetMap'); } }
  if (k === 'h' && d.wb) { L.push(d.wby ? tr(`${gisNum(d.wb)} beds in ${d.wby}`, `${gisNum(d.wb)} سرير في ${d.wby}`) : tr(`${gisNum(d.wb)} beds (year not recorded)`, `${gisNum(d.wb)} سرير (السنة غير مسجّلة)`)); src.add('Wikidata'); }
  else if ((k === 'h' || k === 'c') && d.b) { L.push(tr(`${gisNum(d.b)} beds (year not recorded)`, `${gisNum(d.b)} سرير (السنة غير مسجّلة)`)); src.add('OpenStreetMap'); }
  if (k === 'u' && d.st) { L.push(d.sty ? tr(`${gisNum(d.st)} students in ${d.sty}`, `${gisNum(d.st)} طالب في ${d.sty}`) : tr(`${gisNum(d.st)} students (year not recorded)`, `${gisNum(d.st)} طالب (السنة غير مسجّلة)`)); src.add('Wikidata'); }
  if (k === 'p') {
    const t = d.ty ? (isAr() ? d.ty.replace(/[A-Za-z][A-Za-z ]*[A-Za-z]/g, w => GIS_PTYPE[w] || w).replace(/\(/g, '(').replace(/\)/g, ')') : d.ty[0] + d.ty.slice(1).toLowerCase()) : '';
    // harbour size is left out: the 2017 index rates some major ports (Aqaba) as very small, which would mislead
    if (t) L.push(tr('Harbour: ', 'نوع الميناء: ') + t);
    if (d.cd) L.push(tr(`Channel ${d.cd} m deep`, `عمق القناة ${d.cd} م`));
    if (d.ml) L.push(tr(`Takes ships up to ${d.ml} m long`, `يستقبل سفناً يصل طولها إلى ${d.ml} م`));
    if (d.f) L.push(tr('Terminals: ', 'محطات: ') + d.f.map(x => tr(GIS_TERM[x][0], GIS_TERM[x][1])).join(tr(', ', '، ')));
    if (L.length) src.add('World Port Index, 2017'); }
  return L.length ? `<ul>${L.map(x => `<li dir="auto">${exEsc(x)}</li>`).join('')}</ul><em>${tr('Source', 'المصدر')}: ${[...src].join(', ')}</em>` : '';
}
function gisHover(ll) {
  const f = gisHit(ll); map.getContainer().style.cursor = f ? 'pointer' : '';
  if (!f) return gisTipHide();
  const q = f.properties;
  let sub = tr(GIS_ONE[q.k][0], GIS_ONE[q.k][1]);
  if (q.k === 'a' && q.x) sub += ' · ' + q.x;
  if (q.k === 'w') sub += (q.y ? ' · ' + tr(q.y, GIS_FUEL[q.y] || q.y) : '') + (q.x !== '' ? ' · ' + tr(`${q.x} MW capacity`, `قدرة ${q.x} ميغاواط`) : '');
  const name = (isAr() ? q.n : q.e) || tr('Name not recorded', 'الاسم غير مسجّل');
  if (!GIS.tip) GIS.tip = L.tooltip({ className:'gis-tip', direction:'top', offset:[0, -8], opacity:1 });
  const g = f.geometry.coordinates;
  GIS.tip.setLatLng([g[1], g[0] + Math.round((ll.lng - g[0]) / 360) * 360]).setContent(`<b dir="auto">${exEsc(name)}</b><span><i style="background:${GIS_LAYERS.find(l => l.id === q.k).col}"></i>${exEsc(sub)}</span>${q.d ? gisDetails(q.k, JSON.parse(q.d)) : ''}`).addTo(map);
}
function gisTipHide() { if (GIS.tip && map) map.removeLayer(GIS.tip); }

// ── panel ──
function gisPanel() {
  let p = document.getElementById('gis-panel');
  if (!p) { p = document.createElement('div'); p.id = 'gis-panel'; document.querySelector('#view-countries .map-wrap').appendChild(p); }
  p.hidden = !GIS.open; if (!GIS.open) return;
  document.querySelector('#view-countries .map-wrap').classList.toggle('gis-c', !!GIS.ready);
  const c = GIS.c, d = c ? GIS.cur : null, old = p.querySelector('.gis-body'), scroll = old ? old.scrollTop : 0;
  const count = l => { if (!d || l.line || l.text || l.id === 'build') return ''; const n = l.id === 's' ? d.ns : (d[l.id] || []).length; return n ? n.toLocaleString('en-US') : `<em>${tr('none mapped', 'لا يوجد')}</em>`; };
  const opts = `<option value="">${tr('Choose a country…', 'اختر دولة…')}</option>` + Object.keys(COUNTRY_LATLNG).sort(byName).map(x => `<option value="${exEsc(x)}"${x === c ? ' selected' : ''}>${exEsc(cN(x))}</option>`).join('');
  const row = l => `<label class="gis-row"><input type="checkbox" ${GIS.on.has(l.id) ? 'checked' : ''} onchange="gisToggle('${l.id}')"><i class="${l.line ? 'ln' : l.text ? 'tx' : ''}${l.dash ? ' ds' : ''}" style="--c:${l.col}">${l.text ? 'A' : ''}</i><span>${tr(l.en, l.ar)}</span><b>${count(l)}</b></label>`;
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  p.innerHTML = `<div class="gis-hd"><b>${tr('Map layers', 'طبقات الخريطة')}</b><span>
      <button type="button" onclick="GIS.min=!GIS.min;gisPanel()" aria-label="${GIS.min ? tr('Show layers', 'إظهار الطبقات') : tr('Hide layers', 'إخفاء الطبقات')}">${GIS.min ? '+' : '–'}</button>
      <button type="button" onclick="gisClose()" aria-label="${tr('Close layers', 'إغلاق الطبقات')}">✕</button></span></div>
    <select class="mf-select gis-sel" onchange="if(this.value)gisGo(this.value)" aria-label="${tr('Country', 'الدولة')}">${opts}</select>` + (GIS.min ? '' : `
    ${GIS.msg ? `<div class="gis-msg">${GIS.msg}</div>` : GIS.busy ? `<div class="gis-msg wait">${tr('Loading the map…', 'جارٍ تحميل الخريطة…')}</div>` : ''}
    ${!c ? `<div class="gis-msg wait">${tr('Choose a country here or click one on the map.', 'اختر دولة هنا أو انقر عليها في الخريطة.')}</div>` : `
    <div class="gis-body">
      ${GIS_GROUPS.map((g, i) => `<div class="gis-g">${tr(g[0], g[1])}</div>${GIS_LAYERS.filter(l => l.grp === i).map(row).join('')}`).join('')}
      <label class="gis-row"><input type="checkbox" ${GIS.sat ? 'checked' : ''} onchange="gisSat(this.checked)"><i style="--c:#4B6B4A"></i><span>${tr('Satellite image', 'صورة الأقمار الصناعية')}</span><b></b></label>
      <div class="gis-src">${tr('Numbers are the sites mapped in this country, not official totals. OpenStreetMap is mapped by volunteers, so many sites can be missing, above all schools and clinics. Point to a site for its details: passengers, students, beds, who runs it, where recorded.', 'الأرقام هي عدد المواقع المسجّلة على الخريطة في هذه الدولة، وليست إجماليات رسمية. تُعدّ خريطة OpenStreetMap بجهود متطوعين، لذا قد يغيب كثير من المواقع، ولا سيما المدارس والعيادات. مرّر المؤشر فوق موقع لعرض تفاصيله: المسافرون والطلاب والأسرّة والجهة المشغّلة، حيثما سُجّلت.')}
        <br>${tr('Sources', 'المصادر')}: © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap')}, ${link('https://openfreemap.org', 'OpenFreeMap')}, ${link('https://www.openmaptiles.org/', 'OpenMapTiles')}${d ? ` (${tr('sites collected ' + d.asOf, 'جُمعت المواقع في ' + d.asOfAr)})` : ''}; ${tr('airports', 'المطارات')}: OurAirports; ${tr('ports', 'الموانئ')}: World Port Index; ${tr('power plants', 'محطات الكهرباء')}: World Resources Institute, 2021; ${tr('passengers, students and beds', 'المسافرون والطلاب والأسرّة')}: Wikidata${GIS.sat ? '; ' + tr('satellite', 'الأقمار الصناعية') + ': Esri, Maxar, Earthstar Geographics' : ''}.</div>
    </div>
    <button type="button" class="gis-prof" onclick="gisClose(true)">${tr('Open country profile', 'فتح ملف الدولة')}</button>`}`);
  const b = p.querySelector('.gis-body'); if (b) b.scrollTop = scroll;
}
