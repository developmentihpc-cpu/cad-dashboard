/* i18n_ar.js — Arabic reference data shared by the dashboard (index.html) and the
 * report builders (country_deck.js, region_deck.js).
 * Country keys match the English display names used everywhere else.
 */
'use strict';

const AR_COUNTRY = {
  'Afghanistan':'أفغانستان','Albania':'ألبانيا','Algeria':'الجزائر','Angola':'أنغولا','Argentina':'الأرجنتين',
  'Armenia':'أرمينيا','Azerbaijan':'أذربيجان','Bangladesh':'بنغلاديش','Bolivia':'بوليفيا','Botswana':'بوتسوانا',
  'Burkina Faso':'بوركينا فاسو','Burundi':'بوروندي','Cambodia':'كمبوديا','Cameroon':'الكاميرون','Chad':'تشاد',
  'Colombia':'كولومبيا','Congo, Dem. Rep.':'الكونغو الديمقراطية',"Côte d'Ivoire":'كوت ديفوار','Ecuador':'الإكوادور',
  'Egypt':'مصر','El Salvador':'السلفادور','Eritrea':'إريتريا','Ethiopia':'إثيوبيا','Ghana':'غانا',
  'Guatemala':'غواتيمالا','Guinea':'غينيا','Haiti':'هايتي','Honduras':'هندوراس','India':'الهند',
  'Indonesia':'إندونيسيا','Iraq':'العراق','Jordan':'الأردن','Kazakhstan':'كازاخستان','Kenya':'كينيا',
  'Kosovo':'كوسوفو','Kyrgyzstan':'قيرغيزستان','Laos':'لاوس','Lebanon':'لبنان','Liberia':'ليبيريا',
  'Libya':'ليبيا','Madagascar':'مدغشقر','Malawi':'ملاوي','Mali':'مالي','Mauritania':'موريتانيا',
  'Mexico':'المكسيك','Moldova':'مولدوفا','Mongolia':'منغوليا','Morocco':'المغرب','Mozambique':'موزمبيق',
  'Myanmar':'ميانمار','Namibia':'ناميبيا','Nepal':'نيبال','Nicaragua':'نيكاراغوا','Niger':'النيجر',
  'Nigeria':'نيجيريا','Pakistan':'باكستان','Palestine':'فلسطين','Papua New Guinea':'بابوا غينيا الجديدة',
  'Paraguay':'باراغواي','Peru':'بيرو','Philippines':'الفلبين','Rwanda':'رواندا','Senegal':'السنغال',
  'Sierra Leone':'سيراليون','Somalia':'الصومال','South Africa':'جنوب أفريقيا','South Sudan':'جنوب السودان',
  'Sri Lanka':'سريلانكا','Sudan':'السودان','Syria':'سوريا','Tajikistan':'طاجيكستان','Tanzania':'تنزانيا',
  'Thailand':'تايلاند','Timor-Leste':'تيمور الشرقية','Togo':'توغو','Tunisia':'تونس','Turkey':'تركيا',
  'Turkmenistan':'تركمانستان','Uganda':'أوغندا','Ukraine':'أوكرانيا','Uzbekistan':'أوزبكستان',
  'Venezuela':'فنزويلا','Vietnam':'فيتنام','Yemen':'اليمن','Zambia':'زامبيا','Zimbabwe':'زيمبابوي',
  'Somaliland':'أرض الصومال',
  'Benin':'بنين','Bosnia and Herzegovina':'البوسنة والهرسك','Belarus':'بيلاروس','Belize':'بليز','Brazil':'البرازيل','Bhutan':'بوتان','Central African Republic':'جمهورية أفريقيا الوسطى','China':'الصين','Congo, Rep.':'جمهورية الكونغو','Comoros':'جزر القمر','Cabo Verde':'الرأس الأخضر','Cuba':'كوبا','Djibouti':'جيبوتي','Dominica':'دومينيكا','Dominican Republic':'جمهورية الدومينيكان','Fiji':'فيجي','Micronesia':'ميكرونيزيا','Gabon':'الغابون','Georgia':'جورجيا','The Gambia':'غامبيا','Guinea-Bissau':'غينيا بيساو','Equatorial Guinea':'غينيا الاستوائية','Grenada':'غرينادا','Iran':'إيران','Jamaica':'جامايكا','Kiribati':'كيريباتي','Saint Lucia':'سانت لوسيا','Lesotho':'ليسوتو','Maldives':'جزر المالديف','Marshall Islands':'جزر مارشال','North Macedonia':'مقدونيا الشمالية','Montenegro':'الجبل الأسود','Mauritius':'موريشيوس','Malaysia':'ماليزيا','North Korea':'كوريا الشمالية','Solomon Islands':'جزر سليمان','Serbia':'صربيا','São Tomé and Príncipe':'ساو تومي وبرينسيب','Suriname':'سورينام','Eswatini':'إسواتيني','Tonga':'تونغا','Tuvalu':'توفالو','Saint Vincent and the Grenadines':'سانت فينسنت والغرينادين','Vanuatu':'فانواتو','Samoa':'ساموا'
};

const AR_REGION = {
  'East Asia & Pacific':'شرق آسيا والمحيط الهادئ',
  'Europe & Central Asia':'أوروبا وآسيا الوسطى',
  'Latin America & Caribbean':'أمريكا اللاتينية والكاريبي',
  'Middle East, North Africa, Afghanistan & Pakistan':'الشرق الأوسط وشمال أفريقيا وأفغانستان وباكستان',
  'Middle East & North Africa':'الشرق الأوسط وشمال أفريقيا',
  'South Asia':'جنوب آسيا',
  'Sub-Saharan Africa':'أفريقيا جنوب الصحراء',
};

const AR_INCOME = { LIC:'منخفضة الدخل', LMIC:'الشريحة الدنيا من الدخل المتوسط', UMIC:'الشريحة العليا من الدخل المتوسط' };

// capital · currency · languages (Arabic), for report covers
const AR_INFO = {
  'Afghanistan':['كابل','الأفغاني','الدارية، البشتو'],'Albania':['تيرانا','الليك الألباني','الألبانية'],
  'Algeria':['الجزائر العاصمة','الدينار الجزائري','العربية، الأمازيغية'],'Angola':['لواندا','الكوانزا','البرتغالية'],
  'Argentina':['بوينس آيرس','البيزو الأرجنتيني','الإسبانية'],'Armenia':['يريفان','الدرام الأرميني','الأرمنية'],
  'Azerbaijan':['باكو','المانات الأذربيجاني','الأذربيجانية'],'Bangladesh':['دكا','التاكا','البنغالية'],
  'Bolivia':['سوكري','البوليفيانو','الإسبانية، الكيشوا'],'Botswana':['غابورون','البولا','الإنجليزية، التسوانية'],
  'Burkina Faso':['واغادوغو','فرنك غرب أفريقيا','الفرنسية'],'Burundi':['جيتيغا','الفرنك البوروندي','الكيروندية، الفرنسية'],
  'Cambodia':['بنوم بنه','الرييل','الخميرية'],'Cameroon':['ياوندي','فرنك وسط أفريقيا','الفرنسية، الإنجليزية'],
  'Chad':['انجامينا','فرنك وسط أفريقيا','العربية، الفرنسية'],'Colombia':['بوغوتا','البيزو الكولومبي','الإسبانية'],
  'Congo, Dem. Rep.':['كينشاسا','الفرنك الكونغولي','الفرنسية'],"Côte d'Ivoire":['ياموسوكرو','فرنك غرب أفريقيا','الفرنسية'],
  'Ecuador':['كيتو','الدولار الأمريكي','الإسبانية'],'Egypt':['القاهرة','الجنيه المصري','العربية'],
  'El Salvador':['سان سلفادور','الدولار الأمريكي','الإسبانية'],'Eritrea':['أسمرة','الناكفا','التغرينية، العربية'],
  'Ethiopia':['أديس أبابا','البر الإثيوبي','الأمهرية'],'Ghana':['أكرا','السيدي','الإنجليزية'],
  'Guatemala':['مدينة غواتيمالا','الكتزال','الإسبانية'],'Guinea':['كوناكري','الفرنك الغيني','الفرنسية'],
  'Haiti':['بورت أو برنس','الغورد','الفرنسية، الكريولية'],'Honduras':['تيغوسيغالبا','الليمبيرا','الإسبانية'],
  'India':['نيودلهي','الروبية الهندية','الهندية، الإنجليزية'],'Indonesia':['جاكرتا','الروبية الإندونيسية','الإندونيسية'],
  'Iraq':['بغداد','الدينار العراقي','العربية، الكردية'],'Jordan':['عمّان','الدينار الأردني','العربية'],
  'Kazakhstan':['أستانا','التينغ','الكازاخية، الروسية'],'Kenya':['نيروبي','الشلن الكيني','السواحيلية، الإنجليزية'],
  'Kosovo':['بريشتينا','اليورو','الألبانية، الصربية'],'Kyrgyzstan':['بيشكيك','السوم','القيرغيزية، الروسية'],
  'Laos':['فيينتيان','الكيب','اللاوية'],'Lebanon':['بيروت','الليرة اللبنانية','العربية'],
  'Liberia':['مونروفيا','الدولار الليبيري','الإنجليزية'],'Libya':['طرابلس','الدينار الليبي','العربية'],
  'Madagascar':['أنتاناناريفو','الأرياري','الملغاشية، الفرنسية'],'Malawi':['ليلونغوي','الكواشا الملاوية','الإنجليزية، التشيشيوا'],
  'Mali':['باماكو','فرنك غرب أفريقيا','الفرنسية'],'Mauritania':['نواكشوط','الأوقية','العربية'],
  'Mexico':['مكسيكو سيتي','البيزو المكسيكي','الإسبانية'],'Moldova':['كيشيناو','الليو المولدوفي','الرومانية'],
  'Mongolia':['أولان باتور','التوغروغ','المنغولية'],'Morocco':['الرباط','الدرهم المغربي','العربية، الأمازيغية'],
  'Mozambique':['مابوتو','الميتيكال','البرتغالية'],'Myanmar':['نايبيداو','الكيات','البورمية'],
  'Namibia':['ويندهوك','الدولار الناميبي','الإنجليزية'],'Nepal':['كاتماندو','الروبية النيبالية','النيبالية'],
  'Nicaragua':['ماناغوا','الكوردوبا','الإسبانية'],'Niger':['نيامي','فرنك غرب أفريقيا','الفرنسية'],
  'Nigeria':['أبوجا','النايرا','الإنجليزية'],'Pakistan':['إسلام آباد','الروبية الباكستانية','الأردية، الإنجليزية'],
  'Palestine':['رام الله','الشيكل','العربية'],'Papua New Guinea':['بورت مورسبي','الكينا','الإنجليزية، توك بيسين'],
  'Paraguay':['أسونسيون','الغواراني','الإسبانية، الغوارانية'],'Peru':['ليما','السول','الإسبانية'],
  'Philippines':['مانيلا','البيزو الفلبيني','الفلبينية، الإنجليزية'],'Rwanda':['كيغالي','الفرنك الرواندي','الكينيارواندية، الإنجليزية'],
  'Senegal':['داكار','فرنك غرب أفريقيا','الفرنسية'],'Sierra Leone':['فريتاون','الليون','الإنجليزية'],
  'Somalia':['مقديشو','الشلن الصومالي','الصومالية، العربية'],'South Africa':['بريتوريا','الراند','11 لغة رسمية'],
  'South Sudan':['جوبا','جنيه جنوب السودان','الإنجليزية'],'Sri Lanka':['كولومبو','الروبية السريلانكية','السنهالية، التاميلية'],
  'Sudan':['الخرطوم','الجنيه السوداني','العربية'],'Syria':['دمشق','الليرة السورية','العربية'],
  'Tajikistan':['دوشنبه','السوموني','الطاجيكية'],'Tanzania':['دودوما','الشلن التنزاني','السواحيلية، الإنجليزية'],
  'Thailand':['بانكوك','البات التايلاندي','التايلاندية'],'Timor-Leste':['ديلي','الدولار الأمريكي','التيتوم، البرتغالية'],
  'Togo':['لومي','فرنك غرب أفريقيا','الفرنسية'],'Tunisia':['تونس','الدينار التونسي','العربية'],
  'Turkey':['أنقرة','الليرة التركية','التركية'],'Turkmenistan':['عشق آباد','المانات التركمانستاني','التركمانية'],
  'Uganda':['كمبالا','الشلن الأوغندي','الإنجليزية، السواحيلية'],'Ukraine':['كييف','الهريفنيا','الأوكرانية'],
  'Uzbekistan':['طشقند','السوم الأوزبكي','الأوزبكية'],'Venezuela':['كاراكاس','البوليفار','الإسبانية'],
  'Vietnam':['هانوي','الدونغ الفيتنامي','الفيتنامية'],'Yemen':['صنعاء','الريال اليمني','العربية'],
  'Zambia':['لوساكا','الكواشا الزامبية','الإنجليزية'],'Zimbabwe':['هراري','ذهب زيمبابوي','الإنجليزية، الشونا'],
  'Somaliland':['هرجيسا','شلن أرض الصومال','الصومالية، العربية، الإنجليزية'],
  'Benin':['بورتو نوفو','فرنك غرب أفريقيا','الفرنسية'],'Bosnia and Herzegovina':['سراييفو','المارك القابل للتحويل','البوسنية، الكرواتية، الصربية'],'Belarus':['مينسك','الروبل البيلاروسي','البيلاروسية، الروسية'],'Belize':['بلموبان','دولار بليز','الإنجليزية'],'Brazil':['برازيليا','الريال البرازيلي','البرتغالية'],'Bhutan':['تيمفو','النغولتروم','الدزونغكا'],'Central African Republic':['بانغي','فرنك وسط أفريقيا','الفرنسية، السانغو'],'China':['بكين','الرنمينبي (اليوان)','الصينية (الماندرين)'],'Congo, Rep.':['برازافيل','فرنك وسط أفريقيا','الفرنسية'],'Comoros':['موروني','الفرنك القمري','القمرية، العربية، الفرنسية'],'Cabo Verde':['برايا','الإسكودو الرأس أخضري','البرتغالية'],'Cuba':['هافانا','البيزو الكوبي','الإسبانية'],'Djibouti':['جيبوتي','الفرنك الجيبوتي','الفرنسية، العربية'],'Dominica':['روسو','دولار شرق الكاريبي','الإنجليزية'],'Dominican Republic':['سانتو دومينغو','البيزو الدومينيكاني','الإسبانية'],'Fiji':['سوفا','الدولار الفيجي','الإنجليزية، الفيجية، الهندية الفيجية'],'Micronesia':['باليكير','الدولار الأمريكي','الإنجليزية'],'Gabon':['ليبرفيل','فرنك وسط أفريقيا','الفرنسية'],'Georgia':['تبليسي','اللاري الجورجي','الجورجية'],'The Gambia':['بانجول','الدالاسي','الإنجليزية'],'Guinea-Bissau':['بيساو','فرنك غرب أفريقيا','البرتغالية'],'Equatorial Guinea':['مالابو','فرنك وسط أفريقيا','الإسبانية، الفرنسية، البرتغالية'],'Grenada':['سانت جورجز','دولار شرق الكاريبي','الإنجليزية'],'Iran':['طهران','الريال الإيراني','الفارسية'],'Jamaica':['كينغستون','الدولار الجامايكي','الإنجليزية'],'Kiribati':['تاراوا','الدولار الأسترالي','الإنجليزية، الكيريباتية'],'Saint Lucia':['كاستريس','دولار شرق الكاريبي','الإنجليزية'],'Lesotho':['ماسيرو','اللوتي','السوتو، الإنجليزية'],'Maldives':['ماليه','الروفية المالديفية','الديفيهية'],'Marshall Islands':['ماجورو','الدولار الأمريكي','المارشالية، الإنجليزية'],'North Macedonia':['سكوبيه','الدينار المقدوني','المقدونية، الألبانية'],'Montenegro':['بودغوريتسا','اليورو','لغة الجبل الأسود'],'Mauritius':['بورت لويس','الروبية الموريشيوسية','الإنجليزية، الفرنسية، الكريولية الموريشيوسية'],'Malaysia':['كوالالمبور','الرينغيت الماليزي','الملايوية'],'North Korea':['بيونغ يانغ','الوون الكوري الشمالي','الكورية'],'Solomon Islands':['هونيارا','دولار جزر سليمان','الإنجليزية'],'Serbia':['بلغراد','الدينار الصربي','الصربية'],'São Tomé and Príncipe':['ساو تومي','الدوبرا','البرتغالية'],'Suriname':['باراماريبو','الدولار السورينامي','الهولندية'],'Eswatini':['مبابان','الليلانغيني','السواتية، الإنجليزية'],'Tonga':['نوكوألوفا','البانغا','التونغية، الإنجليزية'],'Tuvalu':['فونافوتي','الدولار الأسترالي','التوفالية، الإنجليزية'],'Saint Vincent and the Grenadines':['كينغستاون','دولار شرق الكاريبي','الإنجليزية'],'Vanuatu':['بورت فيلا','الفاتو','البيسلاما، الإنجليزية، الفرنسية'],'Samoa':['آبيا','التالا الساموية','الساموية، الإنجليزية']
};

// Arabic names of the agencies cited in footers and sources
const AR_SOURCE = {
  'World Bank':'البنك الدولي','IMF':'صندوق النقد الدولي','WHO':'منظمة الصحة العالمية','UNICEF':'اليونيسف',
  'UNESCO':'اليونسكو','UNESCO UIS':'معهد اليونسكو للإحصاء','Trade Barrier Index (Tholos Foundation)':'مؤشر الحواجز التجارية (مؤسسة ثولوس)','FAO AQUASTAT':'نظام أكواستات (الفاو)','UN WPP':'التوقعات السكانية العالمية للأمم المتحدة','FAO':'منظمة الأغذية والزراعة','ILO':'منظمة العمل الدولية',
  'IEA':'وكالة الطاقة الدولية','ITU':'الاتحاد الدولي للاتصالات','UN IGME (UNICEF/WHO)':'فريق الأمم المتحدة لتقدير وفيات الأطفال',
  'WHO/UNICEF JMP':'برنامج الرصد المشترك (الصحة العالمية/اليونيسف)','WHO GHED':'قاعدة بيانات الإنفاق الصحي العالمي',
  'UNFPA':'صندوق الأمم المتحدة للسكان','UNEP-WCMC':'برنامج الأمم المتحدة للبيئة','Climate Watch':'كلايمت ووتش',
  'ILOSTAT':'منظمة العمل الدولية (إحصاءات العمل)','World Bank Global Findex':'مؤشر الشمول المالي العالمي (البنك الدولي)',
  'World Bank Enterprise Surveys':'مسوح المؤسسات (البنك الدولي)','World Bank LPI':'مؤشر الأداء اللوجستي (البنك الدولي)',
  'World Bank WITS':'الحل التجاري العالمي المتكامل (البنك الدولي)','UN Comtrade':'قاعدة بيانات الأمم المتحدة لإحصاءات التجارة',
  'Ember':'مركز إمبر للطاقة','Natural Earth':'ناتشورال إيرث','World Bank WGI':'مؤشرات الحوكمة العالمية (البنك الدولي)',
};
function arSource(s) {
  return String(s).split(' · ').map(p => AR_SOURCE[p] || p).join(' · ');
}

// Arabic names for every country outline on the report maps, keyed by the Natural Earth / world-atlas name
// (used to label neighbouring countries on report maps). Source: Natural Earth admin-0 NAME_AR.
const AR_NE_NAME = {
  'Fiji':'فيجي','Tanzania':'تنزانيا','W. Sahara':'الصحراء الغربية','Canada':'كندا','United States of America':'الولايات المتحدة','Kazakhstan':'كازاخستان','Uzbekistan':'أوزبكستان','Papua New Guinea':'بابوا غينيا الجديدة','Indonesia':'إندونيسيا','Argentina':'الأرجنتين','Chile':'تشيلي','Dem. Rep. Congo':'جمهورية الكونغو الديمقراطية','Somalia':'الصومال','Kenya':'كينيا','Sudan':'السودان','Chad':'تشاد','Haiti':'هايتي','Dominican Rep.':'جمهورية الدومينيكان','Russia':'روسيا','Bahamas':'باهاماس','Falkland Is.':'جزر فوكلاند','Norway':'النرويج','Greenland':'جرينلاند','Fr. S. Antarctic Lands':'أراض فرنسية جنوبية وأنتارتيكية','Timor-Leste':'تيمور الشرقية','South Africa':'جنوب أفريقيا','Lesotho':'ليسوتو','Mexico':'المكسيك','Uruguay':'الأوروغواي','Brazil':'البرازيل','Bolivia':'بوليفيا','Peru':'بيرو','Colombia':'كولومبيا','Panama':'بنما','Costa Rica':'كوستاريكا','Nicaragua':'نيكاراغوا','Honduras':'هندوراس','El Salvador':'السلفادور','Guatemala':'غواتيمالا','Belize':'بليز','Venezuela':'فنزويلا','Guyana':'غيانا','Suriname':'سورينام','France':'فرنسا','Ecuador':'الإكوادور','Puerto Rico':'بورتوريكو','Jamaica':'جامايكا','Cuba':'كوبا','Zimbabwe':'زيمبابوي','Botswana':'بوتسوانا','Namibia':'ناميبيا','Senegal':'السنغال','Mali':'مالي','Mauritania':'موريتانيا','Benin':'بنين','Niger':'النيجر','Nigeria':'نيجيريا','Cameroon':'الكاميرون','Togo':'توغو','Ghana':'غانا','Côte d\'Ivoire':'ساحل العاج','Guinea':'غينيا','Guinea-Bissau':'غينيا بيساو','Liberia':'ليبيريا','Sierra Leone':'سيراليون','Burkina Faso':'بوركينا فاسو','Central African Rep.':'جمهورية أفريقيا الوسطى','Congo':'جمهورية الكونغو','Gabon':'الغابون','Eq. Guinea':'غينيا الاستوائية','Zambia':'زامبيا','Malawi':'مالاوي','Mozambique':'موزمبيق','eSwatini':'إسواتيني','Angola':'أنغولا','Burundi':'بوروندي','Israel':'إسرائيل','Lebanon':'لبنان','Madagascar':'مدغشقر','Palestine':'فلسطين','Gambia':'غامبيا','Tunisia':'تونس','Algeria':'الجزائر','Jordan':'الأردن','United Arab Emirates':'الإمارات العربية المتحدة','Qatar':'قطر','Kuwait':'الكويت','Iraq':'العراق','Oman':'سلطنة عمان','Vanuatu':'فانواتو','Cambodia':'كمبوديا','Thailand':'تايلاند','Laos':'لاوس','Myanmar':'ميانمار','Vietnam':'فيتنام','North Korea':'كوريا الشمالية','South Korea':'كوريا الجنوبية','Mongolia':'منغوليا','India':'الهند','Bangladesh':'بنغلاديش','Bhutan':'بوتان','Nepal':'نيبال','Pakistan':'باكستان','Afghanistan':'أفغانستان','Tajikistan':'طاجيكستان','Kyrgyzstan':'قيرغيزستان','Turkmenistan':'تركمانستان','Iran':'إيران','Syria':'سوريا','Armenia':'أرمينيا','Sweden':'السويد','Belarus':'بيلاروسيا','Ukraine':'أوكرانيا','Poland':'بولندا','Austria':'النمسا','Hungary':'المجر','Moldova':'مولدوفا','Romania':'رومانيا','Lithuania':'ليتوانيا','Latvia':'لاتفيا','Estonia':'إستونيا','Germany':'ألمانيا','Bulgaria':'بلغاريا','Greece':'اليونان','Turkey':'تركيا','Albania':'ألبانيا','Croatia':'كرواتيا','Switzerland':'سويسرا','Luxembourg':'لوكسمبورغ','Belgium':'بلجيكا','Netherlands':'هولندا','Portugal':'البرتغال','Spain':'إسبانيا','Ireland':'جمهورية أيرلندا','New Caledonia':'كاليدونيا الجديدة','Solomon Is.':'جزر سليمان','New Zealand':'نيوزيلندا','Australia':'أستراليا','Sri Lanka':'سريلانكا','China':'الصين','Taiwan':'تايوان','Italy':'إيطاليا','Denmark':'الدنمارك','United Kingdom':'المملكة المتحدة','Iceland':'آيسلندا','Azerbaijan':'أذربيجان','Georgia':'جورجيا','Philippines':'الفلبين','Malaysia':'ماليزيا','Brunei':'بروناي','Slovenia':'سلوفينيا','Finland':'فنلندا','Slovakia':'سلوفاكيا','Czechia':'التشيك','Eritrea':'إريتريا','Japan':'اليابان','Paraguay':'باراغواي','Yemen':'اليمن','Saudi Arabia':'السعودية','Antarctica':'القارة القطبية الجنوبية','N. Cyprus':'قبرص الشمالية','Cyprus':'قبرص','Morocco':'المغرب','Egypt':'مصر','Libya':'ليبيا','Ethiopia':'إثيوبيا','Djibouti':'جيبوتي','Somaliland':'صوماليلاند','Uganda':'أوغندا','Rwanda':'رواندا','Bosnia and Herz.':'البوسنة والهرسك','North Macedonia':'مقدونيا الشمالية','Serbia':'صربيا','Montenegro':'الجبل الأسود','Kosovo':'كوسوفو','Trinidad and Tobago':'ترينيداد وتوباغو','S. Sudan':'جنوب السودان'
};

// Sector and funder names of the programme register (English display names from programme_report.js: PR_DAC, PR_FUNDER)
const AR_PROG = {
  'Education':'التعليم', 'Basic education':'التعليم الأساسي', 'Secondary education and skills':'التعليم الثانوي والمهارات', 'Higher education':'التعليم العالي', 'Health':'الصحة', 'Basic health':'الصحة الأساسية',
  'Non-communicable diseases':'الأمراض غير السارية', 'Reproductive health':'الصحة الإنجابية', 'Water and sanitation':'المياه والصرف الصحي', 'Government and public finance':'الحوكمة والمالية العامة', 'Peace and security':'السلم والأمن',
  'Social protection and services':'الحماية والخدمات الاجتماعية', 'Transport':'النقل', 'Digital and communications':'الرقمنة والاتصالات', 'Energy':'الطاقة', 'Energy policy and efficiency':'سياسات الطاقة وكفاءتها', 'Renewable energy':'الطاقة المتجددة',
  'Power generation':'توليد الكهرباء', 'Power networks':'شبكات الكهرباء', 'Banking and finance':'الخدمات المصرفية والمالية', 'Business support':'دعم الأعمال', 'Agriculture':'الزراعة', 'Forestry':'الغابات', 'Fishing':'مصايد الأسماك', 'Industry':'الصناعة',
  'Mining':'التعدين', 'Construction':'الإنشاءات', 'Trade policy':'السياسات التجارية', 'Tourism':'السياحة', 'Environment':'البيئة', 'Multi-sector':'متعدد القطاعات', 'Budget support':'دعم الموازنة', 'Food assistance':'المساعدات الغذائية',
  'Commodity aid':'المساعدات السلعية', 'Debt relief':'تخفيف أعباء الديون', 'Emergency response':'الاستجابة الطارئة', 'Reconstruction':'إعادة الإعمار', 'Disaster preparedness':'التأهب للكوارث', 'Administration':'الإدارة', 'Not specified':'غير محدد', 'Other':'أخرى',
  'World Bank':'البنك الدولي', 'World Bank trust funds':'الصناديق الاستئمانية للبنك الدولي', 'European Union':'الاتحاد الأوروبي', 'Germany (BMZ)':'ألمانيا (وزارة التعاون الاقتصادي)', 'Germany (Foreign Office)':'ألمانيا (وزارة الخارجية)', 'Germany (GIZ)':'ألمانيا (الوكالة الألمانية للتعاون الدولي)',
  'United States (USAID)':'الولايات المتحدة (وكالة التنمية الدولية)', 'United States (State)':'الولايات المتحدة (وزارة الخارجية)', 'United States':'الولايات المتحدة', 'United Kingdom':'المملكة المتحدة', 'France (AFD)':'فرنسا (الوكالة الفرنسية للتنمية)', 'Canada':'كندا', 'Switzerland':'سويسرا',
  'WFP':'برنامج الأغذية العالمي', 'UNHCR':'المفوضية السامية لشؤون اللاجئين', 'UNICEF':'اليونيسف', 'Netherlands':'هولندا', 'Sweden':'السويد', 'Norway':'النرويج', 'Denmark':'الدنمارك', 'Italy':'إيطاليا', 'Japan':'اليابان', 'Korea':'كوريا', 'Australia':'أستراليا', 'Spain':'إسبانيا',
  'African Development Bank':'البنك الأفريقي للتنمية', 'Asian Development Bank':'البنك الآسيوي للتنمية', 'EBRD':'البنك الأوروبي لإعادة الإعمار والتنمية', 'Global Fund':'الصندوق العالمي', 'Gavi':'التحالف العالمي للقاحات', 'Islamic Development Bank':'البنك الإسلامي للتنمية',
  'IFAD':'الصندوق الدولي للتنمية الزراعية', 'IFC':'مؤسسة التمويل الدولية', 'UNDP':'برنامج الأمم المتحدة الإنمائي', 'UNFPA':'صندوق الأمم المتحدة للسكان', 'FAO':'منظمة الأغذية والزراعة', 'WHO':'منظمة الصحة العالمية', 'ILO':'منظمة العمل الدولية',
};

if (typeof window !== 'undefined') Object.assign(window, { AR_PROG, AR_COUNTRY, AR_REGION, AR_INCOME, AR_INFO, AR_SOURCE, AR_NE_NAME, arSource });
if (typeof module !== 'undefined' && module.exports) module.exports = { AR_PROG, AR_COUNTRY, AR_REGION, AR_INCOME, AR_INFO, AR_SOURCE, AR_NE_NAME, arSource };
