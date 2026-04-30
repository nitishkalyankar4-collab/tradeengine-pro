#!/bin/bash
export NODE_OPTIONS="--max-old-space-size=4096"
cd /home/z/my-project
exec npx next dev -p 3000
