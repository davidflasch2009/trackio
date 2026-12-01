#!/bin/sh
set -eu
IFS=. read -r major minor patch <<EOF
${VERSION#v}
EOF
code=$((major * 1000000 + minor * 1000 + ${patch%%-*}))
jq --arg v "${VERSION#v}" --argjson c "$code" \
  '.expo.version = $v | .expo.android.versionCode = $c | .expo.ios.buildNumber = ($c | tostring)' \
  apps/mobile/app.json > app.json.tmp
mv app.json.tmp apps/mobile/app.json
