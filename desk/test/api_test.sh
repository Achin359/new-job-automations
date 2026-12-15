#!/usr/bin/env bash
# Security and API checks against a local desk API (npx wrangler dev --local).
cd "$(dirname "$0")"
T=$(cat tokens.json)
tok(){ echo "$T" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
U=${1:-http://localhost:8787}
req(){ who=$1; shift; curl -s -o /tmp/desk_out -w '%{http_code}' -H "cf-access-jwt-assertion: $(tok $who)" "$@"; echo " $(head -c 160 /tmp/desk_out)"; }
echo "--- auth (expect 403, 403, 403, 403, 200, 200)"
echo -n "none: "; curl -s -w '%{http_code}\n' -o /dev/null $U/api/health
for w in stranger wrongaud expired runs owner; do echo -n "$w: "; req $w $U/api/health; done
echo "--- cross-site writes (expect 400)"
echo -n "no header: "; req owner -X POST --data '{"people":[]}' $U/api/people
echo -n "other origin: "; req owner -X POST -H 'x-desk: 1' -H 'origin: https://evil.example' --data '{"people":[]}' $U/api/people
echo "--- validation (expect 400)"
echo -n "bad id: "; req owner -X POST -H 'x-desk: 1' --data '{"people":[{"id":"x; DROP TABLE people","company":"x"}]}' $U/api/people
echo -n "bad direction: "; req owner -X POST -H 'x-desk: 1' --data '{"messages":[{"id":"m2","company":"x","direction":"sideways"}]}' $U/api/messages
echo -n "bad json: "; req owner -X POST -H 'x-desk: 1' --data '{oops' $U/api/people
echo "--- reads (expect 200)"
echo -n "overview: "; req owner $U/api/overview
echo -n "export: "; req owner $U/api/export.csv
