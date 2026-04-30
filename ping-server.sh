#!/bin/bash
while true; do
  curl -s -o /dev/null -w '' http://127.0.0.1:3000/ 2>/dev/null
  sleep 30
done
