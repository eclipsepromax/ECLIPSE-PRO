#!/bin/bash
cd "$(dirname "$0")"
pkill -f "cloudflared tunnel --url http://localhost:7100" 2>/dev/null
pkill -f "node agent.js" 2>/dev/null
sleep 1
: > /tmp/agent-cf.log
cloudflared tunnel --url http://localhost:7100 > /tmp/agent-cf.log 2>&1 &
URL=""
for i in $(seq 1 40); do URL=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' /tmp/agent-cf.log | head -1 || true); [ -n "$URL" ] && break; sleep 1; done
[ -z "$URL" ] && { echo FAIL_TUNNEL; tail -3 /tmp/agent-cf.log; exit 1; }
nohup node agent.js > /tmp/agent.log 2>&1 &
sleep 2
echo "$URL" > /tmp/agent_url.txt
echo "AGENT_UP $URL"
