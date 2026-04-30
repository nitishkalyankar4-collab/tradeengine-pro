#!/bin/bash
# Keep-alive script for Next.js dev server
while true; do
  sleep 15
  if ! ss -tlnp | grep -q ":3000 "; then
    cd /home/z/my-project
    NODE_OPTIONS="--max-old-space-size=4096" nohup npx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1 &
    echo "[$(date '+%H:%M:%S')] Restarted dev server" >> /home/z/my-project/keepalive.log
  else
    curl -s -m 5 http://localhost:3000/ > /dev/null 2>&1
  fi
done
