#!/usr/bin/env bash
set -euo pipefail

VAULT_VERSION="${VAULT_VERSION:-0.28.1}"
ESO_VERSION="${ESO_VERSION:-0.12.1}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-shop-lab-pg}"
JWT_SECRET="${JWT_SECRET:-shop-lab-jwt-secret-change-me}"
STRIPE_SECRET_KEY="${STRIPE_SECRET_KEY:-sk_test_dummy}"
RABBITMQ_USER="${RABBITMQ_USER:-shop}"
RABBITMQ_PASSWORD="${RABBITMQ_PASSWORD:-shop-lab-mq}"

echo "==> Vault (dev mode - lab only)"
helm repo add hashicorp https://helm.releases.hashicorp.com
helm repo update hashicorp
helm upgrade --install vault hashicorp/vault -n vault --create-namespace \
  --version "${VAULT_VERSION}" \
  --set "server.dev.enabled=true" \
  --set "server.dev.devRootToken=root" \
  --set "injector.enabled=false" \
  --set "ui.enabled=true" --wait --timeout 5m

kubectl -n vault wait --for=condition=Ready pod/vault-0 --timeout=180s

echo "==> Seeding Vault KV (secret/shop)"
kubectl -n vault exec vault-0 -- vault kv put secret/shop \
  postgres-password="${POSTGRES_PASSWORD}" \
  jwt-secret="${JWT_SECRET}" \
  stripe-secret-key="${STRIPE_SECRET_KEY}" \
  rabbitmq-user="${RABBITMQ_USER}" \
  rabbitmq-password="${RABBITMQ_PASSWORD}" \
  "rabbitmq-url=amqp://${RABBITMQ_USER}:${RABBITMQ_PASSWORD}@rabbitmq.data.svc.cluster.local:5672"

echo "==> External Secrets Operator ${ESO_VERSION}"
helm repo add external-secrets https://charts.external-secrets.io
helm repo update external-secrets
helm upgrade --install external-secrets external-secrets/external-secrets \
  -n external-secrets --create-namespace --version "${ESO_VERSION}" \
  --set installCRDs=true --wait

kubectl -n external-secrets rollout status deploy/external-secrets --timeout=180s

kubectl -n external-secrets create secret generic vault-token \
  --from-literal=token=root --dry-run=client -o yaml | kubectl apply -f -

echo "==> Secret store and shop-secrets ExternalSecret"
kubectl apply -f deploy/k8s/shop/externalsecret.yaml

echo "==> Data services (Postgres, Redis, RabbitMQ)"
kubectl apply -f deploy/k8s/data/postgres.yaml
kubectl apply -f deploy/k8s/data/redis.yaml
kubectl apply -f deploy/k8s/data/rabbitmq.yaml

echo "==> Kafka cluster (Strimzi, KRaft, single broker)"
kubectl apply -f deploy/k8s/data/kafka.yaml

echo "Waiting for Kafka to become Ready (up to 10m)..."
kubectl -n data wait kafka/shop-kafka --for=condition=Ready --timeout=600s

echo "==> Kafka topics (retry until the topic operator accepts them)"
for attempt in 1 2 3 4 5 6; do
  if kubectl apply -f deploy/k8s/data/topics.yaml; then break; fi
  echo "  topic apply failed, retrying in 20s ($attempt/6)"
  sleep 20
done

echo "==> Waiting for ExternalSecrets to sync from Vault"
for attempt in $(seq 1 18); do
  if kubectl -n shop get secret shop-secrets >/dev/null 2>&1 \
     && kubectl -n data get secret postgres-auth >/dev/null 2>&1 \
     && kubectl -n data get secret rabbitmq-auth >/dev/null 2>&1; then
    echo "  secrets synced"
    break
  fi
  sleep 10
done
kubectl -n shop get secret shop-secrets
kubectl -n data get secret postgres-auth rabbitmq-auth

echo "==> Waiting for data services"
kubectl -n data rollout status statefulset/postgres --timeout=300s
kubectl -n data rollout status deploy/redis --timeout=300s
kubectl -n data rollout status deploy/rabbitmq --timeout=300s

echo
echo "Platform ready. RabbitMQ management: kubectl -n data port-forward svc/rabbitmq 15672:15672"
echo "Next: 03-observability.sh"
