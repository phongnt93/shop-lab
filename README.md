# shop-lab — E-commerce microservices DevOps lab

Bản lab dựng theo sơ đồ hệ thống: `Users → LoadBalancer → API Gateway → 6 microservices`
chạy trên Kubernetes + Istio, với Postgres, Redis, Kafka, RabbitMQ, ELK, Prometheus/Grafana,
registry nội bộ và secrets lấy từ Vault qua External Secrets Operator.

## Thành phần

| Sơ đồ | Hiện thực trong lab |
|---|---|
| Load Balancer | MetalLB + `istio-ingressgateway` |
| API Gateway (routing/auth/rate limit) | `services/gateway` (JWT + rate limit + reverse proxy) |
| Identity | `services/identity` (register/login, JWT, seed admin) |
| Product Catalog + Redis cache | `services/catalog` |
| Order (orchestrator) | `services/order` (catalog → inventory → payment → shipping → Kafka) |
| Inventory | `services/inventory` (reserve/release, idempotent theo orderId) |
| Payment + Stripe | `services/payment` (mock mặc định, Stripe test mode qua `MOCK_STRIPE=false`) |
| Shipping | `services/shipping` |
| Kafka + Notification Worker | Strimzi KRaft 1 broker, topic `order-events` → `workers/notification` |
| RabbitMQ + Email Worker | queue `email.jobs` → `workers/email` (log `EMAIL_SENT`) |
| Service Mesh | Istio: STRICT mTLS + AuthorizationPolicy theo ServiceAccount |
| Monitoring | kube-prometheus-stack (ServiceMonitor trên mọi service) |
| Logging | ECK (Elasticsearch + Kibana) + Filebeat DaemonSet |
| ECR Registry | `registry:2` nội bộ, NodePort `30500` |
| Secrets and Config | Vault (dev) + External Secrets Operator → `shop-secrets` |
| CI/CD | GitHub Actions: build + unit test + build/push image matrix |

## Cấu trúc

```
libs/common/            # env, JWT, metrics, health, kafka, typeorm, redis
services/*/src          # 7 NestJS apps (6 service + gateway) + unit tests
workers/*/src           # notification (Kafka->RabbitMQ), email (RabbitMQ consumer)
deploy/helm/            # Helm chart dùng chung cho mọi workload
deploy/k8s/             # manifests: shop, data, istio, logging, registry
scripts/                # preflight, addons, platform, observability, deploy, smoke
```

## Yêu cầu

- 3 VM kubeadm đã chạy (khuyến nghị ≥ 4 vCPU / 12 GB mỗi VM cho full stack).
- Máy chạy script: `kubectl`, `helm`, `docker`, `jq`, Git Bash/WSL.
- 1 IP trống trong LAN cho MetalLB; sửa `METALLB_RANGE` trong `scripts/01-cluster-addons.sh`.
- Mỗi node cấu hình registry insecure trước khi deploy (xem bước 2).

## Triển khai

```bash
# 0) Preflight
bash scripts/00-preflight.sh

# 1) Add-ons: MetalLB, local-path, Istio, Strimzi, registry
bash scripts/01-cluster-addons.sh

# 2) Trên TỪNG node (root): cho containerd pull registry HTTP
REGISTRY_HOST=<NODE_IP>:30500 bash scripts/node-insecure-registry.sh

# 3) Data + secrets + Kafka
bash scripts/02-platform.sh

# 4) Observability (Prometheus/Grafana, ELK)
bash scripts/03-observability.sh

# 5) Build, push, deploy
REGISTRY=<NODE_IP>:30500 TAG=lab bash scripts/04-deploy-shop.sh

# 6) QA end-to-end
GATEWAY_URL=http://<INGRESS_IP> HOST_HEADER=shop.local bash scripts/smoke-test.sh
```

Chạy test cục bộ:

```bash
npm ci
npm run build
npm test
```

## Luồng nghiệp vụ

1. Client xác thực qua `identity`, nhận JWT; gateway verify và inject header `x-user-*`.
2. `POST /api/orders` (cần JWT): order lấy giá từ catalog, reserve stock, charge (Stripe mock),
   tạo shipment, lưu `CONFIRMED`, publish `order.created` vào Kafka.
3. Notification worker đọc Kafka → đẩy job sang RabbitMQ; email worker log `EMAIL_SENT`.
4. Lỗi ở bất kỳ bước nào → release stock, order `FAILED`, publish `order.failed`.
5. RabbitMQ management/Kibana/Grafana truy cập qua `kubectl port-forward`.

## Giao diện web

SPA tĩnh 1 file (`public/index.html`, không build step) do chính `api-gateway` phục vụ tại `/`
và proxy mọi call qua `/api/*` — nhờ vậy UI dùng đúng luồng ingress → gateway → JWT → service.

```bash
# sau bước 5 ở trên
open http://<INGRESS_IP>/                # thêm dòng shop.local -> <INGRESS_IP> vào hosts
# hoặc chạy gateway cục bộ (cần các service trỏ đúng *_URL)
npm run build && npm run start:gateway   # http://localhost:8080/
```

Chức năng: đăng nhập/đăng ký lấy JWT, xem catalog (public), thêm sản phẩm khi role `admin`,
đặt hàng (gửi `items` + `address`), theo dõi trạng thái `PENDING/CONFIRMED/FAILED` và xem chi tiết đơn.
Tài khoản admin seed sẵn: `admin@shop.local` / `Admin@12345` (override bằng `ADMIN_EMAIL`/`ADMIN_PASSWORD`).

Docker image của gateway đã copy sẵn thư mục `public/`; khi sửa UI chỉ cần rebuild image `gateway`.

## Ghi chú bảo mật (chỉ áp dụng cho lab)

- Vault chạy dev mode với root token `root`; thay bằng Vault production trước khi dùng thật.
- Registry không bật auth/TLS; bật htpasswd + TLS khi mở rộng.
- `DB_SYNC=true` (TypeORM tự tạo bảng); production phải dùng migration.
- Gửi email là giả lập log; thay bằng SMTP/SES ở `workers/email`.
