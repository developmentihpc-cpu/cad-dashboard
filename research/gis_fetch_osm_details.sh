# Hospital and clinic details from OpenStreetMap (operator, emergency department, speciality, beds), only for sites that have one.
# Same areas and layers as gis_fetch.sh and gis_fetch_europe.sh; writes {area}_d.ndj = [lng, lat, operator, emergency, speciality, capacity]. Resumable.
export GISDIR="$(cygpath -m "$TEMP/gis")"; cp gis_fetch_det.pl "$TEMP/gis/"; cd "$TEMP/gis"
AP="https://services-ap1.arcgis.com/iA7fZQOnjY9D67Zx/arcgis/rest/services"; EU="https://services-eu1.arcgis.com/zci5bUiJ8olAal7N/arcgis/rest/services"; US="https://services6.arcgis.com/Do88DoK2xjTUCXd1/arcgis/rest/services"
W="amenity IN ('hospital','clinic') AND (operator IS NOT NULL OR emergency IS NOT NULL OR healthcare_speciality IS NOT NULL OR capacity IS NOT NULL)"
WE="amenity IN ('hospital','clinic') AND (operator IS NOT NULL OR emergency IS NOT NULL)"
F="outFields=objectid,operator,emergency,healthcare_speciality,capacity"; FE="outFields=OBJECTID,operator,emergency"; C="returnGeometry=false&returnCentroid=true"
BM="geometry=-118.5,14,-86,33&geometryType=esriGeometryEnvelope&inSR=4326"
g(){ [ -f "$1.done" ] || perl gis_fetch_det.pl "$@"; }
( g AS_hd $AP/OSM_AS_Medical/FeatureServer/0 "$W" "$F"; g AS_had $AP/OSM_AS_Medical_Areas/FeatureServer/0 "$W" "$F&$C" 1000; g AU_hd $AP/OSM_AU_Medical/FeatureServer/0 "$W" "$F"; g AU_had $AP/OSM_AU_Medical_Areas/FeatureServer/0 "$W" "$F&$C" 1000 ) &
( g AF_hd $EU/OSM_AF_Medical/FeatureServer/0 "$W" "$F"; g AF_had $EU/OSM_AF_Medical_Areas/FeatureServer/0 "$W" "$F&$C" 500 ) &
( for r in SA CA; do g ${r}_hd $US/OSM_${r}_Medical/FeatureServer/0 "$W" "$F"; g ${r}_had $US/OSM_${r}_Medical_Areas/FeatureServer/0 "$W" "$F&$C" 1000; done; g NA_hd $US/OSM_NA_Medical/FeatureServer/0 "$W" "$F&$BM"; g NA_had $US/OSM_NA_Medical_Areas/FeatureServer/0 "$W" "$F&$C&$BM" 1000 ) &
( i=0; for b in "13,39,23.1,46.2" "23.1,41,30,48.3" "30,44,41,53" "23,48.3,33,56.3" "25.5,35.7,45,42.3"; do i=$((i+1)); [ $i = 5 ] && n=TR || n=EU$i
  B="geometry=$b&geometryType=esriGeometryEnvelope&inSR=4326"
  g ${n}_hd $EU/OSM_EU_Medical/FeatureServer/0 "$W" "$F&$B" 1000
  g ${n}_had $EU/OpenStreetMap_Medical_Facility_Polygons_for_Europe/FeatureServer/0 "$WE" "$FE&$C&$B" 500; done ) &
wait; echo DETDONE; ls *d.done | wc -l
