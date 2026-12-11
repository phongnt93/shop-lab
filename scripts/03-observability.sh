#!/usr/bin/env bash
set -euo pipefail

KPS_VERSION="${KPS_VERSION:-65.5.1}"
ECK_VERSION="${ECK_VERSION:-2.16.1}"
GRAFANA_PASSWORD="${GRAFANA_PASSWORD:-shop-lab-admin}"

echo "==> kube-prometheus-stack (Prometheus, Alertmanager, Grafana) ${KPS_VERSION}"
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update prometheus-community
helm upgrade --install kps prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace --version "${KPS_VERSION}" \
  --set grafana.adminPassword="${GRAFANA_PASSWORD}" \
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
  --set prometheus.prometheusSpec.podMonitorSelectorNilUsesHelmValues=false \
  --set prometheus.prometheusSpec.retention=3d \
  --set prometheus.prometheusSpec.resources.requests.memory=512Mi \
  --set prometheus.prometheusSpec.resources.requests.cpu=200m \
  --set alertmanager.enabled=true --wait --timeout 10m

echo "==> ECK operator ${ECK_VERSION}"
helm repo add elastic https://helm.elastic.co
helm repo update elastic
helm upgrade --install elastic-operator elastic/eck-operator \
  -n elastic-system --create-namespace --version "${ECK_VERSION}" --wait --timeout 10m

echo "==> Elasticsearch + Kibana (logging namespace)"
kubectl apply -f deploy/k8s/logging/elasticsearch.yaml
kubectl -n logging wait elasticsearch/shop-logs --for=condition=Ready --timeout=900s
kubectl -n logging wait kibana/shop-kibana --for=condition=Ready --timeout=900s

echo "==> Filebeat DaemonSet (container logs -> Elasticsearch)"
kubectl apply -f deploy/k8s/logging/filebeat.yaml

echo
echo "Observability ready."
echo "Grafana (admin/${GRAFANA_PASSWORD}): kubectl -n monitoring port-forward svc/kps-grafana 3000:80"
echo "Kibana: kubectl -n logging port-forward svc/shop-kibana-kb-http 5601:5601"
echo "Next: 04-deploy-shop.sh"
