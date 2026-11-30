/* focus_areas.js — sub-national "focus areas" added to a country's report (English + Arabic).
 * A focus area is marked on the report's country map and gets two slides after the sector slides:
 *   1 · overview — area map, key facts, what the area is, and recent announcements
 *   2 · sectors and priority needs — key sectors as bullets, then where support is needed
 * Content is researched and dated (asOf): review it when the sources update. `dhs` names the area as it
 * appears in data/subnational/{ISO3}.json (survey figures cited in the text come from there).
 * Every text is [English, Arabic]; a sector or announcement is [[heading EN, AR], [text EN, AR]].
 */
'use strict';
const FOCUS_AREAS = {
  Jordan: [{
    key: 'aqaba',
    name: ['Al Aqabah', 'العقبة'],
    ll: [29.532, 35.006],                       // Aqaba city
    labelSide: 'left',                          // name to the left of the point on the country map (Ad Disah sits just east)
    dhs: 'Aqaba',                               // governorate name in the DHS survey file
    asOf: '2026-11',
    tagline: ["Jordan's gateway to the Red Sea", 'بوابة الأردن على البحر الأحمر'],
    facts: [
      ['188,160', ['Population (2015 census)', 'عدد السكان (تعداد 2015)'], ['Aqaba governorate · new census due 2026', 'محافظة العقبة · تعداد جديد في 2026']],
      ['17.3%', ['Unemployment, 2024', 'معدل البطالة، 2024'], ['Lowest of the 12 governorates (national 21.4%)', 'الأدنى بين المحافظات الاثنتي عشرة (الوطني 21.4%)']],
      [['1.0M TEU', '1.0 مليون حاوية'], ['Containers handled, 2025', 'الحاويات المناولة، 2025'],
       ['TEU = twenty-foot equivalent unit, the standard container size · up 22% on 2024', 'وحدة مكافئة لحاوية بطول عشرين قدماً · بزيادة 22% عن 2024']],
      ['61,000', ['Jobs in the economic zone', 'الوظائف في المنطقة الاقتصادية'], ['ASEZA, 2025 · 10,000+ private-sector jobs since 2018', 'سلطة المنطقة، 2025 · أكثر من 10,000 وظيفة في القطاع الخاص منذ 2018']],
    ],
    overview: [
      ["Jordan's only seaport and its gateway to the Red Sea, carrying most of the country's sea trade and transit cargo for Iraq and, increasingly, Syria.",
       'الميناء البحري الوحيد في الأردن وبوابته على البحر الأحمر، ويتولى معظم تجارة المملكة البحرية وبضائع الترانزيت المتجهة إلى العراق، وبصورة متزايدة إلى سوريا.'],
      ['A special economic zone since 2001 (ASEZA), with tax and customs incentives; priority sectors are industry, IT and tourism, anchored by the Aqaba–Petra–Wadi Rum "Golden Triangle".',
       'منطقة اقتصادية خاصة منذ عام 2001 تديرها سلطة منطقة العقبة الاقتصادية الخاصة، مع حوافز ضريبية وجمركية؛ وقطاعاتها ذات الأولوية الصناعة وتقنية المعلومات والسياحة، ومحورها «المثلث الذهبي» (العقبة والبتراء ووادي رم).'],
      ["Key to solving Jordan's water scarcity: the Aqaba–Amman Water Desalination and Conveyance Project (National Water Carrier) will desalinate 300 million m³ a year at Aqaba — about 40% of the Kingdom's drinking water. Ground was broken in Aqaba on 18 November 2026; operations are due in late 2030.",
       'ركيزة لمعالجة شحّ المياه في الأردن: سيُحلّي مشروع ناقل المياه الوطني (العقبة–عمّان) 300 مليون متر مكعب سنوياً في العقبة، أي نحو 40% من مياه الشرب في المملكة. ووُضع حجر الأساس في العقبة في 18 نوفمبر 2026، ويُتوقع بدء التشغيل في أواخر 2030.'],
    ],
    news: [   // 2026 announcements involving Aqaba and Jordan's partners
      [['Jordan–EU Investment Conference, 19 Nov 2026', 'مؤتمر الاستثمار الأردني–الأوروبي، 19 نوفمبر 2026'],
       ['Aqaba Digital Hub joins the EBRD Blue Ribbon programme (€12 million loan, €3 million EU guarantee); EU backing to extend the Medusa submarine cable to Jordan.',
        'انضمام مركز العقبة الرقمي إلى برنامج «الشريط الأزرق» للبنك الأوروبي لإعادة الإعمار والتنمية (قرض 12 مليون يورو وضمان أوروبي 3 ملايين يورو)؛ ودعم أوروبي لمدّ كابل «ميدوسا» البحري إلى الأردن.']],
      [['UAE–Jordan Aqaba railway, 15 Apr 2026', 'سكة حديد العقبة بين الإمارات والأردن، 15 أبريل 2026'],
       ['About US$2.3 billion joint investment in a 360 km line from Aqaba port to the phosphate and potash mines (16 million tonnes a year).',
        'استثمار مشترك بنحو 2.3 مليار دولار في خط بطول 360 كم يربط ميناء العقبة بمناجم الفوسفات والبوتاس، بطاقة 16 مليون طن سنوياً.']],
      [['AD Ports Group concession, 5 Feb 2026', 'امتياز مجموعة موانئ أبوظبي، 5 فبراير 2026'],
       ['30-year concession to run the Aqaba Multipurpose Port (70/30 joint venture with the Aqaba Development Corporation), operating from August 2026.',
        'امتياز لمدة 30 عاماً لتشغيل ميناء العقبة متعدد الأغراض (مشروع مشترك مع شركة تطوير العقبة بنسبة 70/30)، يبدأ تشغيله في أغسطس 2026.']],
      [['Jordan–Saudi economic zones MoU, Apr 2026', 'مذكرة تفاهم أردنية–سعودية للمناطق الاقتصادية، أبريل 2026'],
       ["Agreement to develop economic zones together; Saudi Arabia was Jordan's largest investor in 2025.",
        'اتفاق على تطوير مناطق اقتصادية مشتركة؛ وكانت السعودية أكبر مستثمر في الأردن عام 2025.']],
    ],
    sectors: [
      [['Ports & logistics', 'الموانئ والخدمات اللوجستية'],
       ['Record 2025: 1.0 million TEU of containers (+22%), 15.0 million tonnes of dry bulk and 6.2 million tonnes of liquid bulk; new UAE-backed port and rail investment.',
        'عام قياسي في 2025: مليون حاوية نمطية (بزيادة 22%)، و15.0 مليون طن من السوائب الجافة، و6.2 مليون طن من السوائب السائلة؛ مع استثمارات إماراتية جديدة في الميناء وسكة الحديد.']],
      [['Water', 'المياه'],
       ['Hosts the National Water Carrier: 250 million m³ a year for Amman and 50 million for Aqaba, partly solar-powered (281 MW).',
        'تحتضن ناقل المياه الوطني: 250 مليون متر مكعب سنوياً لعمّان و50 مليوناً للعقبة، يعمل جزئياً بالطاقة الشمسية (281 ميغاواط).']],
      [['Tourism', 'السياحة'],
       ['Red Sea coast, diving and Wadi Rum (about 300,000 visitors in 2025); visitor numbers are sensitive to regional conflict.',
        'ساحل البحر الأحمر والغوص ووادي رم (نحو 300,000 زائر في 2025)؛ وتتأثر أعداد الزوار بالنزاعات الإقليمية.']],
      [['Digital', 'الاقتصاد الرقمي'],
       ['The Aqaba Digital Hub (data centre and connectivity) is expanding with EBRD and EU support.',
        'يتوسع مركز العقبة الرقمي (مركز بيانات واتصال) بدعم من البنك الأوروبي لإعادة الإعمار والتنمية والاتحاد الأوروبي.']],
      [['Jobs', 'فرص العمل'],
       ['Unemployment of 17.3% (2024) is the lowest in Jordan but still high, and higher among women and young people.',
        'تبلغ البطالة 17.3% (2024)، وهي الأدنى في الأردن لكنها لا تزال مرتفعة، وترتفع أكثر بين النساء والشباب.']],
    ],
    needs: [
      ['Child immunisation: 84% of children have all basic vaccinations, against 92% nationally — the third-lowest of the 12 governorates (2023). Outreach to mobile and migrant-worker families and remote desert communities (Wadi Rum, Al Quwayrah).',
       'تحصين الأطفال: 84% من الأطفال تلقّوا جميع اللقاحات الأساسية مقابل 92% على المستوى الوطني، وهي ثالث أدنى نسبة بين المحافظات الاثنتي عشرة (2023). ويُوصى بالوصول إلى الأسر المتنقلة وأسر العمال الوافدين والمجتمعات الصحراوية النائية (وادي رم والقويرة).'],
      ['Skills for the new investment: technical and vocational training linked to employers in ports, rail, logistics, tourism and digital services, with places reserved for young people and women.',
       'المهارات لخدمة الاستثمارات الجديدة: تدريب تقني ومهني مرتبط بأصحاب العمل في الموانئ وسكك الحديد والخدمات اللوجستية والسياحة والخدمات الرقمية، مع تخصيص مقاعد للشباب والنساء.'],
      ["Water and coast: one in four people in Aqaba lacked enough drinking water in the past month (2023) — secure local supply until the National Water Carrier opens, and protect the Gulf of Aqaba's coral reefs as desalination and port capacity expand.",
       'المياه والساحل: لم يحصل ربع سكان العقبة على مياه شرب كافية خلال الشهر الماضي (2023)؛ لذا يلزم تأمين الإمدادات المحلية حتى تشغيل ناقل المياه الوطني، وحماية الشعاب المرجانية في خليج العقبة مع توسع التحلية والموانئ.'],
      ['Tourism livelihoods: small-business finance and diversification for tour operators, desert camps and guides, so incomes withstand regional shocks.',
       'سبل العيش السياحية: تمويل المشروعات الصغيرة وتنويع الأنشطة لمنظمي الرحلات والمخيمات الصحراوية والأدلّاء، لتصمد الدخول أمام الصدمات الإقليمية.'],
    ],
    verdict: ["Al Aqabah is one of Jordan's better-performing governorates and a national growth hub — support should target the specific gaps below rather than broad-based need.",
              'تُعد العقبة من أفضل المحافظات أداءً في الأردن ومحركاً وطنياً للنمو؛ لذا ينبغي أن يستهدف الدعم الفجوات المحددة أدناه لا الاحتياجات العامة.'],
    sources: ['Jordan DoS · ASEZA · Jordan Shipping Association · AD Ports Group · EU/EBRD · Petra · DHS 2023',
              'الإحصاءات العامة · سلطة العقبة الاقتصادية · جمعية ملاحة الأردن · موانئ أبوظبي · الاتحاد الأوروبي · بترا · المسح الصحي 2023'],
  }, {
    // A locality, not a governorate: the map shades its governorate (dhs) and marks the village (mark). Survey figures
    // exist only for Aqaba governorate as a whole, so the text labels them as governorate figures.
    key: 'disah',
    name: ['Ad Disah', 'الديسة'],
    ll: [29.654, 35.514],                       // Ad Disah village (Al Quwayrah district)
    dhs: 'Aqaba',
    mark: true,
    mapTitle: ['Ad Disah in Aqaba governorate', 'الديسة في محافظة العقبة'],
    newsTitle: ['Recent developments', 'تطورات حديثة'],
    asOf: '2026-11',
    tagline: ["the desert community above Jordan's strategic water reserve", 'المجتمع الصحراوي فوق الاحتياطي المائي الاستراتيجي للأردن'],
    facts: [
      ['2,861', ['Population (2015 census)', 'عدد السكان (تعداد 2015)'], ['Ad Disah village · Al Quwayrah district has 29,142', 'قرية الديسة · ولواء القويرة 29,142 نسمة']],
      [['100M m³', '100 مليون متر مكعب'], ['Water pumped to Amman a year', 'المياه المنقولة إلى عمّان سنوياً'], ['Disi Water Conveyance, 325 km, since 2013 (design capacity)', 'مشروع جرّ مياه الديسة، 325 كم، منذ 2013 (الطاقة التصميمية)']],
      ['199,125', ['Visitors to Wadi Rum, Jan–Nov 2025', 'زوار وادي رم، يناير–نوفمبر 2025'], ['Up 5.1% on 2024 · two in three from abroad', 'بزيادة 5.1% عن 2024 · ثلثاهم من الخارج']],
      [['10 km', '10 كم'], ['No-pumping zone on each side of the border', 'منطقة يُمنع فيها الضخ على جانبي الحدود'], ['Jordan–Saudi agreement on the shared aquifer, 2015', 'الاتفاقية الأردنية–السعودية للحوض المشترك، 2015']],
    ],
    overview: [
      ['A Bedouin village in Al Quwayrah district of Aqaba governorate, about 50 km north-east of Aqaba city, on the edge of the Wadi Rum Protected Area (UNESCO World Heritage site, managed by ASEZA).',
       'قرية بدوية في لواء القويرة بمحافظة العقبة، على بُعد نحو 50 كم شمال شرق مدينة العقبة، على أطراف محمية وادي رم (موقع تراث عالمي لليونسكو تديره سلطة منطقة العقبة الاقتصادية الخاصة).'],
      ["It sits above the Disi aquifer — fossil groundwater that is not replenished, shared with Saudi Arabia (where it is called the Saq). Since 2013 the Disi Water Conveyance has pumped it 325 km north to Amman; it is one of the capital's largest sources.",
       'تقع فوق حوض الديسة، وهو مياه جوفية أحفورية غير متجددة يتقاسمها الأردن مع السعودية (حيث يُسمى حوض الساق). ومنذ 2013 يضخّ مشروع جرّ مياه الديسة هذه المياه 325 كم شمالاً إلى عمّان، وهو من أكبر مصادر مياه العاصمة.'],
      ['Livelihoods rest on desert tourism (camps, guiding, Wadi Rum tours), herding and work on the large irrigated farms that also draw on the aquifer.',
       'تقوم سبل العيش على السياحة الصحراوية (المخيمات والإرشاد وجولات وادي رم) وتربية المواشي والعمل في المزارع المروية الكبيرة التي تعتمد بدورها على الحوض.'],
    ],
    news: [   // recent announcements involving Ad Disah
      [['National Water Carrier, 18 Nov 2026', 'ناقل المياه الوطني، 18 نوفمبر 2026'],
       ['Ground broken on the Aqaba–Amman pipeline, which runs alongside the Disi line; from 2030 it should let Jordan pump less from the aquifer.',
        'وضع حجر الأساس لخط العقبة–عمّان الموازي لخط الديسة؛ ومن المتوقع أن يتيح للأردن اعتباراً من 2030 تقليل الضخ من الحوض.']],
      [['Disi pipeline, Jun–Jul 2026', 'خط الديسة، يونيو–يوليو 2026'],
       ['The water ministry removed 22 illegal connections along the line (29 Jul) after ten major attacks in one month.',
        'أزالت وزارة المياه 22 اعتداءً على الخط (29 يوليو) بعد ضبط عشرة اعتداءات كبيرة خلال شهر واحد.']],
      [['Community tourism, Apr–Jun 2026', 'السياحة المجتمعية، أبريل–يونيو 2026'],
       ['UNESCO and the Jordan River Foundation opened grants for women-led businesses in Petra and Wadi Rum; the Disi Women\'s Association hosted a visiting diplomatic delegation.',
        'أطلقت اليونسكو ومؤسسة نهر الأردن منحاً للمشروعات التي تقودها نساء في البتراء ووادي رم؛ واستضافت جمعية سيدات الديسة وفداً دبلوماسياً زائراً.']],
      [['Sheikh Zayed camel race track, Oct 2025', 'مضمار الشيخ زايد للهجن، أكتوبر 2025'],
       ['Ad Disah hosted the 2nd Arab Camel Racing Cup — the first in Jordan — with the Jordan Camel Racing Festival; ASEZA is upgrading the track.',
        'استضافت الديسة كأس العرب الثاني للهجن، لأول مرة في الأردن، مع مهرجان الأردن لسباقات الهجن؛ وتعمل سلطة العقبة على تطوير المضمار.']],
    ],
    sectors: [
      [['Water', 'المياه'],
       ["The Disi aquifer is the country's strategic reserve and feeds Amman; it is not replenished, so every cubic metre pumped is drawn from stock.",
        'حوض الديسة هو الاحتياطي الاستراتيجي للمملكة ويغذي عمّان؛ ولأنه غير متجدد فإن كل متر مكعب يُضخ يُستنزف من المخزون.']],
      [['Tourism', 'السياحة'],
       ['Desert camps and tours on the Wadi Rum edge; star-gazing alone brings local people about JD3 million a year. Visitor numbers fell 70% in early 2024 and recovered in 2025.',
        'مخيمات وجولات صحراوية على أطراف وادي رم؛ وتدرّ سياحة رصد النجوم وحدها نحو 3 ملايين دينار سنوياً على السكان. وتراجع عدد الزوار 70% مطلع 2024 ثم تعافى في 2025.']],
      [['Agriculture', 'الزراعة'],
       ['Large commercial farms irrigate fodder, vegetables and fruit with fossil water — a long-running trade-off with drinking water.',
        'مزارع تجارية كبيرة تروي الأعلاف والخضار والفواكه بالمياه الأحفورية، في مفاضلة قائمة منذ زمن مع مياه الشرب.']],
      [['Heritage & events', 'التراث والفعاليات'],
       ['The Sheikh Zayed camel race track hosts Jordan\'s national camel racing festival and regional competitions.',
        'يستضيف مضمار الشيخ زايد للهجن مهرجان الأردن لسباقات الهجن ومنافسات إقليمية.']],
    ],
    needs: [
      ['Protect the aquifer: better monitoring of pumping and of the pipeline, water-efficient irrigation on the farms, and a plan to rest the aquifer once the National Water Carrier opens in 2030.',
       'حماية الحوض: رقابة أفضل على الضخ وعلى خط الجرّ، وري موفّر للمياه في المزارع، وخطة لإراحة الحوض بعد تشغيل ناقل المياه الوطني في 2030.'],
      ['Tourism livelihoods: small-business finance, guide and hospitality training, and support for women-led and cooperative businesses, so incomes withstand regional shocks.',
       'سبل العيش السياحية: تمويل المشروعات الصغيرة، والتدريب على الإرشاد والضيافة، ودعم المشروعات التي تقودها نساء والتعاونيات، لتصمد الدخول أمام الصدمات الإقليمية.'],
      ['Health outreach to remote desert communities: in Aqaba governorate only 84% of children have all basic vaccinations, against 92% nationally (2023) — mobile clinics and vaccination teams.',
       'الوصول الصحي إلى المجتمعات الصحراوية النائية: لم يتلقَّ جميع اللقاحات الأساسية في محافظة العقبة سوى 84% من الأطفال مقابل 92% وطنياً (2023)، عبر عيادات وفرق تحصين متنقلة.'],
      ['Local water supply: one in four people in Aqaba governorate lacked enough drinking water in the past month (2023), although the aquifer beneath Ad Disah supplies the capital — check and secure supply for the villages.',
       'الإمداد المائي المحلي: لم يحصل ربع سكان محافظة العقبة على مياه شرب كافية خلال الشهر الماضي (2023)، مع أن الحوض الواقع تحت الديسة يزوّد العاصمة؛ لذا يلزم التحقق من إمدادات القرى وتأمينها.'],
    ],
    verdict: ["A small desert community above Jordan's most important water reserve — support should protect the aquifer and broaden local livelihoods beyond tourism, not build large infrastructure.",
              'مجتمع صحراوي صغير فوق أهم احتياطي مائي في الأردن؛ لذا ينبغي أن يحمي الدعم الحوض ويوسّع مصادر الدخل المحلية إلى ما بعد السياحة، لا أن يتجه إلى بنية تحتية كبيرة.'],
    sources: ['Jordan DoS census 2015 · Ministry of Water and Irrigation · Ministry of Tourism · ASEZA · UNESCO · Petra · Royal Hashemite Court · DHS 2023 (Aqaba governorate)',
              'تعداد الإحصاءات العامة 2015 · وزارة المياه والري · وزارة السياحة · سلطة العقبة الاقتصادية · اليونسكو · بترا · الديوان الملكي الهاشمي · المسح الصحي 2023 (محافظة العقبة)'],
  }],
};
if (typeof window !== 'undefined') window.FOCUS_AREAS = FOCUS_AREAS;
