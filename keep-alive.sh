#!/bin/bash
# Keep-alive watcher for Next.js dev server
# Pings the server every 5 seconds and restarts if it dies

cd /home/z/my-project

while true; do
    # Check if port 3000 is listening
    if ! ss -tlnp | grep -q ":3000 " 2>/dev/null; then
        echo "[$(date)] Server not running, starting..." >> /home/z/my-project/dev.log
        # Kill any lingering processes
        pkill -f "next dev" 2>/dev/null
        sleep 2
        # Start server
        NODE_OPTIONS="--max-old-space-size=4096" npx next dev -p 3000 -H "::" >> /home/z/my-project/dev.log 2>&1 &
        # Wait for it to start
        for i in $(seq 1 15); do
            if ss -tlnp | grep -q ":3000 " 2>/dev/null; then
                echo "[$(date)] Server started successfully" >> /home/z/my-project/dev.log
                break
            fi
            sleep 1
        done
    else
        # Server is running, ping it to keep it alive
        curl -s -o /dev/null -w "%{http_code}" --connect-timeout 2 --max-time 5 http://127.0.0.1:3000/ > /dev/null 2>&1
    fi
    sleep 5
done
