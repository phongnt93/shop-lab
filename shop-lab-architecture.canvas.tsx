import {
  Callout,
  Card,
  Divider,
  Grid,
  H1,
  H2,
  Row,
  ScrollArea,
  Stack,
  Stat,
  Tag,
  Text,
  useCanvasState,
  useHostTheme,
} from 'qoder/canvas';

type ScenarioId = 'order' | 'auth' | 'async' | 'error' | 'obs';
type EdgeType = 'http' | 'db' | 'async' | 'ext' | 'telemetry' | 'ci';

interface Step {
  t: string;
  d: string;
}

interface Scenario {
  id: ScenarioId;
  label: string;
  tag: string;
  summary: string;
  note: { tone: 'info' | 'warning' | 'danger' | 'success'; title: string; body: string };
  nodes: string[];
  edges: string[];
  steps: Step[];
  files: string[];
  verify: string;
  marks?: Mark[];
}

interface Node {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
}

interface Edge {
  id: string;
  type: EdgeType;
  d: string;
  label?: string;
  lx?: number;
  ly?: number;
}

interface Mark {
  node: string;
  text: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SVG_W = 1536;
const SVG_H = 940;

const ZONES = [
  { x: 16, y: 60, w: 160, h: 310, label: 'NGƯỜI DÙNG' },
  { x: 196, y: 60, w: 150, h: 310, label: 'EDGE' },
  { x: 366, y: 60, w: 150, h: 310, label: 'API GATEWAY' },
  { x: 536, y: 60, w: 290, h: 470, label: 'ISTIO MESH · NS SHOP' },
  { x: 846, y: 60, w: 330, h: 300, label: 'ASYNC / MESSAGING' },
  { x: 1196, y: 60, w: 320, h: 430, label: 'NGOÀI CLUSTER' },
  { x: 536, y: 560, w: 640, h: 220, label: 'DỮ LIỆU · STATEFULSET + PVC' },
  { x: 16, y: 790, w: 1500, h: 130, label: 'PLATFORM & TOOLING' },
];

const NODES: Node[] = [
  { id: 'web', x: 32, y: 120, w: 128, h: 56, lines: ['Web SPA', 'HTTPS → :443'] },
  { id: 'mobile', x: 32, y: 196, w: 128, h: 56, lines: ['Mobile / curl', 'Bearer JWT'] },
  { id: 'smoke', x: 32, y: 272, w: 128, h: 56, lines: ['smoke-test.sh', '11 bước QA'] },

  { id: 'metallb', x: 212, y: 130, w: 118, h: 64, lines: ['MetalLB', 'VIP .240'] },
  { id: 'ingress', x: 212, y: 230, w: 118, h: 110, lines: ['istio-ingress', 'gateway', ':80 → :443'] },

  { id: 'gw', x: 382, y: 150, w: 118, h: 150, lines: ['api-gateway', 'JWT verify', 'x-user-* inject', 'rate-limit 120/m', 'proxy → services'] },

  { id: 'identity', x: 556, y: 100, w: 250, h: 56, lines: ['identity-service', 'login / register · JWT'] },
  { id: 'catalog', x: 556, y: 165, w: 250, h: 56, lines: ['catalog-service', 'sản phẩm · cache Redis'] },
  { id: 'order', x: 556, y: 230, w: 250, h: 56, lines: ['order-service', 'orchestrator · Saga'] },
  { id: 'inventory', x: 556, y: 295, w: 250, h: 56, lines: ['inventory-service', 'reserve / release'] },
  { id: 'payment', x: 556, y: 360, w: 250, h: 56, lines: ['payment-service', 'Stripe test mode'] },
  { id: 'shipping', x: 556, y: 425, w: 250, h: 56, lines: ['shipping-service', 'tạo vận đơn'] },

  { id: 'kafka', x: 866, y: 140, w: 140, h: 60, lines: ['Kafka (KRaft)', 'topic order-events'] },
  { id: 'notif', x: 1024, y: 140, w: 136, h: 60, lines: ['notification-worker', 'consume events'] },
  { id: 'rabbit', x: 866, y: 240, w: 140, h: 60, lines: ['RabbitMQ', 'queue email.jobs'] },
  { id: 'email', x: 1024, y: 240, w: 136, h: 60, lines: ['email-worker', 'SMTP mock'] },

  { id: 'pg', x: 556, y: 600, w: 250, h: 80, lines: ['PostgreSQL', '1 instance · 6 schema', '1 schema / service'] },
  { id: 'redis', x: 836, y: 600, w: 190, h: 80, lines: ['Redis', 'cache giá catalog'] },

  { id: 'gh', x: 1214, y: 100, w: 284, h: 90, lines: ['GitHub Actions', 'build + 27 unit tests', 'push registry:2 → helm upgrade'] },
  { id: 'stripe', x: 1214, y: 330, w: 284, h: 110, lines: ['Stripe API', 'test mode', 'PaymentIntent / refund'] },

  { id: 'p1', x: 32, y: 826, w: 238, h: 76, lines: ['Istio control plane', 'istiod · PeerAuth STRICT', 'AuthorizationPolicy theo SA'] },
  { id: 'p2', x: 282, y: 826, w: 238, h: 76, lines: ['kube-prometheus-stack', 'Prometheus · Grafana', 'ServiceMonitor :9464 / 15s'] },
  { id: 'p3', x: 532, y: 826, w: 238, h: 76, lines: ['ECK', 'Elasticsearch · Kibana', 'Filebeat DaemonSet'] },
  { id: 'p4', x: 782, y: 826, w: 238, h: 76, lines: ['Vault + ESO', 'KV → ExternalSecret', 'secret shop-db / shop-app'] },
  { id: 'p5', x: 1032, y: 826, w: 238, h: 76, lines: ['registry:2', 'NodePort 30500', 'insecure-registry (node)'] },
  { id: 'p6', x: 1282, y: 826, w: 238, h: 76, lines: ['kubeadm · 3 VM', '1 control-plane', '2 worker · Calico CNI'] },
];

const EDGES: Edge[] = [
  { id: 'e-web', type: 'http', d: 'M160 148 H212' },
  { id: 'e-mobile', type: 'http', d: 'M160 224 H200 V172 H212' },
  { id: 'e-smoke', type: 'http', d: 'M160 300 H192 V186 H212' },
  { id: 'e-metal', type: 'http', d: 'M271 194 V230' },
  { id: 'e-ing', type: 'http', d: 'M330 285 H356 V225 H382' },

  { id: 'g-identity', type: 'http', d: 'M500 225 H528 V128 H556' },
  { id: 'g-catalog', type: 'http', d: 'M500 225 H528 V193 H556' },
  { id: 'g-order', type: 'http', d: 'M500 225 H528 V258 H556' },
  { id: 'g-inventory', type: 'http', d: 'M500 225 H528 V323 H556' },
  { id: 'g-payment', type: 'http', d: 'M500 225 H528 V388 H556' },
  { id: 'g-shipping', type: 'http', d: 'M500 225 H528 V453 H556' },

  { id: 'd-identity', type: 'db', d: 'M806 128 H818 V592 H681 V600' },
  { id: 'd-catalog', type: 'db', d: 'M806 193 H818 V592 H681 V600' },
  { id: 'd-order', type: 'db', d: 'M806 258 H818 V592 H681 V600' },
  { id: 'd-inventory', type: 'db', d: 'M806 323 H818 V592 H681 V600' },
  { id: 'd-payment', type: 'db', d: 'M806 388 H818 V592 H681 V600' },
  { id: 'd-shipping', type: 'db', d: 'M806 453 H818 V592 H681 V600' },
  { id: 'd-order-redis', type: 'db', d: 'M806 258 H818 V540 H900 V600' },

  { id: 'a-order-kafka', type: 'async', d: 'M806 258 C 836 258 836 178 866 170', label: 'order.created', lx: 870, ly: 130 },
  { id: 'a-kafka-notif', type: 'async', d: 'M1006 170 H1024' },
  { id: 'a-notif-rabbit', type: 'async', d: 'M1092 200 C 1092 232 1040 236 1006 262' },
  { id: 'a-rabbit-email', type: 'async', d: 'M1006 270 H1024' },

  { id: 'x-stripe', type: 'ext', d: 'M806 388 C 1000 388 1080 385 1214 385' },
  { id: 'x-ci', type: 'ci', d: 'M1498 145 H1508 V770 H1151 V812' },
  { id: 't-obs', type: 'telemetry', d: 'M536 470 H512 V772 H401 V826' },
];

const SCENARIOS: Scenario[] = [
  {
    id: 'order',
    label: 'Đặt hàng (Saga)',
    tag: 'Đặt hàng (Saga)',
    summary:
      'POST /api/orders đi qua gateway, order-service điều phối catalog → inventory → payment → shipping, ghi Postgres rồi phát order.created lên Kafka để gửi email bất đồng bộ.',
    note: {
      tone: 'info',
      title: 'Saga orchestration nằm trong order-service',
      body: 'Mỗi bước có compensating action. Response 201 chỉ trả sau khi đơn CONFIRMED; event chỉ phục vụ tác vụ phụ (email, thông báo) nên không nằm trên critical path.',
    },
    nodes: ['web', 'metallb', 'ingress', 'gw', 'catalog', 'order', 'inventory', 'payment', 'shipping', 'pg', 'redis', 'stripe', 'kafka', 'notif', 'rabbit', 'email'],
    edges: ['e-web', 'e-metal', 'e-ing', 'g-order', 'g-catalog', 'g-inventory', 'g-payment', 'g-shipping', 'd-order', 'd-catalog', 'd-inventory', 'd-payment', 'd-shipping', 'd-order-redis', 'x-stripe', 'a-order-kafka', 'a-kafka-notif', 'a-notif-rabbit', 'a-rabbit-email'],
    steps: [
      { t: 'Client → MetalLB → istio-ingressgateway', d: 'HTTPS :443; host shop.local trỏ về VIP .240' },
      { t: 'api-gateway verify JWT', d: 'inject x-user-id/email/role, rate-limit 120 req/phút, xoá header giả mạo' },
      { t: 'order-service lấy giá từ catalog-service', d: 'HTTP nội bộ qua Service DNS; giá cache ở Redis' },
      { t: 'Tạo order PENDING', d: 'ghi schema order trong Postgres dùng chung instance' },
      { t: 'inventory.reserve()', d: 'giữ kho, trả reservationId để release nếu lỗi' },
      { t: 'payment.charge()', d: 'Stripe test mode → PaymentIntent succeeded' },
      { t: 'shipping.create() → CONFIRMED', d: 'tạo shipment; trả 201 { orderId, status }' },
      { t: 'Kafka order.created → notification → RabbitMQ → email-worker', d: 'async: lỗi gửi email không làm fail đơn' },
    ],
    files: ['services/order/src/order.service.ts', 'services/gateway/src/proxy.ts', 'deploy/helm/shop-service/values.yaml'],
    verify: 'kubectl -n shop logs deploy/order-service -f | grep -m1 order.created',
  },
  {
    id: 'auth',
    label: 'Xác thực JWT',
    tag: 'Xác thực JWT',
    summary:
      'identity-service phát JWT khi login; gateway chỉ verify chữ ký rồi inject danh tính vào header nội bộ. Toàn bộ traffic service-to-service chạy mTLS STRICT.',
    note: {
      tone: 'warning',
      title: 'Không tin header từ client',
      body: 'Gateway xoá mọi x-user-* trước khi verify. AuthorizationPolicy chỉ cho ServiceAccount được khai báo gọi đúng service đích — phòng thủ theo chiều sâu.',
    },
    nodes: ['web', 'mobile', 'metallb', 'ingress', 'gw', 'identity', 'order', 'pg'],
    edges: ['e-web', 'e-mobile', 'e-metal', 'e-ing', 'g-identity', 'g-order', 'd-identity'],
    steps: [
      { t: 'POST /api/auth/login — public route', d: 'gateway bỏ qua verify theo whitelist method + path' },
      { t: 'identity-service so khớp bcrypt', d: 'schema identity · bảng users' },
      { t: 'Ký JWT HS256, TTL 1h', d: 'secret lấy từ Vault qua ExternalSecret' },
      { t: 'Client gửi Authorization: Bearer …', d: 'áp dụng cho các request /api/*' },
      { t: 'Gateway verify + inject x-user-id/email/role', d: 'header do client gửi đã bị xoá từ trước' },
      { t: 'Forward vào mesh', d: 'PeerAuthentication STRICT + AuthorizationPolicy theo ServiceAccount' },
    ],
    files: ['services/gateway/src/auth.middleware.ts', 'libs/common/src/tokens.ts', 'deploy/k8s/istio/authz.yaml'],
    verify: "curl -s -o /dev/null -w '%{http_code}\\n' localhost:8080/api/orders   # 401",
  },
  {
    id: 'async',
    label: 'Event async',
    tag: 'Event async',
    summary:
      'order-service publish order.created / order.failed lên topic order-events. notification-worker render email rồi đẩy job vào RabbitMQ; email-worker gửi và ack độc lập.',
    note: {
      tone: 'info',
      title: 'Kafka 1 broker chỉ đủ cho lab',
      body: 'Strimzi KRaft 1 broker, replication 1. Production cần 3 broker + replication 3. Consumer xử lý idempotent theo orderId để retry an toàn.',
    },
    nodes: ['order', 'pg', 'kafka', 'notif', 'rabbit', 'email'],
    edges: ['g-order', 'd-order', 'a-order-kafka', 'a-kafka-notif', 'a-notif-rabbit', 'a-rabbit-email'],
    steps: [
      { t: 'publish order.created (key = orderId)', d: 'giữ thứ tự trong partition' },
      { t: 'Kafka topic order-events', d: 'Strimzi KafkaNodePool, 3 partitions' },
      { t: 'notification-worker consume', d: 'consumer group notification' },
      { t: 'Render email → publish email.jobs', d: 'queue durable trên RabbitMQ' },
      { t: 'email-worker consume + gửi mock SMTP', d: 'ack thủ công, retry rồi vào DLQ' },
      { t: 'order.failed đi cùng topic', d: 'downstream chủ động bỏ qua đơn fail' },
    ],
    files: ['libs/common/src/kafka.ts', 'deploy/k8s/data/kafka.yaml', 'deploy/k8s/data/topics.yaml'],
    verify:
      'kubectl -n data exec kafka-broker-0 -- bin/kafka-topics.sh --describe --topic order-events --bootstrap-server localhost:9092',
  },
  {
    id: 'error',
    label: 'Lỗi & bù trừ',
    tag: 'Lỗi & bù trừ',
    summary:
      'Khi reserve hoặc charge thất bại, order-service chạy compensating transaction: release kho, đánh dấu FAILED, phát order.failed và trả 502 — không để đơn treo PENDING.',
    note: {
      tone: 'danger',
      title: 'Bẫy charge thành công nhưng shipment lỗi',
      body: 'Lab xử lý bằng release + refund mock theo idempotency key = orderId. Kịch bản này đã được cover trong order.service.spec (release inventory + FAILED).',
    },
    nodes: ['web', 'metallb', 'ingress', 'gw', 'order', 'inventory', 'payment', 'pg', 'kafka'],
    edges: ['e-web', 'e-metal', 'e-ing', 'g-order', 'g-inventory', 'g-payment', 'd-order', 'd-inventory', 'a-order-kafka'],
    steps: [
      { t: 'reserve()/charge() ném lỗi', d: 'hết kho, Stripe timeout, shipment 5xx' },
      { t: 'catch → inventory.release(reservationId)', d: 'compensating action, bỏ qua nếu chưa reserve' },
      { t: 'order.status = FAILED', d: 'ghi DB, không còn treo PENDING' },
      { t: 'publish order.failed', d: 'notification-worker bỏ qua đơn fail' },
      { t: 'API trả 502 BadGateway', d: 'message đã map, không lộ stack trace' },
      { t: 'Idempotency key = orderId', d: 'retry không charge 2 lần' },
    ],
    files: ['services/order/src/order.service.ts', 'services/inventory/src/inventory.service.ts', 'services/order/src/order.service.spec.ts'],
    verify: "npm test -- order.service.spec   # 'releases inventory and marks order FAILED'",
    marks: [
      { node: 'order', text: 'FAILED', tone: 'danger' },
      { node: 'inventory', text: 'release()', tone: 'warning' },
    ],
  },
  {
    id: 'obs',
    label: 'Observability + CI',
    tag: 'Observability + CI',
    summary:
      'Mỗi pod mở sidecar :9464 (/healthz /readyz /metrics) tách khỏi port nghiệp vụ. Prometheus scrape qua ServiceMonitor, Filebeat gom log về Elasticsearch, CI build → registry:2 → helm upgrade.',
    note: {
      tone: 'success',
      title: 'Probe và scrape không đi qua Istio',
      body: 'Annotation traffic.sidecar.istio.io/excludeInboundPorts: "9464" giúp kubelet probe và Prometheus scrape ổn định. Alert lab: orders_created_total ngừng tăng quá 5 phút.',
    },
    nodes: ['web', 'smoke', 'metallb', 'ingress', 'gw', 'identity', 'catalog', 'order', 'inventory', 'payment', 'shipping', 'pg', 'redis', 'kafka', 'notif', 'rabbit', 'email', 'gh', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6'],
    edges: ['e-web', 'e-smoke', 'e-metal', 'e-ing', 'g-order', 'd-order', 't-obs', 'x-ci'],
    steps: [
      { t: 'Sidecar :9464 trong từng pod', d: '/healthz /readyz /metrics, tách khỏi port 3001' },
      { t: 'ServiceMonitor scrape 15s', d: 'kube-prometheus-stack → Prometheus' },
      { t: 'Grafana + alert rule', d: 'orders_created_total, latency, error rate' },
      { t: 'Filebeat DaemonSet → Elasticsearch', d: 'index theo namespace shop/data' },
      { t: 'Kibana tra log theo orderId', d: 'retention lab 7 ngày (ILM)' },
      { t: 'GitHub Actions → registry:2 → helm upgrade', d: 'smoke-test.sh 11 bước sau deploy' },
    ],
    files: ['libs/common/src/metrics.ts', 'deploy/k8s/logging/filebeat.yaml', '.github/workflows/ci.yml'],
    verify: 'kubectl -n shop port-forward svc/order-service 9464:9464 & curl -s localhost:9464/metrics | head',
  },
];

const EDGE_META: { type: EdgeType; label: string; dash?: string }[] = [
  { type: 'http', label: 'HTTP nội bộ + mTLS' },
  { type: 'db', label: 'Postgres / Redis' },
  { type: 'async', label: 'Event async', dash: '7 5' },
  { type: 'ext', label: 'External API', dash: '5 4' },
  { type: 'telemetry', label: 'Metrics / log', dash: '2 5' },
  { type: 'ci', label: 'CI/CD', dash: '8 4' },
];

const CSS = `
.shl-node { transition: opacity 180ms ease-out; }
.shl-halo { opacity: 0; }
.shl-node.is-active .shl-halo { animation: shl-pulse 2.6s ease-in-out infinite; }
.shl-flow { stroke-dasharray: 9 6; animation: shl-dash 1.2s linear infinite; }
.shl-flow.is-slow { animation-duration: 1.9s; }
.shl-svg text { user-select: none; }
@keyframes shl-dash { to { stroke-dashoffset: -30; } }
@keyframes shl-pulse { 0%, 100% { opacity: .4; } 50% { opacity: .1; } }
@media (prefers-reduced-motion: reduce) {
  .shl-flow { animation: none; }
  .shl-node.is-active .shl-halo { animation: none; opacity: .4; }
}
`;

export default function ShopLabArchitecture() {
  const { tokens } = useHostTheme();
  const [scenarioId, setScenarioId] = useCanvasState<ScenarioId>('shop-lab-scenario', 'order');
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0];

  const activeNodes = new Set(scenario.nodes);
  const activeEdges = new Set(scenario.edges);

  const edgeColor: Record<EdgeType, string> = {
    http: tokens.chart.blue,
    db: tokens.chart.teal,
    async: tokens.chart.goldenYellow,
    ext: tokens.chart.purple,
    telemetry: tokens.chart.green,
    ci: tokens.chart.cyan,
  };
  const edgeDash: Record<EdgeType, string | undefined> = {
    http: undefined,
    db: undefined,
    async: '7 5',
    ext: '5 4',
    telemetry: '2 5',
    ci: '8 4',
  };

  return (
    <Stack gap={18} style={{ paddingBottom: 20 }}>
      <style>{CSS}</style>

      <Stack gap={6}>
        <Row gap={10} align="center" wrap>
          <H1>shop-lab · kiến trúc động</H1>
          <Tag size="sm" tone="info">
            LAB
          </Tag>
        </Row>
        <Text tone="secondary">
          NestJS + Kubernetes (kubeadm 3 VM) · Istio STRICT mTLS · Kafka + RabbitMQ · Postgres/Redis · Prometheus +
          ELK · Vault/ESO
        </Text>
        <Text tone="tertiary" size="small">
          Bấm một kịch bản để xem luồng · cuộn ngang để xem toàn bộ sơ đồ · lựa chọn được lưu lại
        </Text>
      </Stack>

      <Grid columns={4} gap={12} minColumnWidth={160}>
        <Stat label="Workloads" value="9" description="6 API + gateway + 2 worker" size="sm" />
        <Stat label="Cluster" value="3 VM" description="1 control-plane + 2 worker" size="sm" />
        <Stat label="Unit tests" value="27" description="10 suite · Jest + ts-jest" size="sm" />
        <Stat label="Smoke test" value="11" description="bước QA sau khi deploy" size="sm" />
      </Grid>

      <Divider />

      <Stack gap={10}>
        <Text size="small" weight="semibold" tone="secondary">
          KỊCH BẢN
        </Text>
        <Row gap={8} wrap>
          {SCENARIOS.map((s) => (
            <Tag key={s.id} size="sm" active={s.id === scenarioId} onClick={() => setScenarioId(s.id)}>
              {s.tag}
            </Tag>
          ))}
        </Row>
      </Stack>

      <Card>
        <Stack gap={10}>
          <Row justify="space-between" align="center" wrap gap={8}>
            <Text size="small" weight="semibold">
              {scenario.label}
            </Text>
            <Text size="small" tone="tertiary">
              Sơ đồ 1536 × 940 · cuộn ngang
            </Text>
          </Row>

          <ScrollArea axis="x" ariaLabel="Sơ đồ kiến trúc shop-lab">
            <div style={{ minWidth: SVG_W }}>
              <svg
                className="shl-svg"
                width={SVG_W}
                height={SVG_H}
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                role="img"
                aria-label="Sơ đồ kiến trúc shop-lab trên Kubernetes"
                style={{ display: 'block' }}
              >
                <defs>
                  {EDGE_META.map((m) => (
                    <marker
                      key={m.type}
                      id={`shl-arrow-${m.type}`}
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M0 0 L8 4 L0 8 z" fill={edgeColor[m.type]} />
                    </marker>
                  ))}
                </defs>

                {ZONES.map((z) => (
                  <g key={z.label}>
                    <rect
                      x={z.x}
                      y={z.y}
                      width={z.w}
                      height={z.h}
                      rx={14}
                      fill={tokens.fill.primary}
                      fillOpacity={0.35}
                      stroke={tokens.stroke.tertiary}
                      strokeOpacity={0.6}
                    />
                    <text
                      x={z.x + 12}
                      y={z.y + 20}
                      fontSize={9.5}
                      fontWeight={600}
                      letterSpacing={0.5}
                      fill={tokens.text.quaternary}
                    >
                      {z.label}
                    </text>
                  </g>
                ))}

                {EDGES.map((e) => {
                  const on = activeEdges.has(e.id);
                  const animated = on && e.type !== 'db';
                  return (
                    <g key={e.id}>
                      <path
                        d={e.d}
                        fill="none"
                        stroke={edgeColor[e.type]}
                        strokeWidth={on ? 1.9 : 1.1}
                        strokeDasharray={edgeDash[e.type]}
                        strokeLinecap="round"
                        markerEnd={`url(#shl-arrow-${e.type})`}
                        opacity={on ? 0.95 : 0.13}
                        className={animated ? `shl-flow${e.type === 'ci' ? ' is-slow' : ''}` : undefined}
                      />
                      {e.label ? (
                        <text x={e.lx} y={e.ly} fontSize={9} fill={edgeColor[e.type]} opacity={on ? 0.9 : 0.2}>
                          {e.label}
                        </text>
                      ) : null}
                    </g>
                  );
                })}

                {NODES.map((n) => {
                  const on = activeNodes.has(n.id);
                  const lines = n.lines;
                  const total = (lines.length - 1) * 14;
                  const start = n.y + n.h / 2 - total / 2 + 4;
                  return (
                    <g key={n.id} className={on ? 'shl-node is-active' : 'shl-node'} opacity={on ? 1 : 0.35}>
                      <rect
                        className="shl-halo"
                        x={n.x - 6}
                        y={n.y - 6}
                        width={n.w + 12}
                        height={n.h + 12}
                        rx={13}
                        fill="none"
                        stroke={tokens.accent.control}
                        strokeWidth={1}
                      />
                      <rect
                        x={n.x}
                        y={n.y}
                        width={n.w}
                        height={n.h}
                        rx={8}
                        fill={tokens.bg.elevated}
                        stroke={on ? tokens.accent.control : tokens.stroke.secondary}
                        strokeWidth={on ? 1.4 : 1}
                      />
                      {lines.map((line, i) => (
                        <text
                          key={`${n.id}-${i}`}
                          x={n.x + n.w / 2}
                          y={start + i * 14}
                          textAnchor="middle"
                          fontSize={i === 0 ? 11 : 10.5}
                          fontWeight={i === 0 ? 600 : 400}
                          fontFamily={i === 0 ? MONO : undefined}
                          fill={i === 0 ? tokens.text.primary : tokens.text.tertiary}
                        >
                          {line}
                        </text>
                      ))}
                    </g>
                  );
                })}

                {(scenario.marks || []).map((m) => {
                  const n = NODES.find((node) => node.id === m.node);
                  if (!n) return null;
                  const w = m.text.length * 6 + 12;
                  const fill =
                    m.tone === 'danger'
                      ? tokens.status.dangerBg
                      : m.tone === 'warning'
                        ? tokens.status.warningBg
                        : m.tone === 'success'
                          ? tokens.status.successBg
                          : tokens.status.infoBg;
                  const stroke =
                    m.tone === 'danger'
                      ? tokens.status.dangerBorder
                      : m.tone === 'warning'
                        ? tokens.status.warningBorder
                        : m.tone === 'success'
                          ? tokens.status.successBorder
                          : tokens.status.infoBorder;
                  const color =
                    m.tone === 'danger'
                      ? tokens.status.danger
                      : m.tone === 'warning'
                        ? tokens.status.warning
                        : m.tone === 'success'
                          ? tokens.status.success
                          : tokens.status.info;
                  return (
                    <g key={m.node}>
                      <rect x={n.x + n.w - w - 6} y={n.y + 5} width={w} height={14} rx={4} fill={fill} stroke={stroke} />
                      <text
                        x={n.x + n.w - w / 2 - 6}
                        y={n.y + 15}
                        textAnchor="middle"
                        fontSize={9}
                        fontWeight={600}
                        fontFamily={MONO}
                        fill={color}
                      >
                        {m.text}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </ScrollArea>

          <Row gap={16} wrap>
            {EDGE_META.map((m) => (
              <Row key={m.type} gap={6} align="center">
                <svg width={30} height={8} aria-hidden="true">
                  <line
                    x1={1}
                    y1={4}
                    x2={29}
                    y2={4}
                    stroke={edgeColor[m.type]}
                    strokeWidth={2}
                    strokeDasharray={m.dash}
                  />
                </svg>
                <Text size="small" tone="tertiary">
                  {m.label}
                </Text>
              </Row>
            ))}
          </Row>
        </Stack>
      </Card>

      <Card>
        <Stack gap={14}>
          <Stack gap={4}>
            <H2>{scenario.label}</H2>
            <Text tone="secondary">{scenario.summary}</Text>
          </Stack>

          <Callout type={scenario.note.tone} title={scenario.note.title}>
            {scenario.note.body}
          </Callout>

          <Grid columns={2} gap={20} minColumnWidth={340}>
            <Stack gap={10}>
              <Text size="small" weight="semibold" tone="secondary">
                LUỒNG XỬ LÝ
              </Text>
              {scenario.steps.map((step, i) => (
                <Row key={step.t} gap={10} align="start">
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      minWidth: 20,
                      borderRadius: 10,
                      background: tokens.fill.tertiary,
                      color: tokens.text.secondary,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10.5,
                      fontFamily: MONO,
                    }}
                  >
                    {i + 1}
                  </div>
                  <Stack gap={1}>
                    <Text size="small" weight="medium">
                      {step.t}
                    </Text>
                    <Text size="small" tone="tertiary">
                      {step.d}
                    </Text>
                  </Stack>
                </Row>
              ))}
            </Stack>

            <Stack gap={10}>
              <Text size="small" weight="semibold" tone="secondary">
                FILE CHÍNH
              </Text>
              <Stack gap={6}>
                {scenario.files.map((f) => (
                  <Text key={f} size="small" style={{ fontFamily: MONO, color: tokens.text.secondary }}>
                    {f}
                  </Text>
                ))}
              </Stack>

              <Text size="small" weight="semibold" tone="secondary" style={{ marginTop: 6 }}>
                KIỂM TRA
              </Text>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  background: tokens.fill.tertiary,
                  fontFamily: MONO,
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  color: tokens.text.secondary,
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {scenario.verify}
              </div>
            </Stack>
          </Grid>
        </Stack>
      </Card>

      <Divider />

      <Text size="small" tone="quaternary">
        Nguồn: mã nguồn shop-lab · Helm chart deploy/helm/shop-service · kịch bản QA trong scripts/smoke-test.sh ·
        gateway được đánh dấu active theo từng luồng, nét nhấp nháy = luồng đang minh hoạ.
      </Text>
    </Stack>
  );
}
