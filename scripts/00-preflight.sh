#!/usr/bin/env bash
set -euo pipefail

echo "==> Checking kubectl context"
kubectl cluster-info >/dev/null
kubectl get nodes -o wide

echo
echo "==> Node resources (CPU / MEM)"
kubectl get nodes -o custom-columns='NAME:.metadata.name,CPU:.status.allocatable.cpu,MEM:.status.allocatable.memory'

echo
echo "==> StorageClasses (need at least one default for PVCs)"
kubectl get storageclass || true

echo
echo "==> Existing LoadBalancer support (MetalLB)"
kubectl get pods -n metallb-system 2>/dev/null || echo "MetalLB not installed yet"

echo
echo "==> Check the node IPs used for the registry NodePort and MetalLB pool"
ip -4 addr show 2>/dev/null | grep -E "inet " || ifconfig | grep "inet " || true

echo
echo "Preflight finished. Expected: >=3 Ready nodes, >=16GiB RAM total for the full stack."
