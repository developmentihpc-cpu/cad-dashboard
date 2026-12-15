# Europe (Balkans, Moldova, Ukraine, Belarus) in smaller areas, which the European server needs; run after gis_fetch.sh. Turkey: same pattern with geometry=25.5,35.7,45,42.3 (TR_h, TR_ha, TR_s).
cd "$TEMP/gis"; export GISDIR="$(cygpath -m "$TEMP/gis")"
EU="https://services-eu1.arcgis.com/zci5bUiJ8olAal7N/arcgis/rest/services"; US="https://services6.arcgis.com/Do88DoK2xjTUCXd1/arcgis/rest/services"
F="outFields=objectid,amenity,name,name_en"; C="returnGeometry=false&returnCentroid=true"
H="amenity IN ('hospital','clinic')"; S="amenity IN ('school','university','college')"
BM="geometry=-118.5,14,-86,33&geometryType=esriGeometryEnvelope&inSR=4326"
g(){ [ -f "$1.done" ] || perl get.pl "$@"; }
rm -f EU_h.* EU_ha.* EU_s.*
( g NA_s $US/OSM_NA_Educational/FeatureServer/0 "$S" "$F&$BM" 1000 ) &
i=0; for b in "13,39,23.1,46.2" "23.1,41,30,48.3" "30,44,41,53" "23,48.3,33,56.3"; do i=$((i+1))
  B="geometry=$b&geometryType=esriGeometryEnvelope&inSR=4326"
  g EU${i}_h $EU/OSM_EU_Medical/FeatureServer/0 "$H" "$F&$B" 1000
  g EU${i}_ha $EU/OpenStreetMap_Medical_Facility_Polygons_for_Europe/FeatureServer/0 "$H" "outFields=OBJECTID,amenity,name&$C&$B" 500
  g EU${i}_s $EU/OSM_EU_Educational/FeatureServer/0 "$S" "$F&$B" 1000
done
wait; echo EUDONE; ls *.done | wc -l
