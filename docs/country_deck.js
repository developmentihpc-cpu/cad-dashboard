/* country_deck.js — ODA instant country assessment deck (English or Arabic).
 *
 * 12 slides: cover · country overview (map with neighbours, flag, leaders and terms, political situation
 * with colour key, need index, status by sector) · executive summary (priority sectors and their most
 * urgent gaps) · eight sector slides (water, energy, agriculture & food security, education, health,
 * economic empowerment, business enablement, trade) · method & sources. Governance appears only in the
 * overview slide's political-situation box.
 * A sector gets an extra "where the need is" map slide only when a recent DHS survey measured, region by
 * region, one of that sector's two most critical issues (opts.subnational, built in index.html); that
 * issue then leads the sector slide so the map continues its story.
 *
 * Every rating uses the shared severity scale (severity.js) — the same one the dashboard shows.
 * Sector slides: stat cards carry their benchmark and gap; key insights explain the "so what" — the
 * linked factors that are also off track in this country's data (WHY / DP) and what the gap means;
 * interventions add a development-investment angle where the data makes it relevant (inv).
 * Indicators without data are left off the slides; outdated values are shown with their year but
 * kept out of ratings and narrative.
 *
 * opts: country, data {id:{value,year}}, info {capital,currency,languages}, iso2,
 *       flagData, mapData (dataURLs), dateStr, PptxGenJS, lang 'en'|'ar',
 *       region, income ('LIC'|'LMIC'|'UMIC'), need {score,rank,of} | null,
 *       output 'blob' | (download) fileName
 * Requires deck_kit.js + severity.js (+ i18n_ar.js for Arabic names).
 */
'use strict';

function buildCountryDeck(opts){
  const ar = opts.lang === 'ar';
  const T = (en, a) => ar ? a : en;
  const { C, SEV } = DK;
  const Pptx = opts.PptxGenJS || (typeof PptxGenJS !== 'undefined' ? PptxGenJS : null);
  if (!Pptx) throw new Error('PptxGenJS constructor not provided');
  const country = opts.country;
  const NAME = ar && typeof AR_COUNTRY !== 'undefined' ? (AR_COUNTRY[country] || country) : country;
  const REGION = ar && typeof AR_REGION !== 'undefined' ? (AR_REGION[opts.region] || opts.region || '') : (opts.region || '');
  const INCOME = opts.income ? (ar ? (typeof AR_INCOME !== 'undefined' ? AR_INCOME[opts.income] : '')
    : ({ LIC:'Low income', LMIC:'Lower-middle income', UMIC:'Upper-middle income' }[opts.income] || '')) : '';
  const DATE = opts.dateStr || new Date().toLocaleDateString('en-US', { month:'long', year:'numeric' });
  const TBI = opts.tbi && opts.tbi.tbi ? opts.tbi : null;   // Trade Barrier Index (data/trade_barriers.json): pillars [score 0–10, rank of 122]
  const R = DK.reader(Object.assign({}, opts.data || {}, (opts.pack && opts.pack.data) || {}, TBI ? { 'TBI': { value: TBI.tbi[0], year: TBI.year } } : {}));   // a country pack can add figures (e.g. youth share)
  const F = DK.fmt(ar);
  const HEAD = 'Lora', BODY = 'Montserrat';
  const SRC = { 'SP.POP.TOTL':'World Bank', 'NY.GDP.PCAP.PP.CD':'World Bank · IMF', 'NY.GDP.MKTP.KD.ZG':'World Bank', 'FP.CPI.TOTL.ZG':'World Bank · IMF',
    'GC.TAX.TOTL.GD.ZS':'IMF · World Bank', 'GC.DOD.TOTL.GD.ZS':'IMF', 'SL.UEM.TOTL.ZS':'ILO', 'SI.POV.DDAY':'World Bank',
    'SH.DYN.MORT':'UN IGME (UNICEF/WHO)', 'SH.STA.MMRT':'WHO · UNICEF · UNFPA', 'SP.DYN.LE00.IN':'World Bank', 'SH.XPD.CHEX.GD.ZS':'WHO GHED',
    'SH.MED.PHYS.ZS':'WHO', 'SH.IMM.MEAS':'WHO · UNICEF', 'SH.STA.STNT.ZS':'UNICEF · WHO · World Bank', 'SN.ITK.DEFC.ZS':'FAO',
    'SE.ADT.LITR.ZS':'UNESCO UIS', 'SE.PRM.CMPT.ZS':'UNESCO UIS', 'SE.SEC.ENRR':'UNESCO UIS', 'SE.XPD.TOTL.GD.ZS':'UNESCO · World Bank', 'SE.PRM.ENRL.TC.ZS':'UNESCO UIS',
    'AG.YLD.CREL.KG':'FAO', 'NV.AGR.TOTL.ZS':'World Bank', 'SH.H2O.BASW.ZS':'WHO/UNICEF JMP', 'ER.H2O.INTR.PC':'FAO AQUASTAT', 'ER.H2O.FWST.ZS':'FAO AQUASTAT',
    'uis:ROFST.1.CP':'UNESCO UIS', 'uis:ROFST.2.CP':'UNESCO UIS', 'SE.PRM.UNER':'UNESCO UIS', 'POP.YOUTH':'UN WPP · World Bank', 'TBI':'Trade Barrier Index (Tholos Foundation)', 'SH.H2O.SMDW.ZS':'WHO/UNICEF JMP', 'SH.STA.BASS.ZS':'WHO/UNICEF JMP',
    'SH.STA.SMSS.ZS':'WHO/UNICEF JMP', 'SH.STA.ODFC.ZS':'WHO/UNICEF JMP', 'EG.ELC.ACCS.ZS':'World Bank · IEA', 'EG.CFT.ACCS.ZS':'WHO', 'IT.NET.USER.ZS':'ITU',
    'EG.FEC.RNEW.ZS':'IEA · World Bank · Ember', 'GOV_WGI_PV.SC':'World Bank WGI', 'GOV_WGI_VA.SC':'World Bank WGI', 'GOV_WGI_GE.SC':'World Bank WGI',
    'GOV_WGI_RL.SC':'World Bank WGI', 'GOV_WGI_CC.SC':'World Bank WGI',
    'ILO.SME.U50':'ILOSTAT',     'SL.UEM.1524.ZS':'ILO', 'SL.TLF.CACT.FE.ZS':'ILO', 'SL.EMP.VULN.ZS':'ILO', 'FX.OWN.TOTL.ZS':'World Bank Global Findex', 'SI.POV.GINI':'World Bank',
    'SN.ITK.MSFI.ZS':'FAO', 'FS.AST.PRVT.GD.ZS':'IMF · World Bank', 'BX.KLT.DINV.WD.GD.ZS':'IMF · World Bank', 'FR.INR.LEND':'IMF',
    'IC.FRM.BKWC.ZS':'World Bank Enterprise Surveys', 'IC.ELC.OUTG.ZS':'World Bank Enterprise Surveys', 'IC.BUS.NDNS.ZS':'World Bank', 'LP.LPI.OVRL.XQ':'World Bank LPI',
    'NE.EXP.GNFS.ZS':'World Bank', 'TM.TAX.MRCH.WM.AR.ZS':'World Bank WITS', 'BN.CAB.XOKA.GD.ZS':'IMF', 'TX.VAL.MANF.ZS.UN':'UN Comtrade · World Bank' };
  const srcTxt = s => ar && typeof arSource === 'function' ? arSource(s) : s;

  // ── indicator catalogue (labels both languages, how to format) ──
  const I = {
    'SH.DYN.MORT':       { en:'Under-5 mortality', ar:'وفيات الأطفال دون الخامسة', f: r => F.num(r), u:[' per 1,000 births',' لكل 1,000 مولود'] },
    'SH.STA.MMRT':       { en:'Maternal mortality', ar:'وفيات الأمهات', f: r => F.num(r), u:[' per 100,000 births',' لكل 100,000 ولادة'] },
    'SP.DYN.LE00.IN':    { en:'Life expectancy', ar:'متوسط العمر المتوقع', f: r => F.num(r, 1), u:[' years',' سنة'] },
    'SH.XPD.CHEX.GD.ZS': { en:'Health spending (% of GDP)', ar:'الإنفاق الصحي (% من الناتج)', f: r => F.pct(r, 1) },
    'SH.MED.PHYS.ZS':    { en:'Doctors per 1,000 people', ar:'الأطباء لكل 1,000 نسمة', f: r => F.num(r, 2) },
    'SH.IMM.MEAS':       { en:'Measles immunisation', ar:'التحصين ضد الحصبة', f: r => F.pct(r) },
    'SE.ADT.LITR.ZS':    { en:'Adult literacy', ar:'معرفة الكبار بالقراءة والكتابة', f: r => F.pct(r) },
    'SE.PRM.CMPT.ZS':    { en:'Primary completion', ar:'إتمام المرحلة الابتدائية', f: r => F.pct(r) },
    'SE.SEC.ENRR':       { en:'Secondary enrolment (gross)', ar:'الالتحاق بالتعليم الثانوي (إجمالي)', f: r => F.pct(r) },
    'SE.XPD.TOTL.GD.ZS': { en:'Education spending (% of GDP)', ar:'الإنفاق على التعليم (% من الناتج)', f: r => F.pct(r, 1) },
    'SE.PRM.ENRL.TC.ZS':    { en:'Pupils per teacher (primary)', ar:'التلاميذ لكل معلم (ابتدائي)', f: r => F.num(r) },
    'SN.ITK.DEFC.ZS':    { en:'Undernourishment', ar:'نقص التغذية', f: r => F.pct(r, 1) },
    'SH.STA.STNT.ZS':    { en:'Child stunting', ar:'تقزّم الأطفال', f: r => F.pct(r, 1) },
    'AG.YLD.CREL.KG':    { en:'Cereal yield', ar:'إنتاجية الحبوب', f: r => F.num(r), u:[' kg/ha',' كغ/هكتار'] },
    'NV.AGR.TOTL.ZS':    { en:'Agriculture (% of GDP)', ar:'الزراعة (% من الناتج)', f: r => F.pct(r) },
    'SH.H2O.BASW.ZS':    { en:'Basic drinking water', ar:'مياه الشرب الأساسية', f: r => F.pct(r) },
    'ER.H2O.INTR.PC':    { en:'Renewable water per person', ar:'المياه المتجددة للفرد', f: r => F.num(r), u:[' m³ a year',' م³ سنوياً'] },
    'ER.H2O.FWST.ZS':    { en:'Water stress (% of available supply)', ar:'الإجهاد المائي (% من الموارد المتاحة)', f: r => F.pct(r) },
    'uis:ROFST.1.CP':    { en:'Out of school (primary age)', ar:'خارج المدرسة (سن المرحلة الابتدائية)', f: r => F.pct(r, 1) },
    'uis:ROFST.2.CP':    { en:'Out of school (lower-secondary age)', ar:'خارج المدرسة (سن المرحلة الإعدادية)', f: r => F.pct(r, 1) },
    'SE.PRM.UNER':       { en:'Primary-age children out of school', ar:'الأطفال في سن الابتدائية خارج المدرسة', f: r => F.num(r), u:[' children',' طفل'] },
    'TBI':               { en: TBI ? `Trade Barrier Index · rank ${TBI.tbi[1]} of 122` : 'Trade Barrier Index', ar: TBI ? `مؤشر الحواجز التجارية · المرتبة ${TBI.tbi[1]} من 122` : 'مؤشر الحواجز التجارية',
                           f: r => F.num(r, 2), u:[' / 10 (higher = more barriers)',' من 10 (الأعلى = حواجز أكثر)'], us:[' / 10',' من 10'], ls:['Trade Barrier Index','مؤشر الحواجز التجارية'] },
    'POP.YOUTH':         { en:'Young people aged 15–24 (% of population)', ar:'الشباب بعمر 15–24 (% من السكان)', f: r => F.pct(r, 1) },
    'SH.H2O.SMDW.ZS':    { en:'Safely managed water', ar:'المياه المُدارة بأمان', f: r => F.pct(r) },
    'SH.STA.BASS.ZS':    { en:'Basic sanitation', ar:'الصرف الصحي الأساسي', f: r => F.pct(r) },
    'SH.STA.SMSS.ZS':    { en:'Safely managed sanitation', ar:'الصرف الصحي المُدار بأمان', f: r => F.pct(r) },
    'SH.STA.ODFC.ZS':    { en:'Open defecation', ar:'التغوط في العراء', f: r => F.pct(r) },
    'EG.ELC.ACCS.ZS':    { en:'Electricity access', ar:'الوصول إلى الكهرباء', f: r => F.pct(r) },
    'EG.CFT.ACCS.ZS':    { en:'Clean cooking access', ar:'الوصول إلى طهي نظيف', f: r => F.pct(r) },
    'IT.NET.USER.ZS':    { en:'Internet users', ar:'مستخدمو الإنترنت', f: r => F.pct(r) },
    'EG.FEC.RNEW.ZS':    { en:'Renewables (% of energy)', ar:'الطاقة المتجددة (% من الاستهلاك)', f: r => F.pct(r) },
    'NY.GDP.MKTP.KD.ZG': { en:'GDP growth', ar:'نمو الناتج المحلي', f: r => F.pct(r, 1) },
    'FP.CPI.TOTL.ZG':    { en:'Inflation', ar:'التضخم', f: r => F.pct(r, 1) },
    'GC.TAX.TOTL.GD.ZS': { en:'Tax revenue (% of GDP)', ar:'الإيرادات الضريبية (% من الناتج)', f: r => F.pct(r, 1) },
    'NY.GDP.PCAP.PP.CD': { en:'GDP per capita (PPP)', ar:'نصيب الفرد من الناتج (تعادل القوة الشرائية)', f: r => F.money(r) },
    'SL.UEM.TOTL.ZS':    { en:'Unemployment', ar:'البطالة', f: r => F.pct(r, 1) },
    'SI.POV.DDAY':       { en:'Extreme poverty (<$3.00/day)', ar:'الفقر المدقع (أقل من 3.00 دولار يومياً)', f: r => F.pct(r, 1) },
    'GC.DOD.TOTL.GD.ZS': { en:'Government debt (% of GDP)', ar:'الدين الحكومي (% من الناتج)', f: r => F.pct(r) },
    'SP.POP.TOTL':       { en:'Population', ar:'عدد السكان', f: r => F.pop(r) },
    'GOV_WGI_PV.SC':     { en:'Political stability (0–100)', ar:'الاستقرار السياسي (0–100)', f: r => F.num(r) },
    'GOV_WGI_VA.SC':     { en:'Voice & accountability (0–100)', ar:'المشاركة والمساءلة (0–100)', f: r => F.num(r) },
    'GOV_WGI_GE.SC':     { en:'Government effectiveness (0–100)', ar:'فعالية الحكومة (0–100)', f: r => F.num(r) },
    'GOV_WGI_RL.SC':     { en:'Rule of law (0–100)', ar:'سيادة القانون (0–100)', f: r => F.num(r) },
    'GOV_WGI_CC.SC':     { en:'Control of corruption (0–100)', ar:'مكافحة الفساد (0–100)', f: r => F.num(r) },
    // Economic empowerment · Business enablement · Trade
    'ILO.SME.U50':       { en:'Jobs in businesses under 50 workers', ar:'الوظائف في منشآت يقل عدد عامليها عن 50', f: r => F.pct(r) },
    'SL.UEM.1524.ZS':    { en:'Youth unemployment (15–24)', ar:'بطالة الشباب (15–24)', f: r => F.pct(r, 1) },
    'SL.TLF.CACT.FE.ZS': { en:'Women in the labour force', ar:'مشاركة المرأة في القوى العاملة', f: r => F.pct(r) },
    'SL.EMP.VULN.ZS':    { en:'Vulnerable employment', ar:'العمالة الهشة', f: r => F.pct(r) },
    'FX.OWN.TOTL.ZS':    { en:'Adults with a bank or mobile-money account', ar:'البالغون الذين لديهم حساب مصرفي أو محفظة إلكترونية', f: r => F.pct(r) },
    'SI.POV.GINI':       { en:'Inequality (Gini index)', ar:'عدم المساواة (مؤشر جيني)', f: r => F.num(r, 1) },
    'SN.ITK.MSFI.ZS':    { en:'Moderate or severe food insecurity', ar:'انعدام الأمن الغذائي المتوسط أو الشديد', f: r => F.pct(r) },
    'FS.AST.PRVT.GD.ZS': { en:'Private-sector credit (% of GDP)', ar:'الائتمان للقطاع الخاص (% من الناتج)', f: r => F.pct(r) },
    'BX.KLT.DINV.WD.GD.ZS': { en:'Foreign direct investment (% of GDP)', ar:'الاستثمار الأجنبي المباشر (% من الناتج)', f: r => F.pct(r, 1) },
    'FR.INR.LEND':       { en:'Lending interest rate', ar:'سعر الفائدة على القروض', f: r => F.pct(r, 1) },
    'IC.FRM.BKWC.ZS':    { en:'Firms using bank credit', ar:'الشركات التي تستخدم الائتمان المصرفي', f: r => F.pct(r) },
    'IC.ELC.OUTG.ZS':    { en:'Firms affected by power outages', ar:'الشركات المتأثرة بانقطاع الكهرباء', f: r => F.pct(r) },
    'IC.BUS.NDNS.ZS':    { en:'New businesses per 1,000 adults', ar:'الشركات الجديدة لكل 1,000 بالغ', f: r => F.num(r, 2) },
    'LP.LPI.OVRL.XQ':    { en:'Logistics performance (1–5)', ar:'الأداء اللوجستي (1–5)', f: r => F.num(r, 2) },
    'NE.EXP.GNFS.ZS':    { en:'Exports (% of GDP)', ar:'الصادرات (% من الناتج)', f: r => F.pct(r) },
    'TM.TAX.MRCH.WM.AR.ZS': { en:'Average import tariff', ar:'متوسط التعريفة الجمركية', f: r => F.pct(r, 1) },
    'BN.CAB.XOKA.GD.ZS': { en:'Current account balance (% of GDP)', ar:'رصيد الحساب الجاري (% من الناتج)', f: r => F.pct(r, 1) },
    'TX.VAL.MANF.ZS.UN': { en:'Manufactured goods (% of exports)', ar:'السلع المصنّعة (% من الصادرات)', f: r => F.pct(r) },
  };
  const lbl = id => T(I[id].en, I[id].ar);
  const val = id => { const r = R(id); return r ? I[id].f(r) + (I[id].u ? I[id].u[ar ? 1 : 0] : '') : '—'; };
  const valShort = id => { const r = R(id); return r ? I[id].f(r) : '—'; };
  const rule = id => (typeof SEV_RULES !== 'undefined' ? SEV_RULES[id] : null);
  const target = id => { const r = rule(id); return r && !r.peers ? r.th[2] : null; };          // "on track" threshold
  const fmtTarget = id => { const t = target(id); if (t == null) return ''; const r = { v:t };
    return I[id].f(r) + (I[id].u ? I[id].u[ar ? 1 : 0] : ''); };
  // level for narrative: only current (non-stale) values with a benchmark
  const lvl = id => { const r = R(id); return r && !r.stale ? DK.sevLvl(id, r.v) : null; };
  const lvlAny = id => { const r = R(id); return r ? DK.sevLvl(id, r.v) : null; };
  const cite = id => { const r = R(id); const s = srcTxt(SRC[id] || 'World Bank');
    return r ? (r.stale ? s + ' · ' + r.y + T(' · outdated', ' · بيانات قديمة') : s + (r.y ? ' · ' + r.y : '')) : T('No recent data', 'لا توجد بيانات حديثة'); };

  const isPts = id => (/%$/.test(I[id].f({ v:1 })) && !/\.GD\.ZS$/.test(id)) || /^GOV_WGI/.test(id) || id === 'BN.CAB.XOKA.GD.ZS';   // shares of people and 0–100 scores: gap in points; % of GDP: relative gap
  // gap against the benchmark — short for stat cards ("3.9× higher"), long for insights ("3.9× the benchmark")
  function gap(id, long) {
    const r = R(id), t = target(id), L = lvl(id);
    if (!r || t == null || L == null) return '';
    if (L === 3) return long ? T('meets the benchmark', 'يحقق المعيار') : T('met', 'محقق');
    const dir = rule(id).dir, tail = long ? T(' the benchmark', ' من المعيار') : '';
    if (isPts(id)) { const d = Math.round(Math.abs(r.v - t)); return d < 1 ? '' :
      dir < 0 ? T(`${d} pts below`, `أدنى بـ${d} نقطة`) + tail : T(`${d} pts above`, `أعلى بـ${d} نقطة`) + tail; }
    if (dir > 0) { const k = r.v / t; return k >= 1.15 ? (long ? T(`${k.toFixed(1)}× the benchmark`, `${k.toFixed(1)} ضعف المعيار`) : T(`${k.toFixed(1)}× higher`, `${k.toFixed(1)} ضعف`))
      : T('above', 'أعلى') + tail; }
    const b = Math.round((1 - r.v / t) * 100); return b < 1 ? '' : T(`${b}% below`, `أقل بنسبة ${b}%`) + tail;
  }
  // people affected, from a national rate × population (only where the rate applies to the whole population)
  const POP = R('SP.POP.TOTL');
  const PEOPLE = { 'SH.H2O.BASW.ZS':-1, 'SH.STA.BASS.ZS':-1, 'EG.ELC.ACCS.ZS':-1, 'EG.CFT.ACCS.ZS':-1, 'SN.ITK.DEFC.ZS':1, 'SI.POV.DDAY':1 };
  const people = id => { const r = R(id); if (!r || r.stale || !POP || PEOPLE[id] == null) return null;
    const n = POP.v * (PEOPLE[id] > 0 ? r.v / 100 : 1 - r.v / 100); return n >= 1e5 ? F.pop({ v:n }) : null; };
  const off = (id, maxL) => lvl(id) != null && lvl(id) <= maxL;                        // indicator is off track
  const atLeast = (id, min) => { const r = R(id); return !!(r && !r.stale && r.v >= min); };
  // Grid economy that still runs mostly on fossil fuels: renewables under 40% of final energy use while most people
  // have electricity (the renewables share counts firewood and charcoal, so low-access countries look "renewable")
  // Electricity sources (data/power_mix.json): key, colour, English, Arabic, renewable?
  const POWER_SRC = [['solar','F5C518','Solar','الطاقة الشمسية',1], ['wind','3E9BD6','Wind','طاقة الرياح',1], ['hydro','1B6FA8','Hydropower','الطاقة الكهرومائية',1],
    ['other','13804C','Geothermal & other','الحرارية الجوفية وغيرها',1], ['bio','7FB069','Bioenergy','الطاقة الحيوية',1],
    ['gas','A9B7C4','Gas','الغاز',0], ['coal','4A4F57','Coal','الفحم',0], ['oil','8B5E3C','Oil','النفط',0], ['nuclear','9B7EBD','Nuclear','الطاقة النووية',0]];
  // Trade Barrier Index pillar in the most restrictive third of the 122 countries
  const tbiHigh = k => !!(TBI && TBI[k] && TBI[k][1] > 81);
  const fossilHeavy = () => { const r = R('EG.FEC.RNEW.ZS'); return !!(r && !r.stale && r.v < 40 && atLeast('EG.ELC.ACCS.ZS', 70)); };

  // ── "so what" analysis: for each problem indicator, the related indicators that are also off track in this
  //    country's data (linked factors) and what the gap means in practice. Linked factors are only named when
  //    the data shows them, so the explanation always fits this country.
  const DP = {   // how a linked factor is described (v = value with unit, n = people affected)
    'SH.MED.PHYS.ZS':    v => T(`only ${v} doctors per 1,000 people`, `${v} طبيب فقط لكل 1,000 نسمة`),
    'SH.IMM.MEAS':       v => T(`measles immunisation at ${v}`, `تحصين ضد الحصبة بنسبة ${v}`),
    'SH.XPD.CHEX.GD.ZS': v => T(`health spending of ${v} of GDP`, `إنفاق صحي لا يتجاوز ${v} من الناتج`),
    'ER.H2O.INTR.PC':    v => T(`only ${v} of renewable freshwater per person`, `${v} فقط من المياه العذبة المتجددة للفرد`),
    'ER.H2O.FWST.ZS':    v => T(`water withdrawals at ${v} of available supply`, `سحب للمياه يبلغ ${v} من الموارد المتاحة`),
    'SH.H2O.BASW.ZS':    (v, n) => n ? T(`${n} people without basic drinking water`, `${n} شخص بلا مياه شرب أساسية`) : T(`basic water access at ${v}`, `وصول إلى مياه الشرب الأساسية بنسبة ${v}`),
    'SH.STA.BASS.ZS':    (v, n) => n ? T(`${n} people without basic sanitation`, `${n} شخص بلا صرف صحي أساسي`) : T(`basic sanitation at ${v}`, `صرف صحي أساسي بنسبة ${v}`),
    'SH.STA.ODFC.ZS':    v => T(`${v} of people practising open defecation`, `${v} من السكان يمارسون التغوط في العراء`),
    'SH.STA.STNT.ZS':    v => T(`${v} of children stunted`, `${v} من الأطفال يعانون التقزّم`),
    'SN.ITK.DEFC.ZS':    (v, n) => n ? T(`${n} people undernourished`, `${n} شخص يعانون نقص التغذية`) : T(`undernourishment at ${v}`, `نقص تغذية بنسبة ${v}`),
    'SI.POV.DDAY':       (v, n) => n ? T(`${n} people in extreme poverty`, `${n} شخص في فقر مدقع`) : T(`extreme poverty at ${v}`, `فقر مدقع بنسبة ${v}`),
    'FP.CPI.TOTL.ZG':    v => T(`inflation of ${v}`, `تضخم بنسبة ${v}`),
    'AG.YLD.CREL.KG':    v => T(`cereal yields of ${v}`, `إنتاجية حبوب لا تتجاوز ${v}`),
    'NV.AGR.TOTL.ZS':    v => T(`agriculture accounting for ${v} of GDP`, `زراعة تشكّل ${v} من الناتج`),
    'SE.PRM.ENRL.TC.ZS': v => T(`${v} pupils per teacher`, `${v} تلميذاً لكل معلم`),
    'SE.XPD.TOTL.GD.ZS': v => T(`education spending of ${v} of GDP`, `إنفاق على التعليم لا يتجاوز ${v} من الناتج`),
    'SE.PRM.CMPT.ZS':    v => T(`primary completion at ${v}`, `إتمام المرحلة الابتدائية بنسبة ${v}`),
    'GC.TAX.TOTL.GD.ZS': v => T(`tax revenue of ${v} of GDP`, `إيرادات ضريبية لا تتجاوز ${v} من الناتج`),
    'EG.ELC.ACCS.ZS':    (v, n) => n ? T(`${n} people without electricity`, `${n} شخص بلا كهرباء`) : T(`electricity access at ${v}`, `وصول إلى الكهرباء بنسبة ${v}`),
    'SH.DYN.MORT':       v => T(`under-5 mortality of ${v}`, `وفيات أطفال دون الخامسة تبلغ ${v}`),
    'SH.STA.MMRT':       v => T(`maternal mortality of ${v}`, `وفيات أمهات تبلغ ${v}`),
    'SL.UEM.TOTL.ZS':    v => T(`unemployment at ${v}`, `بطالة بنسبة ${v}`),
    'GOV_WGI_PV.SC':     v => T(`a political-stability score of ${v}/100`, `درجة استقرار سياسي ${v} من 100`),
    'GOV_WGI_GE.SC':     v => T(`a government-effectiveness score of ${v}/100`, `درجة فعالية حكومية ${v} من 100`),
    'GOV_WGI_RL.SC':     v => T(`a rule-of-law score of ${v}/100`, `درجة سيادة القانون ${v} من 100`),
    'SE.SEC.ENRR':       v => T(`secondary enrolment of ${v}`, `التحاق بالتعليم الثانوي بنسبة ${v}`),
    'SE.ADT.LITR.ZS':    v => T(`adult literacy of ${v}`, `معرفة الكبار بالقراءة والكتابة بنسبة ${v}`),
    'NY.GDP.MKTP.KD.ZG': v => T(`GDP growth of ${v}`, `نمو اقتصادي بنسبة ${v}`),
    'SL.TLF.CACT.FE.ZS': v => T(`only ${v} of women in the labour force`, `${v} فقط من النساء في القوى العاملة`),
    'SL.AGR.EMPL.ZS':    v => T(`agriculture providing ${v} of jobs`, `${v} من الوظائف في الزراعة`),
    'FS.AST.PRVT.GD.ZS': v => T(`private-sector credit of only ${v} of GDP`, `ائتمان للقطاع الخاص لا يتجاوز ${v} من الناتج`),
    'FR.INR.LEND':       v => T(`lending rates of ${v}`, `أسعار فائدة على القروض تبلغ ${v}`),
    'IC.FRM.BKWC.ZS':    v => T(`only ${v} of firms using bank credit`, `${v} فقط من الشركات تستخدم الائتمان المصرفي`),
    'IC.ELC.OUTG.ZS':    v => T(`${v} of firms affected by power outages`, `${v} من الشركات تعاني انقطاع الكهرباء`),
    'LP.LPI.OVRL.XQ':    v => T(`a logistics score of ${v}/5`, `درجة أداء لوجستي ${v} من 5`),
  };
  const WHY = {
    'SH.DYN.MORT': { d:['SH.MED.PHYS.ZS','SH.IMM.MEAS','SH.H2O.BASW.ZS','SH.STA.STNT.ZS','SH.STA.BASS.ZS','SH.XPD.CHEX.GD.ZS'],
      so:['Most of these deaths result from preventable causes (pneumonia, diarrhoea, malaria and malnutrition); primary health care, immunisation and safe water would therefore have the greatest impact on survival.',
          'معظم هذه الوفيات ناجم عن أسباب يمكن الوقاية منها (الالتهاب الرئوي والإسهال والملاريا وسوء التغذية)، لذا فإن الرعاية الأولية والتحصين والمياه النظيفة هي الأكثر إنقاذاً للأرواح.'] },
    'SH.STA.MMRT': { d:['SH.MED.PHYS.ZS','SH.XPD.CHEX.GD.ZS','SI.POV.DDAY'],
      so:['Most maternal deaths occur around childbirth; without access to skilled birth attendants and emergency obstetric care, treatable complications become fatal.',
          'تقع معظم وفيات الأمهات حول الولادة؛ ومن دون قابلات مؤهلات ورعاية توليد طارئة في المتناول، تتحول مضاعفات قابلة للعلاج إلى وفيات.'] },
    'SP.DYN.LE00.IN': { d:['SH.DYN.MORT','SH.STA.MMRT','SH.H2O.BASW.ZS'],
      so:['Low life expectancy reflects deaths in childhood and childbirth rather than diseases of old age; both are driven by the same gaps in basic health care and safe water.',
          'يعكس قِصر الأعمار هنا وفيات الطفولة والولادة أكثر من أمراض الشيخوخة، وتقف وراءهما الفجوات نفسها في الرعاية الأساسية والمياه النظيفة.'] },
    'SH.IMM.MEAS': { d:['SH.MED.PHYS.ZS','SH.XPD.CHEX.GD.ZS','EG.ELC.ACCS.ZS'],
      so:['Low coverage leaves children vulnerable to outbreaks and generally indicates that outreach services do not reach remote communities and that vaccines are not reliably kept cold.',
          'تترك التغطية المنخفضة الأطفال عرضة لتفشي الأمراض، وتعني عادةً أن المجتمعات النائية لا تصلها الخدمات وأن اللقاحات لا تُحفظ مبرّدة بشكل موثوق.'] },
    'SH.XPD.CHEX.GD.ZS': { d:['GC.TAX.TOTL.GD.ZS'],
      so:['With limited public funding for health, households bear the cost directly; the poorest delay or forgo care, and a single illness can push a household into poverty.',
          'مع ضآلة التمويل العام للصحة تدفع الأسر التكاليف من جيبها، فيؤجل الأفقر العلاج أو يتخلّون عنه، وقد يدفع مرض واحد أسرة إلى الفقر.'] },
    'SH.MED.PHYS.ZS': { d:['SH.XPD.CHEX.GD.ZS'],
      so:['With so few doctors, health care is concentrated in urban areas, and rural communities rely on under-staffed clinics and community health workers.',
          'مع قلة الأطباء تتركز الرعاية في المدن، وتعتمد المجتمعات الريفية على عيادات تنقصها الكوادر وعلى العاملين الصحيين المجتمعيين.'] },
    'SE.ADT.LITR.ZS': { d:['SE.PRM.CMPT.ZS','SI.POV.DDAY'],
      so:['Adults who cannot read have limited access to better-paid employment and to written information on health, agriculture and finance, which reduces the impact of other programmes.',
          'يُحرم الكبار غير الملمّين بالقراءة من الوظائف الأفضل ومن المعلومات المكتوبة عن الصحة والزراعة والمال، مما يبطئ كل البرامج الأخرى.'] },
    'SE.PRM.CMPT.ZS': { d:['SE.PRM.ENRL.TC.ZS','SE.XPD.TOTL.GD.ZS','SI.POV.DDAY','SH.STA.STNT.ZS'],
      so:['Many children leave school before acquiring basic skills, most often because of costs, distance to school and the need for children to work.',
          'يغادر كثير من الأطفال المدرسة قبل اكتساب المهارات الأساسية، والأسباب المعتادة هي التكاليف وبُعد المدرسة وحاجة الأسر إلى عمل أطفالها.'] },
    'SE.SEC.ENRR': { d:['SE.PRM.CMPT.ZS','SI.POV.DDAY','SE.XPD.TOTL.GD.ZS'],
      so:['A shortage of secondary school places, together with pressure to work or marry early, ends schooling for many adolescents, particularly girls.',
          'قلة مقاعد التعليم الثانوي وضغوط العمل أو الزواج المبكر تُنهي تعليم كثير من المراهقين، والفتيات أكثر من غيرهن.'] },
    'SE.PRM.ENRL.TC.ZS': { d:['SE.XPD.TOTL.GD.ZS'],
      so:['Overcrowded classrooms limit teaching time per child, so learning outcomes remain low even where enrolment appears high.',
          'تقلّص الفصول المكتظة وقت التعليم لكل طفل، فيبقى التعلّم ضعيفاً حتى حيث تبدو معدلات الالتحاق جيدة.'] },
    'SE.XPD.TOTL.GD.ZS': { d:['GC.TAX.TOTL.GD.ZS'],
      so:['Under-funding results in teacher shortages, insufficient learning materials and schools without water or electricity.',
          'يظهر نقص التمويل في نقص المعلمين والمواد التعليمية ومدارس بلا مياه أو كهرباء.'] },
    'SN.ITK.DEFC.ZS': { d:['AG.YLD.CREL.KG','SI.POV.DDAY','FP.CPI.TOTL.ZG'],
      so:['Food insecurity reflects both low production and low purchasing power: households can neither produce nor purchase sufficient food.',
          'يرتبط الجوع هنا بالإنتاج والقدرة الشرائية معاً، فالأسر لا تستطيع زراعة ما يكفي من الغذاء ولا شراءه.'] },
    'SH.STA.STNT.ZS': { d:['SN.ITK.DEFC.ZS','SH.H2O.BASW.ZS','SH.STA.BASS.ZS'],
      so:['Stunting is largely irreversible after the age of two and reduces lifelong learning and earnings; it results from inadequate diets combined with repeated infections linked to unsafe water and sanitation.',
          'لا يمكن تدارك التقزّم غالباً بعد سن الثانية، وهو يضعف التعلّم والدخل مدى الحياة؛ وينتج عن سوء التغذية مع تكرار العدوى بسبب المياه والصرف الصحي غير الآمنين.'] },
    'AG.YLD.CREL.KG': { d:['NV.AGR.TOTL.ZS','SN.ITK.DEFC.ZS','EG.ELC.ACCS.ZS'],
      so:['Low yields indicate limited irrigation, improved seed and mechanisation; as a large share of livelihoods depends on farming, raising productivity is the principal lever for both food security and income.',
          'تشير الإنتاجية المنخفضة إلى ضعف الري والبذور المحسّنة والميكنة؛ ومع اعتماد كثير من سبل العيش على الزراعة، تبقى الإنتاجية الرافعة الأهم للغذاء والدخل معاً.'] },
    'ER.H2O.INTR.PC': { d:['ER.H2O.FWST.ZS','SH.H2O.SMDW.ZS'],
      so:['Below 500 m³ per person a year is absolute water scarcity: there is too little renewable water for households, farming and industry, so supply is rationed, groundwater is over-pumped and new water must come from desalination and reuse.',
          'يُعد ما دون 500 م³ للفرد سنوياً شحاً مطلقاً في المياه: فالمياه المتجددة لا تكفي الأسر والزراعة والصناعة، فتُقنَّن الإمدادات وتُستنزف المياه الجوفية، ويتعين توفير مياه جديدة من التحلية وإعادة الاستخدام.'] },
    'ER.H2O.FWST.ZS': { d:['ER.H2O.INTR.PC'],
      so:['Withdrawals close to or above the available supply mean aquifers are being depleted faster than they recharge; cutting losses, reusing treated wastewater and desalination are needed to keep supply secure.',
          'يعني سحب المياه بما يقارب الموارد المتاحة أو يتجاوزها أن الطبقات الجوفية تُستنزف أسرع من تجددها؛ لذا يلزم خفض الفاقد وإعادة استخدام المياه المعالجة والتحلية لتأمين الإمدادات.'] },
    'uis:ROFST.1.CP': { d:['SI.POV.DDAY','SE.XPD.TOTL.GD.ZS'],
      so:['Children out of school at primary age rarely return; the usual barriers are cost, distance, disability and displacement.',
          'نادراً ما يعود الأطفال المنقطعون عن المدرسة في سن المرحلة الابتدائية، والعوائق المعتادة هي الكلفة والبُعد والإعاقة والنزوح.'] },
    'uis:ROFST.2.CP': { d:['uis:ROFST.1.CP','SI.POV.DDAY'],
      so:['Adolescents leave school to work or, for girls, to marry early, which cuts their future earnings.',
          'يترك المراهقون المدرسة للعمل، والفتيات للزواج المبكر، مما يخفض دخلهم مستقبلاً.'] },
    'SH.H2O.BASW.ZS': { d:['EG.ELC.ACCS.ZS','SI.POV.DDAY','SH.DYN.MORT'],
      so:['Women and girls spend many hours collecting water instead of working or studying, and unsafe sources spread diarrhoeal disease, a leading cause of death among young children.',
          'تقضي النساء والفتيات ساعات في جلب المياه بدلاً من العمل أو الدراسة، والمصادر غير الآمنة تنشر أمراض الإسهال، وهي من أبرز أسباب وفاة الأطفال الصغار.'] },
    'SH.H2O.SMDW.ZS': { d:['SH.H2O.BASW.ZS'],
      so:['Even where a water point exists, the water is frequently contaminated or unavailable when needed.',
          'حتى حيث توجد نقطة مياه، تكون المياه في الغالب ملوثة أو غير متاحة عند الحاجة.'] },
    'SH.STA.BASS.ZS': { d:['SH.STA.ODFC.ZS','SH.STA.STNT.ZS'],
      so:['Poor sanitation spreads diarrhoeal disease and parasites, which contribute to child stunting, and keeps girls out of school where facilities are lacking.',
          'يؤدي ضعف الصرف الصحي إلى انتشار الإسهال والطفيليات مما يغذّي تقزّم الأطفال، ويُبعد الفتيات عن المدارس التي تفتقر إلى دورات المياه.'] },
    'SH.STA.SMSS.ZS': { d:['SH.STA.BASS.ZS'],
      so:['Most wastewater is not safely treated and contaminates water sources, particularly in rapidly growing towns.',
          'لا تُعالج معظم المخلفات بأمان، فينتهي بها الأمر إلى تلويث مصادر المياه، لا سيما في المدن سريعة النمو.'] },
    'SH.STA.ODFC.ZS': { d:['SH.STA.BASS.ZS'],
      so:['Open defecation contaminates water and soil for entire communities, not only for the households concerned.',
          'يلوّث التغوط في العراء المياه والتربة للمجتمع بأكمله، لا للأسر المعنية فحسب.'] },
    'EG.ELC.ACCS.ZS': { d:['SI.POV.DDAY','SH.IMM.MEAS'],
      so:['Without electricity, clinics cannot store vaccines safely, schools cannot operate after dark, and farms and businesses cannot process or add value to their products; this gap constrains every other sector.',
          'من دون كهرباء لا تستطيع العيادات حفظ اللقاحات مبرّدة، ولا المدارس العمل بعد الغروب، ولا المزارع والشركات تصنيع منتجاتها؛ فهذه الفجوة تعيق كل القطاعات الأخرى.'] },
    'EG.CFT.ACCS.ZS': { d:['EG.ELC.ACCS.ZS'],
      so:['Most households cook with wood or charcoal; the resulting smoke is a leading cause of death among women and young children, and demand for fuel contributes to deforestation.',
          'تطهو معظم الأسر بالحطب أو الفحم، ودخانهما من أبرز أسباب وفاة النساء والأطفال الصغار، كما يدفع الطلب على الوقود إلى إزالة الغابات.'] },
    'IT.NET.USER.ZS': { d:['EG.ELC.ACCS.ZS'],
      so:['Limited connectivity restricts access to mobile money, digital public services, online learning and market information.',
          'يحرم ضعف الاتصال الناس من خدمات الدفع بالهاتف المحمول والخدمات الحكومية الرقمية والتعلّم عن بُعد ومعرفة أسعار السوق.'] },
    'NY.GDP.MKTP.KD.ZG': { d:['FP.CPI.TOTL.ZG','GOV_WGI_PV.SC'],
      so:['Weak growth means that income per person barely rises as the population grows, leaving limited fiscal space to fund public services.',
          'يعني النمو الضعيف أن دخل الفرد بالكاد يرتفع مع نمو السكان، مما يترك هامشاً ضئيلاً لتمويل الخدمات.'] },
    'FP.CPI.TOTL.ZG': { d:[],
      so:['High inflation erodes household purchasing power and the real value of aid budgets; cash assistance therefore requires regular adjustment.',
          'يُضعف التضخم المرتفع القدرة الشرائية للأسر والقيمة الحقيقية لميزانيات المساعدات، لذا يحتاج الدعم النقدي إلى تعديل منتظم.'] },
    'GC.TAX.TOTL.GD.ZS': { d:['GOV_WGI_GE.SC'],
      so:['Government revenue is insufficient to fund health, education and infrastructure, leaving public services dependent on external financing.',
          'لا تجمع الدولة إيرادات كافية لتمويل الصحة والمدارس والبنية التحتية بمفردها، فتبقى الخدمات معتمدة على التمويل الخارجي.'] },
    'SL.UEM.TOTL.ZS': { d:['NY.GDP.MKTP.KD.ZG'],
      so:['Unemployment, particularly among young people, contributes to migration and instability.',
          'تغذّي البطالة، ولا سيما بين الشباب، الهجرة وعدم الاستقرار.'] },
    'SI.POV.DDAY': { d:['SL.UEM.TOTL.ZS','FP.CPI.TOTL.ZG'],
      so:['These households are unable to absorb shocks such as a failed harvest or a rise in prices; social protection and employment are the priorities.',
          'لا تستطيع هذه الأسر تحمّل الصدمات مثل فشل المحصول أو ارتفاع الأسعار، لذا تأتي الحماية الاجتماعية وفرص العمل أولاً.'] },
    'GOV_WGI_PV.SC': { d:['GOV_WGI_GE.SC'],
      so:['Instability increases the risk of programme disruption; delivery requires flexible, conflict-sensitive design and reliable local partners.',
          'يرفع عدم الاستقرار خطر تعطّل البرامج، لذا يحتاج التنفيذ إلى تصميم مرن يراعي النزاع وإلى شركاء محليين موثوقين.'] },
    'GOV_WGI_VA.SC': { d:[],
      so:['Limited civic space makes community feedback and independent monitoring particularly important for all programmes.',
          'يجعل ضيق الفضاء المدني ملاحظات المجتمعات والرقابة المستقلة أكثر أهمية لكل برنامج.'] },
    'GOV_WGI_GE.SC': { d:['GC.TAX.TOTL.GD.ZS'],
      so:['Weak public-sector delivery capacity means that funding should be accompanied by technical assistance and close monitoring.',
          'يعني ضعف قدرة الجهات العامة على التنفيذ أن التمويل يجب أن يقترن بالمساعدة الفنية والمتابعة الدقيقة.'] },
    'GOV_WGI_RL.SC': { d:[],
      so:['Weak contract enforcement and insecure land rights deter private investment and complicate partnerships.',
          'يُضعف تراجع إنفاذ العقود وحقوق الأراضي الاستثمار الخاص ويعقّد الشراكات.'] },
    'GOV_WGI_CC.SC': { d:[],
      so:['A high risk of corruption calls for ring-fenced funding, third-party monitoring and results-based payments.',
          'يستدعي ارتفاع خطر الفساد تمويلاً مخصصاً ورقابة من طرف ثالث ودفعات مرتبطة بالنتائج.'] },
    // Economic empowerment
    'SL.UEM.1524.ZS': { d:['SE.SEC.ENRR','NY.GDP.MKTP.KD.ZG'],
      so:['Young people are the fastest-growing segment of the labour force; without employment or skills, they are the group most likely to migrate or be drawn into instability.',
          'الشباب هم الشريحة الأسرع نمواً في القوى العاملة؛ ومن دون عمل أو مهارات يكونون الأكثر عرضة للهجرة أو الانجرار إلى عدم الاستقرار.'] },
    'SL.TLF.CACT.FE.ZS': { d:['SE.ADT.LITR.ZS','FX.OWN.TOTL.ZS'],
      so:['Increasing women’s participation in paid work raises household income and increases spending on children’s health and education.',
          'إن إدخال مزيد من النساء إلى العمل المأجور يرفع دخل الأسرة ويزيد الإنفاق على صحة الأطفال وتعليمهم.'] },
    'SL.EMP.VULN.ZS': { d:['SI.POV.DDAY','SL.AGR.EMPL.ZS'],
      so:['Most workers earn a living without a contract or social protection, so a single illness or poor harvest can push a household into poverty.',
          'يكسب معظم الناس رزقهم دون عقد أو حماية اجتماعية، لذا قد يدفع مرض واحد أو موسم حصاد سيئ الأسرة إلى الفقر.'] },
    'FX.OWN.TOTL.ZS': { d:['SL.TLF.CACT.FE.ZS','SI.POV.DDAY'],
      so:['Without an account, people cannot save securely, access credit or receive wages and transfers digitally, which are basic requirements for cash and livelihood programmes.',
          'من دون حساب لا يستطيع الناس الادخار بأمان أو الاقتراض أو تلقي الأجور والتحويلات رقمياً، وهو أساس لبرامج الدعم النقدي وسبل العيش.'] },
    'SI.POV.GINI': { d:['SI.POV.DDAY'],
      so:['The benefits of growth are unevenly distributed, so programmes require explicit targeting to reach the poorest households.',
          'تتوزع ثمار النمو بشكل غير متكافئ، لذا تحتاج البرامج إلى استهداف صريح للوصول إلى الأسر الأفقر.'] },
    // Business enablement
    'FS.AST.PRVT.GD.ZS': { d:['FR.INR.LEND','IC.FRM.BKWC.ZS'],
      so:['Businesses have limited access to bank finance, which constrains investment, growth and job creation; small firms are the most affected.',
          'تحظى الأعمال بقدر ضئيل من التمويل المصرفي، فلا تستطيع الاستثمار أو النمو أو التوظيف، والشركات الصغيرة هي الأكثر تضرراً.'] },
    'BX.KLT.DINV.WD.GD.ZS': { d:['LP.LPI.OVRL.XQ','IC.ELC.OUTG.ZS','GOV_WGI_RL.SC'],
      so:['Low foreign direct investment limits job creation, technology transfer and access to export markets.',
          'يصل قدر ضئيل من الاستثمار الأجنبي، مما يحدّ من فرص العمل الجديدة والتقنية والوصول إلى أسواق التصدير.'] },
    'FR.INR.LEND': { d:['FP.CPI.TOTL.ZG'],
      so:['The high cost of credit means that mainly short-term, high-margin activities are financed, while productive investment is constrained.',
          'الائتمان مكلف، فلا يُموَّل إلا النشاط قصير الأجل مرتفع الهامش، ويتعطل الاستثمار المنتج.'] },
    'IC.FRM.BKWC.ZS': { d:['FS.AST.PRVT.GD.ZS','FR.INR.LEND'],
      so:['Most firms finance their operations from their own resources, which limits their capacity to grow.',
          'تعتمد معظم الشركات على أموالها الخاصة لتسيير أعمالها، مما يحدّ من سرعة نموها.'] },
    'IC.ELC.OUTG.ZS': { d:['EG.ELC.ACCS.ZS'],
      so:['Frequent power outages compel firms to rely on generators or halt production, raising costs and deterring investment.',
          'تجبر الانقطاعات المتكررة الشركات على تشغيل المولدات أو وقف الإنتاج، مما يرفع التكاليف ويُنفّر الاستثمار.'] },
    'LP.LPI.OVRL.XQ': { d:[],
      so:['Slow and costly customs and transport procedures increase the price of imports and exports and limit firms’ participation in regional supply chains.',
          'تؤدي الإجراءات الجمركية والنقل البطيئة والمكلفة إلى رفع سعر كل واردات وصادرات، وتُبقي الشركات خارج سلاسل الإمداد الإقليمية.'] },
    // Trade
    'TM.TAX.MRCH.WM.AR.ZS': { d:['LP.LPI.OVRL.XQ'],
      so:['High tariffs raise the cost of imported inputs and consumer goods and limit integration into regional markets.',
          'ترفع التعريفات المرتفعة كلفة المدخلات المستوردة والسلع اليومية وتحدّ من الاندماج في الأسواق الإقليمية.'] },
    'BN.CAB.XOKA.GD.ZS': { d:['FP.CPI.TOTL.ZG'],
      so:['The country spends considerably more abroad than it earns, which places pressure on foreign-exchange reserves and the currency and raises the cost of imports such as food and fuel.',
          'ينفق البلد في الخارج أكثر بكثير مما يكسب، مما يضغط على احتياطيات النقد الأجنبي والعملة ويرفع كلفة الواردات مثل الغذاء والوقود.'] },
  };
  const andList = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(T(', ', '، و')) + T(' and ', xs.length > 2 ? '، و' : ' و') + xs[xs.length - 1];
  // one insight: heading (indicator + gap) and body (linked factors in the data + what it means)
  function insight(id, mapNote) {
    const w = WHY[id]; if (!w || lvl(id) == null) return null;
    const drivers = w.d.filter(d => d !== id && DP[d] && (off(d, 1) || (d === 'NV.AGR.TOTL.ZS' && atLeast(d, 15)))).slice(0, 3)
      .map(d => DP[d](val(d), people(d)));
    const g = gap(id, true);
    const body = (drivers.length ? T('Linked factors: ', 'عوامل ذات صلة: ') + andList(drivers) + T('. ', '. ') : '') + T(w.so[0], w.so[1])
      + (mapNote ? T(' The next slide shows which regions are worst affected.', ' وتُظهر الشريحة التالية المناطق الأكثر تضرراً.') : '');
    return { id, L: lvl(id), head: lbl(id), body };
  }
  // ODA need index — explained wherever the score is shown
  const NEED_NOTE = T('* Need index: a 0–100 score combining under-5 and maternal mortality, undernourishment and the share of people without basic water, sanitation and electricity, each scaled across all tracked countries. Higher means greater need. Rank is the country’s position among all tracked countries on this index (1 = greatest need).',
    '* مؤشر الاحتياج: درجة من 0 إلى 100 تجمع وفيات الأطفال دون الخامسة ووفيات الأمهات ونقص التغذية ونسبة السكان المحرومين من مياه الشرب الأساسية والصرف الصحي والكهرباء، مع قياس كل منها عبر جميع الدول المتابَعة. الأعلى يعني احتياجاً أكبر. والترتيب هو موقع الدولة بين جميع الدول المتابَعة وفق هذا المؤشر (1 = الاحتياج الأكبر).');

  // ── sectors ── acts: [indicator that triggers it, worst level it applies to, English, Arabic] (null = always)
  //               inv:  development-investment angles, only where the data makes them relevant
  const SECTORS = [
    { key:'wash', en:'Water', ar:'المياه', short:['Water','المياه'], keep:['ER.H2O.INTR.PC','ER.H2O.FWST.ZS'], stats:['ER.H2O.INTR.PC','ER.H2O.FWST.ZS','SH.H2O.BASW.ZS','SH.H2O.SMDW.ZS','SH.STA.BASS.ZS','SH.STA.SMSS.ZS'], bars:['ER.H2O.INTR.PC','ER.H2O.FWST.ZS','SH.H2O.BASW.ZS','SH.H2O.SMDW.ZS','SH.STA.BASS.ZS','SH.STA.SMSS.ZS','SH.STA.ODFC.ZS'],
      acts:[ ['ER.H2O.FWST.ZS',1,'Cut water losses in the network, reuse treated wastewater in farming and expand desalination where renewable supply is exhausted.','خفض فاقد المياه في الشبكات، وإعادة استخدام المياه المعالجة في الزراعة، وتوسيع التحلية حيث استُنفدت الموارد المتجددة.'],
             ['SH.H2O.BASW.ZS',1,'Extend basic water points and piped supply to unserved communities.','توصيل مياه الشرب الأساسية والشبكات إلى المجتمعات غير المخدومة.'],
             ['SH.STA.BASS.ZS',1,'Fund household and school sanitation to end open defecation.','تمويل الصرف الصحي للمنازل والمدارس وإنهاء التغوط في العراء.'],
             ['SH.H2O.SMDW.ZS',2,'Upgrade water treatment so supply is safely managed.','تحسين معالجة المياه لتصبح مُدارة بأمان.'],
             [null,3,'Climate-proof water sources and utilities.','حماية مصادر المياه ومرافقها من آثار المناخ.'] ],
      inv:[ [() => off('SH.H2O.BASW.ZS', 1) || off('SH.H2O.SMDW.ZS', 1) || off('ER.H2O.FWST.ZS', 1), 'Results-based concessions or PPPs for water utilities, desalination or treatment plants and water-kiosk operators, using blended finance.',
             'امتيازات قائمة على النتائج أو شراكات بين القطاعين العام والخاص لمرافق المياه ومحطات التحلية أو المعالجة ومشغّلي أكشاك المياه، بتمويل مختلط.'] ] },
    { key:'energy', en:'Energy', ar:'الطاقة', short:['Energy','الطاقة'], stats:['EG.ELC.ACCS.ZS','EG.CFT.ACCS.ZS','EG.FEC.RNEW.ZS'], bars:['EG.ELC.ACCS.ZS','EG.CFT.ACCS.ZS'],
      acts:[ ['EG.ELC.ACCS.ZS',1,'Off-grid and mini-grid solar for rural households, clinics and schools.','الطاقة الشمسية خارج الشبكة والشبكات المصغّرة للأرياف والعيادات والمدارس.'],
             ['EG.CFT.ACCS.ZS',1,'Clean-cooking programmes to reduce household air pollution.','برامج الطهي النظيف للحد من تلوث الهواء المنزلي.'],
             [fossilHeavy,0,'Expand renewable power (solar, wind, geothermal or hydro) to replace fossil generation and reduce fuel costs.','توسيع الطاقة المتجددة (الشمسية والرياح والحرارية الجوفية والمائية) لتحل محل التوليد الأحفوري وتخفض تكاليف الوقود.'],
             [null,3,'Improve grid reliability and reduce transmission losses.','تحسين موثوقية الشبكة وخفض فواقد النقل.'] ],
      inv:[ [() => off('EG.ELC.ACCS.ZS', 1), 'Blended finance for solar power producers, mini-grid concessions and pay-as-you-go solar companies.',
             'تمويل مختلط لمنتجي الطاقة الشمسية وامتيازات الشبكات المصغّرة وشركات الطاقة الشمسية بنظام الدفع حسب الاستخدام.'],
            [fossilHeavy, 'Co-invest with independent power producers in utility-scale solar, wind or geothermal plants and battery storage, including alongside UAE clean-energy investors.',
             'الاستثمار المشترك مع منتجي الطاقة المستقلين في محطات الطاقة الشمسية والرياح والحرارية الجوفية واسعة النطاق وتخزين البطاريات، بما في ذلك إلى جانب مستثمري الطاقة النظيفة الإماراتيين.'] ] },
    { key:'food', en:'Agriculture & Food Security', ar:'الزراعة والأمن الغذائي', short:['Agriculture & food security','الزراعة والأمن الغذائي'], stats:['SN.ITK.DEFC.ZS','SH.STA.STNT.ZS','AG.YLD.CREL.KG','NV.AGR.TOTL.ZS'], bars:['SN.ITK.DEFC.ZS','SH.STA.STNT.ZS','AG.YLD.CREL.KG','SN.ITK.MSFI.ZS'],
      acts:[ ['SN.ITK.DEFC.ZS',1,'Scale up food assistance and social safety nets for vulnerable households.','توسيع المساعدات الغذائية وشبكات الأمان الاجتماعي للأسر الهشة.'],
             ['SH.STA.STNT.ZS',1,'Fund early-childhood and maternal nutrition programmes.','تمويل برامج تغذية الأمهات والطفولة المبكرة.'],
             ['AG.YLD.CREL.KG',1,'Raise smallholder yields: irrigation, improved seed, extension services.','رفع إنتاجية صغار المزارعين: الري والبذور المحسّنة والإرشاد الزراعي.'],
             [null,3,'Build climate resilience into food systems and storage.','تعزيز قدرة النظم الغذائية والتخزين على الصمود أمام المناخ.'] ],
      inv:[ [() => off('AG.YLD.CREL.KG', 2) || atLeast('NV.AGR.TOTL.ZS', 15), 'Offtake agreements with buyers, including UAE food importers, that guarantee smallholders a market, backed by input finance and aggregation hubs.',
             'اتفاقيات شراء مسبق للمحاصيل مع مشترين، منهم مستوردو الغذاء في الإمارات، تضمن لصغار المزارعين سوقاً لإنتاجهم، مدعومة بتمويل المدخلات ومراكز التجميع.'],
            [() => off('SN.ITK.DEFC.ZS', 1) || off('AG.YLD.CREL.KG', 1), 'Invest in storage, cold chain and agro-processing to reduce post-harvest losses and retain more value in the country.',
             'الاستثمار في التخزين وسلاسل التبريد والتصنيع الزراعي لخفض فاقد ما بعد الحصاد والإبقاء على قيمة أكبر داخل البلد.'] ] },
    { key:'education', en:'Education', ar:'التعليم', short:['Education','التعليم'], stats:['SE.ADT.LITR.ZS','SE.PRM.CMPT.ZS','uis:ROFST.1.CP','uis:ROFST.2.CP','SE.XPD.TOTL.GD.ZS','SE.PRM.UNER'], bars:['SE.ADT.LITR.ZS','SE.PRM.CMPT.ZS','SE.SEC.ENRR','uis:ROFST.1.CP','uis:ROFST.2.CP','SE.PRM.ENRL.TC.ZS','SE.XPD.TOTL.GD.ZS'],
      acts:[ ['SE.PRM.CMPT.ZS',1,'Support children to complete primary school (school feeding, fee support).','إبقاء الأطفال في المدرسة حتى إتمام المرحلة الابتدائية (التغذية المدرسية ودعم الرسوم).'],
             ['SE.SEC.ENRR',1,'Expand secondary places and support girls’ transition to secondary school.','زيادة مقاعد التعليم الثانوي ودعم انتقال الفتيات إليه.'],
             ['SE.ADT.LITR.ZS',1,'Fund adult and youth literacy programmes.','تمويل برامج محو الأمية للشباب والكبار.'],
             ['SE.PRM.ENRL.TC.ZS',1,'Recruit and train teachers to reduce class sizes.','توظيف المعلمين وتدريبهم لخفض أعداد الطلاب في الفصول.'],
             [null,3,'Invest in teacher quality and learning assessment.','الاستثمار في جودة المعلمين وتقييم التعلّم.'] ],
      inv:[ [() => off('SE.SEC.ENRR', 1) && off('SL.UEM.TOTL.ZS', 2), 'Technical and vocational training co-designed and co-funded with employers in growth sectors, so skills lead to jobs.',
             'تدريب تقني ومهني يُصمَّم ويُموَّل بالشراكة مع أصحاب العمل في القطاعات الواعدة، لتقود المهارات إلى وظائف.'] ] },
    { key:'health', en:'Health', ar:'الصحة', short:['Health','الصحة'], stats:['SH.DYN.MORT','SH.STA.MMRT','SP.DYN.LE00.IN','SH.XPD.CHEX.GD.ZS'], bars:['SH.DYN.MORT','SH.STA.MMRT','SP.DYN.LE00.IN','SH.IMM.MEAS','SH.XPD.CHEX.GD.ZS','SH.MED.PHYS.ZS'],
      acts:[ ['SH.DYN.MORT',1,'Scale up community health workers and integrated child-health services.','توسيع نطاق العاملين الصحيين المجتمعيين وخدمات صحة الطفل المتكاملة.'],
             ['SH.STA.MMRT',1,'Expand skilled birth attendance and emergency obstetric care.','توسيع الولادة بإشراف كوادر مؤهلة ورعاية التوليد الطارئة.'],
             ['SH.IMM.MEAS',2,'Close immunisation gaps through outreach and cold-chain investment.','سد فجوات التحصين عبر الوصول الميداني والاستثمار في سلسلة التبريد.'],
             ['SH.XPD.CHEX.GD.ZS',2,'Support higher, more predictable public health financing.','دعم تمويل صحي عام أعلى وأكثر استقراراً.'],
             [null,3,'Strengthen primary-care quality and reach in underserved areas.','تعزيز جودة الرعاية الأولية ووصولها إلى المناطق المحرومة.'] ],
      inv:[ [() => off('SH.MED.PHYS.ZS', 1) || off('SH.DYN.MORT', 0), 'Co-invest with private operators in diagnostic centres and district hospitals (PPP), and in local production of essential medicines and medical supplies.',
             'الاستثمار المشترك مع مشغّلين من القطاع الخاص في مراكز التشخيص والمستشفيات الإقليمية (شراكة بين القطاعين العام والخاص)، وفي التصنيع المحلي للأدوية والمستلزمات الطبية الأساسية.'] ] },
    { key:'econ', en:'Economic Empowerment', ar:'التمكين الاقتصادي', short:['Economic empowerment','التمكين الاقتصادي'],
      stats:['SI.POV.DDAY','SL.UEM.TOTL.ZS','SL.TLF.CACT.FE.ZS','FX.OWN.TOTL.ZS','ILO.SME.U50'], bars:['SI.POV.DDAY','SL.UEM.TOTL.ZS','SL.UEM.1524.ZS','SL.TLF.CACT.FE.ZS','SL.EMP.VULN.ZS','FX.OWN.TOTL.ZS','SI.POV.GINI'],
      acts:[ ['SI.POV.DDAY',1,'Expand social protection and cash transfers for households in extreme poverty.','توسيع الحماية الاجتماعية والتحويلات النقدية للأسر في الفقر المدقع.'],
             ['SL.UEM.1524.ZS',1,'Youth employment: vocational skills, apprenticeships and job-matching services.','تشغيل الشباب: المهارات المهنية والتدريب المهني وخدمات المواءمة مع الوظائف.'],
             ['SL.TLF.CACT.FE.ZS',1,'Women’s economic empowerment: childcare, skills and finance for women entrepreneurs.','التمكين الاقتصادي للمرأة: رعاية الأطفال والمهارات والتمويل لرائدات الأعمال.'],
             ['FX.OWN.TOTL.ZS',1,'Widen financial inclusion through mobile money and agent banking.','توسيع الشمول المالي عبر خدمات الدفع بالهاتف المحمول والخدمات المصرفية عبر الوكلاء.'],
             ['SL.EMP.VULN.ZS',1,'Help informal workers formalise: registration, savings and social insurance.','مساعدة العاملين في القطاع غير الرسمي على الانتقال إلى الاقتصاد الرسمي: التسجيل والادخار والتأمين الاجتماعي.'],
             [null,3,'Link households to savings groups, skills and decent jobs.','ربط الأسر بمجموعات الادخار والمهارات وفرص العمل اللائق.'] ],
      inv:[ [() => off('FX.OWN.TOTL.ZS', 1) || off('SL.TLF.CACT.FE.ZS', 1), 'Invest in microfinance institutions and digital lenders that serve women and low-income households.',
             'الاستثمار في مؤسسات التمويل الأصغر والمقرضين الرقميين الذين يخدمون النساء والأسر منخفضة الدخل.'],
            [() => off('SL.UEM.1524.ZS', 1) || off('SL.UEM.TOTL.ZS', 1), 'Co-invest with employers in skills-to-jobs programmes in labour-intensive sectors such as agro-processing, construction and tourism.',
             'الاستثمار المشترك مع أصحاب العمل في برامج تربط المهارات بالوظائف في القطاعات كثيفة العمالة مثل التصنيع الزراعي والبناء والسياحة.'] ] },
    { key:'business', en:'Business Enablement', ar:'تمكين بيئة الأعمال', short:['Business enablement','تمكين بيئة الأعمال'],
      stats:['FS.AST.PRVT.GD.ZS','BX.KLT.DINV.WD.GD.ZS','FR.INR.LEND','LP.LPI.OVRL.XQ'], bars:['FS.AST.PRVT.GD.ZS','BX.KLT.DINV.WD.GD.ZS','FR.INR.LEND','IC.FRM.BKWC.ZS','IC.ELC.OUTG.ZS','LP.LPI.OVRL.XQ','IC.BUS.NDNS.ZS'],
      acts:[ ['FS.AST.PRVT.GD.ZS',1,'Partial credit guarantees and credit bureaus to widen bank lending to small businesses.','ضمانات ائتمان جزئية ومكاتب استعلام ائتماني لتوسيع الإقراض المصرفي للأعمال الصغيرة.'],
             ['FR.INR.LEND',1,'Support financial-sector reforms that reduce the cost of credit.','دعم إصلاحات القطاع المالي التي تخفض كلفة الائتمان.'],
             ['IC.ELC.OUTG.ZS',1,'Reliable power for industrial zones and small-business clusters.','كهرباء موثوقة للمناطق الصناعية وتجمعات الأعمال الصغيرة.'],
             ['LP.LPI.OVRL.XQ',1,'Customs modernisation and a single window for trade documentation.','تحديث الجمارك ونافذة موحدة لإجراءات التجارة.'],
             ['BX.KLT.DINV.WD.GD.ZS',1,'Investment-climate reform: a one-stop shop for investors and clear licensing rules.','إصلاح مناخ الاستثمار: مركز خدمة شامل للمستثمرين وقواعد ترخيص واضحة.'],
             [null,3,'Simplify business registration, licensing and tax filing.','تبسيط تسجيل الأعمال والترخيص والإقرارات الضريبية.'] ],
      inv:[ [() => off('FS.AST.PRVT.GD.ZS', 1) || off('IC.FRM.BKWC.ZS', 1) || off('FR.INR.LEND', 1), 'Credit lines and partial guarantees through local banks to unlock lending to small and medium-sized businesses.',
             'خطوط ائتمان وضمانات جزئية عبر البنوك المحلية لفتح الإقراض أمام المنشآت الصغيرة والمتوسطة.'],
            [() => off('BX.KLT.DINV.WD.GD.ZS', 2) || off('LP.LPI.OVRL.XQ', 2), 'Co-invest with private developers in special economic zones, industrial parks and logistics hubs.',
             'الاستثمار المشترك مع المطورين من القطاع الخاص في المناطق الاقتصادية الخاصة والمجمعات الصناعية والمراكز اللوجستية.'] ] },
    { key:'trade', en:'Trade', ar:'التجارة', short:['Trade','التجارة'], noPriority:true,   // rated, but never one of the executive summary's priority sectors
      stats:['TBI','NE.EXP.GNFS.ZS','BN.CAB.XOKA.GD.ZS','TM.TAX.MRCH.WM.AR.ZS','TX.VAL.MANF.ZS.UN'], bars:['BN.CAB.XOKA.GD.ZS','TM.TAX.MRCH.WM.AR.ZS'],
      acts:[ ['TM.TAX.MRCH.WM.AR.ZS',1,'Support tariff reform and regional trade agreements that open neighbouring markets.','دعم إصلاح التعريفات واتفاقيات التجارة الإقليمية التي تفتح أسواق الجوار.'],
             [() => tbiHigh('services'),0,'Open up services trade: ease foreign-ownership limits and licensing rules in professional, financial, telecom and construction services, to attract investors in logistics and digital services.','فتح تجارة الخدمات: تخفيف قيود الملكية الأجنبية وشروط الترخيص في الخدمات المهنية والمالية والاتصالات والإنشاءات، لجذب المستثمرين في الخدمات اللوجستية والرقمية.'],
             [() => tbiHigh('facilitation'),0,'Trade facilitation: a customs single window, risk-based inspections and faster border clearance to cut the time and cost of each shipment.','تيسير التجارة: نافذة جمركية موحدة وتفتيش قائم على المخاطر وتخليص أسرع على الحدود لخفض وقت كل شحنة وكلفتها.'],
             [() => tbiHigh('ntb'),0,'Streamline import licensing, standards and sanitary checks that act as non-tariff barriers.','تبسيط تراخيص الاستيراد والمواصفات والفحوص الصحية التي تعمل كحواجز غير جمركية.'],
             ['BN.CAB.XOKA.GD.ZS',1,'Export promotion and diversification to reduce the trade deficit.','تشجيع الصادرات وتنويعها لتضييق الفجوة التجارية.'],
             [null,3,'Help exporters meet international standards and certification to reach new markets.','مساعدة المصدّرين على استيفاء المعايير والشهادات الدولية للوصول إلى أسواق جديدة.'] ],
      inv:[ [() => off('BN.CAB.XOKA.GD.ZS', 2) || (R('TX.VAL.MANF.ZS.UN') && !R('TX.VAL.MANF.ZS.UN').stale && R('TX.VAL.MANF.ZS.UN').v < 30), 'Co-invest in export-oriented processing (agro-processing, light manufacturing) and in port, storage and logistics capacity, including with UAE trade and logistics partners.',
             'الاستثمار المشترك في التصنيع الموجّه للتصدير (التصنيع الزراعي والصناعات الخفيفة) وفي قدرات الموانئ والتخزين والخدمات اللوجستية، بما في ذلك مع شركاء التجارة والخدمات اللوجستية في الإمارات.'] ] },
  ];
  // "where the need is" maps: the DHS survey indicator ↔ the national indicator it measures
  const SUB_LINK = { CM_ECMR_C_U5M:'SH.DYN.MORT', CH_VACC_C_BAS:'SH.IMM.MEAS', ED_LITR_W_LIT:'SE.ADT.LITR.ZS', CN_NUTS_C_HA2:'SH.STA.STNT.ZS', WS_SRCE_H_IMP:'SH.H2O.BASW.ZS', WS_TLET_H_IMP:'SH.STA.BASS.ZS' };
  const SUBN = opts.subnational || {};
  // sector status = worst current level among its benchmarked indicators
  const INPUTS = new Set(['SE.XPD.TOTL.GD.ZS', 'SH.XPD.CHEX.GD.ZS']);
  SECTORS.forEach(s => {
    const own = opts.pack && opts.pack.sectorStats && opts.pack.sectorStats[s.key];   // a country pack can choose the stat cards
    if (own) { s.bars = s.bars.filter(id => own.includes(id) || !s.stats.includes(id)); s.stats = own; }
    s.ids = [...new Set(s.stats.concat(s.bars))];
    // spending (% of GDP) is an input, not an outcome: on its own it can make a sector Moderate at most
    const lv = s.ids.map(id => { const l = lvl(id); return l != null && INPUTS.has(id) ? Math.max(l, 2) : l; }).filter(x => x != null);
    s.level = lv.length ? Math.min(...lv) : null;
    s.nSevere = lv.filter(x => x <= 1).length;
    s.ranked = s.ids.filter(id => lvl(id) != null).sort((a, b) => lvl(a) - lvl(b));   // worst first
    s.worst = s.ranked[0] || null;
    s.name = T(s.en, s.ar);
    // a regional map slide only when it shows one of the sector's two most critical issues (severe or high concern)
    const e = SUBN[s.key], link = e && SUB_LINK[e.id];
    s.mapId = e && e.mapData && e.regions && link && off(link, 1) && s.ranked.slice(0, 2).includes(link) ? link : null;
    // the issue the map shows leads the sector slide, so the map builds on what the reader has just seen
    if (s.mapId) s.ranked = [s.mapId].concat(s.ranked.filter(id => id !== s.mapId));
  });

  // ── deck ──
  const p = new Pptx();
  p.defineLayout({ name:'W', width:13.333, height:7.5 }); p.layout = 'W';
  p.title = NAME + T(' — Country Assessment', ' — التقييم القُطري'); p.author = T('Country Needs Dashboard', 'لوحة احتياجات الدول');
  if (ar) p.rtlMode = true;
  let PAGE = 0, TOTAL = 0; const S = [];
  const newSlide = bg => { const sl = DK.slide(p, ar); sl.shape(p.ShapeType.rect, { x:0, y:0, w:13.333, h:7.5, fill:{ color: bg || C.WHITE }, line:{ type:'none' } }); PAGE++; return sl; };
  const eyebrow = (sl, t, x, y, w, col) => sl.text(ar ? t : String(t).toUpperCase(), { x, y, w, h:0.24, fontFace:BODY, fontSize:9, bold:true, color: col || C.GOLD, charSpacing:2.2 });
  const foot = (sl, src, dark) => {
    const lc = dark ? '3A5068' : C.LINE, tc = dark ? '9FB2C5' : C.FAINT;
    sl.shape(p.ShapeType.line, { x:0.5, y:7.1, w:12.33, h:0, line:{ color:lc, width:0.5 } });
    sl.text(T('Source: ', 'المصدر: ') + src, { x:0.5, y:7.15, w:12.33, h:0.24, fontFace:BODY, fontSize:8, color:tc, valign:'middle' });   // no page numbers (Nov 2026)
  };
  const head = (sl, eb, title, statement, size) => {   // size: smaller for a long statement, so it stays on one line
    eyebrow(sl, eb, 0.5, 0.36, 9);
    if (statement && !ar) statement = statement.charAt(0).toUpperCase() + statement.slice(1);   // "Water — High concern on…"
    sl.text([{ text:title, options:{ bold:true, color:C.INK } }, { text: statement ? '  —  ' + statement : '', options:{ color:C.MUTE } }],
      { x:0.5, y:0.6, w:12.33, h:0.56, fontFace:HEAD, fontSize:size || 18, valign:'middle', fit:'shrink' });
  };
  const badge = (sl, L, x, y, w, h) => {
    const lab = L == null ? T('No data', 'لا بيانات') : DK.sevLabelOf(L, ar);
    sl.shape(p.ShapeType.roundRect, { x, y, w, h, rectRadius:0.06, fill:{ color: L == null ? C.LINE : SEV.fill[L] }, line:{ type:'none' } });
    sl.text(ar ? lab : lab.toUpperCase(), { x, y, w, h, fontFace:BODY, fontSize: h < 0.2 ? 6.4 : 7.5, bold:true, color: L == null ? C.MUTE : SEV.onFill[L], align:'center', valign:'middle' });
  };
  // colour key for the severity colours, right-aligned so it ends at xr: "■ Severe ■ High concern ■ Moderate ■ On track [■ No benchmark]"
  const sevKey = (sl, xr, y, withGold) => {
    const items = [0, 1, 2, 3].map(L => [SEV.fill[L], DK.sevLabelOf(L, ar)]).concat(withGold ? [[C.GOLD, T('No benchmark', 'بلا معيار')]] : []);
    const wOf = t => 0.16 + String(t).length * (ar ? 0.055 : 0.062) + 0.3;   // swatch + label (text boxes keep a 0.1 in inset each side) + gap, at 7 pt
    let x = xr - items.reduce((s, [, t]) => s + wOf(t), 0);
    items.forEach(([col, t]) => {
      sl.shape(p.ShapeType.rect, { x, y:y + 0.05, w:0.12, h:0.1, fill:{ color:col }, line:{ type:'none' } });
      sl.text(t, { x:x + 0.16, y, w:wOf(t) - 0.16, h:0.2, fontFace:BODY, fontSize:7, color:C.MUTE, valign:'middle' });
      x += wOf(t);
    });
  };
  // rough text height (inches) for wrapped body text, so stacked blocks never overlap
  const textH = (t, w, size) => { const per = Math.max(20, Math.floor(w * (ar ? 15.5 : 14) * 9 / size)); return Math.max(1, Math.ceil(String(t).length / per)) * size * 0.0185 + 0.06; };
  // stat card: value (+unit), label, benchmark line with the gap, source. Severity-coloured top bar; outdated values flagged.
  // Only called for indicators that have data — cards without data are left out of the slide.
  const statCard = (sl, id, x, y, w, h, compact) => {
    const r = R(id), L = lvlAny(id), pad = compact ? 0.12 : 0.16, unit = I[id].u ? I[id].u[ar ? 1 : 0] : '';
    sl.shape(p.ShapeType.rect, { x, y, w, h, fill:{ color:C.CARD }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x, y, w, h:0.05, fill:{ color: L == null ? C.GOLD : SEV.fill[L] }, line:{ type:'none' } });
    sl.text([{ text:I[id].f(r), options:{ fontFace:HEAD, fontSize: compact ? 19 : 22, bold:true, color: (L != null && L <= 1) ? SEV.text[L] : C.INK } },
             { text: unit, options:{ fontFace:BODY, fontSize: compact ? 7.4 : 8, color:C.MUTE } }],
      { x:x + pad, y:y + 0.1, w:w - 2 * pad, h:0.46, valign:'middle' });
    sl.text(lbl(id), { x:x + pad, y:y + 0.54, w:w - 2 * pad, h:0.34, fontFace:BODY, fontSize: compact ? 7 : 8.2, bold:true, color:C.INK, valign:'top', wrap:true });
    const t = target(id);
    if (t != null) {
      sl.shape(p.ShapeType.rect, { x:x + pad, y:y + 1.0, w:0.16, h:0.025, fill:{ color:C.GOLD }, line:{ type:'none' } });
      sl.text(T('Benchmark ', 'المعيار ') + I[id].f({ v:t }), { x:x + pad + 0.22, y:y + 0.89, w:w - 2 * pad - 0.22, h:0.24, fontFace:BODY,
        fontSize: compact ? 6.8 : 7.4, bold:true, color:C.GOLD, valign:'middle' });
    }
    sl.text(cite(id), { x:x + pad, y:y + h - 0.25, w:w - 2 * pad, h:0.22, fontFace:BODY, fontSize: compact ? 6.2 : 6.8, color: r && r.stale ? SEV.text[0] : C.FAINT, valign:'top', bold: !!(r && r.stale) });
  };
  const bullets = (sl, items, x, y, w, col, size) => {
    let yy = y;
    items.forEach(t => {
      const hh = textH(t, w - 0.22, size || 9.6);
      sl.shape(p.ShapeType.ellipse, { x: x + 0.02, y: yy + 0.07, w:0.08, h:0.08, fill:{ color: col || C.SKY_DK }, line:{ type:'none' } });
      sl.text(t, { x: x + 0.22, y: yy, w: w - 0.22, h: hh, fontFace:BODY, fontSize: size || 9.6, color:C.INK, valign:'top', wrap:true });
      yy += hh + 0.08;
    });
    return yy;
  };
  // title above a map: what it shows, with an optional muted note (e.g. the survey) on the right
  const mapTitle = (sl, title, note, x, w) => {
    sl.text(title, { x, y:1.32, w: note ? w * 0.68 : w, h:0.3, fontFace:HEAD, fontSize:12, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
    if (note) sl.text(note, { x:x + w * 0.68, y:1.32, w:w * 0.32, h:0.3, fontFace:BODY, fontSize:7.6, color:C.MUTE, align:'right', valign:'middle' });
  };
  const needNote = (sl, x, y, w) => sl.text(NEED_NOTE, { x, y, w, h:0.36, fontFace:BODY, fontSize:7, color:C.MUTE, valign:'top', wrap:true });

  // ══ 1 · COVER ══
  S.push(() => {
    const sl = newSlide(C.NAVY);
    sl.shape(p.ShapeType.rect, { x:0, y:7.0, w:13.333, h:0.5, fill:{ color:C.INK }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x:0, y:6.96, w:13.333, h:0.04, fill:{ color:C.GOLD }, line:{ type:'none' } });
    if (opts.logo && opts.logo.data) {   // organisation logo on a white chip, proportions preserved
      sl.shape(p.ShapeType.roundRect, { x:0.6, y:0.5, w:5.4, h:1.0, rectRadius:0.08, fill:{ color:C.WHITE }, line:{ type:'none' } });
      const lg = DK.contain(opts.logo.ratio, 0.75, 0.62, 5.1, 0.76);
      sl.image({ data:opts.logo.data, x:lg.x, y:lg.y, w:lg.w, h:lg.h, crisp:true });
    }
    sl.text(T('COUNTRY ASSESSMENT', 'التقييم القُطري'), { x:0.6, y:2.25, w:8, h:0.3, fontFace:BODY, fontSize:11, bold:true, color:C.GOLD_LT, charSpacing:3 });
    sl.text(NAME, { x:0.55, y:2.6, w:8.4, h:1.3, fontFace:HEAD, fontSize: NAME.length > 18 ? 40 : 54, bold:true, color:C.WHITE, valign:'top', fit:'shrink' });
    sl.shape(p.ShapeType.rect, { x:0.6, y:4.05, w:1.1, h:0.05, fill:{ color:C.GOLD }, line:{ type:'none' } });
    sl.text(T('Development needs, sector by sector — an instant assessment built from live World Bank data.', 'الاحتياجات التنموية قطاعاً بقطاع — تقييم فوري مبني على بيانات البنك الدولي المباشرة.'),
      { x:0.6, y:4.3, w:7.8, h:0.8, fontFace:BODY, fontSize:14, color:C.SKY_LT, valign:'top', wrap:true });
    sl.text([REGION, INCOME].filter(Boolean).join('  ·  '), { x:0.6, y:5.25, w:7.8, h:0.35, fontFace:BODY, fontSize:12, bold:true, color:C.WHITE });
    if (opts.flagData) {   // flag at its true proportions (fitted in a 3.2 × 2.2 in area) with a fine white frame
      const f = DK.contain(opts.flagRatio, 9.5, 2.5, 3.2, 2.2);
      sl.shape(p.ShapeType.rect, { x:f.x - 0.07, y:f.y - 0.07, w:f.w + 0.14, h:f.h + 0.14, fill:{ color:C.WHITE }, line:{ type:'none' } });
      sl.image({ data:opts.flagData, x:f.x, y:f.y, w:f.w, h:f.h });
    }
    sl.text(DATE, { x:0.6, y:7.05, w:5, h:0.4, fontFace:BODY, fontSize:10, bold:true, color:C.GOLD_LT, valign:'middle' });
    sl.text(T('Country Needs Dashboard', 'لوحة احتياجات الدول'), { x:7.7, y:7.05, w:5.03, h:0.4, fontFace:BODY, fontSize:10, color:C.SKY_LT, align:'right', valign:'middle' });
  });

  // ══ 2 · COUNTRY OVERVIEW — map + flag, capital, population, leaders, political situation, status by sector ══
  S.push(() => {
    const sl = newSlide(C.WHITE);
    head(sl, T('Country overview', 'نظرة عامة على الدولة'), NAME, T('location, leadership, political situation and status by sector', 'الموقع والقيادة والوضع السياسي والوضع القطاعي'));
    // map — accurate borders and neighbouring countries named, rendered at exactly this slot's aspect ratio (never stretched); flag in the corner
    const M = DK.MAP_SLOTS.country, mx = 0.5, my = 1.68;
    mapTitle(sl, T(`${NAME} and neighbouring countries`, `${NAME} والدول المجاورة`), '', mx, M.w);
    if (opts.mapData) sl.image({ data:opts.mapData, x:mx, y:my, w:M.w, h:M.h });
    else { sl.shape(p.ShapeType.rect, { x:mx, y:my, w:M.w, h:M.h, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
      sl.text(T('Map unavailable', 'الخريطة غير متاحة'), { x:mx, y:my + M.h / 2 - 0.2, w:M.w, h:0.4, fontFace:BODY, fontSize:11, color:C.FAINT, align:'center' }); }
    if (opts.flagData) { const f = DK.contain(opts.flagRatio, mx + 0.2, my + 0.2, 1.1, 0.75);
      sl.shape(p.ShapeType.rect, { x:f.x - 0.04, y:f.y - 0.04, w:f.w + 0.08, h:f.h + 0.08, fill:{ color:C.WHITE }, line:{ color:C.LINE, width:0.5 } });
      sl.image({ data:opts.flagData, x:f.x, y:f.y, w:f.w, h:f.h }); }
    sl.text(T('National borders: Natural Earth', 'الحدود الوطنية: ناتشورال إيرث'), { x:mx, y:my + M.h + 0.03, w:M.w, h:0.22, fontFace:BODY, fontSize:7.4, color:C.FAINT, valign:'middle' });
    // political situation (right column): published indices, each with its own source and scale — never calculated by us.
    // [id, name EN, name AR, short source EN, short source AR, scale max]
    const yr = id => (R(id) || {}).y || '';
    const POL = [
      ['GOV_FSI', 'Fragile States Index', 'مؤشر الدول الهشة', 'FFP', 'صندوق السلام', 120,],
      ['GOV_WGI_PV.SC', 'Political stability', 'الاستقرار السياسي', 'World Bank', 'البنك الدولي', 100,],
      ['GOV_CPI', 'Corruption Perceptions Index', 'مؤشر مدركات الفساد', 'TI', 'الشفافية الدولية', 100,],
      ['GOV_WGI_GE.SC', 'Government effectiveness', 'فعالية الحكومة', 'World Bank', 'البنك الدولي', 100,],
      ['GOV_WGI_RL.SC', 'Rule of law', 'سيادة القانون', 'World Bank', 'البنك الدولي', 100,],
    ].filter(([id]) => R(id));
    // footnote: source, edition, scale and colour bands of each index shown (definitions are on the method slide)
    const has = id => POL.some(x => x[0] === id), wgi = POL.filter(x => /^GOV_WGI/.test(x[0]));
    const note = [
      has('GOV_FSI') ? T(`Fragile States Index: The Fund for Peace (FFP), ${yr('GOV_FSI')}; 0–120, higher = more fragile, rank 1 = most fragile; 90+ severe, 80–90 high concern, 60–80 moderate.`,
                         `مؤشر الدول الهشة: صندوق السلام، ${yr('GOV_FSI')}؛ من 0 إلى 120، والأعلى أكثر هشاشة، والمرتبة 1 = الأكثر هشاشة؛ 90 فأكثر حرج، و80–90 مقلق، و60–80 متوسط.`) : null,
      has('GOV_CPI') ? T(`Corruption Perceptions Index: Transparency International (TI), ${yr('GOV_CPI')}; 0–100, higher = cleaner, rank 1 = least corrupt.`,
                         `مؤشر مدركات الفساد: منظمة الشفافية الدولية، ${yr('GOV_CPI')}؛ من 0 إلى 100، والأعلى أكثر نزاهة، والمرتبة 1 = الأقل فساداً.`) : null,
      wgi.length ? T(`${wgi.map(x => x[1]).join(', ')}: World Bank, Worldwide Governance Indicators, ${yr(wgi[0][0])}; 0–100, higher is better.`,
                     `${wgi.map(x => x[2]).join('، ')}: البنك الدولي، مؤشرات الحوكمة العالمية، ${yr(wgi[0][0])}؛ من 0 إلى 100، والأعلى أفضل.`) : null,
      has('GOV_CPI') || wgi.length ? T('Scores out of 100: below 25 severe, 25–40 high concern, 40–60 moderate, 60+ on track.',
                                       'الدرجات من 100: أقل من 25 حرج، و25–40 مقلق، و40–60 متوسط، و60 فأكثر على المسار الصحيح.') : null,
    ].filter(Boolean);
    if (note.length) sl.text(T('* Political situation — ', '* الوضع السياسي — ') + note.join(' '),
      { x:mx, y:my + M.h + 0.26, w:M.w, h:0.62, fontFace:BODY, fontSize:6.6, color:C.MUTE, valign:'top', wrap:true });
    // right column
    const RX = 6.85, RW = 13.333 - RX - 0.5, pol = opts.politics;
    const info = ar && typeof AR_INFO !== 'undefined' && AR_INFO[country] ? { capital:AR_INFO[country][0] } : (opts.info || {});
    const nm = list => (list || []).slice(0, 2).map(x => T(x.en, x.ar)).join(T(' & ', ' و'));
    // term in office as years, e.g. "2019–present" or "2021–2026" when Wikidata records a scheduled end
    // term in office as years: start of tenure – end of the current term (researched table, else Wikidata), e.g. "2018–2028 (5-year term)"
    const term = (from, to, tm) => {
      const y0 = (tm && tm.since) || (from ? String(from).slice(0, 4) : ''); if (!y0) return '';
      const end = (tm && tm.end) || (to ? String(to).slice(0, 4) : '');
      return (ar && !end ? 'في المنصب منذ ' + y0 : T('In office ', 'في المنصب ') + y0 + '–' + (end || T('present', 'الآن'))) + (tm && tm.years ? '  ·  ' + T(`${tm.years}-year term`, `ولاية مدتها ${tm.years} سنوات`) : '');
    };
    const hasHos = !!(pol && pol.hos && pol.hos.length), hasHog = !!(pol && pol.hog && pol.hog.length);
    const sameLeader = hasHos && hasHog && nm(pol.hog) === nm(pol.hos);
    const offTxt = o => o && o.length ? T(o[0].en, o[0].ar) : '';
    const sub = (o, from, to, tm) => [offTxt(o), term(from, to, tm)];   // two lines: office title, then term
    const pop = R('SP.POP.TOTL');
    const facts = [
      info.capital ? [T('Capital', 'العاصمة'), info.capital] : null,
      pop ? [T('Population', 'عدد السكان'), F.pop(pop) + ' (' + pop.y + ')'] : null,
      hasHos ? [T('Head of state', 'رئيس الدولة'), nm(pol.hos), sub(pol.office, pol.hosSince, pol.hosUntil, pol.hosTerm)] : null,
      hasHog ? [T('Head of government', 'رئيس الحكومة'), sameLeader ? T('Same as head of state', 'يتولاها رئيس الدولة') : nm(pol.hog), sameLeader ? '' : sub(pol.hogOffice, pol.hogSince, pol.hogUntil, pol.hogTerm)] : null,
      pol && pol.gov && pol.gov.length ? [T('System of government', 'نظام الحكم'), pol.gov.slice(0, 2).map(x => { const t = T(x.en, x.ar); return t.charAt(0).toUpperCase() + t.slice(1); }).join(' · ')] : REGION ? [T('Region', 'الإقليم'), REGION] : null,
      INCOME ? [T('Income group', 'فئة الدخل'), INCOME] : null,
    ].filter(Boolean);   // facts we have no information on are left out
    eyebrow(sl, T('Key facts', 'معلومات أساسية'), RX, 1.35, RW, C.SKY_DK);
    // rows are as tall as their content: the leaders row carries office and term lines
    const rowTop = [1.64]; for (let r = 0; r * 2 < facts.length; r++) rowTop.push(rowTop[r] + (facts.slice(r * 2, r * 2 + 2).some(f => f[2] && (f[2][0] || f[2][1])) ? 0.8 : 0.54));
    facts.forEach(([k, v, s2], i) => {
      const fx = RX + (i % 2) * (RW / 2 + 0.05), fy = rowTop[Math.floor(i / 2)], fw = RW / 2 - 0.1;
      sl.text(k, { x:fx, y:fy, w:fw, h:0.2, fontFace:BODY, fontSize:7.6, bold:true, color:C.FAINT, charSpacing:1 });
      sl.text(v, { x:fx, y:fy + 0.17, w:fw, h:0.27, fontFace:BODY, fontSize:10.2, bold:true, color:C.INK, valign:'top' });
      if (s2 && s2[0]) sl.text(s2[0], { x:fx, y:fy + 0.39, w:fw, h:0.22, fontFace:BODY, fontSize:7.4, color:C.MUTE, valign:'top' });
      if (s2 && s2[1]) sl.text(s2[1], { x:fx, y:fy + (s2[0] ? 0.56 : 0.39), w:fw, h:0.22, fontFace:BODY, fontSize:7.6, bold:true, color:C.SKY_DK, valign:'top' });
    });
    // political situation — published indices (Fund for Peace, World Bank, Transparency International), each with its
    // score on its own scale, rank where the publisher ranks countries, and a severity badge (bands in the footnote)
    const py = 3.64, ph = 1.68;
    sl.shape(p.ShapeType.rect, { x:RX, y:py, w:RW, h:ph, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
    sl.text(T('POLITICAL SITUATION', 'الوضع السياسي') + (POL.length ? '*' : ''), { x:RX + 0.18, y:py + 0.08, w:RW * 0.5, h:0.22, fontFace:BODY, fontSize:8, bold:true, color:C.GOLD, charSpacing:1.4 });
    sl.text(T('published indices, latest editions', 'مؤشرات دولية منشورة، أحدث الإصدارات'), { x:RX + RW * 0.45, y:py + 0.08, w:RW * 0.55 - 0.18, h:0.22, fontFace:BODY, fontSize:7.4, color:C.MUTE, align:'right' });
    const rowH = 0.255, nameW = 2.95, valW = 1.55, pillW = 1.12;
    POL.forEach(([id, en, a, srcEn, srcAr, max], i) => {
      const r = R(id), raw = (opts.data || {})[id] || {}, L = DK.sevLvl(id, r.v), ry = py + 0.36 + i * rowH;
      sl.text([{ text:T(en, a), options:{ color:C.INK } }, { text:'  ' + T(srcEn, srcAr), options:{ color:C.FAINT, fontSize:6.6 } }],
        { x:RX + 0.18, y:ry, w:nameW, h:0.22, fontFace:BODY, fontSize:8.4, valign:'middle' });
      const num = max === 120 ? r.v.toFixed(1) : String(Math.round(r.v)), val = ar ? num + ' من ' + max : num + ' / ' + max;
      const rank = raw.rank && raw.of ? T(`  rank ${raw.rank}/${raw.of}`, `  المرتبة ${raw.rank} من ${raw.of}`) : '';
      sl.text([{ text:val, options:{ bold:true, color: L != null && L <= 1 ? SEV.text[L] : C.INK } }, { text:rank, options:{ color:C.MUTE, fontSize:7 } }],
        { x:RX + 0.18 + nameW, y:ry, w:valW + 0.3, h:0.22, fontFace:BODY, fontSize:8.8, valign:'middle' });
      badge(sl, L, RX + RW - 0.18 - pillW, ry + 0.035, pillW, 0.16);
    });
    if (!POL.length) sl.text(T('Political indicators could not be retrieved when this report was built.', 'تعذّر استرجاع المؤشرات السياسية عند إعداد هذا التقرير.'),
      { x:RX + 0.18, y:py + 0.45, w:RW - 0.36, h:0.4, fontFace:BODY, fontSize:9, color:C.MUTE, valign:'top' });
    // status by sector — full width, two columns of up to four sectors
    const by = 5.4, shown = SECTORS.filter(s => s.level != null).sort((a, b) => a.level - b.level || b.nSevere - a.nSevere), colW = (RW - 0.3) / 2;
    sl.text(T('STATUS BY SECTOR', 'الوضع القطاعي'), { x:RX, y:by, w:RW, h:0.2, fontFace:BODY, fontSize:7.8, bold:true, color:C.GOLD, charSpacing:1.4 });
    shown.forEach((s, i) => {
      const half = Math.ceil(shown.length / 2), cx = RX + (i < half ? 0 : 1) * (colW + 0.3), yy = by + 0.3 + (i % half) * 0.34;   // read down the first column, then the second
      sl.text(T(s.short[0], s.short[1]), { x:cx, y:yy, w:colW - 1.3, h:0.24, fontFace:BODY, fontSize:8.6, color:C.INK, valign:'middle' });
      badge(sl, s.level, cx + colW - 1.2, yy + 0.04, 1.2, 0.16);
    });
    foot(sl, T('World Bank Open Data & WGI · Fund for Peace · Transparency International · Wikidata (leaders) · Natural Earth (borders) · ', 'بيانات البنك الدولي ومؤشرات الحوكمة · صندوق السلام · منظمة الشفافية الدولية · ويكي بيانات (القادة) · ناتشورال إيرث (الحدود) · ') + DATE);
  });

  // ══ EXECUTIVE SUMMARY — overall picture, then each priority sector with its most urgent gaps (pushed after the sector overview) ══
  const execSummary = () => {
    const sl = newSlide(C.WHITE);
    head(sl, T('Executive summary', 'الملخص التنفيذي'), NAME, T('priority sectors and their most urgent gaps', 'القطاعات ذات الأولوية وأكثر فجواتها إلحاحاً'));
    const n = null;   // the need index is not shown in reports (dashboard only)
    const tierTxt = n ? (n.rank <= n.of / 3 ? T('in the highest-need third', 'ضمن الثلث الأعلى احتياجاً') : n.rank <= 2 * n.of / 3 ? T('in the middle third', 'ضمن الثلث الأوسط') : T('in the lowest-need third', 'ضمن الثلث الأدنى احتياجاً')) : '';
    const rated = SECTORS.filter(s => s.level != null && !s.noPriority);
    const priorities = rated.filter(s => s.level <= 1).sort((a, b) => a.level - b.level || b.nSevere - a.nSevere);
    const overall = [
      n ? T(`${NAME} scores ${Math.round(n.score)}/100 on the need index* — ranking ${n.rank} of ${n.of} tracked countries, ${tierTxt}.`,
            `تبلغ درجة ${NAME} ${Math.round(n.score)} من 100 على مؤشر الاحتياج*، وتحتل المرتبة ${n.rank} من أصل ${n.of} دولة، أي ${tierTxt} بين الدول المتابَعة.`) : null,
      priorities.length && priorities.length === rated.length ? T(`All ${rated.length} sectors are rated severe or high concern — needs are broad-based rather than confined to one area.`,
                                                  `صُنّفت جميع القطاعات ${({ 2:'الاثنين', 3:'الثلاثة', 4:'الأربعة', 5:'الخمسة', 6:'الستة', 7:'السبعة', 8:'الثمانية' })[rated.length] || ''} بين حرجة ومقلقة، ما يعني أن الاحتياجات واسعة النطاق ولا تقتصر على مجال بعينه.`)
      : priorities.length ? T(`${priorities.length} of ${rated.length} sectors are rated severe or high concern: ${priorities.map(s => s.en.toLowerCase()).join(', ')}.`,
                             `صُنّف ${priorities.length} من أصل ${rated.length} قطاعات بين حرجة ومقلقة: ${priorities.map(s => s.ar).join('، ')}.`)
                        : T('No sector is rated severe or high concern on current data; the sectors below are furthest from their benchmarks.', 'لا يوجد قطاع مصنّف حرجاً أو مقلقاً وفق البيانات الحالية؛ والقطاعات أدناه هي الأبعد عن معاييرها.'),
    ].filter(Boolean);
    eyebrow(sl, T('Overall picture', 'الصورة العامة'), 0.5, 1.36, 12.33, C.SKY_DK);
    const oy = bullets(sl, overall, 0.5, 1.66, 12.33, C.GOLD, 10.5);
    // priority sectors as columns; under each, its most urgent gaps and what they mean
    const top = (priorities.length ? priorities : rated.filter(s => s.level <= 2).sort((a, b) => a.level - b.level)).slice(0, 4);
    const cy = Math.max(oy + 0.12, 2.5);
    eyebrow(sl, T('Priority sectors and most urgent gaps', 'القطاعات ذات الأولوية وأكثر الفجوات إلحاحاً'), 0.5, cy, 12.33, C.SKY_DK);
    sevKey(sl, 12.93, 6.86, false);   // bottom right, just above the footer line
    if (!top.length) sl.text(T('Key indicators in every sector meet their benchmarks on current data.', 'المؤشرات الرئيسية في جميع القطاعات تحقق معاييرها وفق البيانات الحالية.'),
      { x:0.5, y:cy + 0.4, w:12.33, h:0.4, fontFace:BODY, fontSize:10.5, color:C.MUTE });
    const gapCol = 0.2, cw = top.length ? (12.33 - gapCol * (top.length - 1)) / top.length : 0, ctop = cy + 0.32, ch = (n ? 6.56 : 6.78) - ctop;   // always ends above the colour key (bottom right, y 6.86)
    // "Why it matters": one font size for every column — the largest at which the longest text still fits
    // the block sits under the tallest gap list, at the same height in every column
    const maxG = Math.max(1, ...top.map(s => Math.min(3, s.ranked.filter(id => lvl(id) <= Math.max(1, s.level)).length)));
    const soY = 0.84 + maxG * 0.62 + 0.04, soH = ch - soY - 0.4, soW = cw - 0.32;
    const soTexts = top.map(s => { const w = WHY[s.ranked.filter(id => lvl(id) <= Math.max(1, s.level))[0]]; return w ? T(w.so[0], w.so[1]) : ''; });
    let soSize = top.length > 3 ? 9.2 : 9.6;
    while (soSize > 7 && soTexts.some(t => textH(t, soW, soSize) > soH)) soSize -= 0.2;
    const chUsed = Math.min(ch, soY + 0.3 + Math.max(0, ...soTexts.map(t => t ? textH(t, soW, soSize) : 0)) + 0.18);   // cards end just below their content
    top.forEach((s, i) => {
      const x = 0.5 + i * (cw + gapCol), pad = 0.16, iw = cw - 2 * pad;
      sl.shape(p.ShapeType.rect, { x, y:ctop, w:cw, h:chUsed, fill:{ color:C.CARD }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x, y:ctop, w:cw, h:0.06, fill:{ color:SEV.fill[s.level] }, line:{ type:'none' } });
      sl.text(s.name, { x:x + pad, y:ctop + 0.14, w:iw, h:0.34, fontFace:HEAD, fontSize: top.length > 3 ? 12 : 13.5, bold:true, color:C.INK, valign:'top' });
      badge(sl, s.level, x + pad, ctop + 0.52, 1.15, 0.2);
      const gaps = s.ranked.filter(id => lvl(id) <= Math.max(1, s.level)).slice(0, 3);
      let gy = ctop + 0.84;
      gaps.forEach(id => {
        const L = lvl(id), ppl = people(id);
        // keep the label to one line: a "(% of GDP)"-style unit moves onto the value ("0.8% of GDP")
        const um = lbl(id).match(/^(.*?)\s*\(%\s*([^)]*)\)$/), gl = um ? um[1] : lbl(id), gv = val(id) + (um ? ' ' + um[2] : '');
        sl.shape(p.ShapeType.rect, { x:x + pad, y:gy, w:0.05, h:0.56, fill:{ color:SEV.fill[L] }, line:{ type:'none' } });
        sl.text(gl, { x:x + pad + 0.14, y:gy - 0.02, w:iw - 0.14, h:0.25, fontFace:BODY, fontSize: top.length > 3 ? 8.6 : 9, bold:true, color:C.INK, valign:'top' });
        sl.text([{ text:gv, options:{ bold:true, color:SEV.text[L] } }, { text: target(id) != null ? T('  ·  benchmark ', '  ·  المعيار ') + I[id].f({ v:target(id) }) : '', options:{ color:C.MUTE } }],
          { x:x + pad + 0.14, y:gy + 0.19, w:iw - 0.14, h:0.24, fontFace:BODY, fontSize:8.4, valign:'top' });
        if (ppl) sl.text(T(`≈ ${ppl} people affected`, `≈ ${ppl} شخص متأثر`), { x:x + pad + 0.14, y:gy + 0.38, w:iw - 0.14, h:0.22, fontFace:BODY, fontSize:7.8, color:C.MUTE, valign:'top' });
        gy += 0.62;
      });
      // what it means — the "so what" behind the most urgent gap
      const w = WHY[gaps[0]];
      if (w) {
        const so = T(w.so[0], w.so[1]), sy = ctop + soY;
        sl.shape(p.ShapeType.line, { x:x + pad, y:sy, w:iw, h:0, line:{ color:C.HAIR, width:0.5 } });
        sl.text(T('WHY IT MATTERS', 'أهمية ذلك'), { x:x + pad, y:sy + 0.06, w:iw, h:0.2, fontFace:BODY, fontSize:7.2, bold:true, color:C.GOLD, charSpacing:1.2 });
        sl.text(so, { x:x + pad, y:sy + 0.27, w:iw, h:ctop + ch - sy - 0.3, fontFace:BODY, fontSize: soSize, color:C.INK, valign:'top', wrap:true });
      }
    });
    if (n) needNote(sl, 0.5, 6.64, 7.6);   // narrower, so the colour key fits at the bottom right
    foot(sl, T('SDG/WHO benchmarks · World Bank Open Data · ', 'معايير أهداف التنمية المستدامة · بيانات البنك الدولي · ') + DATE);
  };

  // ══ COUNTRY PACK (country_packs.js) — researched context: what drives need · development opportunities ══
  const PK = opts.pack || null, tx = v => T(v[0], v[1]);
  // "Heading: text" bullets with a gold dot, sized to their content; returns the next y
  const headedList = (sl, items, x, y, w, size, gapY) => {
    items.forEach(([h, t]) => {
      const txt = tx(t), th = textH(tx(h) + ': ' + txt, w - 0.22, size);
      sl.shape(p.ShapeType.ellipse, { x:x + 0.02, y:y + 0.08, w:0.08, h:0.08, fill:{ color:C.GOLD }, line:{ type:'none' } });
      sl.text([{ text:tx(h) + ': ', options:{ bold:true, color:C.INK } }, { text:txt, options:{ color:C.INK } }],
        { x:x + 0.22, y, w:w - 0.22, h:th, fontFace:BODY, fontSize:size, valign:'top', wrap:true });
      y += th + (gapY == null ? 0.1 : gapY);
    });
    return y;
  };
  const factRow = (sl, facts, x, y, w, h) => {
    const gap = 0.14, cw = (w - gap * (facts.length - 1)) / facts.length;
    facts.forEach(([v, l, s], i) => {
      const fx = x + i * (cw + gap);
      sl.shape(p.ShapeType.rect, { x:fx, y, w:cw, h, fill:{ color:C.CARD }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x:fx, y, w:cw, h:0.05, fill:{ color:C.GOLD }, line:{ type:'none' } });
      sl.text(Array.isArray(v) ? tx(v) : v, { x:fx + 0.14, y:y + 0.1, w:cw - 0.28, h:0.42, fontFace:HEAD, fontSize:20, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
      sl.text(tx(l), { x:fx + 0.14, y:y + 0.52, w:cw - 0.28, h:0.32, fontFace:BODY, fontSize:8, bold:true, color:C.INK, valign:'top', wrap:true });
      sl.text(tx(s), { x:fx + 0.14, y:y + 0.85, w:cw - 0.28, h:h - 0.9, fontFace:BODY, fontSize:6.8, color:C.MUTE, valign:'top', wrap:true });
    });
  };
  // ══ GOVERNORATE ATLAS (country pack) — map pages, each map with legend, the areas of greatest need and a reading.
  //    A page with `after: sectorKey` follows that sector's slide; the others come after the sector slides.
  const atlasMap = (sl, m, PX) => {
    const M = DK.MAP_SLOTS.atlas, TX = PX + M.w + 0.18, TW = 6.0 - M.w - 0.18;
    const fv = v => v == null ? '—' : m.unit === 'count' ? Math.round(v).toLocaleString('en-US') : F.pct({ v }, 1);
    const lg = v => m.unit === 'count' ? Number(Number(v).toPrecision(v >= 1000 ? 2 : 1)).toLocaleString('en-US') : fv(v).replace(/\.0(%?)$/, '$1');   // legend: rounded
    sl.text(tx(m.name), { x:PX, y:1.32, w:6.0, h:0.28, fontFace:HEAD, fontSize:12, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
    sl.text(tx(m.source), { x:PX, y:1.6, w:6.0, h:0.2, fontFace:BODY, fontSize:7.4, color:C.MUTE, valign:'middle' });
    sl.image({ data:m.mapData, x:PX, y:1.88, w:M.w, h:M.h });
    // legend (darker = greater need)
    eyebrow(sl, T('Legend', 'دليل الألوان'), TX, 1.88, TW, C.SKY_DK);
    const lgOrder = m.worse === 'high' ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
    lgOrder.forEach((b, i) => {
      const col = m.cols[b], ly = 2.14 + i * 0.2;
      sl.shape(p.ShapeType.rect, { x:TX, y:ly + 0.04, w:0.22, h:0.12, fill:{ color:col }, line:{ type:'none' } });
      sl.text(lg(m.breaks[b]) + ' – ' + lg(m.breaks[b + 1]), { x:TX + 0.28, y:ly, w:TW - 0.28, h:0.2, fontFace:BODY, fontSize:7.4, color:C.MUTE, valign:'middle' });
    });
    // greatest need
    const bad = v => m.worse === 'high' ? v : -v;
    const ranked = m.regions.filter(r => r.v != null).sort((a, b) => bad(b.v) - bad(a.v));
    eyebrow(sl, T('Greatest need', 'الاحتياج الأكبر'), TX, 3.28, TW, C.GOLD);
    ranked.slice(0, 3).forEach((r, i) => {
      sl.text(r.name, { x:TX, y:3.55 + i * 0.24, w:TW - 0.85, h:0.22, fontFace:BODY, fontSize:8.6, color:C.INK, valign:'middle', fit:'shrink' });
      sl.text(fv(r.v), { x:TX + TW - 0.85, y:3.55 + i * 0.24, w:0.85, h:0.22, fontFace:BODY, fontSize:8.6, bold:true, color:C.INK, align:'right', valign:'middle' });
    });
    if (m.national != null) sl.text(T('National: ', 'المعدل الوطني: ') + fv(m.national), { x:TX, y:4.3, w:TW, h:0.2, fontFace:BODY, fontSize:8, bold:true, color:C.SKY_DK, valign:'middle' });
    sl.text(tx(m.reading), { x:TX, y:4.58, w:TW, h:1.7, fontFace:BODY, fontSize:9.4, color:C.INK, valign:'top', wrap:true });;
  };
  const atlasPage = pg => {
    const ms = pg.maps.map(k => PK.built[k]).filter(m => m && m.mapData); if (!ms.length) return;
    S.push(() => {
      const sl = newSlide(C.WHITE);
      head(sl, T('Sector assessment', 'تقييم القطاع'), tx(pg.title), tx(pg.statement));
      ms.forEach((m, j) => atlasMap(sl, m, 0.5 + j * 6.33));
      // a one-map page: what the map means, on the right
      if (ms.length === 1 && pg.points) {
        eyebrow(sl, T('What it means', 'ماذا يعني ذلك'), 6.83, 1.38, 6.0, C.SKY_DK);
        headedList(sl, pg.points, 6.83, 1.72, 6.0, 10, 0.2);
      }
      sl.text(T('Each governorate is shaded by its value; darker = greater need. Boundaries: DHS Spatial Data Repository.', 'تُلوَّن كل محافظة وفق قيمتها، والأغمق = الاحتياج الأكبر. الحدود: مستودع البيانات المكانية لبرنامج DHS.'),
        { x:0.5, y:6.32, w:12.33, h:0.22, fontFace:BODY, fontSize:7.4, color:C.FAINT, valign:'middle' });
      foot(sl, [...new Set(ms.map(m => tx(m.source)))].join(' · ') + ' · ' + DATE);
    });
  };
  // development opportunities first — right after the country overview
  if (PK && PK.opportunities) S.push(() => oppSlide());
  if (PK && PK.uae) S.push(() => projectsSlide(PK.uae, T(`${country} in context`, `${NAME} في سياقها`), NAME, T('UAE projects', 'المشاريع الإماراتية'), T('UAE projects across ' + country, 'المشاريع الإماراتية في ' + NAME), T('UAE partners', 'الجهات الإماراتية')));
  // ══ ACTIVE PROGRAMMES (country pack `programmes` + opts.programmes = prRegister() of data/programmes/{ISO3}.json) —
  //    how many, commitments by sector and by funder, the 15 largest. Everything on one slide ══
  if (PK && PK.programmes && opts.programmes) S.push(() => {
    const sl = newSlide(C.WHITE), RG = opts.programmes, top = RG.rows.slice(0, 15), sum = top.reduce((t, r) => t + r.raw.usd, 0);
    const nm = s => ar && typeof AR_PROG !== 'undefined' ? (AR_PROG[s] || s) : s, pc = v => Math.round(100 * v / RG.total) + '%', M = v => Math.round(v / 1e6).toLocaleString('en-US');
    const usd = v => v >= 1e9 ? T(`US$${(v / 1e9).toFixed(1)}bn`, `${(v / 1e9).toFixed(1)} مليار دولار`) : T(`US$${M(v)}M`, `${M(v)} مليون دولار`);
    const MON = ar ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const my = iso => { const [y, m] = String(iso || '').split('-'); return y && m ? MON[+m - 1] + ' ' + y : '—'; }, [ay, am, ad] = RG.asOf.split('-');
    head(sl, T('Active programmes', 'البرامج القائمة'), NAME, T(`publicly available information indicates that there are ${RG.count} active programmes, worth ${usd(RG.total)} in commitments`, `تشير المعلومات المتاحة للعموم إلى وجود ${RG.count} برنامجاً قائماً بالتزامات قيمتها ${usd(RG.total)}`), ar ? 17 : 14.5);
    // four key numbers
    const s0 = RG.sectors[0], f0 = RG.funders[0];
    [[String(RG.count), T('active programmes are published by funders', 'برنامجاً قائماً ينشرها الممولون')],
     [usd(RG.total), T('is committed to these programmes', 'إجمالي الالتزامات لهذه البرامج')],
     [pc(sum), T(`of commitments (${usd(sum)}) sit in the 15 largest programmes`, `من الالتزامات (${usd(sum)}) في أكبر 15 برنامجاً`)],
     [pc(f0[2]), T(`of commitments (${usd(f0[2])}) come from the largest funder, the ${nm(f0[0])}`, `من الالتزامات (${usd(f0[2])}) من أكبر ممول: ${nm(f0[0])}`)]].forEach(([big, t], i) => {
      const w = 2.97, x = 0.5 + i * (w + 0.15);
      sl.shape(p.ShapeType.rect, { x, y:1.32, w, h:0.78, fill:{ color:C.CARD }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x, y:1.32, w, h:0.04, fill:{ color:C.GOLD }, line:{ type:'none' } });
      const bw = ar && big.length > 8 ? 1.5 : big.length > 6 ? 1.32 : 0.86;
      sl.text(big, { x:x + 0.06, y:1.38, w:bw, h:0.7, fontFace:HEAD, fontSize: big.length > 6 ? 15 : 19, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
      sl.text(t, { x:x + 0.06 + bw, y:1.38, w:w - bw - 0.1, h:0.7, fontFace:BODY, fontSize:8.4, color:C.MUTE, valign:'middle', wrap:true });
    });
    // left: two bar lists, value then number of programmes
    const LW = 4.75, NW = 1.95, VW = 1.12, BX = 0.5 + NW + 0.06, BW = LW - NW - VW - 0.12;
    const bars = (title, list, y0) => {
      eyebrow(sl, title, 0.4, y0, LW + 0.1, C.SKY_DK);
      sl.text(T('US$ million (number of programmes)', 'مليون دولار (عدد البرامج)'), { x:0.4, y:y0 + 0.2, w:LW, h:0.2, fontFace:BODY, fontSize:7.2, color:C.MUTE, valign:'middle' });
      list.slice(0, 8).forEach((s, i) => {
        const y = y0 + 0.44 + i * 0.228;
        sl.text(nm(s[0]), { x:0.4, y, w:NW + 0.1, h:0.228, fontFace:BODY, fontSize:7.8, color:C.INK, valign:'middle', fit:'shrink' });
        sl.shape(p.ShapeType.rect, { x:BX, y:y + 0.045, w:Math.max(0.03, BW * s[2] / list[0][2]), h:0.14, fill:{ color: i ? C.SKY : C.SKY_DK }, line:{ type:'none' } });
        sl.text([{ text:M(s[2]), options:{ bold:true, color:C.INK } }, { text:'  (' + s[1] + ')', options:{ color:C.MUTE } }], { x:BX + BW * s[2] / list[0][2], y, w:VW + 0.1, h:0.228, fontFace:BODY, fontSize:7.8, valign:'middle' });
      });
    };
    bars(T('Commitments by sector', 'الالتزامات حسب القطاع'), RG.sectors, 2.24);
    bars(T('Commitments by funder', 'الالتزامات حسب الممول'), RG.funders, 4.56);
    // right: the 15 largest
    const TX = 5.25, TW = 7.58, cw = [0.26, 2.24, 1.08, 1.22, 1.15, 0.47, 0.46, 0.7], rh = 0.268;
    eyebrow(sl, T('The 15 largest active programmes', 'أكبر 15 برنامجاً قائماً'), TX - 0.1, 2.24, TW, C.SKY_DK);
    const cell = (t, o) => ({ text:String(t), options: Object.assign({ color:C.INK, valign:'middle', margin:[0, 0.05, 0, 0.05] }, o || {}) }), B0 = { type:'none' }, BL = { type:'solid', pt:0.5, color:C.LINE };
    const hd = ['#', T('Programme', 'البرنامج'), T('Funder', 'الممول'), T('Sector', 'القطاع'), T('Location', 'الموقع'), T('US$M', 'مليون $'), T('Paid', 'المصروف'), T('Ends', 'ينتهي')].map((t, i) => cell(t, { bold:true, color:C.WHITE, fill:{ color:C.SKY_DK }, align: i > 4 ? 'right' : 'left', border:[B0, B0, B0, B0] }));
    const rows = top.map((r, i) => { const q = PK.programmes.titles[r.id], wh = (PK.programmes.where || {})[r.id], o = { fill:{ color: i % 2 ? C.CARD : C.WHITE }, border:[B0, B0, BL, B0] }, sp = r.raw.spent ? Math.min(100, Math.round(100 * r.raw.spent / r.raw.usd)) + '%' : '–';
      return [cell(i + 1, { ...o, color:C.MUTE }), cell(q ? tx(q) : r.title, { ...o, bold:true }), cell(nm(r.funder), o), cell(nm(r.sector), o), cell(wh ? tx(wh) : '–', o), cell(M(r.raw.usd), { ...o, bold:true, align:'right' }), cell(sp, { ...o, align:'right' }), cell(my(r.raw.end), { ...o, align:'right' })]; });
    sl.table([hd, ...rows], { x:TX, y:2.5, w:TW, colW:cw, rowH:rh, fontFace:BODY, fontSize:7, border:{ type:'none' } });
    sl.text(T('Paid = share of commitment paid out so far; – = none published. Figures as published by funders: joint programmes can be counted twice, and many Gulf and private investments are missing.',
              'المصروف = نسبة ما صُرف من الالتزام حتى الآن؛ – = لم يُنشر. الأرقام كما ينشرها الممولون: قد تُحتسب البرامج المشتركة مرتين، ولا تشمل كثيراً من الاستثمارات الخليجية والخاصة.') + (PK.programmes.whereNote ? ' ' + tx(PK.programmes.whereNote) : ''),
      { x:0.4, y:6.83, w:12.43, h:0.24, fontFace:BODY, fontSize:7, color:C.MUTE, valign:'middle', fit:'shrink' });
    foot(sl, T('IATI (d-portal) and World Bank Projects, collected ', 'مبادرة IATI (بوابة d-portal) ومشاريع البنك الدولي، جُمعت في ') + `${+ad} ${MON[+am - 1]} ${ay}`);
  });
  // ══ REFUGEE SITUATION (country pack `refugees`) — key figures, where refugees live (map), the situation and what it means for support ══
  if (PK && PK.refugees) S.push(() => {
    const sl = newSlide(C.WHITE), RF = PK.refugees, m = PK.built && PK.built[RF.map];
    head(sl, T('Refugee situation', 'وضع اللاجئين'), NAME, tx(RF.tagline));
    factRow(sl, RF.facts, 0.5, 1.35, 12.33, 1.3);
    // left: the map, with its legend, the governorates hosting most and a reading
    const LX = 0.5, MW = 2.78, MH = MW * DK.MAP_SLOTS.atlas.h / DK.MAP_SLOTS.atlas.w, TX = LX + MW + 0.16, TW = 6.0 - MW - 0.16;
    if (m && m.mapData) {
      const fv = v => v == null ? '—' : m.unit === 'count' ? Math.round(v).toLocaleString('en-US') : F.pct({ v }, 1);
      const lg = v => m.unit === 'count' ? Number(Number(v).toPrecision(v >= 1000 ? 2 : 1)).toLocaleString('en-US') : fv(v);
      sl.text(tx(m.name), { x:LX, y:2.8, w:6.0, h:0.26, fontFace:HEAD, fontSize:11.5, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
      sl.image({ data:m.mapData, x:LX, y:3.1, w:MW, h:MH });
      eyebrow(sl, T('Legend', 'دليل الألوان'), TX, 3.1, TW, C.SKY_DK);
      const lgOrder = m.worse === 'high' ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
      lgOrder.forEach((b, i) => {
        const ly = 3.34 + i * 0.19;
        sl.shape(p.ShapeType.rect, { x:TX, y:ly + 0.04, w:0.22, h:0.11, fill:{ color:m.cols[b] }, line:{ type:'none' } });
        sl.text(lg(m.breaks[b]) + ' – ' + lg(m.breaks[b + 1]), { x:TX + 0.28, y:ly, w:TW - 0.28, h:0.19, fontFace:BODY, fontSize:7.2, color:C.MUTE, valign:'middle' });
      });
      eyebrow(sl, T('Hosting most', 'الأكثر استضافة'), TX, 4.4, TW, C.GOLD);
      m.regions.filter(r => r.v != null).sort((a, b) => b.v - a.v).slice(0, 4).forEach((r, i) => {
        sl.text(r.name, { x:TX, y:4.64 + i * 0.22, w:TW - 0.8, h:0.2, fontFace:BODY, fontSize:8.4, color:C.INK, valign:'middle', fit:'shrink' });
        sl.text(fv(r.v), { x:TX + TW - 0.8, y:4.64 + i * 0.22, w:0.8, h:0.2, fontFace:BODY, fontSize:8.4, bold:true, color:C.INK, align:'right', valign:'middle' });
      });
      sl.text(tx(m.reading), { x:TX, y:5.58, w:TW, h:1.3, fontFace:BODY, fontSize:8.2, color:C.INK, valign:'top', wrap:true });
    }
    // right: the situation, then what it means for support
    const RX = 6.83, RW = 6.0;
    eyebrow(sl, T('The situation', 'الوضع الراهن'), RX, 2.8, RW, C.SKY_DK);
    const ny = headedList(sl, RF.points, RX, 3.1, RW, 8.6, 0.08);
    const items = RF.support.map(tx), bh = 0.42 + items.reduce((t, x) => t + textH(x, RW - 0.5, 8.4) + 0.05, 0);
    const by = ny + 0.1;   // always under the points; the items sit at the top of the box
    sl.shape(p.ShapeType.rect, { x:RX, y:by, w:RW, h:6.9 - by, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x:RX, y:by, w:0.06, h:6.9 - by, fill:{ color:C.GOLD }, line:{ type:'none' } });
    eyebrow(sl, T('What it means for support', 'ما يعنيه ذلك للدعم'), RX + 0.22, by + 0.1, RW - 0.4);
    let iy = by + 0.38;
    items.forEach(t => { const ih = textH(t, RW - 0.5, 8.4);
      sl.text([{ text:'▸  ', options:{ color:C.GOLD, bold:true } }, { text:t, options:{ color:C.INK } }], { x:RX + 0.22, y:iy, w:RW - 0.4, h:ih, fontFace:BODY, fontSize:8.4, valign:'top', wrap:true });
      iy += ih + 0.05; });
    foot(sl, tx(RF.sources) + ' · ' + DATE);
  });
  // ══ HUMANITARIAN AID (country pack `aid`) — key figures, how much of each appeal is funded, the largest donors,
  //    what is happening on the ground and what it means for support ══
  if (PK && PK.aid) S.push(() => {
    const sl = newSlide(C.WHITE), A = PK.aid, money = v => v >= 1000 ? T(`US$${(v / 1000).toFixed(1)}B`, `${(v / 1000).toFixed(1)} مليار دولار`) : T(`US$${v >= 100 ? Math.round(v) : v.toFixed(1)}M`, `${v >= 100 ? Math.round(v) : v.toFixed(1)} مليون دولار`);
    head(sl, T('Humanitarian aid', 'المساعدات الإنسانية'), NAME, tx(A.tagline));
    factRow(sl, A.facts, 0.5, 1.35, 12.33, 1.3);
    // left: appeal coverage, then the largest donors
    const LX = 0.5, LW = 6.0, NW = 2.1, BX = LX + NW + 0.1, BW = 1.55, VX = BX + BW + 0.12, VW = LX + LW - VX;
    eyebrow(sl, tx(A.appealsTitle), LX, 2.8, LW, C.SKY_DK);
    A.appeals.forEach(([name, got, need], i) => {
      const y = 3.1 + i * 0.42, pc = got / need * 100;
      sl.text(tx(name), { x:LX, y, w:NW, h:0.36, fontFace:BODY, fontSize:8.2, color:C.INK, valign:'middle', wrap:true });
      sl.shape(p.ShapeType.rect, { x:BX, y:y + 0.11, w:BW, h:0.15, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x:BX, y:y + 0.11, w:Math.max(0.03, BW * Math.min(1, pc / 100)), h:0.15, fill:{ color: pc < 25 ? SEV.fill[0] : pc < 50 ? SEV.fill[1] : SEV.fill[2] }, line:{ type:'none' } });
      sl.text([{ text:(pc < 10 ? pc.toFixed(1) : Math.round(pc)) + '%', options:{ bold:true, color:C.INK } }, { text:T(`  ${money(got)} of ${money(need)}`, `  ${money(got)} من ${money(need)}`), options:{ color:C.MUTE, fontSize:7.2 } }],
        { x:VX, y, w:VW, h:0.36, fontFace:BODY, fontSize:8.6, valign:'middle' });
    });
    const dy = 3.1 + A.appeals.length * 0.42 + 0.1, top = Math.max(...A.donors.map(d => d[1]));
    eyebrow(sl, tx(A.donorsTitle), LX, dy, LW, C.SKY_DK);
    A.donors.forEach(([name, v, note, hi], i) => {
      const y = dy + 0.3 + i * 0.22;
      if (hi) sl.shape(p.ShapeType.rect, { x:LX - 0.06, y:y - 0.01, w:LW + 0.06, h:0.24, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
      sl.text(tx(name), { x:LX, y, w:NW, h:0.22, fontFace:BODY, fontSize:8.2, bold:!!hi, color:C.INK, valign:'middle' });
      if (note) { sl.text(tx(note), { x:BX, y, w:LX + LW - BX, h:0.22, fontFace:BODY, fontSize:7.4, color:C.INK, valign:'middle', fit:'shrink' }); return; }
      sl.shape(p.ShapeType.rect, { x:BX, y:y + 0.06, w:Math.max(0.03, BW * v / top), h:0.1, fill:{ color:C.SKY }, line:{ type:'none' } });
      sl.text(money(v), { x:VX, y, w:VW, h:0.22, fontFace:BODY, fontSize:8.2, bold:true, color:C.INK, valign:'middle' });
    });
    // right: what is happening, then what it means for support
    const RX = 6.83, RW = 6.0;
    eyebrow(sl, T('What is happening', 'ما يحدث على الأرض'), RX, 2.8, RW, C.SKY_DK);
    const ny = headedList(sl, A.points, RX, 3.1, RW, 8.6, 0.08);
    const items = A.support.map(tx), by = ny + 0.1;
    sl.shape(p.ShapeType.rect, { x:RX, y:by, w:RW, h:6.9 - by, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x:RX, y:by, w:0.06, h:6.9 - by, fill:{ color:C.GOLD }, line:{ type:'none' } });
    eyebrow(sl, T('What it means for support', 'ما يعنيه ذلك للدعم'), RX + 0.22, by + 0.1, RW - 0.4);
    let iy = by + 0.38;
    items.forEach(t => { const ih = textH(t, RW - 0.5, 8.4);
      sl.text([{ text:'▸  ', options:{ color:C.GOLD, bold:true } }, { text:t, options:{ color:C.INK } }], { x:RX + 0.22, y:iy, w:RW - 0.4, h:ih, fontFace:BODY, fontSize:8.4, valign:'top', wrap:true });
      iy += ih + 0.05; });
    foot(sl, tx(A.sources) + ' · ' + DATE);
  });
  // ══ SECTOR OVERVIEW — one column per sector, most severe first: status, key indicators, recommended intervention ══
  const SICON = { wash:'droplet', energy:'zap', food:'sprout', education:'graduation', health:'heartPulse', econ:'briefcase', business:'building', trade:'ship' };
  S.push(() => {
    const sl = newSlide(C.WHITE);
    head(sl, T('Sector overview', 'نظرة عامة على القطاعات'), NAME, T('key indicators and recommended interventions by sector', 'أبرز المؤشرات والتدخلات الموصى بها حسب القطاع'));
    const list = SECTORS.slice().sort((a, b) => (a.level ?? 9) - (b.level ?? 9) || b.nSevere - a.nSevere);
    const gap = 0.1, cw = (12.33 - gap * (list.length - 1)) / list.length, top = 1.38, bot = 6.72, recY = 5.02;
    list.forEach((s, i) => {
      const x = 0.5 + i * (cw + gap), pad = 0.09, iw = cw - 2 * pad;
      sl.shape(p.ShapeType.rect, { x, y:top, w:cw, h:bot - top, fill:{ color:C.CARD }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x, y:top, w:cw, h:0.5, fill:{ color:C.NAVY }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x, y:top, w:cw, h:0.04, fill:{ color:C.GOLD }, line:{ type:'none' } });
      const ic = opts.iconsW && opts.iconsW[SICON[s.key]], ix = ic ? 0.28 : 0;
      if (ic) sl.image({ data:ic, x:x + pad, y:top + 0.15, w:0.22, h:0.22 });
      sl.text(T(s.short[0], s.short[1]), { x:x + pad + ix, y:top + 0.06, w:iw - ix, h:0.42, fontFace:BODY, fontSize:7.8, bold:true, color:C.WHITE, valign:'middle', wrap:true, fit:'shrink' });
      badge(sl, s.level, x + pad, top + 0.6, iw, 0.17);
      // key indicators: the furthest from their benchmarks first, then the sector's headline figures
      const ids = [...new Set(s.ranked.concat(s.stats))].filter(id => R(id) && !R(id).stale && I[id]);
      let y = top + 0.92;
      ids.slice(0, 4).forEach(id => {
        const D = I[id], u = D.us || D.u, t = (D.ls ? T(D.ls[0], D.ls[1]) : lbl(id)) + ': ' + D.f(R(id)) + (u ? u[ar ? 1 : 0] : ''), h = textH(t, iw - 0.14, 7.2);
        if (y + h > recY - 0.08) return;
        const L = lvl(id);
        sl.shape(p.ShapeType.ellipse, { x:x + pad, y:y + 0.06, w:0.07, h:0.07, fill:{ color: L == null ? C.GOLD : SEV.fill[L] }, line:{ type:'none' } });
        sl.text(t, { x:x + pad + 0.13, y, w:iw - 0.13, h, fontFace:BODY, fontSize:7.2, color:C.INK, valign:'top', wrap:true });
        y += h + 0.06;
      });
      // recommended: the sector slide's first interventions (researched country actions, then those the data triggers)
      let acts = s.acts.filter(([id, maxL]) => id === null ? false : typeof id === 'function' ? id() : off(id, maxL)).map(a => T(a[2], a[3]));
      const packActs = opts.pack && opts.pack.sectorActs && opts.pack.sectorActs[s.key];
      if (packActs) acts = packActs.map(a => a[2] ? T(a[2], a[3]) : T(a[0], a[1])).concat(acts);
      if (!acts.length) acts = s.acts.filter(a => a[0] === null).map(a => T(a[2], a[3]));
      sl.shape(p.ShapeType.rect, { x:x + 0.05, y:recY, w:cw - 0.1, h:bot - recY - 0.05, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x:x + 0.05, y:recY, w:cw - 0.1, h:0.03, fill:{ color:C.GOLD }, line:{ type:'none' } });
      sl.text(T('RECOMMENDED', 'التدخل الموصى به'), { x:x + pad, y:recY + 0.08, w:iw, h:0.2, fontFace:BODY, fontSize:6.8, bold:true, color:C.GOLD, charSpacing: ar ? 0 : 1 });
      let ry = recY + 0.32;
      acts.slice(0, 2).forEach(t => { const h = textH(t, iw, 7.2); if (ry + h > bot - 0.08) return;
        sl.text(t, { x:x + pad, y:ry, w:iw, h, fontFace:BODY, fontSize:7.2, color:C.INK, valign:'top', wrap:true }); ry += h + 0.06; });
    });
    sevKey(sl, 12.93, 6.86, true);
    foot(sl, T('SDG/WHO benchmarks · World Bank Open Data · ', 'معايير أهداف التنمية المستدامة · بيانات البنك الدولي · ') + DATE);
  });
  if (!(PK && PK.noExecSummary)) S.push(execSummary);   // a country pack can drop it (the sector overview covers it)
  if (PK && PK.drivers) S.push(() => {
    const sl = newSlide(C.WHITE), D = PK.drivers;
    head(sl, T(`${country} in context`, `${NAME} في سياقها`), NAME, T('what drives need', 'ما الذي يحرّك الاحتياجات'));
    factRow(sl, D.facts, 0.5, 1.35, 12.33, 1.36);
    const cw = (12.33 - 0.3) / 2;
    D.points.forEach(([h, t, icon], i) => {
      const x = 0.5 + (i % 2) * (cw + 0.3), y = 2.95 + Math.floor(i / 2) * 1.98, img = icon && opts.icons && opts.icons[icon], ix = img ? 0.46 : 0;
      sl.shape(p.ShapeType.rect, { x, y, w:cw, h:1.82, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x, y, w:0.06, h:1.82, fill:{ color:C.SKY_DK }, line:{ type:'none' } });
      if (img) sl.image({ data:img, x:x + 0.22, y:y + 0.12, w:0.32, h:0.32 });
      sl.text(tx(h), { x:x + 0.22 + ix, y:y + 0.12, w:cw - 0.4 - ix, h:0.32, fontFace:HEAD, fontSize:14, bold:true, color:C.INK, valign:'middle' });
      sl.text(tx(t), { x:x + 0.22, y:y + 0.48, w:cw - 0.4, h:1.3, fontFace:BODY, fontSize:11.5, color:C.INK, valign:'top', wrap:true });
    });
    foot(sl, tx(D.sources) + ' · ' + DATE);
  });
  const oppSlide = () => projectsSlide(PK.opportunities, T(`${country} in context`, `${NAME} في سياقها`), NAME, T('development opportunities', 'فرص التنمية'),   // pushed earlier, right after the country overview
    T('National projects', 'المشاريع الوطنية'));
  // banner, projects on the left, partners box on the right (also a focus area's `uae` slide)
  function projectsSlide(O, eb, title, stmt, listHead, boxHead) {   // O.size / O.gap: smaller text for a longer list
    const sl = newSlide(C.WHITE);
    head(sl, eb, title, stmt);
    sl.shape(p.ShapeType.rect, { x:0.5, y:1.35, w:12.33, h:0.92, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x:0.5, y:1.35, w:0.06, h:0.92, fill:{ color:C.GOLD }, line:{ type:'none' } });
    sl.text([{ text:tx(O.vision[0]) + '  ', options:{ bold:true, color:C.INK, fontFace:HEAD, fontSize:12 } }, { text:tx(O.vision[1]), options:{ color:C.INK } }],
      { x:0.72, y:1.4, w:11.95, h:0.82, fontFace:BODY, fontSize:9.6, valign:'middle', wrap:true });
    const LW = 7.75, RX = 0.5 + LW + 0.35, RW = 13.333 - RX - 0.5;
    eyebrow(sl, listHead, 0.5, 2.5, LW, C.SKY_DK);
    headedList(sl, O.projects, 0.5, 2.85, LW, O.size || 11, O.gap == null ? 0.16 : O.gap);
    sl.shape(p.ShapeType.rect, { x:RX, y:2.5, w:RW, h:4.4, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
    eyebrow(sl, boxHead || T('Partners', 'الشركاء'), RX + 0.2, 2.62, RW - 0.4, C.SKY_DK);
    headedList(sl, O.partners, RX + 0.2, 2.98, RW - 0.4, O.size || 11, O.gap == null ? 0.22 : 0.16);
    foot(sl, tx(O.sources) + ' · ' + DATE);
  }

  // ══ "Where the need is" — sub-national map after a sector slide. Only when an official DHS survey measured the
  //    indicator region by region AND it is one of the sector's most critical issues (s.mapId), so the map
  //    builds on the story of the sector slide rather than introducing a new one ══
  const SURVEY_AR = { DHS:'المسح الديموغرافي والصحي', MIS:'مسح مؤشرات الملاريا', AIS:'مسح مؤشرات الإيدز' };
  function subSlide(s) {
    if (!s.mapId) return;
    const e = SUBN[s.key], M0 = s.mapId;
    S.push(() => {
      const sl = newSlide(C.WHITE);
      const fv = v => v == null ? '—' : e.pct ? F.pct({ v }, 1) : F.num({ v });
      const svy = T(country + ' ' + e.type + ' ' + e.year, (SURVEY_AR[e.type] || e.type) + ' ' + e.year);
      const ind = T(e.en, e.ar);
      const bad = v => e.worse === 'high' ? v : -v;                       // larger = greater need
      const ranked = e.regions.filter(r => r.v != null).sort((a, b) => bad(b.v) - bad(a.v));
      const worst = ranked[0], best = ranked[ranked.length - 1];
      head(sl, T('Sector assessment', 'تقييم القطاع'), s.name, T(`${e.en.toLowerCase()} is worst in ${worst.name}`, `${e.ar}: الأسوأ في ${worst.name}`));
      // map — rendered at the slot's exact aspect ratio
      const M = DK.MAP_SLOTS.sub, mx = 0.5, my = 1.68;
      mapTitle(sl, T(e.en.charAt(0).toUpperCase() + e.en.slice(1) + ' by area', e.ar + ' حسب المنطقة'), svy, mx, M.w);
      sl.image({ data:e.mapData, x:mx, y:my, w:M.w, h:M.h });
      sl.text(T('Each area is shaded by its measured survey value; grey = no estimate. Boundaries: DHS Spatial Data Repository.',
                'تُلوَّن كل منطقة وفق القيمة المقيسة في المسح؛ الرمادي = لا يوجد تقدير. الحدود: مستودع البيانات المكانية لبرنامج DHS.'),
        { x:mx, y:my + M.h + 0.04, w:M.w, h:0.24, fontFace:BODY, fontSize:7.6, color:C.FAINT, valign:'middle' });
      // right column: the national problem from the sector slide → where it is concentrated → where to act first
      const RX = 8.15, RW = 13.333 - RX - 0.5, L0 = lvl(M0);
      sl.shape(p.ShapeType.rect, { x:RX, y:1.35, w:RW, h:1.0, fill:{ color: SEV.tint[L0] }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x:RX, y:1.35, w:0.06, h:1.0, fill:{ color: SEV.fill[L0] }, line:{ type:'none' } });
      sl.text(T('NATIONALLY', 'على المستوى الوطني'), { x:RX + 0.2, y:1.42, w:RW - 0.3, h:0.2, fontFace:BODY, fontSize:7.6, bold:true, color:SEV.text[L0], charSpacing:1.2 });
      sl.text([{ text:val(M0), options:{ bold:true, color:SEV.text[L0] } }, { text:'  ' + lbl(M0) + (gap(M0, true) ? ' · ' + gap(M0, true) : ''), options:{ color:C.INK } }],
        { x:RX + 0.2, y:1.62, w:RW - 0.3, h:0.42, fontFace:BODY, fontSize:9.4, valign:'top', wrap:true });
      sl.text((e.national != null ? T('Survey national average ', 'المتوسط الوطني في المسح ') + fv(e.national) + ' · ' : '') + svy,
        { x:RX + 0.2, y:2.06, w:RW - 0.3, h:0.2, fontFace:BODY, fontSize:7.4, color:C.MUTE, valign:'middle' });
      const g2 = worst && best && Math.min(worst.v, best.v) > 0 ? Math.max(worst.v, best.v) / Math.min(worst.v, best.v) : null;
      const above = e.national != null ? ranked.filter(r => bad(r.v) > bad(e.national)).length : null;
      const act = s.acts.find(a => a[0] === M0);
      const story = T(`It ranges from ${fv(best.v)} in ${best.name} to ${fv(worst.v)} in ${worst.name}` + (g2 && g2 >= 1.3 ? `, a ${g2.toFixed(1)}× gap` : '') + '.'
                + (above != null ? ` ${above} of ${ranked.length} regions are worse than the national average.` : '')
                + (act && ranked.length > 2 ? ` ${worst.name} and ${ranked[1].name} should be prioritised: ${act[2].charAt(0).toLowerCase() + act[2].slice(1)}` : ''),
                `تتراوح النسبة بين ${fv(best.v)} في ${best.name} و${fv(worst.v)} في ${worst.name}` + (g2 && g2 >= 1.3 ? `، أي بفارق ${g2.toFixed(1)} ضعف` : '') + '.'
                + (above != null ? ` ويقل أداء ${above} من أصل ${ranked.length} منطقة عن المتوسط الوطني.` : '')
                + (act && ranked.length > 2 ? ` ويُوصى بالبدء بمنطقتي ${worst.name} و${ranked[1].name}: ${act[3]}` : ''));
      sl.text(story, { x:RX, y:2.46, w:RW, h:0.92, fontFace:BODY, fontSize:9, color:C.INK, valign:'top', wrap:true });
      // legend — five equal value bands, colour darkens with need
      eyebrow(sl, T('Legend', 'دليل الألوان'), RX, 3.42, RW, C.SKY_DK);
      const lw = RW / 5;
      e.cols.forEach((col, i) => {
        sl.shape(p.ShapeType.rect, { x:RX + i * lw, y:3.7, w:lw - 0.03, h:0.16, fill:{ color:col }, line:{ type:'none' } });
        sl.text(fv(e.breaks[i]).replace(/\.0(%?)$/, '$1') + '–' + fv(e.breaks[i + 1]).replace(/\.0(%?)$/, '$1'), { x:RX + i * lw, y:3.87, w:lw, h:0.2, fontFace:BODY, fontSize:6.8, color:C.MUTE, align:'center' });
      });
      // highest / lowest need regions, bars on the same scale
      const max = e.pct ? 100 : Math.max(...ranked.map(r => r.v)) * 1.1;
      const list = (title, items, y) => {
        eyebrow(sl, title, RX, y, RW, C.GOLD);
        items.forEach((r, i) => {
          const ry = y + 0.28 + i * 0.27, nw = 1.75, bx = RX + nw + 0.05, bw = RW - nw - 0.75;
          const col = e.cols[Math.min(4, Math.floor((r.v - e.breaks[0]) / ((e.breaks[5] - e.breaks[0]) / 5 || 1)))];
          sl.text(r.name, { x:RX, y:ry, w:nw, h:0.22, fontFace:BODY, fontSize:8.4, color:C.INK, valign:'middle', fit:'shrink' });
          sl.shape(p.ShapeType.rect, { x:bx, y:ry + 0.06, w:bw, h:0.1, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
          sl.shape(p.ShapeType.rect, { x:bx, y:ry + 0.06, w:Math.max(0.04, bw * Math.min(1, r.v / max)), h:0.1, fill:{ color:col }, line:{ type:'none' } });
          sl.text(fv(r.v), { x:bx + bw + 0.05, y:ry, w:0.65, h:0.22, fontFace:BODY, fontSize:8.6, bold:true, color:C.INK, valign:'middle', align:'right' });
        });
        return y + 0.28 + items.length * 0.27;
      };
      const nTop = Math.min(5, Math.ceil(ranked.length / 2)), nBot = Math.min(2, ranked.length - nTop);
      const y2 = list(T('Greatest need', 'الاحتياج الأكبر'), ranked.slice(0, nTop), 4.2);
      if (nBot > 0) list(T('Least need', 'الاحتياج الأقل'), ranked.slice(-nBot).reverse(), y2 + 0.12);
      foot(sl, T('The DHS Program (ICF, USAID) · ', 'برنامج المسوح الديموغرافية والصحية (DHS) · ') + svy + ' · ' + DATE);
    });
  }

  // ══ 4–10 · SECTOR SLIDES (incl. governance & stability) ══
  SECTORS.slice().sort((a, b) => (a.level ?? 9) - (b.level ?? 9) || b.nSevere - a.nSevere).forEach(s => { S.push(() => {   // most severe first
    const sl = newSlide(C.WHITE);
    const st = s.level == null ? T('not enough current data to rate this sector', 'لا تتوفر بيانات حديثة كافية لتصنيف هذا القطاع')
      : s.level === 0 ? T('severe gaps against benchmarks', 'فجوات حرجة مقارنةً بالمعايير')
      : s.level === 1 ? T('high concern on key indicators', 'قلق مرتفع في مؤشرات رئيسية')
      : s.level === 2 ? T('progress made, still short of benchmarks', 'تقدّم ملحوظ دون بلوغ المعايير')
      : T('key indicators meet their benchmarks', 'المؤشرات الرئيسية تحقق معاييرها');
    head(sl, T('Sector assessment', 'تقييم القطاع'), s.name, st);
    if (s.level != null) badge(sl, s.level, 11.53, 0.38, 1.3, 0.26);
    sevKey(sl, 12.93, 6.86, true);   // bottom right, just above the footer line: what the card bars, badge and insight markers mean
    // stat cards — only indicators with data, the most critical first; benchmark shown inside each card
    const LX = 0.5, LW = 7.0;
    let cards = [...new Set(s.ranked.filter(id => s.stats.includes(id) || lvl(id) <= 1).concat(s.stats))].filter(id => R(id) && !R(id).stale);
    const keep = (s.keep || []).filter(id => cards.includes(id)), rest = cards.filter(id => !keep.includes(id)).slice(0, 6 - keep.length);
    cards = cards.filter(id => keep.includes(id) || rest.includes(id));   // indicators every country's slide must show (e.g. water scarcity)
    const cols = cards.length > 4 ? 3 : 2, rows = Math.ceil(cards.length / cols), cw = (LW - 0.18 * (cols - 1)) / cols, ch = 1.4;
    cards.forEach((id, i) => statCard(sl, id, LX + (i % cols) * (cw + 0.18), 1.38 + Math.floor(i / cols) * (ch + 0.14), cw, ch, cols === 3));
    const cardsEnd = cards.length ? 1.38 + rows * (ch + 0.14) - 0.14 : 1.38;
    // interventions: triggered by the indicators that are actually off track, plus development-investment angles where relevant
    const iy = cardsEnd + 0.2, room = 6.98 - iy;
    // one list: aid interventions triggered by off-track indicators, then development-investment options where the data makes them relevant
    let acts = s.acts.filter(([id, maxL]) => id === null ? false : typeof id === 'function' ? id() : off(id, maxL)).map(a => T(a[2], a[3]));
    // a country pack can add researched interventions for a sector (shown first)
    const packActs = opts.pack && opts.pack.sectorActs && opts.pack.sectorActs[s.key];
    if (packActs) acts = packActs.map(a => T(a[0], a[1])).concat(acts);
    if (acts.length < 3) acts = acts.concat(s.acts.filter(a => a[0] === null).map(a => T(a[2], a[3])));   // round out a short list with the sector-wide action
    const inv = (s.inv || []).filter(([cond]) => cond()).map(a => T(a[1], a[2])).slice(0, 2);
    const items = [], itemH = t => Math.max(0.29, textH(t, LW - 0.62, 8.8) + 0.04);
    let need = 0.5;
    acts.slice(0, 4).concat(inv).forEach(t => { if (need + itemH(t) <= room) { items.push(t); need += itemH(t); } });
    const ih = Math.min(room, need);   // box sized to its content
    sl.shape(p.ShapeType.rect, { x:LX, y:iy, w:LW, h:ih, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
    sl.shape(p.ShapeType.rect, { x:LX, y:iy, w:0.06, h:ih, fill:{ color:C.GOLD }, line:{ type:'none' } });
    eyebrow(sl, T('Potential interventions', 'تدخلات مقترحة'), LX + 0.22, iy + 0.1, LW - 0.4);
    let ay = iy + 0.38;
    items.forEach(t => { const h = itemH(t);
      sl.text([{ text:'▸  ', options:{ color:C.GOLD, bold:true } }, { text:t, options:{ color:C.INK } }],
        { x:LX + 0.22, y:ay, w:LW - 0.4, h, fontFace:BODY, fontSize:8.8, valign:'middle', wrap:true }); ay += h; });
    // where several indicators have no recent figures, say which (instead of empty cards) so the reader knows the picture is partial
    const missing = s.ids.filter(id => !R(id) || R(id).stale);   // no figure, or only an outdated one
    if (missing.length >= 2 && iy + ih + 0.75 < 6.98) {
      const my2 = iy + ih + 0.22;
      sl.text(T('LIMITED DATA', 'بيانات محدودة'), { x:LX, y:my2, w:LW, h:0.22, fontFace:BODY, fontSize:7.8, bold:true, color:C.FAINT, charSpacing:1.4 });
      sl.text(T(`No recent figures (from the last ${DK.STALE_YEARS} years) for ${andList(missing.map(id => { const t = lbl(id).replace(/ \(.*\)$/, ''); return /^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }))}. A field assessment is recommended to confirm the picture before programming.`,
                `لا تتوفر أرقام حديثة عن ${andList(missing.map(id => lbl(id)))}. ويُستحسن إجراء تقييم ميداني لتأكيد الصورة قبل البرمجة.`),
        { x:LX, y:my2 + 0.24, w:LW, h:0.5, fontFace:BODY, fontSize:8.8, color:C.MUTE, valign:'top', wrap:true });
    }
    // key insights: what the gaps mean and what sits behind them, most critical first
    const RX = 7.85, RW = 13.333 - RX - 0.5;
    eyebrow(sl, T('Key insights', 'أبرز الملاحظات'), RX, 1.38, RW, C.SKY_DK);
    let ins = s.ranked.filter(id => lvl(id) <= 2).map(id => insight(id, id === s.mapId)).filter(Boolean).slice(0, 3);
    // Economic empowerment: where people work — small businesses (ILOSTAT), shown second so it is never crowded out
    if (s.key === 'econ' && s.stats.includes('ILO.SME.U50') && opts.sme && opts.sme.under50 != null && !(R('ILO.SME.U50') || {}).stale) {
      const sm = opts.sme, micro = sm.s1_4 != null ? Math.round(sm.s1_4) : null;
      ins.splice(Math.min(1, ins.length), 0, { L: 2, head: T(`Small businesses · ${Math.round(sm.under50)}% of jobs`, `المنشآت الصغيرة · ${Math.round(sm.under50)}% من الوظائف`),
        body: T(`${Math.round(sm.under50)}% of workers are in businesses with fewer than 50 people${micro != null ? `, including ${micro}% in micro units of 1–4 people` : ''} (${sm.year}). As most people earn their living in small firms, support for their access to finance, skills and markets would reach the largest number of workers and households.`,
                `${Math.round(sm.under50)}% من العاملين في منشآت يقل عدد عامليها عن 50${micro != null ? `، منهم ${micro}% في وحدات متناهية الصغر من 1–4 أشخاص` : ''} (${sm.year}). فالمنشآت الصغيرة هي مصدر رزق معظم الناس، لذا يصل التمويل والمهارات والنفاذ إلى الأسواق لها إلى أكبر عدد من الوظائف والأسر.`) });
      ins = ins.slice(0, 3);
    }
    // Education: where almost every child is in school, say so — the gaps are then in quality and funding, not access
    if (s.key === 'education' && lvl('uis:ROFST.1.CP') === 3 && lvl('uis:ROFST.2.CP') !== 0 && lvl('uis:ROFST.2.CP') !== 1) {
      const o1 = R('uis:ROFST.1.CP'), o2 = R('uis:ROFST.2.CP'), n = R('SE.PRM.UNER');
      ins.push({ L: 3, head: T('Almost every child is in school', 'معظم الأطفال ملتحقون بالمدرسة'),
        body: T(`Only ${valShort('uis:ROFST.1.CP')} of primary-age children${n && !n.stale ? ` (${valShort('SE.PRM.UNER')})` : ''}${o2 ? ` and ${valShort('uis:ROFST.2.CP')} of lower-secondary-age adolescents` : ''} are out of school (${o1.y}), so the priority is the quality and funding of schooling rather than access.`,
                `لا تتجاوز نسبة الأطفال في سن المرحلة الابتدائية خارج المدرسة ${valShort('uis:ROFST.1.CP')}${n && !n.stale ? ` (${valShort('SE.PRM.UNER')} طفل)` : ''}${o2 ? `، و${valShort('uis:ROFST.2.CP')} في سن المرحلة الإعدادية` : ''} (${o1.y})، لذا تكمن الأولوية في جودة التعليم وتمويله لا في الالتحاق.`) });
      ins = ins.slice(0, 3);
    }
    // Energy: a connected economy still running mostly on fossil fuels — the case for renewable power (structural, not a benchmark rating)
    if (s.key === 'energy' && fossilHeavy()) {
      const rn = R('EG.FEC.RNEW.ZS'), pc = Math.round(rn.v);
      // which renewables the electricity actually comes from (power_mix.json), e.g. "mostly hydropower (7%) and bioenergy (6%); solar and wind together 0.5%"
      let mix = '';
      if (opts.power) {
        const pw = opts.power, fmt = v => (v < 1 ? v.toFixed(1) : Math.round(v)) + '%';
        const ren = POWER_SRC.filter(x => x[4] && pw[x[0]] != null).map(([k, , en, a]) => ({ v: pw[k], n: T(en.toLowerCase(), a), k })).sort((a, b) => b.v - a.v);
        const tot = ren.reduce((t, x) => t + x.v, 0), sw = (pw.solar || 0) + (pw.wind || 0), main = ren.filter(x => x.v >= 1 && x.k !== 'solar' && x.k !== 'wind').slice(0, 2);
        mix = T(` In electricity, renewables are ${fmt(tot)} (${pw.year})` + (main.length ? `, mostly ${andList(main.map(x => `${x.n} (${fmt(x.v)})`))}` : '') + `; solar and wind together provide ${fmt(sw)}.`,
                ` وفي الكهرباء تبلغ حصة المتجددة ${fmt(tot)} (${pw.year})` + (main.length ? `، معظمها من ${andList(main.map(x => `${x.n} (${fmt(x.v)})`))}` : '') + `، بينما توفر الشمس والرياح معاً ${fmt(sw)}.`);
      }
      ins = ins.concat([{ L: 2, head: T(`High dependence on fossil fuels · renewables ${pc}% of energy use`, `طاقة تعتمد على الوقود الأحفوري · المتجددة ${pc}% من الاستهلاك`),
        body: T(`Renewables supply only ${pc}% of final energy use (${rn.y}), so the economy runs mainly on coal, oil and gas.`, `لا توفر الطاقة المتجددة سوى ${pc}% من الاستهلاك النهائي للطاقة (${rn.y})، لذا يعتمد الاقتصاد أساساً على الفحم والنفط والغاز.`) + mix
          + T(' This exposes the economy to fuel-price volatility and import costs. With most of the population already connected, the priority is cleaner supply; solar, wind and geothermal power are now among the lowest-cost sources of new generation.',
              ' وهذا يعرّضه لتقلبات أسعار الوقود وفواتير الاستيراد؛ ومع اتصال معظم السكان بالكهرباء، تكون الخطوة التالية إمدادات أنظف، فالطاقة الشمسية والرياح والحرارية الجوفية باتت من أرخص مصادر الطاقة الجديدة.') }]).slice(0, 3);
    }
    // Trade: the products traded (UN Comtrade, HS chapters) — top export and import groups, and what they mean
    const prod = s.key === 'trade' && opts.products && opts.products.exports ? opts.products : null;
    if (prod) {
      const hs = c => (typeof HS2 !== 'undefined' && HS2[c]) ? T(HS2[c][0], HS2[c][1]) : c;
      const lc = t => ar ? t : t.charAt(0).toLowerCase() + t.slice(1);
      const list = side => side.top.slice(0, 3).map(([c, v]) => `${lc(hs(c))} ${Math.round(v)}%`).join(T(', ', '، '));
      const ex = prod.exports, im = prod.imports, top1 = ex.top[0];
      let so = '';
      if (top1 && top1[1] >= 40) so = T(` One product group, ${lc(hs(top1[0]))}, earns ${Math.round(top1[1])}% of export income, so export earnings are highly exposed to movements in its world price.`,
                                        ` تجلب مجموعة منتجات واحدة (${hs(top1[0])}) ${Math.round(top1[1])}% من إيرادات التصدير، لذا تتقلب الإيرادات مع سعرها العالمي.`);
      else if (ex.fuel + ex.mining >= 50) so = T(` Fuels, minerals and metals make up ${Math.round(ex.fuel + ex.mining)}% of exports, so export earnings depend on commodity prices.`,
                                                 ` يشكّل الوقود والمعادن ${Math.round(ex.fuel + ex.mining)}% من الصادرات، لذا تتبع الإيرادات أسعار السلع الأولية.`);
      else if (ex.food >= 40) so = T(` Agricultural and food products account for ${Math.round(ex.food)}% of exports, so export earnings depend on harvests and weather conditions.`,
                                     ` تشكّل المنتجات الزراعية والغذائية ${Math.round(ex.food)}% من الصادرات، لذا يتحدد دخل التصدير بالمحاصيل والطقس.`);
      if (im && im.food >= 15) so += T(` Food is ${Math.round(im.food)}% of imports, so changes in world food prices directly affect domestic food security.`,
                                       ` ويشكّل الغذاء ${Math.round(im.food)}% من الواردات، لذا تنعكس أسعار الغذاء العالمية مباشرة على الأمن الغذائي المحلي.`);
      ins.unshift({ L: 2, head: T('Main products traded', 'أبرز المنتجات المتبادلة'),
        body: T(`Exports (${F.bigMoney({ v: ex.total })}, ${ex.year}): ${list(ex)}.`, `الصادرات (${F.bigMoney({ v: ex.total })}، ${ex.year}): ${list(ex)}.`)
          + (im ? T(` Imports (${F.bigMoney({ v: im.total })}): ${list(im)}.`, ` الواردات (${F.bigMoney({ v: im.total })}): ${list(im)}.`) : '') + so });
      ins = ins.slice(0, 3);
    }
    // Trade: what the export base looks like (manufactured vs food share) — only when the product breakdown is not available
    if (s.key === 'trade' && !prod) {
      const m = R('TX.VAL.MANF.ZS.UN'), fd = R('TX.VAL.FOOD.ZS.UN'), tp = opts.trade && opts.trade.exports;
      const narrow = (m && !m.stale && m.v < 30) || (fd && !fd.stale && fd.v >= 40);
      if (narrow) {
        const mk = tp && tp.top.length ? T(' Main markets: ', ' أبرز الأسواق: ') + andList(tp.top.slice(0, 3).map(x => x.name)) + '.' : '';
        ins = ins.concat([{ L: 2, head: T('Narrow export base', 'قاعدة صادرات ضيقة'),
          body: T(`Manufactured goods are ${m ? Math.round(m.v) + '%' : 'a small share'} of exports${fd ? ` and food ${Math.round(fd.v)}%` : ''}, so export earnings depend on a small number of primary products and are exposed to world prices and weather conditions.`,
                  `تشكّل السلع المصنّعة ${m ? Math.round(m.v) + '%' : 'نسبة صغيرة'} من الصادرات${fd ? ` والأغذية ${Math.round(fd.v)}%` : ''}، لذا تعتمد الإيرادات على عدد قليل من المنتجات الأولية وتتقلب مع الأسعار العالمية والطقس.`) + mk }]).slice(0, 3);
      }
    }
    // Trade: where the barriers to trade are (Trade Barrier Index pillars) and what they mean — the "so what"
    if (s.key === 'trade' && TBI) {
      const PIL = { tariffs:['tariffs','التعريفات الجمركية'], ntb:['non-tariff barriers','الحواجز غير الجمركية'], services:['barriers to services trade','قيود تجارة الخدمات'], facilitation:['trade facilitation gaps','فجوات تيسير التجارة'] };
      const SV = { professional:['professional','المهنية'], financial:['financial','المالية'], telecom:['telecoms','الاتصالات'], construction:['construction','الإنشاءات'], transportation:['transport','النقل'], retail:['retail','التجزئة'], entertainment:['audiovisual','السمعية البصرية'] };
      const band = r => r <= 41 ? T('low', 'منخفضة') : r <= 81 ? T('moderate', 'متوسطة') : T('high', 'مرتفعة');
      const keys = ['tariffs', 'ntb', 'services', 'facilitation'].filter(k => TBI[k]);
      const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
      const parts = keys.map(k => T(`${PIL[k][0]} ${band(TBI[k][1]).toLowerCase()} (${ord(TBI[k][1])})`, `${PIL[k][1]} ${band(TBI[k][1])} (المرتبة ${TBI[k][1]} من 122)`));
      const sub = TBI.sub || {}, svc = Object.keys(SV).filter(k => sub[k] != null).sort((a, b) => sub[b] - sub[a]).slice(0, 3);
      const worst = keys.slice().sort((a, b) => TBI[b][1] - TBI[a][1])[0];
      const SO = {
        services: [`Restrictions are highest on ${andList(svc.map(k => SV[k][0]))} services, which raises costs for exporters and deters investment in logistics and digital services.`,
                   `القيود أشدّ على الخدمات ${andList(svc.map(k => SV[k][1]))}، وهي ترفع التكاليف على كل مصدّر وتحدّ من الاستثمار في الخدمات التي تعتمد عليها الموانئ والمراكز اللوجستية والأعمال الرقمية، لذا يبقى فتح تجارة الخدمات الرافعة الأهم.`],
        facilitation: ['Slow, costly border procedures and weak logistics add to the cost of every shipment, which hurts time-sensitive exports and links to regional supply chains.',
                       'تضيف الإجراءات الحدودية البطيئة والمكلفة وضعف الخدمات اللوجستية إلى كلفة كل شحنة، مما يضر بالصادرات الحساسة للوقت وبالارتباط بسلاسل الإمداد الإقليمية.'],
        ntb: ['Licensing, standards and quotas, more than tariffs, keep goods out, so reform has to target procedures rather than tariff rates alone.',
              'تحدّ التراخيص والمواصفات والحصص من دخول السلع أكثر من التعريفات، لذا ينبغي أن يستهدف الإصلاح الإجراءات لا معدلات التعريفة وحدها.'],
        tariffs: ['High tariffs raise the cost of imported inputs and everyday goods and limit integration into regional markets.',
                  'ترفع التعريفات المرتفعة كلفة المدخلات المستوردة والسلع اليومية وتحدّ من الاندماج في الأسواق الإقليمية.'] };
      const prev = TBI.prev && TBI.prev['2023'], trend = prev != null && Math.abs(TBI.tbi[0] - prev) >= 0.05
        ? T(` Score ${TBI.tbi[0] > prev ? 'up' : 'down'} from ${prev.toFixed(2)} in 2023.`, ` و${TBI.tbi[0] > prev ? 'ارتفعت' : 'انخفضت'} الحواجز منذ 2023 (من ${prev.toFixed(2)} إلى ${TBI.tbi[0].toFixed(2)}).`) : '';
      const item = { L: TBI[worst][1] > 81 ? 1 : 2, head: T(`Barriers to trade · ranked ${TBI.tbi[1]} of 122`, `الحواجز أمام التجارة · المرتبة ${TBI.tbi[1]} من 122`),
        body: T(`Of 122 countries: ${andList(parts)}.`, `بين 122 دولة: ${andList(parts)}.`) + trend + ' ' + T(SO[worst][0], SO[worst][1]) };
      const pi = ins.findIndex(x => x.head === T('Main products traded', 'أبرز المنتجات المتبادلة'));
      ins.splice(pi >= 0 ? pi + 1 : 0, 0, item);
      ins = ins.slice(0, opts.trade && (opts.trade.exports || opts.trade.imports) ? 2 : 3);   // leave room for the trading partners below
    }
    let y = 1.7;
    if (!ins.length) {
      const msg = s.level === 3 ? T('Key indicators meet their benchmarks. The priority is to sustain these gains and to reach communities that have not yet benefited.',
                                    'تحقق المؤشرات الرئيسية معاييرها. والأولوية هي الحفاظ على هذه المكاسب والوصول إلى المجتمعات التي لا تزال متأخرة.')
                                : T('There is not enough current data to analyse this sector. A field assessment is recommended before programming in this sector.',
                                    'لا تتوفر بيانات حديثة كافية لتحليل هذا القطاع، ويلزم إجراء تقييم ميداني قبل البرمجة فيه.');
      const mh = textH(msg, RW, 9.6);
      sl.text(msg, { x:RX, y, w:RW, h:mh, fontFace:BODY, fontSize:9.6, color:C.INK, valign:'top', wrap:true });
      y += mh + 0.25;   // anything placed below (e.g. trading partners) starts under the message
    }
    ins.forEach(it => {
      const bh = textH(it.body, RW - 0.2, 9.6), hh = Math.max(0.34, textH(it.head, RW - 0.2, 10) + 0.04), total = hh + bh;
      if (y + total > 6.8) return;   // leave room for the colour key
      sl.shape(p.ShapeType.rect, { x:RX, y, w:0.05, h:total, fill:{ color:SEV.fill[it.L] }, line:{ type:'none' } });
      sl.text(it.head, { x:RX + 0.18, y, w:RW - 0.2, h:hh, fontFace:HEAD, fontSize:11.5, bold:true, color:C.INK, valign:'top', wrap:true });
      sl.text(it.body, { x:RX + 0.18, y:y + hh, w:RW - 0.2, h:bh, fontFace:BODY, fontSize:9.6, color:C.INK, valign:'top', wrap:true });
      y += total + 0.2;
    });
    // Energy: electricity generation by source (Ember via Our World in Data), under the insights — renewables first
    if (s.key === 'energy' && opts.power && y + 1.75 <= 6.8) {
      const pw = opts.power, items = POWER_SRC.filter(([k]) => pw[k] != null && pw[k] >= 0.05).map(([k, c, en, a, ren]) => ({ v: pw[k], c, n: T(en, a), ren }));
      const renTot = items.filter(i => i.ren).reduce((t, i) => t + i.v, 0);
      eyebrow(sl, T('Electricity generation by source', 'توليد الكهرباء حسب المصدر'), RX, y, RW, C.SKY_DK);
      sl.text(T(`Share of electricity generated, ${pw.year} · renewables ${Math.round(renTot)}%`, `الحصة من الكهرباء المولّدة، ${pw.year} · المتجددة ${Math.round(renTot)}%`),
        { x:RX, y:y + 0.22, w:RW, h:0.2, fontFace:BODY, fontSize:7.4, color:C.FAINT });
      let bx = RX; const tot = items.reduce((t, i) => t + i.v, 0) || 100;   // stacked bar, scaled to the reported total
      items.forEach(i => { const w = RW * i.v / tot; if (w > 0.005) sl.shape(p.ShapeType.rect, { x:bx, y:y + 0.46, w, h:0.2, fill:{ color:i.c }, line:{ type:'none' } }); bx += w; });
      const half = Math.ceil(items.length / 2), lw = (RW - 0.2) / 2;
      items.forEach((i, k) => {
        const lx = RX + (k < half ? 0 : lw + 0.2), ly = y + 0.78 + (k % half) * 0.21;
        sl.shape(p.ShapeType.rect, { x:lx, y:ly + 0.05, w:0.12, h:0.11, fill:{ color:i.c }, line:{ type:'none' } });
        sl.text(i.n, { x:lx + 0.18, y:ly, w:lw - 0.75, h:0.2, fontFace:BODY, fontSize:8, color:C.INK, valign:'middle' });
        sl.text((i.v < 1 ? i.v.toFixed(1) : Math.round(i.v)) + '%', { x:lx + lw - 0.55, y:ly, w:0.55, h:0.2, fontFace:BODY, fontSize:8, bold:true, color:C.INK, align:'right', valign:'middle' });
      });
    }
    // Trade: main trading partners (World Bank WITS / UN Comtrade), under the insights
    if (s.key === 'trade' && opts.trade && (opts.trade.exports || opts.trade.imports) && y + 1.75 <= 6.8) {
      const cols = [[T('Top export markets', 'أبرز أسواق التصدير'), opts.trade.exports], [T('Top import sources', 'أبرز مصادر الاستيراد'), opts.trade.imports]].filter(c => c[1]);
      const cw2 = (RW - 0.2 * (cols.length - 1)) / cols.length;
      cols.forEach(([title, side], ci) => {
        const cx = RX + ci * (cw2 + 0.2);
        eyebrow(sl, title, cx, y, cw2, C.SKY_DK);
        sl.text(T('Share of goods trade, ', 'الحصة من تجارة السلع، ') + side.year + (side.mirror ? T(' · as reported by partners', ' · وفق بيانات الشركاء') : ''), { x:cx, y:y + 0.22, w:cw2, h:0.18, fontFace:BODY, fontSize:7, color:C.FAINT });
        side.top.forEach((pt, i) => {
          const ry = y + 0.44 + i * 0.25, nw = cw2 * 0.6, bx = cx + nw, bw = cw2 - nw - 0.5;
          sl.text(pt.name, { x:cx, y:ry, w:nw - 0.05, h:0.22, fontFace:BODY, fontSize:7.8, color:C.INK, valign:'middle' });
          sl.shape(p.ShapeType.rect, { x:bx, y:ry + 0.07, w:bw, h:0.09, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
          sl.shape(p.ShapeType.rect, { x:bx, y:ry + 0.07, w:Math.max(0.03, bw * Math.min(1, pt.share / 50)), h:0.09, fill:{ color:C.SKY }, line:{ type:'none' } });
          sl.text(pt.share.toFixed(1) + '%', { x:bx + bw + 0.04, y:ry, w:0.46, h:0.22, fontFace:BODY, fontSize:7.8, bold:true, color:C.INK, valign:'middle', align:'right' });
        });
      });
      // the UAE as a trading partner: rank and share on each side, e.g. "2nd-largest import source (11.5%)"
      const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
      const ex = opts.trade.exports && opts.trade.exports.uae, im = opts.trade.imports && opts.trade.imports.uae;
      const parts = [ex ? T(`${ord(ex.rank)}-largest export market (${ex.share.toFixed(1)}%)`, `المرتبة ${ex.rank} بين أسواق التصدير (${ex.share.toFixed(1)}%)`) : null,
                     im ? T(`${ord(im.rank)}-largest import source (${im.share.toFixed(1)}%)`, `المرتبة ${im.rank} بين مصادر الاستيراد (${im.share.toFixed(1)}%)`) : null].filter(Boolean);
      if (parts.length && y + 1.98 <= 6.8) {
        const uy = y + 0.44 + 5 * 0.25 + 0.06;
        sl.shape(p.ShapeType.rect, { x:RX, y:uy, w:RW, h:0.26, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
        sl.text([{ text:T('UAE  ', 'الإمارات  '), options:{ bold:true, color:C.GOLD } }, { text:parts.join('  ·  '), options:{ color:C.INK } }],
          { x:RX + 0.1, y:uy, w:RW - 0.2, h:0.26, fontFace:BODY, fontSize:8, valign:'middle' });
      }
    }
    const srcs = [...new Set(s.ids.map(id => SRC[id]).filter(Boolean).flatMap(x => x.split(' · ')))].slice(0, 5).map(srcTxt).join(' · ');
    foot(sl, srcs + ' · ' + DATE);
  }); subSlide(s); if (PK && PK.atlas && PK.built) PK.atlas.filter(pg => pg.after === s.key).forEach(atlasPage); });

  // ══ GOVERNORATE ATLAS (country pack) — two maps per slide, each with legend, the areas of greatest need and a reading ══
  if (PK && PK.atlas && PK.built) PK.atlas.filter(pg => !pg.after).forEach(atlasPage);   // pages not tied to a sector

  // ══ FOCUS AREAS — e.g. Al Aqabah in the Jordan report (focus_areas.js): overview · sectors and priority needs ══
  (opts.focus || []).forEach(a => {
    const AN = T(a.name[0], a.name[1]), tx = v => T(v[0], v[1]);
    const SRC = tx(a.sources) + ' · ' + DATE;
    const EB = T('Focus area', 'منطقة تركيز');
    // heading + text bullets: "Heading: text", heading in gold-bold, sized to their content; returns the next y
    const headed = (sl, items, x, y, w, size) => {
      items.forEach(([h, t]) => {
        const txt = tx(t), th = textH(tx(h) + ': ' + txt, w - 0.22, size);
        sl.shape(p.ShapeType.ellipse, { x:x + 0.02, y:y + 0.07, w:0.08, h:0.08, fill:{ color:C.GOLD }, line:{ type:'none' } });
        sl.text([{ text:tx(h) + T(': ', ': '), options:{ bold:true, color:C.INK } }, { text:txt, options:{ color:C.INK } }],
          { x:x + 0.22, y, w:w - 0.22, h:th, fontFace:BODY, fontSize:size, valign:'top', wrap:true });
        y += th + 0.08;
      });
      return y;
    };
    // 1 · overview: the area on the country map, key facts, what it is, 2026 announcements
    S.push(() => {
      const sl = newSlide(C.WHITE);
      head(sl, EB, AN, tx(a.tagline));
      const M = DK.MAP_SLOTS.focus, mx = 0.5, my = 1.68;
      mapTitle(sl, a.mapTitle ? tx(a.mapTitle) : T(`${a.name[0]} governorate within ${NAME}`, `محافظة ${a.name[1]} ضمن ${NAME}`), '', mx, M.w);
      if (a.mapData) sl.image({ data:a.mapData, x:mx, y:my, w:M.w, h:M.h });
      else { sl.shape(p.ShapeType.rect, { x:mx, y:my, w:M.w, h:M.h, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
        sl.text(T('Map unavailable', 'الخريطة غير متاحة'), { x:mx, y:my + M.h / 2 - 0.2, w:M.w, h:0.4, fontFace:BODY, fontSize:11, color:C.FAINT, align:'center' }); }
      const RX = 5.45, RW = 13.333 - RX - 0.5, n = a.facts.length, gap = 0.14, cw = (RW - gap * (n - 1)) / n;
      a.facts.forEach(([v, l, s], i) => {
        const x = RX + i * (cw + gap), y = 1.35, h = 1.32;
        sl.shape(p.ShapeType.rect, { x, y, w:cw, h, fill:{ color:C.CARD }, line:{ type:'none' } });
        sl.shape(p.ShapeType.rect, { x, y, w:cw, h:0.05, fill:{ color:C.GOLD }, line:{ type:'none' } });
        sl.text(Array.isArray(v) ? tx(v) : v, { x:x + 0.12, y:y + 0.1, w:cw - 0.24, h:0.4, fontFace:HEAD, fontSize:18, bold:true, color:C.INK, valign:'middle', fit:'shrink' });
        sl.text(tx(l), { x:x + 0.12, y:y + 0.48, w:cw - 0.24, h:0.3, fontFace:BODY, fontSize:7.6, bold:true, color:C.INK, valign:'top', wrap:true });
        sl.text(tx(s), { x:x + 0.12, y:y + 0.8, w:cw - 0.24, h:0.5, fontFace:BODY, fontSize:6.4, color:C.MUTE, valign:'top', wrap:true });
      });
      eyebrow(sl, T('Overview', 'نظرة عامة'), RX, 2.8, RW, C.SKY_DK);
      let y = bullets(sl, a.overview.map(tx), RX, 3.08, RW, C.GOLD, 8.8);
      if (a.news && a.news.length) {
        y += 0.06;
        // the largest font (8.2 down to 7) at which the announcements fit the box with a clear bottom margin
        const room = 6.98 - y - 0.38 - 0.16;
        const need = sz => a.news.reduce((t, [h, b]) => t + textH(tx(h) + ': ' + tx(b), RW - 0.54, sz) + 0.08, 0);
        const fsz = [8.2, 7.8, 7.4, 7].find(sz => need(sz) <= room) || 7;
        sl.shape(p.ShapeType.rect, { x:RX, y, w:RW, h:6.98 - y, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
        eyebrow(sl, a.newsTitle ? tx(a.newsTitle) : T('Announced in 2026', 'إعلانات عام 2026'), RX + 0.16, y + 0.1, RW - 0.32, C.SKY_DK);
        headed(sl, a.news, RX + 0.16, y + 0.38, RW - 0.32, fsz);
      }
      foot(sl, SRC);
    });
    // 1a · existing UAE projects in and around the area
    if (a.uae) S.push(() => projectsSlide(a.uae, EB, AN, T('existing UAE projects', 'المشاريع الإماراتية القائمة'), T('UAE projects in and around ' + a.name[0], 'المشاريع الإماراتية في ' + a.name[1] + ' ومحيطها')));
    // 1b · sector by sector (country pack): how the area performs in each of the eight sectors
    const ORDER = { gap:0, mixed:1, strength:2 };   // greatest need first
    const FS = PK && PK.focusSectors && PK.focusSectors[a.key] && PK.focusSectors[a.key].slice().sort((x, y) => ORDER[x[1]] - ORDER[y[1]]);
    if (FS) S.push(() => {
      const sl = newSlide(C.WHITE);
      head(sl, EB, AN, T('sector by sector', 'قطاعاً بقطاع'));
      const RATE = { strength:[SEV.fill[3], SEV.onFill[3], T('Strength', 'نقطة قوة')], mixed:[SEV.fill[2], SEV.onFill[2], T('Mixed', 'أداء متباين')], gap:[SEV.fill[1], SEV.onFill[1], T('Gap', 'فجوة')] };
      const cw = (12.33 - 0.3) / 2, ch = 1.24;
      FS.forEach(([name, rate, txt], i) => {
        const x = 0.5 + (i % 2) * (cw + 0.3), y = 1.38 + Math.floor(i / 2) * (ch + 0.1), R0 = RATE[rate];
        sl.shape(p.ShapeType.rect, { x, y, w:cw, h:ch, fill:{ color:C.CARD }, line:{ type:'none' } });
        sl.shape(p.ShapeType.rect, { x, y, w:0.06, h:ch, fill:{ color:R0[0] }, line:{ type:'none' } });
        sl.text(tx(name), { x:x + 0.22, y:y + 0.1, w:cw - 1.6, h:0.3, fontFace:HEAD, fontSize:12, bold:true, color:C.INK, valign:'middle' });
        sl.shape(p.ShapeType.roundRect, { x:x + cw - 1.32, y:y + 0.13, w:1.15, h:0.22, rectRadius:0.06, fill:{ color:R0[0] }, line:{ type:'none' } });
        sl.text(ar ? R0[2] : R0[2].toUpperCase(), { x:x + cw - 1.32, y:y + 0.13, w:1.15, h:0.22, fontFace:BODY, fontSize:7.2, bold:true, color:R0[1], align:'center', valign:'middle' });
        sl.text(tx(txt), { x:x + 0.22, y:y + 0.44, w:cw - 0.4, h:ch - 0.5, fontFace:BODY, fontSize:10.2, color:C.INK, valign:'top', wrap:true });
      });
      foot(sl, tx(a.sources) + ' · ' + DATE);
    });
    // 2 · key sectors and the priority needs
    S.push(() => {
      const sl = newSlide(C.WHITE);
      head(sl, EB, AN, T('key sectors and priority needs', 'أبرز القطاعات والاحتياجات ذات الأولوية'));
      sl.shape(p.ShapeType.rect, { x:0.5, y:1.35, w:12.33, h:0.62, fill:{ color:C.GOLD_PALE }, line:{ type:'none' } });
      sl.shape(p.ShapeType.rect, { x:0.5, y:1.35, w:0.06, h:0.62, fill:{ color:C.GOLD }, line:{ type:'none' } });
      sl.text(tx(a.verdict), { x:0.72, y:1.38, w:11.95, h:0.56, fontFace:BODY, fontSize:10.2, color:C.INK, valign:'middle', wrap:true });
      const LW = 5.75, RX = 0.5 + LW + 0.4, RW = 13.333 - RX - 0.5;
      eyebrow(sl, T('Key sectors', 'أبرز القطاعات'), 0.5, 2.22, LW, C.SKY_DK);
      headed(sl, a.sectors, 0.5, 2.6, LW, 10.4);
      eyebrow(sl, T('Priority needs', 'الاحتياجات ذات الأولوية'), RX, 2.22, RW, C.SKY_DK);
      let y = 2.55;
      a.needs.forEach((t, i) => {
        const txt = tx(t), th = textH(txt, RW - 0.45, 10.4);
        sl.shape(p.ShapeType.ellipse, { x:RX, y:y + 0.01, w:0.28, h:0.28, fill:{ color:C.NAVY }, line:{ type:'none' } });
        sl.text(String(i + 1), { x:RX, y:y + 0.01, w:0.28, h:0.28, fontFace:BODY, fontSize:9, bold:true, color:C.WHITE, align:'center', valign:'middle' });
        sl.text(txt, { x:RX + 0.45, y, w:RW - 0.45, h:th, fontFace:BODY, fontSize:10.4, color:C.INK, valign:'top', wrap:true });
        y += th + 0.2;
      });
      foot(sl, SRC);
    });
  });

  // ══ RECOMMENDATIONS (country pack) — priorities, where to target, investment opportunities ══
  if (PK && PK.recommendations) S.push(() => {
    const sl = newSlide(C.WHITE), RC = PK.recommendations;
    head(sl, T('Recommendations', 'التوصيات'), NAME, T('priorities, where to target and investment opportunities', 'الأولويات ومناطق الاستهداف وفرص الاستثمار'));
    const LW = 7.85, RX = 0.5 + LW + 0.35, RW = 13.333 - RX - 0.5;
    eyebrow(sl, T('Development priorities', 'أولويات التنمية'), 0.5, 1.38, LW, C.SKY_DK);
    let y = 1.72;
    RC.priorities.forEach(([h, t], i) => {
      const txt = tx(t), th = textH(txt, LW - 0.5, 11);
      sl.shape(p.ShapeType.ellipse, { x:0.5, y, w:0.32, h:0.32, fill:{ color:C.NAVY }, line:{ type:'none' } });
      sl.text(String(i + 1), { x:0.5, y, w:0.32, h:0.32, fontFace:BODY, fontSize:10, bold:true, color:C.WHITE, align:'center', valign:'middle' });
      sl.text(tx(h), { x:1.0, y:y - 0.02, w:LW - 0.5, h:0.32, fontFace:HEAD, fontSize:13.5, bold:true, color:C.INK, valign:'middle' });
      sl.text(txt, { x:1.0, y:y + 0.34, w:LW - 0.5, h:th, fontFace:BODY, fontSize:11, color:C.INK, valign:'top', wrap:true });
      y += 0.34 + th + 0.3;
    });
    const invH = RC.investment.reduce((s, t) => s + textH(tx(t), RW - 0.62, 11) + 0.08, 0) + 0.8;
    sl.shape(p.ShapeType.rect, { x:RX, y:1.38, w:RW, h:invH, fill:{ color:C.SKY_PALE }, line:{ type:'none' } });
    eyebrow(sl, T('Investment opportunities', 'فرص الاستثمار'), RX + 0.2, 1.5, RW - 0.4, C.SKY_DK);
    bullets(sl, RC.investment.map(tx), RX + 0.2, 1.86, RW - 0.4, C.GOLD, 11);
    foot(sl, tx(RC.sources) + ' · ' + DATE);
  });

  // ══ 11 · METHOD & SOURCES ══
  S.push(() => {
    const sl = newSlide(C.NAVY);
    sl.text(T('METHOD & SOURCES', 'المنهجية والمصادر'), { x:0.6, y:0.6, w:9, h:0.3, fontFace:BODY, fontSize:10, bold:true, color:C.GOLD_LT, charSpacing:2.6 });
    sl.text(NAME, { x:0.57, y:0.95, w:12, h:0.9, fontFace:HEAD, fontSize:38, bold:true, color:C.WHITE });
    sl.shape(p.ShapeType.rect, { x:0.6, y:1.95, w:0.9, h:0.035, fill:{ color:C.GOLD }, line:{ type:'none' } });
    const blocks = [
      [T('How ratings work', 'آلية التصنيف'), T('Each indicator is rated Severe · High concern · Moderate · On track against SDG, WHO, UNESCO and IMF reference points — the same scale used on the dashboard. A sector takes the rating of its weakest current indicator.',
        'يُصنَّف كل مؤشر (حرج · مقلق · متوسط · على المسار الصحيح) وفق مرجعيات أهداف التنمية المستدامة ومنظمة الصحة العالمية واليونسكو وصندوق النقد — وهو المقياس نفسه المستخدم في اللوحة. ويأخذ القطاع تصنيف أضعف مؤشراته الحديثة.')],
      [T('Data quality rules', 'قواعد جودة البيانات'), T(`Only figures from the last ${DK.STALE_YEARS} years are shown, rated or used in the narrative. Indicators with no recent figure, or an implausible one (e.g. 0% spending), are left off the slides and named in a "Limited data" note; nothing is estimated.`,
        `لا تُعرض ولا تُصنَّف ولا تُستخدم في السرد إلا الأرقام الصادرة خلال آخر ${DK.STALE_YEARS} سنوات. وتُستبعد المؤشرات التي لا رقم حديثاً لها أو التي رقمها غير معقول (مثل إنفاق 0%) من الشرائح وتُذكر في ملاحظة «بيانات محدودة»؛ ولا يُقدَّر أي رقم.`)],
      [T('Political situation', 'الوضع السياسي'), T('Published indices, shown as released, never recalculated: the Fragile States Index (The Fund for Peace, 0–120, higher = more fragile), the Corruption Perceptions Index (Transparency International, 0–100, higher = cleaner) and the World Bank Worldwide Governance Indicators for political stability, government effectiveness and rule of law (0–100, higher is better). Colour bands are given in the footnote on the overview slide.',
        'مؤشرات دولية منشورة تُعرض كما صدرت دون إعادة احتساب: مؤشر الدول الهشة (صندوق السلام، من 0 إلى 120، والأعلى أكثر هشاشة)، ومؤشر مدركات الفساد (منظمة الشفافية الدولية، من 0 إلى 100، والأعلى أكثر نزاهة)، ومؤشرات الحوكمة العالمية للبنك الدولي في الاستقرار السياسي وفعالية الحكومة وسيادة القانون (من 0 إلى 100، والأعلى أفضل). وتَرِد فئات الألوان في حاشية شريحة النظرة العامة.')],
      [T('Sources', 'المصادر'), [T('World Bank Open Data', 'بيانات البنك الدولي المفتوحة'), T('World Bank Worldwide Governance Indicators', 'مؤشرات الحوكمة العالمية'),
        T('The Fund for Peace — Fragile States Index', 'صندوق السلام — مؤشر الدول الهشة'), T('Transparency International — Corruption Perceptions Index', 'منظمة الشفافية الدولية — مؤشر مدركات الفساد'), 'IMF', 'WHO', 'UN IGME (UNICEF/WHO)', 'UNESCO UIS', 'FAO', 'WHO/UNICEF JMP', 'IEA', T('ILO and ILOSTAT labour force surveys (jobs by business size)', 'منظمة العمل الدولية ومسوح القوى العاملة (الوظائف حسب حجم المنشأة)'),
        T('World Bank Global Findex, Enterprise Surveys and Logistics Performance Index', 'مؤشر الشمول المالي ومسوح المؤسسات ومؤشر الأداء اللوجستي للبنك الدولي'),
        T('UN Comtrade (products and trading partners)', 'قاعدة بيانات الأمم المتحدة لإحصاءات التجارة (المنتجات والشركاء التجاريون)'), T('Ember via Our World in Data (electricity by source)', 'مركز إمبر للطاقة عبر منصة «عالمنا في البيانات» (الكهرباء حسب المصدر)'),
        T('The DHS Program (regional maps)', 'برنامج المسوح الديموغرافية والصحية DHS (الخرائط حسب المنطقة)'), T('Natural Earth (borders and capitals)', 'ناتشورال إيرث (الحدود والعواصم)'),
        T('Wikidata and desk research of October 2026 (heads of state and government, terms of office)', 'ويكي بيانات وبحث مكتبي في أكتوبر 2026 (رؤساء الدول والحكومات ومدد الولاية)')].map(x => ar ? srcTxt(x) : x).join(' · ') +
        T(` — World Bank figures retrieved live when this report was built (${DATE}); the other datasets are refreshed monthly.`, ` — استُرجعت أرقام البنك الدولي مباشرة عند إعداد هذا التقرير (${DATE})، وتُحدَّث مجموعات البيانات الأخرى شهرياً.`)],
    ];
    blocks.forEach(([h, t], i) => {
      const x = 0.6 + (i % 2) * 6.2, y = 2.35 + Math.floor(i / 2) * 2.1;
      sl.text(ar ? h : h.toUpperCase(), { x, y, w:5.8, h:0.26, fontFace:BODY, fontSize:9.5, bold:true, color:C.GOLD_LT, charSpacing:1.6 });
      sl.text(t, { x, y:y + 0.32, w:5.8, h: i === blocks.length - 1 ? 2.3 : 1.5, fontFace:BODY, fontSize:10.5, color:'E6EEF5', valign:'top', wrap:true });
    });
    foot(sl, T('Country Needs Dashboard · ', 'لوحة احتياجات الدول · ') + DATE, true);
  });

  TOTAL = S.length;
  S.forEach(fn => fn());
  if (opts.output === 'blob') return p.write({ outputType:'blob' });
  return p.writeFile({ fileName: opts.fileName || `${country.replace(/\s+/g, '_')}_Country_Assessment.pptx` });
}

if (typeof window !== 'undefined') window.buildCountryDeck = buildCountryDeck;
if (typeof module !== 'undefined' && module.exports) module.exports = { buildCountryDeck };
