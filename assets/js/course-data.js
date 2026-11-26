/* ==========================================================================
   System Design 101 — course registry
   --------------------------------------------------------------------------
   The single source of truth for the course map. Navigation, the sidebar,
   prev/next buttons, the home page and progress tracking all read from here.

   To publish a Part, flip its `ready` flag to true. Lessons in parts that are
   not ready render as "coming soon" instead of broken links.

   Loaded as a plain <script> (not a module) so every page works from file://.
   ========================================================================== */
window.SD_COURSE = {
  title: 'System Design 101',
  storageKey: 'sd101.v1',
  passMark: 0.6, // quiz score (0..1) that auto-marks a lesson complete

  parts: [
    {
      id: 'p1',
      number: 1,
      title: 'Foundations',
      blurb: 'How to think about a design problem, the numbers that matter, and the network underneath everything.',
      ready: true,
      lessons: [
        {
          id: '01', slug: 'what-is-system-design', minutes: 20,
          title: 'What System Design Is & How to Approach It',
          summary: 'The five-step framework: requirements → estimates → high-level design → deep dive → trade-offs.',
          sim: 'Design-interview stepper: toggle requirements and watch the architecture react'
        },
        {
          id: '02', slug: 'core-metrics', minutes: 30,
          title: 'Core Metrics: Latency, Throughput, Availability, Durability, Consistency',
          summary: 'Percentiles over averages, the "nines", and why availability multiplies in series.',
          sim: 'Latency histogram (p50/p95/p99) + availability composer for serial/parallel components'
        },
        {
          id: '03', slug: 'estimation', minutes: 30,
          title: 'Back-of-the-Envelope Estimation',
          summary: 'From DAU to QPS, storage, bandwidth and server count in under five minutes.',
          sim: 'Live capacity calculator with peak factor, read/write ratio and retention'
        },
        {
          id: '04', slug: 'networking', minutes: 35,
          title: 'Networking Basics: DNS, HTTP(S), TCP vs UDP, REST vs gRPC vs WebSocket',
          summary: 'What happens before your handler runs, and which protocol fits which traffic.',
          sim: 'Request waterfall (DNS → TCP → TLS → HTTP) with an RTT slider; polling vs WebSocket'
        }
      ]
    },
    {
      id: 'p2',
      number: 2,
      title: 'Small Scale',
      blurb: 'From one box to a handful: where a single server breaks and the first tools you reach for.',
      ready: false,
      lessons: [
        {
          id: '05', slug: 'single-server', minutes: 25,
          title: 'Single-Server Architecture and Where It Breaks',
          summary: 'Queueing theory in one picture: why latency explodes near 100% utilisation.',
          sim: 'Raise users on one server and watch CPU, queue length and p99 latency'
        },
        {
          id: '06', slug: 'scaling', minutes: 25,
          title: 'Vertical vs Horizontal Scaling',
          summary: 'Bigger box or more boxes: cost curves, ceilings and what horizontal scaling demands from your code.',
          sim: 'Capacity and cost planner comparing scale-up and scale-out'
        },
        {
          id: '07', slug: 'databases', minutes: 40,
          title: 'Databases: SQL vs NoSQL, Indexing, Transactions, ACID vs BASE',
          summary: 'Data models, B-tree indexes, isolation levels and the anomalies they prevent.',
          sim: 'Index vs full scan lookup + isolation-level anomaly playground'
        },
        {
          id: '08', slug: 'caching', minutes: 40,
          title: 'Caching: Strategies, TTL, Eviction, Stampedes',
          summary: 'Cache-aside, write-through, write-back, LRU vs LFU, and how a cache can take you down.',
          sim: 'Cache with size + eviction policy on a Zipf request stream; live hit ratio and stampede demo'
        },
        {
          id: '09', slug: 'load-balancers', minutes: 35,
          title: 'Load Balancers: Algorithms and Health Checks',
          summary: 'Round robin, least connections, consistent hashing, L4 vs L7, and detecting dead servers.',
          sim: 'Send requests, watch them spread across servers, kill a server mid-stream'
        },
        {
          id: '10', slug: 'stateless', minutes: 25,
          title: 'Stateless Services and Session Management',
          summary: 'Sticky sessions vs shared session stores vs tokens, and why statelessness unlocks scaling.',
          sim: 'Kill a server and see which users get logged out under each session strategy'
        }
      ]
    },
    {
      id: 'p3',
      number: 3,
      title: 'Large Scale',
      blurb: 'Distributed systems: copies of data, split data, and agreeing on things across machines.',
      ready: false,
      lessons: [
        {
          id: '11', slug: 'replication', minutes: 35,
          title: 'Database Replication and Replication Lag',
          summary: 'Leader-follower, multi-leader, sync vs async, and read-your-writes problems.',
          sim: 'Write to the leader, watch lag on followers, read stale data'
        },
        {
          id: '12', slug: 'sharding', minutes: 40,
          title: 'Sharding, Partitioning and Hot Keys',
          summary: 'Range, hash and directory partitioning; resharding cost; celebrity keys.',
          sim: 'Add/remove nodes and compare modulo vs consistent hashing data movement'
        },
        {
          id: '13', slug: 'cap-pacelc', minutes: 35,
          title: 'CAP, PACELC and Consistency Models',
          summary: 'What you actually give up during a partition — and when there is no partition.',
          sim: 'Cut the network between replicas and choose CP or AP; see what clients observe'
        },
        {
          id: '14', slug: 'cdn', minutes: 25,
          title: 'CDN and Edge Caching',
          summary: 'Push vs pull CDNs, cache keys, invalidation and the physics of distance.',
          sim: 'World map of users and edges: toggle the CDN and compare latency and origin load'
        },
        {
          id: '15', slug: 'messaging', minutes: 45,
          title: 'Message Queues and Event Streaming',
          summary: 'Queue vs pub/sub, Kafka-style logs, consumer groups, at-least-once vs exactly-once.',
          sim: 'Producers, partitions and consumer groups; crash a consumer and watch offsets and redelivery'
        },
        {
          id: '16', slug: 'microservices', minutes: 35,
          title: 'Microservices vs Monolith, API Gateway, Service Discovery',
          summary: 'The real costs of a network boundary, and the infrastructure that makes services findable.',
          sim: 'Compose a request path and watch latency and failure probability compound'
        },
        {
          id: '17', slug: 'rate-limiting', minutes: 35,
          title: 'Rate Limiting: Token Bucket, Leaky Bucket, Sliding Window',
          summary: 'Algorithms, burst behaviour, and distributed rate limiting with Redis.',
          sim: 'Fire requests and watch the token bucket fill and drain, side by side with other algorithms'
        },
        {
          id: '18', slug: 'coordination', minutes: 45,
          title: 'Distributed IDs, Locks and Consensus (Raft)',
          summary: 'Snowflake IDs, leases and fencing tokens, and Raft leader election explained simply.',
          sim: 'Raft cluster: kill the leader, watch an election, partition the network'
        },
        {
          id: '19', slug: 'observability', minutes: 30,
          title: 'Observability: Logs, Metrics, Traces, SLIs/SLOs/SLAs',
          summary: 'The three pillars, RED/USE metrics, and running a service on an error budget.',
          sim: 'Distributed trace waterfall + error-budget burn-rate calculator'
        }
      ]
    },
    {
      id: 'p4',
      number: 4,
      title: 'Dynamic Systems',
      blurb: 'Systems that adapt under load and failure — and the feedback loops that can make things worse.',
      ready: false,
      lessons: [
        {
          id: '20', slug: 'autoscaling', minutes: 35,
          title: 'Autoscaling: Reactive vs Predictive, Cooldowns, Thrashing',
          summary: 'Choosing the scaling metric, provisioning lag, and why cooldowns exist.',
          sim: 'Traffic slider drives an autoscaler with lag and cooldown; provoke thrashing'
        },
        {
          id: '21', slug: 'backpressure', minutes: 30,
          title: 'Backpressure, Load Shedding, Graceful Degradation',
          summary: 'Bounded queues, rejecting early, and serving a worse answer instead of no answer.',
          sim: 'Overload a service with and without bounded queues and shedding'
        },
        {
          id: '22', slug: 'resilience', minutes: 40,
          title: 'Resilience Patterns: Retries, Timeouts, Circuit Breakers, Bulkheads',
          summary: 'Exponential backoff with jitter, deadlines, breaker state machines and isolation.',
          sim: 'Inject failures and watch the breaker go closed → open → half-open; retry timing plots'
        },
        {
          id: '23', slug: 'cascading-failures', minutes: 30,
          title: 'Feedback Loops and Failure Cascades',
          summary: 'Thundering herds, retry storms, and metastable failures that outlive their trigger.',
          sim: 'Trigger a short outage and watch a retry storm keep the system down'
        },
        {
          id: '24', slug: 'chaos-failover', minutes: 35,
          title: 'Chaos Engineering and Failover',
          summary: 'Active-passive vs active-active, multi-region, RTO/RPO, and breaking things on purpose.',
          sim: 'Fail a region and compare failover strategies on downtime and data loss'
        }
      ]
    },
    {
      id: 'p5',
      number: 5,
      title: 'Case Studies',
      blurb: 'End-to-end designs, each evolved from 1K → 1M → 100M users.',
      ready: false,
      lessons: [
        {
          id: '25', slug: 'url-shortener', minutes: 45,
          title: 'Case Study: URL Shortener',
          summary: 'ID generation, base62, read-heavy caching and analytics at scale.',
          sim: 'Scale slider morphs the architecture; base62 encoder and collision explorer'
        },
        {
          id: '26', slug: 'chat-app', minutes: 50,
          title: 'Case Study: Chat App',
          summary: 'WebSocket gateways, presence, ordering and guaranteed delivery.',
          sim: 'Message delivery with acks, offline users and reconnects; presence heartbeat'
        },
        {
          id: '27', slug: 'news-feed', minutes: 45,
          title: 'Case Study: News Feed / Timeline',
          summary: 'Fan-out on write vs fan-out on read, and the hybrid for celebrities.',
          sim: 'Fan-out cost calculator with follower distribution and a celebrity toggle'
        },
        {
          id: '28', slug: 'ride-hailing', minutes: 50,
          title: 'Case Study: Ride-Hailing / Food Delivery',
          summary: 'Geospatial indexing (geohash, quadtree), location ingestion and matching.',
          sim: 'Geohash grid with moving drivers; nearest-driver matching as you change precision'
        },
        {
          id: '29', slug: 'payments', minutes: 50,
          title: 'Case Study: Payment System',
          summary: 'Idempotency keys, double-entry ledgers, reconciliation and exactly-once concerns.',
          sim: 'Retry a payment with and without idempotency keys; watch the ledger balance'
        }
      ]
    }
  ],

  /* Diagram component types: one colour each, used by SVG diagrams and the
     legend widget. The colours themselves live in course.css (--c-<type>). */
  components: {
    client:   'Client',
    lb:       'Load balancer / gateway',
    server:   'App server / service',
    cache:    'Cache',
    db:       'Database',
    queue:    'Queue / stream',
    cdn:      'CDN / edge',
    storage:  'Object storage',
    external: 'External service'
  }
};
