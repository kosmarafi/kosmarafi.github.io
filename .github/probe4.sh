#!/bin/bash
curl -s "https://kosmara-points.kosmarafi.workers.dev/creator?code=prueba"; echo; curl -s -o /dev/null -w "%{http_code}\n" "https://kosmara-points.kosmarafi.workers.dev/admin/stats?key=x"
