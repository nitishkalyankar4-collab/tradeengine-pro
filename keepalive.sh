#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date '+%H:%M:%S')] Starting dev server..." >> /home/z/my-project/dev.log
  NODE_OPTIONS="--max-old-space-size=4096" npx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1
  EXIT_CODE=$?
  echo "[$(date '+%H:%M:%S')] Exited (code=$EXIT_CODE). Restarting..." >> /home/z/my-project/dev.log
  sleep 2
done
