#!/usr/bin/env bash
set -euo pipefail

# Installs cluster add-ons: MetalLB, local-path storage, Istio, Strimzi and
# the internal container registry. Override versions via env if needed.
ISTIO_VERSION="${ISTIO_VERSION:-1.24.3}"
STRIMZI_VERSION="${STRIMZI_VERSION:-0.45.0}"
METALLB_VERSION="${METALLB_VERSION:-0.14.8}"
LOCAL_PATH_VERSION="${LOCAL_PATH_VERSION:-0.0.28}"
METALLB_RANGE="${METALLB_RANGE:-192.168.100.240-192.168.100.250}"

echo "==> MetalLB"
kubectl apply -f "https://raw.githubusercontent.com/metallb/metallb/v${METALLB_VERSION}/config/manifests/metallb-native.yaml"
kubectl -n metallb-system rollout status deploy/controller --timeout=180s
kubectl -n metallb-system rollout status ds/speaker --timeout=180s

cat <<EOF | kubectl apply -f -
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata:
  name: shop-pool
  namespace: metallb-system
spec:
  addresses:
    - ${METALLB_RANGE}
---
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata:
  name: shop-l2
  namespace: metallb-system
spec:
  ipAddressPools:
    - shop-pool
EOF

echo "==> local-path-provisioner (default StorageClass for lab PVCs)"
kubectl apply -f "https://raw.githubusercontent.com/rancher/local-path-provisioner/v${LOCAL_PATH_VERSION}/deploy/local-path-storage.yaml"
kubectl -n local-path-storage rollout status deploy/local-path-provisioner --timeout=180s
kubectl patch storageclass local-path \
  -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'

echo "==> Istio (base, istiod, ingress gateway) ${ISTIO_VERSION}"
helm repo add istio https://istio-release.storage.googleapis.com/charts
helm repo update istio
helm upgrade --install istio-base istio/base -n istio-system --create-namespace --version "${ISTIO_VERSION}" --wait
helm upgrade --install istiod istio/istiod -n istio-system --version "${ISTIO_VERSION}" --wait
helm upgrade --install istio-ingressgateway istio/gateway -n istio-system --version "${ISTIO_VERSION}" --wait

echo "==> Strimzi Kafka operator ${STRIMZI_VERSION}"
helm repo add strimzi https://strimzi.io/charts/
helm repo update strimzi
helm upgrade --install strimzi-operator strimzi/strimzi-kafka-operator \
  -n kafka --create-namespace --version "${STRIMZI_VERSION}" --wait

echo "==> Namespaces"
kubectl apply -f deploy/k8s/shop/namespace.yaml
kubectl create namespace data --dry-run=client -o yaml | kubectl apply -f -

echo "==> Internal registry (NodePort 30500)"
kubectl apply -f deploy/k8s/registry/registry.yaml
kubectl -n registry rollout status deploy/registry --timeout=180s

echo
echo "Add-ons installed. Ingress IP:"
kubectl -n istio-system get svc istio-ingressgateway -o jsonpath='{.status.loadBalancer.ingress[0].ip}{"\n"}'
echo "Next: 02-platform.sh"
