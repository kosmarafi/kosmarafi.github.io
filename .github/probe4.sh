for u in "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js" "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js"; do
 curl -sL "$u" -o /tmp/f.js; echo "$u $(wc -c </tmp/f.js) sha384-$(openssl dgst -sha384 -binary /tmp/f.js | openssl base64 -A)"; done
