#!/usr/bin/env bash
set -euo pipefail

# Run on EVERY kubeadm node so containerd can pull from the lab registry
# (plain HTTP, no TLS). Requires root.
REGISTRY_HOST="${REGISTRY_HOST:?Set REGISTRY_HOST, e.g. 192.168.100.11:30500}"
CONFIG=/etc/containerd/config.toml

if ! grep -q "${REGISTRY_HOST}" "${CONFIG}"; then
  cat >> "${CONFIG}" <<EOF

[plugins."io.containerd.grpc.v1.cri".registry.mirrors."${REGISTRY_HOST}"]
  endpoint = ["http://${REGISTRY_HOST}"]
EOF
  systemctl restart containerd
  echo "containerd restarted with insecure registry ${REGISTRY_HOST}"
else
  echo "Registry ${REGISTRY_HOST} already configured"
fi
