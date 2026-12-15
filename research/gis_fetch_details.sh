# Details for the map-layer sites (run after gis_fetch.sh; gis_build.js then joins them on). Output in $TEMP/gis.
#  · Wikidata (CC0): annual airport passengers (P3872 + year), students (P2196 + year), hospital beds (P6801 + year).
#    One query per country, because one query for all countries times out.
#  · OpenStreetMap through Esri: hospital and clinic operator, emergency department, speciality: gis_fetch_osm_details.sh.
#  · World Port Index details: gis_fetch_other.pl.
cd "$TEMP/gis"
UA="cad-dashboard-map/1.0 (research script)"
q(){ curl -s -m 120 -G https://query.wikidata.org/sparql --data-urlencode "query=$1" -H "Accept: text/tab-separated-values" -A "$UA"; }
[ -s wd_air.tsv ] || q 'SELECT ?iata ?n ?t WHERE { ?a wdt:P238 ?iata; p:P3872 ?s. ?s ps:P3872 ?n. OPTIONAL { ?s pq:P585 ?t } }' > wd_air.tsv
: > wd_beds.tsv; : > wd_stud.tsv
for iso in AF AL DZ AO AR AM AZ BD BY BZ BJ BT BO BA BW BR BF BI CV KH CM CF TD CN CO KM CD CG CI CU DJ DM DO EC EG SV GQ ER SZ ET FJ GA GM GE GH GD GT GN GW HT HN IN ID IR IQ JM JO KZ KE KI XK KG LA LB LS LR LY MG MW MY MV ML MH MR MU MX FM MD MN ME MA MZ MM NA NP NI NE NG KP MK PK PS PG PY PE PH RW LC VC WS ST SN RS SL SB SO ZA SS LK SD SR SY TJ TZ TH TL TG TO TN TR TM TV UG UA UZ VU VE VN YE ZM ZW; do
  for k in beds:P6801 stud:P2196; do f=${k%%:*}; p=${k#*:}
    r=$(q "SELECT ?u ?n ?t ?c ?en ?ar WHERE { ?k wdt:P297 \"$iso\". ?u wdt:P17 ?k; wdt:P625 ?c; p:$p ?s. ?s ps:$p ?n. OPTIONAL { ?s pq:P585 ?t } OPTIONAL { ?u rdfs:label ?en FILTER(LANG(?en)='en') } OPTIONAL { ?u rdfs:label ?ar FILTER(LANG(?ar)='ar') } }")
    case "$r" in \?u*) printf '%s\n' "$r" | tail -n +2 | sed "s/^/$iso\t/" >> wd_$f.tsv;; *) echo "$iso $f FAILED";; esac
  done; sleep 1
done
wc -l wd_air.tsv wd_beds.tsv wd_stud.tsv
