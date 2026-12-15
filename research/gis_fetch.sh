# Fetches the raw sites for the map layers (OpenStreetMap through the daily Esri copies). Then run gis_fetch_other.pl, and gis_build.js in the page. Resumable: run again after a failure.
export GISDIR="$(cygpath -m "$TEMP/gis")"; cp gis_fetch.pl "$TEMP/gis/"; cd "$TEMP/gis"
AP="https://services-ap1.arcgis.com/iA7fZQOnjY9D67Zx/arcgis/rest/services"; EU="https://services-eu1.arcgis.com/zci5bUiJ8olAal7N/arcgis/rest/services"; US="https://services6.arcgis.com/Do88DoK2xjTUCXd1/arcgis/rest/services"
H="amenity IN ('hospital','clinic')"; S="amenity IN ('school','university','college')"; F="outFields=objectid,amenity,name,name_en"; C="returnGeometry=false&returnCentroid=true"
BE="geometry=13,35.7,45,57&geometryType=esriGeometryEnvelope&inSR=4326"; BM="geometry=-118.5,14,-86,33&geometryType=esriGeometryEnvelope&inSR=4326"
g(){ [ -f "$1.done" ] || perl gis_fetch.pl "$@"; }
( g AS_h $AP/OSM_AS_Medical/FeatureServer/0 "$H" "$F"; g AU_h $AP/OSM_AU_Medical/FeatureServer/0 "$H" "$F"; g AU_ha $AP/OSM_AU_Medical_Areas/FeatureServer/0 "$H" "$F&$C" 1000; g AU_s $AP/OSM_AU_Educational/FeatureServer/0 "$S" "$F"; g AS_s $AP/OSM_AS_Educational/FeatureServer/0 "$S" "$F" ) &
( g AS_ha $AP/OSM_AS_Medical_Areas/FeatureServer/0 "1=1" "$F&$C" 2000 ) &
( g AF_h $EU/OSM_AF_Medical/FeatureServer/0 "$H" "$F"; g AF_s $EU/OSM_AF_Educational/FeatureServer/0 "$S" "$F" ) &
( g AF_ha $EU/OSM_AF_Medical_Areas/FeatureServer/0 "1=1" "$F&$C" 500; g EU_h $EU/OSM_EU_Medical/FeatureServer/0 "$H" "$F&$BE"; g EU_ha $EU/OpenStreetMap_Medical_Facility_Polygons_for_Europe/FeatureServer/0 "$H" "outFields=OBJECTID,amenity,name&$C&$BE" 1000; g EU_s $EU/OSM_EU_Educational/FeatureServer/0 "$S" "$F&$BE" ) &
( for r in SA CA; do g ${r}_h $US/OSM_${r}_Medical/FeatureServer/0 "$H" "$F"; g ${r}_ha $US/OSM_${r}_Medical_Areas/FeatureServer/0 "$H" "$F&$C" 1000; g ${r}_s $US/OSM_${r}_Educational/FeatureServer/0 "$S" "$F"; done; g NA_h $US/OSM_NA_Medical/FeatureServer/0 "$H" "$F&$BM"; g NA_ha $US/OSM_NA_Medical_Areas/FeatureServer/0 "$H" "$F&$C&$BM" 1000; g NA_s $US/OSM_NA_Educational/FeatureServer/0 "$S" "$F&$BM" ) &
wait; echo ALLDONE; ls *.done
