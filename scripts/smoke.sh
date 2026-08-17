#!/usr/bin/env bash
# End-to-end check against the running stack: register an agent, drive it
# through the health states, then clean it up. Requires the api terminal
# (and, for the proxy check, the web terminal) to be running.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

API="http://127.0.0.1:$API_PORT"
WEB="http://127.0.0.1:$WEB_PORT"
AGENT_NAME="smoke-$$-$(date +%s)"
failures=0

check() {
  local label="$1" expected="$2" actual="$3"
  if [[ "$expected" == "$actual" ]]; then
    printf '  \033[32mok\033[0m   %s: %s\n' "$label" "$actual"
  else
    printf '  \033[31mFAIL\033[0m %s: expected %s, got %s\n' "$label" "$expected" "$actual"
    failures=$((failures + 1))
  fi
}

api() {
  local method="$1" path="$2" body="${3:-}"
  if [[ -n "$body" ]]; then
    curl -sS -X "$method" -H 'Content-Type: application/json' -d "$body" "$API$path"
  else
    curl -sS -X "$method" "$API$path"
  fi
}

log "waiting for the API on $API"
wait_for_http "$API/health" 60 || die "the API never became healthy - is the 'api' terminal running?"

log "checking service health"
check "health endpoint" "ok" "$(api GET /health | jq -r .status)"

log "registering $AGENT_NAME"
created=$(api POST /api/agents "{\"name\":\"$AGENT_NAME\",\"kind\":\"worker\",\"heartbeat_interval_seconds\":30}")
agent_id=$(jq -r .id <<<"$created")
[[ "$agent_id" == "null" || -z "$agent_id" ]] && die "registration failed: $created"
check "new agent state" "unknown" "$(jq -r .state <<<"$created")"

log "sending pulses"
check "after ok pulse" "healthy" \
  "$(api POST "/api/agents/$agent_id/pulses" '{"status":"ok","latency_ms":18.4,"message":"smoke ok"}' | jq -r .state)"
check "after error pulse" "critical" \
  "$(api POST "/api/agents/$agent_id/pulses" '{"status":"error","message":"smoke failure"}' | jq -r .state)"
check "pulse history" "2" "$(api GET "/api/agents/$agent_id/pulses" | jq 'length')"
check "duplicate name rejected" "409" \
  "$(curl -sS -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' \
      -d "{\"name\":\"$AGENT_NAME\"}" "$API/api/agents")"

overview=$(api GET /api/overview)
check "overview counts the agent" "true" \
  "$(jq --argjson n "$(jq -r .agents <<<"$overview")" -n '$n >= 1')"

log "cleaning up"
check "delete" "204" "$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE "$API/api/agents/$agent_id")"
check "gone" "404" "$(curl -sS -o /dev/null -w '%{http_code}' "$API/api/agents/$agent_id")"

if curl -sf -o /dev/null "$WEB"; then
  log "checking the dashboard"
  check "dashboard html" "200" "$(curl -sS -o /dev/null -w '%{http_code}' "$WEB")"
  check "dashboard api proxy" "ok" "$(curl -sS "$WEB/health" | jq -r .status)"
else
  log "dashboard not running on $WEB, skipping its checks"
fi

if ((failures)); then
  die "$failures check(s) failed"
fi
log "all end-to-end checks passed"
