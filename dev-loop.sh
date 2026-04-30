#!/bin/bash
# Persistent dev server wrapper with process isolation
cd /home/z/my-project

while true; do
  echo "[$(date '+%H:%M:%S')] Starting dev server..." >> /home/z/my-project/dev.log
  NODE_OPTIONS="--max-old-space-size=4096" setsid npx next dev -p 3000 >> /home/z/my-project/dev.log 2>&1
  EXIT_CODE=$?
  echo "[$(date '+%H:%M:%S')] Dev server exited (code=$EXIT_CODE). Restarting in 3s..." >> /home/z/my-project/dev.log
  sleep 3
done
