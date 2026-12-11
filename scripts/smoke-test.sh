#!/usr/bin/env bash
set -euo pipefail

# End-to-end smoke test through the Istio ingress -> API gateway.
# Requires: curl, jq.
GATEWAY_URL="${GATEWAY_URL:-http://shop.local}"
HOST_HEADER="${HOST_HEADER:-shop.local}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@shop.local}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin@12345}"
PASS=0
FAIL=0
RUN_ID="$(date +%s)"
BUYER_EMAIL="buyer-${RUN_ID}@shop.local"

request() {
  local method="$1" path="$2" token="${3:-}" body="${4:-}"
  local args=(-sS -o /tmp/smoke-body.json -w "%{http_code}" -X "${method}"
    -H "Host: ${HOST_HEADER}" -H "content-type: application/json")
  [[ -n "${token}" ]] && args+=(-H "authorization: Bearer ${token}")
  [[ -n "${body}" ]] && args+=(-d "${body}")
  curl "${args[@]}" "${GATEWAY_URL}${path}"
}

check() {
  local name="$1" expected="$2" actual="$3"
  if [[ "${actual}" == "${expected}" ]]; then
    echo "PASS ${name} (HTTP ${actual})"
    PASS=$((PASS + 1))
  else
    echo "FAIL ${name} (expected ${expected}, got ${actual})"
    cat /tmp/smoke-body.json || true
    echo
    FAIL=$((FAIL + 1))
  fi
}

echo "==> 1. Gateway health"
check "gateway healthz" 200 "$(request GET /healthz)"

echo "==> 2. Admin login (falls back to register on a fresh cluster)"
status="$(request POST /api/auth/login '' "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}")"
if [[ "${status}" != "200" ]]; then
  request POST /api/auth/register '' "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}" >/dev/null
  status="$(request POST /api/auth/login '' "{\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}")"
fi
check "admin login" 200 "${status}"
ADMIN_TOKEN="$(jq -r '.accessToken' /tmp/smoke-body.json)"

echo "==> 3. Create a product (Redis-backed catalog)"
status="$(request POST /api/products "${ADMIN_TOKEN}" \
  "{\"name\":\"Lab Keyboard ${RUN_ID}\",\"price\":49.99,\"description\":\"smoke test\"}")"
check "create product" 201 "${status}"
PRODUCT_ID="$(jq -r '.id' /tmp/smoke-body.json)"

echo "==> 4. Catalog read (cache miss + hit)"
check "list products (miss)" 200 "$(request GET /api/products)"
check "get product (hit)" 200 "$(request GET "/api/products/${PRODUCT_ID}")"

echo "==> 5. Buyer registration"
status="$(request POST /api/auth/register '' "{\"email\":\"${BUYER_EMAIL}\",\"password\":\"Buyer@12345\"}")"
check "register buyer" 201 "${status}"
request POST /api/auth/login '' "{\"email\":\"${BUYER_EMAIL}\",\"password\":\"Buyer@12345\"}" >/dev/null
BUYER_TOKEN="$(jq -r '.accessToken' /tmp/smoke-body.json)"

echo "==> 6. Stock before"
status="$(request GET "/api/inventory/${PRODUCT_ID}" "${BUYER_TOKEN}")"
check "stock before" 200 "${status}"
STOCK_BEFORE="$(jq -r '.available' /tmp/smoke-body.json)"

echo "==> 7. Place order (catalog -> inventory -> payment -> shipping)"
status="$(request POST /api/orders "${BUYER_TOKEN}" \
  "{\"items\":[{\"productId\":\"${PRODUCT_ID}\",\"quantity\":2}],\"address\":\"Hanoi, VN\"}")"
check "create order" 201 "${status}"
ORDER_ID="$(jq -r '.id' /tmp/smoke-body.json)"
ORDER_STATUS="$(jq -r '.status' /tmp/smoke-body.json)"
[[ "${ORDER_STATUS}" == "CONFIRMED" ]] && check "order confirmed" CONFIRMED CONFIRMED || check "order confirmed" CONFIRMED "${ORDER_STATUS}"

echo "==> 8. Payment and shipment records"
check "payment record" 200 "$(request GET "/api/payments/${ORDER_ID}" "${BUYER_TOKEN}")"
check "shipment record" 200 "$(request GET "/api/shipments/${ORDER_ID}" "${BUYER_TOKEN}")"

echo "==> 9. Stock after (expected ${STOCK_BEFORE} - 2)"
status="$(request GET "/api/inventory/${PRODUCT_ID}" "${BUYER_TOKEN}")"
check "stock after" 200 "${status}"
STOCK_AFTER="$(jq -r '.available' /tmp/smoke-body.json)"
if [[ "${STOCK_AFTER}" -eq $((STOCK_BEFORE - 2)) ]]; then
  check "stock decremented" ok ok
else
  check "stock decremented" $((STOCK_BEFORE - 2)) "${STOCK_AFTER}"
fi

echo "==> 10. Unauthorized access is rejected"
check "protected route without token" 401 "$(request GET /api/orders)"

echo "==> 11. Async pipeline (Kafka -> RabbitMQ -> email worker log)"
if command -v kubectl >/dev/null 2>&1; then
  sleep 5
  if kubectl -n shop logs deploy/email-worker --tail=200 2>/dev/null | grep -q "EMAIL_SENT"; then
    check "email worker processed order" ok ok
  else
    echo "WARN email worker log not visible yet (check: kubectl -n shop logs deploy/email-worker)"
  fi
fi

echo
echo "Result: ${PASS} passed, ${FAIL} failed"
echo "Order: ${ORDER_ID} | Product: ${PRODUCT_ID}"
[[ "${FAIL}" -eq 0 ]]
