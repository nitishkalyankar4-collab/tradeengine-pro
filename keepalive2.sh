#!/bin/bash
cd /home/z/my-project
while true; do
  if ! lsof -i :3000 >/dev/null 2>&1; then
    echo "[$(date '+%H:%M:%S')] Server not running, starting..." >> /home/z/my-project/keepalive.log
    NODE_OPTIONS="--max-old-space-size=4096" npx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1 &
    NEXT_PID=$!
    echo "[$(date '+%H:%M:%S')] Started Next.js with PID $NEXT_PID" >> /home/z/my-project/keepalive.log
  fi
  sleep 3
done
