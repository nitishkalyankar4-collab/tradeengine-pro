#!/bin/bash
# Server Manager - Checks and restarts Next.js dev server if needed
LOG="/home/z/my-project/server-manager.log"
echo "[$(date)] Checking server..." >> "$LOG"

# Check if port 3000 is already listening
if ss -tlnp 2>/dev/null | grep -q ':3000 '; then
    echo "[$(date)] Server already running on port 3000" >> "$LOG"
    # Still do a health check
    CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ 2>/dev/null)
    if [ "$CODE" = "200" ]; then
        echo "[$(date)] Health check passed (HTTP $CODE)" >> "$LOG"
        exit 0
    fi
    echo "[$(date)] Health check failed (HTTP $CODE), killing stale process" >> "$LOG"
fi

# Kill any existing next processes
pkill -f 'next dev' 2>/dev/null
pkill -f 'next-server' 2>/dev/null
sleep 2

# Start the server
echo "[$(date)] Starting Next.js dev server..." >> "$LOG"
cd /home/z/my-project
nohup npx next dev -p 3000 -H "127.0.0.1" >> "$LOG" 2>&1 &
echo "[$(date)] Server started with PID $!" >> "$LOG"

# Wait and verify
sleep 15
CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ 2>/dev/null)
echo "[$(date)] Server check: HTTP $CODE" >> "$LOG"
