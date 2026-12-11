#!/usr/bin/env bash
set -euo pipefail

# Builds and pushes all images, then installs each workload via the shared
# Helm chart. Run from the repo root.
REGISTRY="${REGISTRY:?Set REGISTRY, e.g. REGISTRY=192.168.100.11:30500}"
TAG="${TAG:-lab}"
SKIP_BUILD="${SKIP_BUILD:-0}"

SERVICES=(identity catalog order inventory payment shipping gateway notification email)
PORTS=(3001 3002 3003 3004 3005 3006 8080 0 0)

for i in "${!SERVICES[@]}"; do
  svc="${SERVICES[$i]}"
  port="${PORTS[$i]}"
  context="services/${svc}"
  if [[ "${svc}" == "notification" || "${svc}" == "email" ]]; then
    context="workers/${svc}"
  fi

  if [[ "${SKIP_BUILD}" != "1" ]]; then
    echo "==> Building ${svc} (${context})"
    docker build --build-arg "SERVICE=${context}" -t "${REGISTRY}/shop/${svc}:${TAG}" .
    docker push "${REGISTRY}/shop/${svc}:${TAG}"
  fi

  echo "==> Deploying ${svc}"
  helm upgrade --install "${svc}" deploy/helm/shop-service -n shop \
    --set "image.repository=${REGISTRY}/shop/${svc}" \
    --set "image.tag=${TAG}" \
    --set "port=${port}" \
    --set serviceMonitor.enabled=true
done

echo "==> Applying Istio routing, mTLS and authorization policies"
kubectl apply -f deploy/k8s/istio/

echo "==> Waiting for rollouts"
for svc in "${SERVICES[@]}"; do
  kubectl -n shop rollout status "deploy/${svc}" --timeout=300s
done

echo
kubectl -n shop get pods -o wide
INGRESS_IP="$(kubectl -n istio-system get svc istio-ingressgateway -o jsonpath='{.status.loadBalancer.ingress[0].ip}')"
echo
echo "Ingress IP: ${INGRESS_IP}"
echo "Test with:  GATEWAY_URL=http://${INGRESS_IP} bash scripts/smoke-test.sh"
echo "(or add '${INGRESS_IP} shop.local' to your hosts file and use the default URL)"
