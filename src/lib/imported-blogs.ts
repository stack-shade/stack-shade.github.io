import type { Article } from "@/lib/articles";

export interface ImportedBlock {
  type: "p" | "bullets" | "steps" | "code" | "flow" | "callout";
  text?: string;
  items?: string[];
  language?: string;
  code?: string;
  title?: string;
  nodes?: string[];
  tone?: "info" | "tip" | "warning";
}
export interface ImportedSection { heading: string; blocks: ImportedBlock[]; }
export interface ImportedBlog {
  slug: string; title: string; sourceTitle: string; sourceDate: string; sourceUrl: string;
  category: string; tags: string[]; playlist: string; readTime: string; description: string;
  intro: string; answer: string; banner: string; bannerAlt: string; author: string;
  sections: ImportedSection[]; faqs: [string, string][]; related: string[];
  sources: [string, string][];
}
export const IMPORTED_BLOGS = [
  {
    "slug": "elasticsearch-change-heap-size",
    "title": "Elasticsearch Heap Size: Set, Persist, and Verify JVM Memory (Local and Docker)",
    "sourceTitle": "Change the heap size for Elasticsearch",
    "sourceDate": "August 21, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/elasticsearch-change-heap-size",
    "category": "Elasticsearch",
    "tags": [
      "elasticsearch",
      "java",
      "jvm",
      "docker",
      "memory",
      "heap"
    ],
    "playlist": "Data Systems, Inside Out",
    "readTime": "8 min read",
    "description": "Set Elasticsearch JVM heap with jvm.options.d or ES_JAVA_OPTS, respect the 50% RAM and ~31GB limits, and verify with _cat/nodes.",
    "intro": "Elasticsearch runs on the JVM, and the heap is the slice of memory it uses for Java objects. Elasticsearch 8.x sizes the heap automatically, but on a laptop, a shared server, or a memory-limited container you often need to set it yourself. This guide shows where the setting lives, which limits to respect, and how to prove the new value took effect.",
    "answer": "Create a file in [[jvm.options.d]] (for example [[heap.options]]) containing equal [[-Xms]] and [[-Xmx]] values, or pass [[ES_JAVA_OPTS=\"-Xms1g -Xmx1g\"]] to a Docker container. Keep the heap at no more than 50% of the RAM available to Elasticsearch and below roughly 31GB so compressed object pointers stay enabled, then restart and confirm with [[GET _cat/nodes?v&h=name,heap.max]].",
    "banner": "/blog/imported-elasticsearch-change-heap-size.svg",
    "bannerAlt": "Original StackShade diagram for Elasticsearch Heap Size Explained: Safer Memory Tuning for Local and Docker Setups",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why heap size matters",
        "blocks": [
          {
            "type": "p",
            "text": "The JVM heap holds the Java objects Elasticsearch creates while it works: cluster state, field data, query and aggregation structures, indexing buffers, and caches. If the heap is too small, the garbage collector runs constantly, latency spikes, and requests start failing with circuit breaker errors. If the heap is too large, you starve the rest of the machine, and in particular the operating system page cache that Lucene relies on to read index files quickly."
          },
          {
            "type": "p",
            "text": "On a development laptop the common problem is the opposite of production: Elasticsearch grabs several gigabytes and your editor, browser, database, and other containers slow down. On a production node the common problem is a heap that was copied from a blog post without checking how much RAM the node actually has."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Default behaviour in 8.x and 9.x",
            "text": "Since 7.11, Elasticsearch sizes the heap automatically from the node's roles and the total memory it can see, including container memory limits. Elastic recommends the automatic sizing for most production nodes. Set the heap manually when you need a predictable footprint, such as on a shared dev machine or a small container."
          }
        ]
      },
      {
        "heading": "2. The mental model: heap is one part of total memory",
        "blocks": [
          {
            "type": "p",
            "text": "Setting [[-Xmx1g]] does not mean the Elasticsearch process uses 1GB. The process also uses off-heap memory: direct byte buffers for networking, thread stacks, JIT-compiled code, metaspace, and memory-mapped Lucene files. On top of that, the kernel keeps recently read index files in the filesystem cache, which appears as cache rather than process memory but is essential for fast search."
          },
          {
            "type": "flow",
            "nodes": [
              "JVM heap",
              "Off-heap memory",
              "Filesystem cache",
              "Other services"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**JVM heap**: controlled by [[-Xms]] (initial) and [[-Xmx]] (maximum). This is what you tune.",
              "**Off-heap and native memory**: grows with thread count, network traffic, and the JVM itself. Not set by [[-Xmx]].",
              "**Filesystem cache**: whatever RAM is left. Lucene reads segments through it, so starving it slows every search.",
              "**Everything else**: the OS, Kibana, your app, databases, and other containers on the same host."
            ]
          },
          {
            "type": "p",
            "text": "That is why the official guidance caps heap at half of the available memory: the other half is not wasted, it is working as cache and native memory."
          }
        ]
      },
      {
        "heading": "3. Pick a value with the two hard limits",
        "blocks": [
          {
            "type": "p",
            "text": "Two rules from the Elasticsearch documentation decide the upper bound. Everything below them is a matter of measuring your workload."
          },
          {
            "type": "steps",
            "items": [
              "Set [[-Xms]] and [[-Xmx]] to the same value. A heap that resizes at runtime causes pauses, and in production mode a mismatch fails the heap size bootstrap check, so the node refuses to start.",
              "Keep the heap at **no more than 50% of the total memory** available to Elasticsearch (physical RAM, or the container limit).",
              "Keep the heap **below the compressed ordinary object pointers threshold**, which is close to 32GB. Around 31GB is a safe ceiling on most systems. Staying at or below about 26GB usually also keeps the faster zero-based mode of compressed oops.",
              "Start small for local work (512MB to 2GB covers most tutorials and small indexes), then increase only if you see garbage collection pressure or circuit breaker errors."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Bigger than 32GB is usually slower",
            "text": "Above the compressed oops threshold, every object reference becomes 64 bits. A 34GB heap can hold fewer objects than a 31GB heap and uses more memory bandwidth. If one node needs more memory than that, add nodes instead of growing the heap."
          },
          {
            "type": "p",
            "text": "Example sizing: a 64GB dedicated server gets about 31GB of heap, not 32GB. A 4GB VM gets 2GB at most. A container with [[mem_limit: 2g]] gets 1GB at most."
          }
        ]
      },
      {
        "heading": "4. Set the heap on a package or archive install",
        "blocks": [
          {
            "type": "p",
            "text": "Never edit the bundled [[jvm.options]] file. Upgrades replace it. Instead, drop a file with an [[.options]] extension into the [[jvm.options.d]] directory. Elasticsearch reads every [[*.options]] file there at startup."
          },
          {
            "type": "bullets",
            "items": [
              "Debian/Ubuntu ([[.deb]]) or RPM install: [[/etc/elasticsearch/jvm.options.d/]]",
              "Archive ([[.tar.gz]] or [[.zip]]) install: [[$ES_HOME/config/jvm.options.d/]]",
              "Docker image: [[/usr/share/elasticsearch/config/jvm.options.d/]]"
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Create a heap override on Ubuntu 24.04 / Debian 12 (deb install)",
            "code": "sudo tee /etc/elasticsearch/jvm.options.d/heap.options > /dev/null <<'EOF'\n-Xms2g\n-Xmx2g\nEOF\n\n# The elasticsearch service user must be able to read the file\nsudo chown root:elasticsearch /etc/elasticsearch/jvm.options.d/heap.options\nsudo chmod 0660 /etc/elasticsearch/jvm.options.d/heap.options\n\nsudo systemctl restart elasticsearch\nsudo systemctl status elasticsearch --no-pager"
          },
          {
            "type": "p",
            "text": "Use [[g]] or [[m]] suffixes ([[-Xms512m]]). Each line in the file is one JVM flag. Lines starting with [[#]] are comments."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "If the service does not come back",
            "text": "Read the last lines of the journal with [[sudo journalctl -u elasticsearch -n 50 --no-pager]] and the cluster log in [[/var/log/elasticsearch/]]. A typo in a flag stops the JVM before Elasticsearch logs anything, so the journal is the first place to look."
          }
        ]
      },
      {
        "heading": "5. Set the heap in Docker and Docker Compose",
        "blocks": [
          {
            "type": "p",
            "text": "In Docker you have two options. [[ES_JAVA_OPTS]] is quick and fine for development. For production, the Elastic Docker docs recommend bind-mounting a file into [[jvm.options.d]] so the setting is versioned with the rest of your config. Use one method, not both, so there is a single source of truth."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "compose.yaml: local single-node dev with a 1GB heap",
            "code": "services:\n  elasticsearch:\n    image: docker.elastic.co/elasticsearch/elasticsearch:8.15.0\n    container_name: es-dev\n    environment:\n      - discovery.type=single-node\n      - xpack.security.enabled=false   # local dev only\n      - ES_JAVA_OPTS=-Xms1g -Xmx1g\n    mem_limit: 2g                      # heap stays at 50% of this\n    ports:\n      - \"127.0.0.1:9200:9200\"          # bind to localhost only\n    volumes:\n      - esdata:/usr/share/elasticsearch/data\n\nvolumes:\n  esdata:"
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "compose.yaml: file-based heap (preferred for long-lived setups)",
            "code": "services:\n  elasticsearch:\n    image: docker.elastic.co/elasticsearch/elasticsearch:8.15.0\n    environment:\n      - discovery.type=single-node\n    mem_limit: 4g\n    volumes:\n      - ./heap.options:/usr/share/elasticsearch/config/jvm.options.d/heap.options:ro\n      - esdata:/usr/share/elasticsearch/data\n\nvolumes:\n  esdata:"
          },
          {
            "type": "code",
            "language": "text",
            "title": "heap.options (next to compose.yaml)",
            "code": "-Xms2g\n-Xmx2g"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Apply the change",
            "code": "docker compose up -d --force-recreate elasticsearch\ndocker compose logs -f elasticsearch | grep -i heap"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not expose an unsecured node",
            "text": "The first example disables security so plain [[curl http://localhost:9200]] works. Keep it bound to [[127.0.0.1]] and never use it on a server reachable from a network. With security enabled (the 8.x default), use HTTPS and the [[elastic]] user's password."
          },
          {
            "type": "p",
            "text": "On a Linux host running Elasticsearch in Docker for anything beyond a quick test, also set [[vm.max_map_count]] to at least 262144 on the host ([[sudo sysctl -w vm.max_map_count=262144]]), as the Elastic Docker docs require for production use. On Docker Desktop, make sure the VM itself has more memory than your container limit."
          }
        ]
      },
      {
        "heading": "6. Verify the heap actually changed",
        "blocks": [
          {
            "type": "p",
            "text": "Do not trust the config file. Ask the running node. The cat nodes API reports heap and RAM side by side, and the nodes info API reports whether compressed oops are on."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check heap from the API (security disabled, local dev)",
            "code": "curl -s 'http://localhost:9200/_cat/nodes?v&h=name,heap.current,heap.percent,heap.max,ram.max'\n\ncurl -s 'http://localhost:9200/_nodes/jvm?filter_path=nodes.*.jvm.mem.heap_max_in_bytes,nodes.*.jvm.using_compressed_ordinary_object_pointers&pretty'"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Same checks with security enabled",
            "code": "export ELASTIC_PASSWORD='<your-elastic-password>'\ncurl -s --cacert http_ca.crt -u \"elastic:$ELASTIC_PASSWORD\" \\\n  'https://localhost:9200/_cat/nodes?v&h=name,heap.current,heap.percent,heap.max,ram.max'"
          },
          {
            "type": "code",
            "language": "text",
            "title": "Example output (values will differ)",
            "code": "name         heap.current heap.percent heap.max ram.max\nes-dev            312.4mb           30      1gb      2gb"
          },
          {
            "type": "bullets",
            "items": [
              "[[heap.max]] should equal your [[-Xmx]] value. If it shows a different number, another file or [[ES_JAVA_OPTS]] is overriding yours.",
              "[[using_compressed_ordinary_object_pointers]] should be [[\"true\"]]. If it is false, your heap is above the threshold: lower it.",
              "The startup log also prints a line reporting the heap size and whether compressed ordinary object pointers are true.",
              "[[docker stats es-dev]] shows total container memory. Expect it to be noticeably higher than the heap; that is normal."
            ]
          }
        ]
      },
      {
        "heading": "7. Failure modes and how to recover",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Node will not start, log mentions initial heap not equal to maximum heap**: the bootstrap check failed. Make [[-Xms]] and [[-Xmx]] identical.",
              "**Container exits with code 137** ([[docker inspect es-dev --format '{{.State.OOMKilled}}']] prints [[true]]): the container limit is too small for heap plus off-heap memory. Lower the heap or raise [[mem_limit]].",
              "**[[circuit_breaking_exception]] with [[Data too large]]**: a request would push heap usage past a breaker limit (the parent breaker defaults to 95% of heap when real memory tracking is on). Reduce request size, aggregation buckets, or bulk batch size before adding heap.",
              "**[[java.lang.OutOfMemoryError: Java heap space]] in the log**: the JVM ran out of heap and the node will exit. Check what was running (large aggregations, huge bulk requests, many shards) and raise the heap within the limits from section 3.",
              "**Heap percent sits above 85% and GC log lines are frequent**: the node is under sustained pressure. Add heap if you are below the 50% and ~31GB limits, otherwise reduce shard count or add nodes.",
              "**Setting ignored**: the file is not named [[*.options]], is in the wrong directory, or is not readable by the [[elasticsearch]] user."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Roll back fast",
            "text": "Because the override is one small file, recovery is simple: remove or rename [[heap.options]] (for example to [[heap.options.bak]], which is no longer read) and restart. Elasticsearch falls back to automatic sizing."
          }
        ]
      },
      {
        "heading": "8. Safety and production notes",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Disable swap or set [[bootstrap.memory_lock: true]] on production nodes. A heap that gets swapped out causes multi-second garbage collection pauses.",
              "Size the heap per node, not per cluster. Every node reads its own [[jvm.options.d]].",
              "Keep heap files in version control or configuration management so a rebuild does not silently revert to defaults.",
              "Change one node at a time in a multi-node cluster and wait for green health ([[GET _cluster/health]]) before moving on.",
              "Revisit the value after a major upgrade. Defaults and memory accounting change between releases."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "On Elastic Cloud",
            "text": "Hosted deployments size the heap from the instance size you choose. You do not set [[-Xmx]] there; pick a larger or smaller deployment instead."
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Decided whether automatic sizing is good enough before overriding it.",
              "Chose a value no more than 50% of available RAM (or container limit) and below ~31GB.",
              "Set [[-Xms]] and [[-Xmx]] to the same value.",
              "Put the override in [[jvm.options.d/heap.options]] or [[ES_JAVA_OPTS]], not in the bundled [[jvm.options]].",
              "Restarted the service or recreated the container.",
              "Confirmed [[heap.max]] in [[_cat/nodes]] and compressed oops [[true]] in [[_nodes/jvm]].",
              "Ran a realistic indexing and search workload and watched heap percent, GC, and circuit breaker errors.",
              "Kept the dev node bound to [[127.0.0.1]] if security is disabled."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does a smaller heap mean Elasticsearch uses only that much RAM?",
        "No. The heap is only the Java object space. The process also uses off-heap memory for networking buffers, thread stacks, and the JVM itself, and Lucene depends on the operating system's filesystem cache. Expect the container or process to use noticeably more than [[-Xmx]]."
      ],
      [
        "Should Xms and Xmx match?",
        "Yes. Elastic's documentation says to set them to the same value so the heap never resizes at runtime. In production mode the heap size bootstrap check enforces this, and a mismatch prevents the node from starting."
      ],
      [
        "Is 1GB enough for Elasticsearch?",
        "For a single-node dev setup with small indexes, usually yes. It is not enough for large aggregations, many shards, or heavy bulk indexing. Watch [[heap.percent]] and circuit breaker errors under your real workload and raise it gradually within the 50% rule."
      ],
      [
        "Why not give Elasticsearch most of the machine's RAM as heap?",
        "Lucene reads index files through the operating system's filesystem cache, which uses the RAM you leave free. A huge heap shrinks that cache and makes searches slower. Past about 31GB you also lose compressed object pointers, so a bigger heap can hold fewer objects."
      ],
      [
        "Should I use ES_JAVA_OPTS or a jvm.options.d file?",
        "Both work. [[ES_JAVA_OPTS]] is convenient for Docker and quick experiments. A file in [[jvm.options.d]] is easier to review, version, and keep consistent across nodes, and it is what Elastic recommends for production. Pick one method so you do not have to guess which value won."
      ],
      [
        "Do I need to set the heap at all in Elasticsearch 8.x?",
        "Often not. Since 7.11, Elasticsearch calculates a heap size from node roles and available memory, including container limits. Override it when you need a fixed footprint on a shared machine or when monitoring shows the automatic value does not fit your workload."
      ]
    ],
    "related": [
      "database-indexes-btree",
      "redis-caching",
      "system-design-internals"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/elasticsearch-change-heap-size"
      ],
      [
        "Elastic: advanced configuration (JVM options and heap size)",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/advanced-configuration.html"
      ],
      [
        "Elastic: install Elasticsearch with Docker",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/docker.html"
      ],
      [
        "Elastic: cat nodes API",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/cat-nodes.html"
      ],
      [
        "Elastic: circuit breaker settings",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/circuit-breaker.html"
      ],
      [
        "Elastic: bootstrap checks",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/bootstrap-checks.html"
      ]
    ]
  },
  {
    "slug": "elasticsearch-collapse-search-results",
    "title": "Elasticsearch Field Collapsing: One Best Result per Group, with Inner Hits and Pagination",
    "sourceTitle": "Collapse search results in Elasticsearch",
    "sourceDate": "August 20, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/elasticsearch-collapse-search-results",
    "category": "Elasticsearch",
    "tags": [
      "elasticsearch",
      "search",
      "collapse",
      "grouping",
      "inner-hits",
      "pagination"
    ],
    "playlist": "Data Systems, Inside Out",
    "readTime": "7 min read",
    "description": "Use Elasticsearch collapse to return one top hit per group: keyword field setup, sort, inner_hits, group counts, and search_after rules.",
    "intro": "Search results get noisy when several documents describe the same logical thing: product variants, article revisions, repeated observations of one object. Field collapsing tells Elasticsearch to return only the best hit for each value of a field. This guide builds a small index, collapses it, expands groups with inner hits, and covers the pagination rules that trip people up.",
    "answer": "Add [[\"collapse\": {\"field\": \"<keyword-or-numeric-field>\"}]] to a search. Elasticsearch returns one hit per distinct value, choosing the top hit by your [[sort]] (or by score). The field must be a single-valued [[keyword]] or numeric field with [[doc_values]], [[inner_hits]] expands each group, and [[search_after]] works only when you sort on the collapse field itself.",
    "banner": "/blog/imported-elasticsearch-collapse-search-results.svg",
    "bannerAlt": "Original StackShade diagram for Elasticsearch Field Collapsing: One Best Result per Group",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why collapse results",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine an astronomy archive that stores every observation of a sky object as its own document. A search for \"Andromeda\" might return twenty observations of M31 before showing anything else. The user wanted a list of objects, not twenty near-identical rows. The same thing happens with product variants (one shirt in eight sizes), document revisions, or log events from the same host."
          },
          {
            "type": "p",
            "text": "You could deduplicate in application code, but then a page of 10 results might shrink to 2 after deduplication, and you would need to over-fetch and guess. Collapsing moves that work into Elasticsearch, so a request for 10 hits returns 10 distinct groups."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "What collapse does not do",
            "text": "Collapse does not merge, delete, or modify documents. Every document stays in the index. It only changes which hits appear in the response, and [[hits.total]] still counts matching documents, not groups."
          }
        ]
      },
      {
        "heading": "2. The mental model",
        "blocks": [
          {
            "type": "flow",
            "nodes": [
              "Query matches",
              "Sort hits",
              "Group by field",
              "Keep top per group",
              "Expand (optional)"
            ]
          },
          {
            "type": "p",
            "text": "Elasticsearch runs your query as usual, sorts the matches, then for each distinct value of the collapse field keeps only the first hit in that order. That hit is the group's representative. Change the [[sort]] and you change which document represents the group: highest score, most recent, cheapest, best quality."
          },
          {
            "type": "bullets",
            "items": [
              "The collapse key must be an exact value: a [[keyword]] or numeric field.",
              "The field must have [[doc_values]] enabled (the default for those types).",
              "The field must be single-valued in every matching document. A document with an array of values causes the request to fail.",
              "A [[text]] field cannot be collapsed on. With dynamic mapping, use the [[.keyword]] sub-field (for example [[object_id.keyword]])."
            ]
          }
        ]
      },
      {
        "heading": "3. Build a small test index",
        "blocks": [
          {
            "type": "p",
            "text": "The commands below assume a local single-node cluster on port 9200 with security disabled, such as the Docker Compose setup from the heap size guide. With security on, switch to HTTPS and add [[-u elastic:<password>]] and [[--cacert http_ca.crt]] to each curl call."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Create an index with an explicit keyword collapse field",
            "code": "export ES=http://localhost:9200   # local dev node with security disabled\n\ncurl -s -X PUT \"$ES/observations\" -H 'Content-Type: application/json' -d '{\n  \"mappings\": {\n    \"properties\": {\n      \"object_id\":   { \"type\": \"keyword\" },\n      \"title\":       { \"type\": \"text\" },\n      \"observed_at\": { \"type\": \"date\" },\n      \"quality\":     { \"type\": \"integer\" }\n    }\n  }\n}'"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Index sample documents with the bulk API",
            "code": "curl -s -X POST \"$ES/observations/_bulk?refresh=true\" -H 'Content-Type: application/x-ndjson' --data-binary @- <<'EOF'\n{\"index\":{}}\n{\"object_id\":\"M31\",\"title\":\"Andromeda galaxy wide field\",\"observed_at\":\"2025-01-10\",\"quality\":7}\n{\"index\":{}}\n{\"object_id\":\"M31\",\"title\":\"Andromeda galaxy core detail\",\"observed_at\":\"2025-03-02\",\"quality\":9}\n{\"index\":{}}\n{\"object_id\":\"M31\",\"title\":\"Andromeda galaxy halo\",\"observed_at\":\"2024-11-20\",\"quality\":5}\n{\"index\":{}}\n{\"object_id\":\"M32\",\"title\":\"M32 satellite of the Andromeda galaxy\",\"observed_at\":\"2025-02-14\",\"quality\":8}\n{\"index\":{}}\n{\"object_id\":\"M110\",\"title\":\"M110 dwarf galaxy near Andromeda\",\"observed_at\":\"2025-02-20\",\"quality\":6}\nEOF"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Check the bulk response",
            "text": "The bulk response must contain [[\"errors\":false]]. If it says [[true]], look at the per-item [[error]] objects before continuing; a mapping conflict on one line does not stop the others."
          }
        ]
      },
      {
        "heading": "4. Collapse a query and control the representative",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "One hit per object, best relevance first",
            "code": "curl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match\": { \"title\": \"andromeda galaxy\" } },\n  \"collapse\": { \"field\": \"object_id\" },\n  \"_source\": [\"object_id\", \"title\", \"quality\"],\n  \"size\": 10\n}'"
          },
          {
            "type": "p",
            "text": "You get three hits, one each for M31, M32, and M110, even though five documents match. Each hit carries a [[fields]] entry with its collapse key, for example [[\"fields\": {\"object_id\": [\"M31\"]}]], so your UI can link to the full group."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Pick the highest-quality observation per object instead",
            "code": "curl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match\": { \"title\": \"andromeda galaxy\" } },\n  \"collapse\": { \"field\": \"object_id\" },\n  \"sort\": [ { \"quality\": \"desc\" }, { \"observed_at\": \"desc\" } ],\n  \"_source\": [\"object_id\", \"title\", \"quality\"]\n}'"
          },
          {
            "type": "p",
            "text": "Now the M31 representative is the quality 9 core detail shot, regardless of its text score. The second sort key breaks ties so the representative is stable between requests. Without a tie-breaker, two documents with equal sort values can swap places."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Sort orders groups too",
            "text": "The same sort orders the groups in the response. If you sort by [[quality]], groups appear in order of their best quality, not their relevance. If you need relevance-ordered groups with a different representative, sort by [[_score]] first and use inner hits (next section) to show the preferred document."
          }
        ]
      },
      {
        "heading": "5. Expand groups with inner_hits",
        "blocks": [
          {
            "type": "p",
            "text": "[[inner_hits]] returns extra documents from each group alongside the representative. You can name it, size it, and give it its own sort. You can also pass an array to get several expansions, such as \"latest 3\" and \"best 1\"."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Representative plus the three most recent observations per object",
            "code": "curl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match\": { \"title\": \"andromeda galaxy\" } },\n  \"collapse\": {\n    \"field\": \"object_id\",\n    \"inner_hits\": {\n      \"name\": \"recent\",\n      \"size\": 3,\n      \"sort\": [ { \"observed_at\": \"desc\" } ],\n      \"_source\": [\"title\", \"observed_at\"]\n    },\n    \"max_concurrent_group_searches\": 4\n  },\n  \"size\": 10\n}'"
          },
          {
            "type": "p",
            "text": "Each top-level hit now has [[inner_hits.recent.hits]] with up to three documents. [[inner_hits]] also accepts its own [[collapse]] for a second level of grouping (for example, collapse by object, then by telescope inside each object)."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Inner hits multiply your query cost",
            "text": "Elasticsearch expands groups by running an additional search for each inner_hits definition for every collapsed hit returned. A page of 50 groups with two inner_hits definitions means about 100 extra searches. Keep [[size]] small, limit [[_source]], and use [[max_concurrent_group_searches]] to cap how many run in parallel."
          }
        ]
      },
      {
        "heading": "6. Pagination, counts, and what collapse cannot combine with",
        "blocks": [
          {
            "type": "p",
            "text": "Pagination is where collapsing surprises people. Learn these rules before you build a results page."
          },
          {
            "type": "bullets",
            "items": [
              "**[[from]] and [[size]] page over groups**, not documents. [[from: 10, size: 10]] gives groups 11 to 20. The usual [[index.max_result_window]] limit of 10,000 for [[from + size]] still applies.",
              "**[[search_after]] works with collapse only when you sort on the collapse field itself**, and secondary sorts are not allowed. That suits \"browse all objects A to Z\", not relevance-ranked results.",
              "**[[scroll]] cannot be used with collapse.** Use [[search_after]] (with the restriction above) or an aggregation instead.",
              "**[[hits.total]] counts matching documents.** To show \"12 objects found\", run a [[cardinality]] aggregation on the collapse field. It is approximate for high-cardinality fields, though exact for small counts.",
              "**Rescore support depends on version.** Older releases rejected [[rescore]] together with collapse. Check the collapse reference page for the release you run before relying on it."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Collapsed results plus a group count in one request",
            "code": "curl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match\": { \"title\": \"andromeda galaxy\" } },\n  \"collapse\": { \"field\": \"object_id\" },\n  \"aggs\": {\n    \"group_count\": { \"cardinality\": { \"field\": \"object_id\" } }\n  },\n  \"size\": 10,\n  \"from\": 0\n}'"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Deep pagination over all groups with search_after",
            "code": "# First page: sort on the collapse field only\ncurl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match_all\": {} },\n  \"collapse\": { \"field\": \"object_id\" },\n  \"sort\": [ { \"object_id\": \"asc\" } ],\n  \"size\": 2\n}'\n\n# Next page: pass the sort value of the last hit from the previous page\ncurl -s \"$ES/observations/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"query\": { \"match_all\": {} },\n  \"collapse\": { \"field\": \"object_id\" },\n  \"sort\": [ { \"object_id\": \"asc\" } ],\n  \"search_after\": [ \"M31\" ],\n  \"size\": 2\n}'"
          },
          {
            "type": "p",
            "text": "If you need every group with its top document in relevance order and beyond 10,000 groups, collapse is the wrong tool. A [[terms]] or [[composite]] aggregation on the key with a [[top_hits]] sub-aggregation lets you walk all groups in batches."
          }
        ]
      },
      {
        "heading": "7. Failure modes and fixes",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Error about the field not having doc_values, or not being collapsible**: you used a [[text]] field. Collapse on the [[keyword]] sub-field or add a keyword field and reindex.",
              "**Error that the collapse field must be single valued**: some matching documents store an array in that field. Fix the data (one value per document) or collapse on a different field.",
              "**Groups appear duplicated across pages**: the sort is not deterministic, or the index changed between requests. Add a tie-breaker sort, and use a point in time (PIT) when consistency across pages matters.",
              "**The wrong document represents a group**: check the sort. With no sort, the highest [[_score]] wins, which may not be what the UI expects.",
              "**Slow responses once inner_hits is added**: reduce the number of groups per page, the inner hits size, and the number of inner_hits definitions.",
              "**Total count looks wrong**: [[hits.total]] is a document count, and by default it stops at 10,000 unless [[track_total_hits]] is true. Use a [[cardinality]] aggregation for group counts."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Test with production-shaped data",
            "text": "Collapse cost depends on shard count, number of distinct groups, and group size. A five-document demo will be instant. Run the same query against a realistic snapshot and check [[took]] in the response and the slow log before shipping."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Collapse field is [[keyword]] or numeric, single-valued, with [[doc_values]] enabled.",
              "With dynamic mapping, the request uses the [[.keyword]] sub-field, not the [[text]] field.",
              "Sort is explicit and includes a tie-breaker, so the representative is stable.",
              "[[inner_hits]] size, count, and [[_source]] are as small as the UI allows.",
              "Pagination uses [[from]]/[[size]] for shallow pages, or [[search_after]] sorted only on the collapse field.",
              "No [[scroll]] in collapsed requests.",
              "Group counts come from a [[cardinality]] aggregation, not [[hits.total]].",
              "Latency was measured on realistic data and shard counts."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does collapse merge or delete documents?",
        "No. Every document stays in the index unchanged. Collapse only controls which hits appear in the search response, returning the top hit for each distinct value of the collapse field. You can still retrieve the other documents with [[inner_hits]] or a separate query."
      ],
      [
        "Which field should I collapse on?",
        "A field that holds one stable identifier per document, mapped as [[keyword]] or a numeric type with [[doc_values]]. Typical choices are a product ID, a canonical article ID, or a host name. If you rely on dynamic mapping, collapse on the [[.keyword]] sub-field because [[text]] fields cannot be collapsed."
      ],
      [
        "How is the winning document in each group selected?",
        "Elasticsearch sorts all matches by your [[sort]] clause (or by [[_score]] when there is none) and keeps the first document for each collapse key. Add a secondary sort to break ties so the same document wins every time."
      ],
      [
        "Can I paginate collapsed results?",
        "Yes. [[from]] and [[size]] page over groups and are fine for normal result pages up to the [[index.max_result_window]] limit. For deep pagination, [[search_after]] is supported only when you sort on the collapse field alone, and [[scroll]] cannot be combined with collapse."
      ],
      [
        "How do I show the number of groups?",
        "[[hits.total]] counts matching documents, not groups. Add a [[cardinality]] aggregation on the collapse field to the same request. It is exact for small counts and approximate for very high cardinalities, which is usually fine for a UI label."
      ],
      [
        "Why did my search get slow after adding inner_hits?",
        "Each inner_hits definition triggers an extra search for every collapsed hit in the response. Returning 50 groups with two inner_hits blocks means roughly 100 extra searches. Lower the page size, the inner hits size, and the number of definitions, and tune [[max_concurrent_group_searches]]."
      ]
    ],
    "related": [
      "database-indexes-btree",
      "elasticsearch-pre-filtering-with-knn-search",
      "nlp-from-text-to-transformers"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/elasticsearch-collapse-search-results"
      ],
      [
        "Elastic: collapse search results",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/collapse-search-results.html"
      ],
      [
        "Elastic: paginate search results",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/paginate-search-results.html"
      ],
      [
        "Elastic: keyword field type",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/keyword.html"
      ],
      [
        "Elastic: doc_values",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/doc-values.html"
      ],
      [
        "Elastic: cardinality aggregation",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/search-aggregations-metrics-cardinality-aggregation.html"
      ]
    ]
  },
  {
    "slug": "elasticsearch-pre-filtering-with-knn-search",
    "title": "Filtered kNN Search in Elasticsearch: Pre-filtering vs post_filter, k, and num_candidates",
    "sourceTitle": "Pre-filtering with kNN search in Elasticsearch",
    "sourceDate": "August 12, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/elasticsearch-pre-filtering-with-knn-search",
    "category": "Vector Search",
    "tags": [
      "elasticsearch",
      "knn",
      "vector-search",
      "semantic-search",
      "retrieval",
      "dense-vector"
    ],
    "playlist": "AI Systems, Demystified",
    "readTime": "8 min read",
    "description": "Restrict Elasticsearch kNN search with knn.filter instead of post_filter, set k and num_candidates, and keep tenant filters correct.",
    "intro": "Semantic search almost never runs over every document. A multi-tenant app must only search one tenant's data, a store must respect category and stock, and a knowledge base must respect permissions. This guide shows where to put those constraints in an Elasticsearch kNN request so you still get k useful results, and how to tune recall and latency once they are in place.",
    "answer": "Put eligibility rules in the [[filter]] parameter inside the [[knn]] object. Elasticsearch applies it during the approximate search, so it returns up to [[k]] matching documents. A [[post_filter]], or a filter in a separate [[query]] clause, runs after the neighbors are chosen and can return fewer than [[k]] results or none at all.",
    "banner": "/blog/imported-elasticsearch-pre-filtering-with-knn-search.svg",
    "bannerAlt": "Original StackShade diagram for Filtered kNN Search in Elasticsearch: Retrieval with Hard Constraints",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why the filter location matters",
        "blocks": [
          {
            "type": "p",
            "text": "Approximate kNN search in Elasticsearch walks an HNSW graph to find vectors close to the query vector. It stops after collecting a bounded set of candidates. If you only apply your business rules after that walk, you are filtering a small, fixed list of neighbors, and nothing guarantees any of them are eligible."
          },
          {
            "type": "p",
            "text": "Picture a tenant with 1% of the index. The nearest 10 vectors overall probably belong to other tenants. Filter those afterwards and the user sees an empty page, even though the tenant has thousands of relevant documents. Worse, if the filter is a permission check and someone forgets it, documents leak across tenants."
          },
          {
            "type": "flow",
            "nodes": [
              "Query vector",
              "Eligibility filter",
              "HNSW search",
              "Top k eligible",
              "Response"
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Two kinds of filtering",
            "text": "Elastic's docs describe them directly. **Pre-filtering**: the filter is applied during the approximate search, so k matching documents are returned if they exist. **Post-filtering**: the filter is applied after the search completes, so you can get fewer than k results even when enough matching documents exist."
          }
        ]
      },
      {
        "heading": "2. The parameters that control kNN",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**[[field]]**: the [[dense_vector]] field to search.",
              "**[[query_vector]]**: the embedding of the user's query. It must have exactly as many dimensions as the field mapping.",
              "**[[k]]**: how many nearest neighbors to return as top hits overall.",
              "**[[num_candidates]]**: how many candidates to consider **per shard**. It must be at least [[k]] and cannot exceed 10,000. Higher values improve recall and cost latency.",
              "**[[filter]]**: a Query DSL filter (term, terms, range, bool, and so on) applied as a pre-filter. Documents that do not match are never candidates.",
              "**[[similarity]]** (optional): a minimum similarity threshold. Hits below it are dropped, so you may get fewer than [[k]]."
            ]
          },
          {
            "type": "p",
            "text": "In recent 8.x releases [[k]] and [[num_candidates]] became optional ([[k]] defaults to [[size]]). Set both explicitly anyway, so behaviour stays the same across upgrades and your tuning is visible in code review."
          }
        ]
      },
      {
        "heading": "3. Create an index with vectors and filterable metadata",
        "blocks": [
          {
            "type": "p",
            "text": "The examples use a local single-node cluster with security disabled and tiny 3-dimensional vectors so you can run them by hand. Real embedding models produce hundreds of dimensions, for example 384 for all-MiniLM-L6-v2. With security on, use HTTPS plus [[-u elastic:<password>]] and [[--cacert http_ca.crt]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Mapping: dense_vector plus keyword and date fields",
            "code": "export ES=http://localhost:9200   # local dev node with security disabled\n\ncurl -s -X PUT \"$ES/docs\" -H 'Content-Type: application/json' -d '{\n  \"mappings\": {\n    \"properties\": {\n      \"title\":        { \"type\": \"text\" },\n      \"tenant\":       { \"type\": \"keyword\" },\n      \"category\":     { \"type\": \"keyword\" },\n      \"published_at\": { \"type\": \"date\" },\n      \"embedding\": {\n        \"type\": \"dense_vector\",\n        \"dims\": 3,\n        \"index\": true,\n        \"similarity\": \"cosine\"\n      }\n    }\n  }\n}'"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Index sample documents for two tenants",
            "code": "curl -s -X POST \"$ES/docs/_bulk?refresh=true\" -H 'Content-Type: application/x-ndjson' --data-binary @- <<'EOF'\n{\"index\":{\"_id\":\"a1\"}}\n{\"title\":\"Acme refund policy\",\"tenant\":\"acme\",\"category\":\"billing\",\"published_at\":\"2025-01-05\",\"embedding\":[0.9,0.1,0.0]}\n{\"index\":{\"_id\":\"a2\"}}\n{\"title\":\"Acme invoice FAQ\",\"tenant\":\"acme\",\"category\":\"billing\",\"published_at\":\"2025-02-10\",\"embedding\":[0.7,0.3,0.0]}\n{\"index\":{\"_id\":\"a3\"}}\n{\"title\":\"Acme password reset\",\"tenant\":\"acme\",\"category\":\"account\",\"published_at\":\"2025-03-01\",\"embedding\":[0.3,0.8,0.3]}\n{\"index\":{\"_id\":\"a4\"}}\n{\"title\":\"Acme API limits\",\"tenant\":\"acme\",\"category\":\"api\",\"published_at\":\"2025-03-15\",\"embedding\":[0.2,0.2,0.9]}\n{\"index\":{\"_id\":\"g1\"}}\n{\"title\":\"Globex password reset\",\"tenant\":\"globex\",\"category\":\"account\",\"published_at\":\"2025-01-20\",\"embedding\":[0.1,0.95,0.0]}\n{\"index\":{\"_id\":\"g2\"}}\n{\"title\":\"Globex login help\",\"tenant\":\"globex\",\"category\":\"account\",\"published_at\":\"2025-02-02\",\"embedding\":[0.15,0.9,0.05]}\n{\"index\":{\"_id\":\"g3\"}}\n{\"title\":\"Globex two-factor setup\",\"tenant\":\"globex\",\"category\":\"account\",\"published_at\":\"2025-02-25\",\"embedding\":[0.05,0.85,0.2]}\nEOF"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Dimensions and similarity are fixed at index time",
            "text": "[[dims]] must match your embedding model's output exactly, or indexing and search fail. You cannot change [[dims]] or [[similarity]] on an existing field; switching models means a new field or a new index and a reindex. With [[cosine]], all-zero vectors are rejected."
          },
          {
            "type": "p",
            "text": "Filter fields need to be indexed like normal fields: [[keyword]] for exact tenant, category, or ACL values, [[date]] for time ranges. A filter on a [[text]] field works, but matches analyzed tokens, which is rarely what a permission rule needs."
          }
        ]
      },
      {
        "heading": "4. Pre-filter inside the knn object",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Top 3 Acme documents nearest to the query",
            "code": "curl -s \"$ES/docs/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"knn\": {\n    \"field\": \"embedding\",\n    \"query_vector\": [0.1, 0.9, 0.05],\n    \"k\": 3,\n    \"num_candidates\": 50,\n    \"filter\": { \"term\": { \"tenant\": \"acme\" } }\n  },\n  \"_source\": [\"title\", \"tenant\"]\n}'"
          },
          {
            "type": "p",
            "text": "The query vector sits close to the three Globex account documents. Because the filter runs during the search, Elasticsearch ignores them and returns three Acme documents (a3 first, then a2 and a4). Combine conditions with a [[bool]] filter:"
          },
          {
            "type": "code",
            "language": "json",
            "title": "Several constraints in one pre-filter",
            "code": "{\n  \"knn\": {\n    \"field\": \"embedding\",\n    \"query_vector\": [0.1, 0.9, 0.05],\n    \"k\": 10,\n    \"num_candidates\": 100,\n    \"filter\": {\n      \"bool\": {\n        \"filter\": [\n          { \"term\":  { \"tenant\": \"acme\" } },\n          { \"terms\": { \"category\": [\"account\", \"api\"] } },\n          { \"range\": { \"published_at\": { \"gte\": \"now-1y/d\" } } }\n        ]\n      }\n    }\n  }\n}"
          },
          {
            "type": "p",
            "text": "The [[knn]] query inside Query DSL (available since 8.12) supports the same idea: its own [[filter]] parameter is applied as a pre-filter, and Elastic's docs state that filters from aliases are applied as pre-filters too. Other filters elsewhere in the query tree are applied as post-filters."
          }
        ]
      },
      {
        "heading": "5. Post-filtering and hybrid queries: what goes wrong",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Same request with post_filter (do not use for eligibility)",
            "code": "curl -s \"$ES/docs/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"knn\": {\n    \"field\": \"embedding\",\n    \"query_vector\": [0.1, 0.9, 0.05],\n    \"k\": 3,\n    \"num_candidates\": 50\n  },\n  \"post_filter\": { \"term\": { \"tenant\": \"acme\" } },\n  \"_source\": [\"title\", \"tenant\"]\n}'"
          },
          {
            "type": "p",
            "text": "Here the kNN step picks the three nearest documents overall (g1, g2, g3), then [[post_filter]] removes them all. On this sample data the response has zero hits, even though four Acme documents exist. That is the classic post-filtering failure."
          },
          {
            "type": "p",
            "text": "A second trap: putting a filter in the top-level [[query]] next to [[knn]]. Elasticsearch treats [[query]] and [[knn]] as two retrieval sources and combines their hits (a disjunction, with scores added). A [[bool.filter]] inside [[query]] restricts only the lexical hits. The kNN hits are not filtered by it, so other tenants' documents can still appear."
          },
          {
            "type": "code",
            "language": "json",
            "title": "Hybrid search done safely: filter both parts",
            "code": "{\n  \"query\": {\n    \"bool\": {\n      \"must\":   { \"match\": { \"title\": \"password reset\" } },\n      \"filter\": { \"term\":  { \"tenant\": \"acme\" } }\n    }\n  },\n  \"knn\": {\n    \"field\": \"embedding\",\n    \"query_vector\": [0.1, 0.9, 0.05],\n    \"k\": 10,\n    \"num_candidates\": 100,\n    \"filter\": { \"term\": { \"tenant\": \"acme\" } }\n  },\n  \"size\": 10\n}"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Tenant filters are a security boundary",
            "text": "Build the tenant or ACL filter on the server from the authenticated user, never from a request parameter the client controls. Repeat it in every retrieval clause ([[knn.filter]] and [[query]]). For stronger isolation, give each tenant a filtered alias or its own index so a missing clause cannot leak data."
          },
          {
            "type": "p",
            "text": "[[post_filter]] still has a place: narrowing displayed results while aggregations (facet counts) are computed on the unfiltered set. Just do not use it for rules that decide whether a document is allowed at all."
          }
        ]
      },
      {
        "heading": "6. Tune recall and latency",
        "blocks": [
          {
            "type": "p",
            "text": "Approximate search trades exactness for speed. [[num_candidates]] is the main knob: each shard explores enough of the graph to collect that many candidates, then the best [[k]] across shards are returned."
          },
          {
            "type": "steps",
            "items": [
              "Build a small labelled evaluation set: queries with the documents you expect, per tenant if filters matter.",
              "Compute exact results for those queries with a [[script_score]] query over the same filter (below). That is your ground truth.",
              "Run the kNN query with [[num_candidates]] at about 1.5 to 2 times [[k]] and measure recall (overlap with ground truth) and latency ([[took]]).",
              "Raise [[num_candidates]] step by step (for example 100, 200, 500) until recall stops improving, then pick the smallest value that meets your target.",
              "Re-test with realistic filters. Very selective filters (a tiny tenant) and broad filters behave differently."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Exact (brute force) search over the filtered set, for ground truth or small tenants",
            "code": "curl -s \"$ES/docs/_search?pretty\" -H 'Content-Type: application/json' -d '{\n  \"size\": 3,\n  \"query\": {\n    \"script_score\": {\n      \"query\": { \"bool\": { \"filter\": [ { \"term\": { \"tenant\": \"acme\" } } ] } },\n      \"script\": {\n        \"source\": \"cosineSimilarity(params.query_vector, \\u0027embedding\\u0027) + 1.0\",\n        \"params\": { \"query_vector\": [0.1, 0.9, 0.05] }\n      }\n    }\n  },\n  \"_source\": [\"title\"]\n}'"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Why +1.0 and the unicode escapes",
            "text": "Scores in Elasticsearch must not be negative, and cosine similarity ranges from -1 to 1, so the script adds 1.0. The [[\\u0027]] escapes put single quotes around the field name without breaking the shell's single-quoted JSON body."
          },
          {
            "type": "p",
            "text": "When a filter matches only a few documents, Lucene can switch to an exact scan of the matching vectors, which is fast and fully accurate. Filters that match a moderate share of a large index tend to be the slowest, because the graph walk has to skip many ineligible nodes. Log the filter's selectivity alongside latency so slow queries are explainable."
          },
          {
            "type": "p",
            "text": "Memory matters too. HNSW search is fast when the vector index fits in the filesystem cache. Recent releases quantize float vectors by default through [[index_options]] to cut that memory; check the dense_vector reference for the default in your version before sizing nodes."
          }
        ]
      },
      {
        "heading": "7. Failure modes and fixes",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Fewer than k results**: you used [[post_filter]], a filter outside [[knn]], or a [[similarity]] threshold. Move eligibility rules into [[knn.filter]]; lower or remove [[similarity]] if that is the cause.",
              "**Other tenants' documents in hybrid results**: the tenant filter is only in [[query]]. Add it to [[knn.filter]] as well.",
              "**Error about vector dimensions**: [[query_vector]] length differs from the mapping's [[dims]]. Use the same model and version for indexing and querying.",
              "**Error that num_candidates is invalid**: it is below [[k]] or above 10,000.",
              "**Recall drops after adding a filter**: raise [[num_candidates]], or for small filtered sets use the exact [[script_score]] approach.",
              "**Empty results for a filter you expect to match**: the filter field is [[text]] (analyzed) instead of [[keyword]], or values differ in case. Test the filter alone with a normal [[_search]] and [[_count]]."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Verify the filter on its own",
            "text": "Before blaming vector search, run [[GET docs/_count]] with the same filter as a [[query]]. If the count is zero or surprising, the problem is the filter or the data, not kNN."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "[[dense_vector]] mapping sets [[dims]] to the model's output size and an explicit [[similarity]].",
              "Filter fields are [[keyword]], numeric, or [[date]], not analyzed [[text]].",
              "All eligibility rules (tenant, ACL, stock, category) live in [[knn.filter]].",
              "Hybrid requests repeat the same filter in both [[query]] and [[knn]].",
              "[[post_filter]] is used only for display narrowing, never for permissions.",
              "Tenant and ACL values come from the authenticated session on the server.",
              "[[k]] and [[num_candidates]] are set explicitly, with [[num_candidates]] at least [[k]] and at most 10,000.",
              "Recall was measured against exact [[script_score]] results on a labelled query set, with realistic filters.",
              "Latency and filter selectivity are logged so regressions are visible."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Why can post-filtering return fewer results than k?",
        "The kNN step returns a fixed set of nearest neighbors first. [[post_filter]] then removes the ones that fail the condition, and nothing refills the list. If most nearest neighbors belong to other tenants or categories, you can end up with very few hits or none."
      ],
      [
        "Is the knn filter slower than no filter?",
        "It can be, depending on selectivity. Very selective filters often get faster because Lucene can scan the few matching vectors exactly. Moderately selective filters on large indexes can slow the graph walk because many nodes are skipped. Measure with your real filter distribution."
      ],
      [
        "What is the difference between k and num_candidates?",
        "[[k]] is how many nearest neighbors you want back overall. [[num_candidates]] is how many candidates each shard collects before the best [[k]] are chosen, so it controls the accuracy versus speed trade-off. It must be at least [[k]] and no more than 10,000."
      ],
      [
        "Does a filter in the query clause restrict knn results?",
        "No. When a request has both [[query]] and [[knn]], Elasticsearch combines the two result sets, and a [[bool]] filter in [[query]] only applies to the lexical part. Put the same filter in [[knn.filter]] so both parts respect it."
      ],
      [
        "Do vector dimensions have to match exactly?",
        "Yes. The [[dims]] in the mapping must equal the length of every indexed vector and every [[query_vector]]. Changing embedding models usually means a new field or index and a full reindex, since [[dims]] cannot be changed on an existing field."
      ],
      [
        "When should I use exact kNN with script_score instead?",
        "Use it when the filtered set is small (a few thousand documents), when you need guaranteed exact results, or to build ground truth for measuring recall. It scores every document that matches the filter, so it does not scale to large unfiltered indexes."
      ],
      [
        "What should I optimize first?",
        "Correctness first: make sure eligibility filters are in the right place and recall is acceptable on a labelled query set. Then tune [[num_candidates]], shard count, and memory for latency. A fast search that returns the wrong tenant's data, or nothing, is not a win."
      ]
    ],
    "related": [
      "nlp-from-text-to-transformers",
      "database-indexes-btree",
      "system-design-internals"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/elasticsearch-pre-filtering-with-knn-search"
      ],
      [
        "Elastic: kNN search",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/knn-search.html"
      ],
      [
        "Elastic: vector search",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/vector-search.html"
      ],
      [
        "Elastic: dense_vector field type",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/dense-vector.html"
      ],
      [
        "Elastic: knn query",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/query-dsl-knn-query.html"
      ],
      [
        "Elastic: script_score query",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/query-dsl-script-score-query.html"
      ],
      [
        "Elastic: aliases",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/aliases.html"
      ]
    ]
  },
  {
    "slug": "fix-kernel-panic-linux",
    "title": "Recovering Ubuntu After a Bad Kernel Update: A GRUB-First Playbook",
    "sourceTitle": "How to fix the kernel panic problem after installing a new version of the kernel",
    "sourceDate": "December 20, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/fix-kernel-panic-linux",
    "category": "Linux Troubleshooting",
    "tags": [
      "linux",
      "ubuntu",
      "kernel",
      "grub",
      "recovery"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "8 min read",
    "description": "Recover Ubuntu from a kernel panic after an update: boot an older kernel from GRUB, find the cause, purge the bad kernel safely, and rebuild GRUB.",
    "intro": "A kernel panic right after an update looks catastrophic, but the filesystem and your data are usually untouched. Ubuntu keeps at least one older kernel installed, and GRUB can boot it, which turns most of these failures into a ten-minute fix.",
    "answer": "Open the GRUB menu (hold Shift on BIOS, tap Esc on UEFI), choose Advanced options for Ubuntu, and boot the previous kernel. Once running, confirm it with [[uname -r]], fix or purge the broken kernel with apt (never the running one), and run [[sudo update-grub]].",
    "banner": "/blog/imported-fix-kernel-panic-linux.svg",
    "bannerAlt": "Original StackShade diagram for Recovering Ubuntu After a Bad Kernel Update: A GRUB-First Playbook",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why a new kernel can panic while the old one boots",
        "blocks": [
          {
            "type": "p",
            "text": "A kernel package on Ubuntu is more than one file. Each version ships a kernel image in [[/boot/vmlinuz-<version>]], an initial RAM disk in [[/boot/initrd.img-<version>]], and modules under [[/lib/modules/<version>]]. If any piece is missing or incompatible, the new kernel can stop at a panic screen while the previous version, with its own complete set of files, still boots fine."
          },
          {
            "type": "bullets",
            "items": [
              "**Missing or broken initramfs**: the classic message is [[Kernel panic - not syncing: VFS: Unable to mount root fs on unknown-block(0,0)]]. It often happens when [[/boot]] filled up during the upgrade and the initrd was never written completely.",
              "**Out-of-tree modules failed to build**: DKMS drivers (NVIDIA, VirtualBox, some Wi-Fi chips, ZFS on older setups) may not compile against the new kernel, which can leave you without a root device driver or a display.",
              "**A regression in the kernel itself**: rare on LTS kernels, but it happens, usually tied to specific hardware.",
              "**Interrupted upgrade**: a power cut or closed SSH session during [[apt upgrade]] can leave packages half-configured."
            ]
          },
          {
            "type": "p",
            "text": "The useful mental model: the kernel files are versioned side by side, and GRUB is just a selector between them. As long as one complete, working set exists, you have a way back in."
          },
          {
            "type": "flow",
            "nodes": [
              "Power on",
              "GRUB menu",
              "Advanced options",
              "Older kernel",
              "Working system"
            ]
          }
        ]
      },
      {
        "heading": "2. Open the GRUB menu and boot the previous kernel",
        "blocks": [
          {
            "type": "p",
            "text": "Ubuntu hides the GRUB menu by default on single-OS installs, so you need to interrupt it at the right moment."
          },
          {
            "type": "steps",
            "items": [
              "Reboot or power on the machine.",
              "On a **BIOS/legacy** machine, press and hold **Shift** as soon as the firmware logo disappears. On a **UEFI** machine, tap **Esc** repeatedly (about once per second) right after the firmware logo.",
              "In the menu, select **Advanced options for Ubuntu** with the arrow keys and press Enter.",
              "Pick the entry for the previous kernel version, for example **Ubuntu, with Linux 6.8.0-49-generic**. Avoid the (recovery mode) entry unless the normal one also fails.",
              "Log in and confirm which kernel is running before you change anything."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Esc too many times?",
            "text": "On UEFI systems, pressing Esc once too often can drop you to a bare [[grub>]] prompt. Type [[normal]] and press Enter to return to the menu, or type [[exit]] to continue booting."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Confirm the running kernel",
            "code": "uname -r\n# example output: 6.8.0-49-generic"
          },
          {
            "type": "p",
            "text": "Write that version down. It is the kernel you must not remove, and it is your fallback until the problem is fixed. For cloud VMs without console access to GRUB, use the provider's serial console or rescue mode; the steps after this point are the same."
          }
        ]
      },
      {
        "heading": "3. Find out why the new kernel failed",
        "blocks": [
          {
            "type": "p",
            "text": "Before deleting anything, spend a few minutes on diagnosis. Often the fix is to rebuild a file, not to remove the kernel at all."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check free space on /boot and installed kernel files",
            "code": "df -h /boot\nls -lh /boot/vmlinuz-* /boot/initrd.img-*"
          },
          {
            "type": "p",
            "text": "If an [[initrd.img]] for the new version is missing or much smaller than the others, the initramfs build failed. A full [[/boot]] partition is the usual culprit."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Look for errors from the failed boot",
            "code": "journalctl --list-boots\njournalctl -b -1 -p err --no-pager | tail -n 50"
          },
          {
            "type": "p",
            "text": "[[journalctl -b -1]] shows the previous boot. If the panic happened before the root filesystem was mounted, nothing was written to disk and that boot will not appear in the list, which itself points to an initramfs or storage driver problem. In that case the panic text on screen is your best evidence, so photograph it."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check for half-configured packages and DKMS failures",
            "code": "sudo dpkg --audit\ndkms status\ngrep -i error /var/log/apt/term.log | tail -n 20"
          }
        ]
      },
      {
        "heading": "4. Repair in place when the cause is simple",
        "blocks": [
          {
            "type": "p",
            "text": "If the kernel image is fine but its initramfs or DKMS modules are not, repair the new kernel instead of removing it. Replace the version below with the broken one from [[ls /boot]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Finish interrupted package work and rebuild the initramfs",
            "code": "sudo apt --fix-broken install\nsudo dpkg --configure -a\n\n# Rebuild the initramfs for the broken kernel (not the running one)\nsudo update-initramfs -u -k 6.8.0-51-generic\n\n# Rebuild DKMS modules for that kernel if dkms status showed failures\nsudo dkms autoinstall -k 6.8.0-51-generic\n\nsudo update-grub"
          },
          {
            "type": "p",
            "text": "If [[/boot]] was full, free space first by removing older kernels that are neither running nor the newest (section 5), then run the commands above. Reboot and let GRUB pick the default entry. If the new kernel now boots, you are done."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Pin the working kernel while you wait",
            "text": "If the new kernel has a real regression, you can keep booting the older one by default. Set [[GRUB_DEFAULT=saved]] and [[GRUB_SAVEDEFAULT=true]] in [[/etc/default/grub]], run [[sudo update-grub]], and boot the older entry once; GRUB will remember it."
          }
        ]
      },
      {
        "heading": "5. Remove the faulty kernel with apt, never by hand",
        "blocks": [
          {
            "type": "p",
            "text": "If repair fails or the kernel version is known to be bad, remove it through the package manager. Deleting files from [[/boot]] directly leaves dpkg believing the kernel is installed and breaks future upgrades."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "List every installed package for each kernel version",
            "code": "dpkg -l 'linux-image-*' 'linux-modules-*' 'linux-headers-*' | grep '^ii'"
          },
          {
            "type": "p",
            "text": "You will see a group of packages per version: [[linux-image-<version>]], [[linux-modules-<version>]], often [[linux-modules-extra-<version>]], and [[linux-headers-<version>]] plus a matching common headers package. Collect all of them for the bad version only."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Never remove the running kernel",
            "text": "Compare every package name against the output of [[uname -r]] before you press Enter. If apt or debconf shows a prompt saying you are removing the running kernel, choose to abort. Also keep at least one other known-good kernel installed so you always have a fallback."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Purge one specific bad version (example: 6.8.0-51)",
            "code": "# Double-check: this must NOT match uname -r\nuname -r\n\nsudo apt purge \\\n  linux-image-6.8.0-51-generic \\\n  linux-modules-6.8.0-51-generic \\\n  linux-modules-extra-6.8.0-51-generic \\\n  linux-headers-6.8.0-51-generic \\\n  linux-headers-6.8.0-51\n\nsudo update-grub"
          },
          {
            "type": "p",
            "text": "Read apt's summary before confirming. Because the [[linux-generic]] and [[linux-image-generic]] metapackages depend on the exact newest version, apt will usually offer to remove them too. That is expected, but it means you stop receiving kernel updates until you reinstall the metapackage (section 6). If the list contains anything else you did not expect, answer no and investigate."
          },
          {
            "type": "p",
            "text": "The kernel package scripts call [[update-grub]] automatically, but running it yourself is harmless and confirms that the menu was regenerated without the removed entry."
          }
        ]
      },
      {
        "heading": "6. Verify the system and restore kernel updates",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Reboot normally without touching the keyboard and confirm the expected kernel loads with [[uname -r]].",
              "Check that services, networking, and any GPU or DKMS-dependent hardware work: [[systemctl --failed]] should list nothing important.",
              "List kernels again with the dpkg command from section 5 and make sure at least two versions remain, or one plus a plan to install the next one.",
              "When Ubuntu publishes a newer kernel (check [[apt list --upgradable]] after [[sudo apt update]]), reinstall the metapackage so updates resume: [[sudo apt install linux-generic]] (or the HWE variant you used, such as [[linux-generic-hwe-24.04]]).",
              "If you pinned an older kernel in GRUB, switch back to [[GRUB_DEFAULT=0]] once the new kernel boots, and run [[sudo update-grub]]."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Routine cleanup that keeps a fallback",
            "code": "sudo apt autoremove --purge"
          },
          {
            "type": "p",
            "text": "[[apt autoremove]] is safe for kernels on Ubuntu: it is configured to keep the running kernel plus the newest and one previous version. Use it to stop [[/boot]] from filling up again."
          }
        ]
      },
      {
        "heading": "7. When no kernel boots: recover from a live USB",
        "blocks": [
          {
            "type": "p",
            "text": "If every GRUB entry panics, boot an Ubuntu live USB of the same release, choose **Try Ubuntu**, and chroot into the installed system. Identify partitions with [[lsblk -f]] first; the device names below are examples."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Chroot into the installed system from live media",
            "code": "sudo mount /dev/nvme0n1p2 /mnt            # root filesystem (example)\nsudo mount /dev/nvme0n1p1 /mnt/boot/efi   # EFI partition on UEFI systems\nfor d in dev proc sys run; do sudo mount --rbind /$d /mnt/$d; done\nsudo chroot /mnt\n\n# Inside the chroot\napt update\napt install --reinstall linux-image-generic\nupdate-initramfs -u -k all\nupdate-grub\nexit\nsudo reboot"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Encrypted and LVM installs",
            "text": "If the disk uses LUKS or LVM, unlock it first with [[sudo cryptsetup open /dev/<partition> cryptroot]] and activate volumes with [[sudo vgchange -ay]], then mount the logical volume instead of the raw partition. Mounting the wrong device as root and running apt there can damage the live session or another disk."
          },
          {
            "type": "p",
            "text": "Back up important data from the live session before any heavy repair. A panic rarely destroys data, but a recovery done in a hurry can."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Opened GRUB with Shift (BIOS) or Esc (UEFI) and booted the previous kernel.",
              "Recorded the running version with [[uname -r]] and treated it as untouchable.",
              "Checked [[df -h /boot]], initrd files, [[journalctl -b -1]], and [[dkms status]] for the cause.",
              "Tried [[update-initramfs -u -k <version>]] and DKMS rebuild before removing anything.",
              "Purged only the bad version's image, modules, and headers with [[apt purge]], after reading apt's summary.",
              "Ran [[sudo update-grub]] and rebooted into the default entry.",
              "Confirmed at least one fallback kernel remains installed.",
              "Reinstalled [[linux-generic]] (or the HWE metapackage) so kernel updates resume.",
              "Kept a live USB of the same Ubuntu release for the case where nothing boots."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Will a kernel panic erase my files?",
        "Not by itself. A panic stops the kernel before or during boot, and the filesystem is normally left intact; at worst the journal replays a few uncommitted writes on the next mount. Data loss usually comes from rushed recovery steps, so back up from a working kernel or live USB before repairs."
      ],
      [
        "Can I just delete the files from /boot?",
        "No. dpkg would still consider the kernel installed, GRUB entries and modules would be inconsistent, and the next upgrade can fail or reinstall a broken state. Always remove kernels with [[apt purge]] so package scripts clean up modules, initramfs, and GRUB together."
      ],
      [
        "Why does apt want to remove linux-generic when I remove the bad kernel?",
        "The [[linux-generic]] metapackage depends on the exact newest kernel version, so removing that version breaks the dependency. Accepting the removal is fine as a temporary state. Reinstall the metapackage once a fixed kernel is published, or you will stop getting kernel security updates."
      ],
      [
        "How do I make GRUB always show the menu?",
        "Edit [[/etc/default/grub]], set [[GRUB_TIMEOUT_STYLE=menu]] and a timeout such as [[GRUB_TIMEOUT=5]], then run [[sudo update-grub]]. This is handy on machines where catching the Shift or Esc timing is difficult, and costs only a few seconds per boot."
      ],
      [
        "Is it safe to stay on the older kernel?",
        "For days or a few weeks, yes, as long as it is still a supported Ubuntu kernel that receives updates. Long term you want the newest kernel in your series, because security fixes land there. Treat the older kernel as a bridge while you fix the cause or wait for a corrected release."
      ],
      [
        "What does Unable to mount root fs on unknown-block(0,0) mean?",
        "The kernel started but found no initramfs, or the initramfs lacked the driver for your root disk. Regenerate it with [[sudo update-initramfs -u -k <version>]] from a working kernel, after making sure [[/boot]] has free space. If the file still fails to build, read the errors that command prints."
      ]
    ],
    "related": [
      "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
      "how-to-configure-firewall-ufw-fail2ban-ubuntu"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/fix-kernel-panic-linux"
      ],
      [
        "Ubuntu — kernel management",
        "https://documentation.ubuntu.com/server/how-to/software/kernel/"
      ],
      [
        "Ubuntu — GRUB2",
        "https://help.ubuntu.com/community/Grub2"
      ],
      [
        "GNU GRUB manual",
        "https://www.gnu.org/software/grub/manual/grub/grub.html"
      ],
      [
        "Ubuntu community: Remove old kernels",
        "https://help.ubuntu.com/community/RemoveOldKernels"
      ],
      [
        "update-initramfs(8) man page",
        "https://manpages.ubuntu.com/manpages/noble/man8/update-initramfs.8.html"
      ]
    ]
  },
  {
    "slug": "how-to-check-battery-capacity-on-linux",
    "title": "Linux Battery Health: Design Capacity vs Current Full Charge",
    "sourceTitle": "How to check battery capacity on Linux",
    "sourceDate": "February 14, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-check-battery-capacity-on-linux",
    "category": "Linux Hardware",
    "tags": [
      "linux",
      "ubuntu",
      "battery",
      "upower",
      "hardware"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "6 min read",
    "description": "Check laptop battery health on Linux with upower and /sys/class/power_supply: compare design vs full capacity, read cycle count, and log wear over time.",
    "intro": "A battery at 80% charge is not the same as a battery with 80% health. Health compares the capacity the battery was designed for with the capacity it can hold today, and Linux exposes both numbers without any extra software.",
    "answer": "Run [[upower -i $(upower -e | grep -i bat)]] and compare [[energy-full]] with [[energy-full-design]]; UPower's [[capacity]] line is that ratio. For raw values read [[energy_full]] and [[energy_full_design]] (or [[charge_full]] and [[charge_full_design]]) under [[/sys/class/power_supply/BAT0/]].",
    "banner": "/blog/imported-how-to-check-battery-capacity-on-linux.svg",
    "bannerAlt": "Original StackShade diagram for Linux Battery Health: Design Capacity vs Current Full Charge",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Health, charge, and capacity are three different numbers",
        "blocks": [
          {
            "type": "p",
            "text": "Battery tools show several percentages, and mixing them up is the most common mistake. Keep these three ideas separate:"
          },
          {
            "type": "bullets",
            "items": [
              "**Design capacity**: what the manufacturer rated the pack for when new. It is stored in the battery's firmware and never changes.",
              "**Full charge capacity**: what the battery can hold today when charged to 100%. It drops slowly as the cells age.",
              "**State of charge**: how full the battery is right now, relative to today's full charge capacity. This is the percentage in your top bar."
            ]
          },
          {
            "type": "flow",
            "nodes": [
              "Design capacity",
              "Full capacity",
              "Health %"
            ]
          },
          {
            "type": "p",
            "text": "Health is full charge capacity divided by design capacity. A battery can show 100% charge and still have 72% health: it is completely full, but full now means 72% of what it once held."
          }
        ]
      },
      {
        "heading": "2. Read battery health with UPower",
        "blocks": [
          {
            "type": "p",
            "text": "UPower is installed on every mainstream desktop (GNOME, KDE, Xfce) on Ubuntu and Debian. On a minimal server image, install it with [[sudo apt install upower]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Find the battery device",
            "code": "upower -e\n# example output:\n# /org/freedesktop/UPower/devices/line_power_AC\n# /org/freedesktop/UPower/devices/battery_BAT0\n# /org/freedesktop/UPower/devices/DisplayDevice"
          },
          {
            "type": "p",
            "text": "The name is usually [[battery_BAT0]] or [[battery_BAT1]], but it varies (some machines use [[battery_CMB0]] or similar), so always list first. The [[DisplayDevice]] entry is a combined virtual device for the panel icon, not a physical battery."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Show the battery details",
            "code": "upower -i \"$(upower -e | grep -i 'battery_' | head -n 1)\""
          },
          {
            "type": "code",
            "language": "text",
            "title": "Example output (trimmed)",
            "code": "  battery\n    present:             yes\n    state:               discharging\n    energy:              38.2 Wh\n    energy-full:         45.1 Wh\n    energy-full-design:  57.0 Wh\n    energy-rate:         7.9 W\n    percentage:          84%\n    capacity:            79.1%\n    charge-cycles:       412\n    technology:          lithium-ion"
          },
          {
            "type": "p",
            "text": "Read it like this: [[percentage]] is the state of charge. [[capacity]] is UPower's health figure, computed as [[energy-full]] divided by [[energy-full-design]]. [[charge-cycles]] appears only on newer UPower versions and only if the firmware reports it."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Two meanings of capacity",
            "text": "In UPower output, [[capacity]] means health. In sysfs, the file [[/sys/class/power_supply/BAT0/capacity]] means state of charge. Same word, different number."
          }
        ]
      },
      {
        "heading": "3. Read the raw values from sysfs",
        "blocks": [
          {
            "type": "p",
            "text": "UPower reads the kernel's power supply class, which you can query directly. This works on servers, containers with [[/sys]] mounted, and scripts with no D-Bus session."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "List batteries and their attribute files",
            "code": "grep -l Battery /sys/class/power_supply/*/type\nls /sys/class/power_supply/BAT0/"
          },
          {
            "type": "p",
            "text": "Depending on the firmware, the driver exposes one of two families of files:"
          },
          {
            "type": "bullets",
            "items": [
              "**Energy files**: [[energy_full]], [[energy_full_design]], [[energy_now]], in microwatt-hours (µWh).",
              "**Charge files**: [[charge_full]], [[charge_full_design]], [[charge_now]], in microampere-hours (µAh).",
              "Either way you may also get [[cycle_count]], [[voltage_min_design]] and [[voltage_now]] (µV), [[status]], [[technology]], [[manufacturer]], and [[model_name]]."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Compute health from whichever files exist",
            "code": "B=/sys/class/power_supply/BAT0\nif [ -r \"$B/energy_full\" ]; then\n  f=$(cat \"$B/energy_full\"); d=$(cat \"$B/energy_full_design\")\nelse\n  f=$(cat \"$B/charge_full\"); d=$(cat \"$B/charge_full_design\")\nfi\nawk -v f=\"$f\" -v d=\"$d\" 'BEGIN { printf \"health: %.1f%%\\n\", f / d * 100 }'\necho \"cycles: $(cat \"$B/cycle_count\" 2>/dev/null || echo unknown)\""
          },
          {
            "type": "p",
            "text": "Never divide an [[energy_*]] value by a [[charge_*]] value. To convert charge to energy, multiply µAh by [[voltage_min_design]] in volts: for example 4,000,000 µAh at 15.2 V is about 60.8 Wh."
          }
        ]
      },
      {
        "heading": "4. Cross-check with acpi or TLP",
        "blocks": [
          {
            "type": "p",
            "text": "A second tool is a quick sanity check when the numbers look odd."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "acpi: design vs last full capacity",
            "code": "sudo apt install acpi\nacpi -i\n# example output:\n# Battery 0: Discharging, 84%, 02:51:10 remaining\n# Battery 0: design capacity 3750 mAh, last full capacity 2966 mAh = 79%"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "TLP: battery report (if you already use TLP)",
            "code": "sudo tlp-stat -b"
          },
          {
            "type": "p",
            "text": "[[tlp-stat -b]] prints the same sysfs values plus charge threshold settings on supported hardware. Small disagreements between tools usually come from rounding or from one tool reading energy and another reading charge."
          }
        ]
      },
      {
        "heading": "5. Interpret the result",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Above 90%**: effectively new. Many new packs read slightly above 100% because the design value is conservative.",
              "**80 to 90%**: normal wear after one to three years of daily use.",
              "**Below 80%**: noticeable runtime loss. Many laptop warranties and vendor tools treat around 80% as the replacement threshold, but check your own vendor's policy.",
              "**Sudden drops** of several points in a week, or numbers that jump around, more often mean the fuel gauge needs recalibration than real damage."
            ]
          },
          {
            "type": "p",
            "text": "Firmware estimates drift. If health looks wrong, do one full cycle: charge to 100%, leave it on AC for an hour, run it down until the laptop suspends, then charge to 100% again without interruption. The gauge re-learns full capacity, and the figure often moves a few points."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Physical signs beat numbers",
            "text": "A battery that bulges, lifts the touchpad or keyboard, gets hot while idle, or smells sweet must be replaced regardless of what the health percentage says. Shut the laptop down, unplug it, and do not puncture or keep charging a swollen pack."
          }
        ]
      },
      {
        "heading": "6. Track wear over time and slow it down",
        "blocks": [
          {
            "type": "p",
            "text": "One reading tells you little. A monthly sample shows the trend and reveals whether a reading was a gauge glitch. Save this script as [[~/bin/battery-log.sh]] and make it executable with [[chmod +x ~/bin/battery-log.sh]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "battery-log.sh: append a CSV row",
            "code": "#!/usr/bin/env bash\n# Append one battery health sample to a CSV file.\nset -eu\nBAT=${BAT:-/sys/class/power_supply/BAT0}\nOUT=${OUT:-$HOME/battery-health.csv}\n\nif [ -r \"$BAT/energy_full\" ]; then\n  full=$(cat \"$BAT/energy_full\"); design=$(cat \"$BAT/energy_full_design\"); unit=uWh\nelse\n  full=$(cat \"$BAT/charge_full\"); design=$(cat \"$BAT/charge_full_design\"); unit=uAh\nfi\ncycles=$(cat \"$BAT/cycle_count\" 2>/dev/null || echo NA)\nhealth=$(awk -v f=\"$full\" -v d=\"$design\" 'BEGIN { printf \"%.1f\", f / d * 100 }')\n\n[ -f \"$OUT\" ] || echo \"date,full,design,unit,health_pct,cycles\" > \"$OUT\"\necho \"$(date -I),$full,$design,$unit,$health,$cycles\" >> \"$OUT\""
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Run it on the first day of every month at 12:00",
            "code": "crontab -e\n# add this line:\n0 12 1 * * $HOME/bin/battery-log.sh"
          },
          {
            "type": "p",
            "text": "To slow wear, keep the battery cooler and avoid sitting at 100% on AC for months. Many laptops (ThinkPad, ASUS, some Dell, Framework, and others) support a charge limit through the kernel, which you can check without changing anything:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check for kernel charge-limit support",
            "code": "ls /sys/class/power_supply/BAT0/ | grep charge_control\ncat /sys/class/power_supply/BAT0/charge_control_end_threshold 2>/dev/null"
          },
          {
            "type": "p",
            "text": "If [[charge_control_end_threshold]] exists, writing a value such as 80 as root stops charging at 80%. The setting usually resets on reboot, so make it persistent with TLP ([[STOP_CHARGE_THRESH_BAT0]] in [[/etc/tlp.conf]]), your desktop's battery settings, or the vendor's firmware option."
          }
        ]
      },
      {
        "heading": "7. Troubleshooting missing or strange values",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**[[upower -e]] shows no battery**: check [[ls /sys/class/power_supply/]]. If nothing is there, the kernel driver did not bind; [[sudo dmesg | grep -i -E 'battery|acpi']] shows why. Updating the BIOS or kernel often fixes it.",
              "**Design capacity is 0 or missing**: some firmware does not report it. You cannot compute health from Linux on that machine; use the vendor's diagnostic tool instead.",
              "**[[cycle_count]] is 0**: often means not supported rather than a brand-new battery.",
              "**Health above 100%**: normal on new packs or after a gauge recalibration.",
              "**Values never change**: the fuel gauge may be stuck. Run the calibration cycle from section 5."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Listed devices with [[upower -e]] instead of assuming [[BAT0]].",
              "Read [[energy-full]], [[energy-full-design]], and [[capacity]] from [[upower -i]].",
              "Remembered that sysfs [[capacity]] is state of charge, not health.",
              "Used either the energy_* (µWh) or charge_* (µAh) pair, never mixed.",
              "Cross-checked with [[acpi -i]] or [[tlp-stat -b]] if numbers looked off.",
              "Recalibrated with one full cycle before trusting a sudden drop.",
              "Scheduled a monthly CSV sample to watch the trend.",
              "Checked for [[charge_control_end_threshold]] and set a charge limit if supported.",
              "Replaced any swollen or hot battery immediately."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Is battery percentage the same as battery health?",
        "No. The percentage is the current state of charge relative to what the battery can hold today. Health compares what it can hold today with what it held when new. A worn battery still charges to 100%, it just stores less energy at 100%."
      ],
      [
        "Why does upower show capacity 79% while sysfs capacity says 84?",
        "They measure different things. UPower's [[capacity]] field is health (full divided by design), while the sysfs [[capacity]] file is the current charge percentage. Both are correct; only the names collide."
      ],
      [
        "My battery has charge_full but no energy_full. Is that a problem?",
        "No. Some firmware reports capacity in charge (µAh) instead of energy (µWh). Compute health with [[charge_full]] divided by [[charge_full_design]]. Multiply by [[voltage_min_design]] only if you need watt-hours."
      ],
      [
        "Why do different tools show slightly different health?",
        "They may read different files, round differently, or compute energy from charge using nominal voltage. Differences of one or two percentage points are normal. Larger gaps usually mean one tool reads a stale value; a full charge cycle usually brings them back in line."
      ],
      [
        "Does checking battery health require root?",
        "No. The upower command and the files under [[/sys/class/power_supply/]] are readable by normal users. Root is only needed to change settings such as [[charge_control_end_threshold]]."
      ],
      [
        "Will a charge limit of 80% really extend battery life?",
        "Lithium-ion cells age faster when held at high charge and high temperature, so laptops that sit on AC most of the time benefit most. The trade-off is about 20% less runtime when you unplug. You can raise the limit temporarily before a trip."
      ]
    ],
    "related": [
      "how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-check-battery-capacity-on-linux"
      ],
      [
        "UPower documentation",
        "https://upower.freedesktop.org/docs/"
      ],
      [
        "Linux kernel: power supply class",
        "https://www.kernel.org/doc/html/latest/power/power_supply_class.html"
      ],
      [
        "Linux kernel ABI: sysfs-class-power",
        "https://www.kernel.org/doc/Documentation/ABI/testing/sysfs-class-power"
      ],
      [
        "TLP documentation: battery care",
        "https://linrunner.de/tlp/settings/battery.html"
      ]
    ]
  },
  {
    "slug": "how-to-configure-firewall-ufw-fail2ban-ubuntu",
    "title": "UFW + Fail2Ban on Ubuntu: Build a Smaller Public Attack Surface",
    "sourceTitle": "How to configure a firewall with UFW and Fail2Ban",
    "sourceDate": "January 29, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-configure-firewall-ufw-fail2ban-ubuntu",
    "category": "Server Security",
    "tags": [
      "ubuntu",
      "ufw",
      "fail2ban",
      "firewall",
      "ssh"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "9 min read",
    "description": "Set up UFW default-deny rules, allow SSH safely, handle Docker's UFW bypass, and add a Fail2Ban sshd jail with jail.local on Ubuntu 24.04.",
    "intro": "A public server should accept traffic only for the services you actually run. UFW decides which ports can be reached at all, and Fail2Ban watches logs and temporarily bans addresses that keep failing to log in. This guide sets both up on Ubuntu 24.04 in an order that does not lock you out.",
    "answer": "Allow OpenSSH first, set default deny incoming, then run [[sudo ufw enable]] and open only the ports you serve. Bind Docker ports to 127.0.0.1 or filter them in DOCKER-USER, because published container ports skip UFW. Finally enable a Fail2Ban [[sshd]] jail in [[jail.local]] with [[backend = systemd]].",
    "banner": "/blog/imported-how-to-configure-firewall-ufw-fail2ban-ubuntu.svg",
    "bannerAlt": "Original StackShade diagram for UFW + Fail2Ban on Ubuntu: Build a Smaller Public Attack Surface",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. What UFW and Fail2Ban each do",
        "blocks": [
          {
            "type": "p",
            "text": "UFW (Uncomplicated Firewall) is a front end that writes netfilter rules for you. It ships with Ubuntu Server but starts **inactive**, so a fresh VM often accepts connections on every port that has a listening process. UFW answers one question: is this port reachable from this source at all?"
          },
          {
            "type": "p",
            "text": "Fail2Ban answers a different question: is this address misbehaving? It reads log entries (from the systemd journal or log files), counts failures that match a filter such as repeated SSH authentication errors, and adds a temporary ban rule when a threshold is crossed. It reduces noise and slows password guessing, but it does nothing for a service you exposed by mistake."
          },
          {
            "type": "flow",
            "nodes": [
              "Packet arrives",
              "Fail2Ban bans?",
              "UFW rule match",
              "Service listens"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**Cloud firewall** (security group, VPC firewall): filters before traffic reaches the VM. Use it as an outer layer when your provider offers one.",
              "**UFW**: host-level allow list. Default deny incoming, explicit allows for SSH and web ports.",
              "**Fail2Ban**: reactive bans based on log patterns. A second layer, not the first.",
              "**The service itself**: key-only SSH, patched software, apps bound to localhost when they do not need to be public."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Layers, not substitutes",
            "text": "Each layer catches a different mistake. A cloud firewall does not see what Docker does on the host, and UFW does not know that an IP just failed 50 logins. Use the ones you have, and test from outside (see the Nmap guide)."
          }
        ]
      },
      {
        "heading": "2. Prepare a recovery path before touching the firewall",
        "blocks": [
          {
            "type": "p",
            "text": "Firewall mistakes on a remote server usually show up as a frozen SSH session. Before you enable anything, make sure you can get back in without SSH."
          },
          {
            "type": "steps",
            "items": [
              "Find your provider's web console or serial console (DigitalOcean Droplet Console, Hetzner Console, AWS EC2 Serial Console, and so on) and confirm you can log in with a password or other method there.",
              "Keep your current SSH session open for the whole procedure. Do all testing from a **second** terminal.",
              "Check which port SSH actually listens on. If you moved it off 22, the [[OpenSSH]] app profile will not match and you must allow the real port.",
              "Update the package index and installed packages so UFW and Fail2Ban come from current packages."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check SSH port and current firewall state",
            "code": "sudo ss -tlnp | grep -E 'sshd|systemd'\nsudo ufw status verbose\nsudo apt update && sudo apt full-upgrade -y"
          },
          {
            "type": "p",
            "text": "On Ubuntu 24.04 SSH is socket-activated, so the listener may show as [[systemd]] in [[ss]] output. The port number is what matters."
          }
        ]
      },
      {
        "heading": "3. Set the default policy and enable UFW safely",
        "blocks": [
          {
            "type": "p",
            "text": "Set the defaults, add the SSH rule, review what will be applied, and only then enable. [[ufw show added]] lists your rules even while UFW is inactive, which lets you catch a missing SSH rule before it matters."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Safe enable sequence",
            "code": "sudo ufw default deny incoming\nsudo ufw default allow outgoing\nsudo ufw app list            # should include OpenSSH\nsudo ufw allow OpenSSH       # or: sudo ufw allow 2222/tcp if SSH uses a custom port\nsudo ufw show added          # confirm the SSH rule is listed\nsudo ufw enable\nsudo ufw status verbose"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Allow SSH before ufw enable",
            "text": "If you run [[sudo ufw enable]] without an SSH rule, the default deny policy applies to new connections and you will not be able to open another SSH session. The prompt \"Command may disrupt existing ssh connections\" is a real warning. Answer y only after [[ufw show added]] shows SSH."
          },
          {
            "type": "p",
            "text": "Now open a second terminal and connect again. If the new session works, the rule is correct. If it hangs, use the still-open first session to run [[sudo ufw allow OpenSSH]] or [[sudo ufw disable]]."
          },
          {
            "type": "p",
            "text": "UFW handles IPv6 too, as long as [[IPV6=yes]] is set in [[/etc/default/ufw]] (the Ubuntu default). Rules added with [[ufw allow]] then create matching v4 and v6 entries, shown with [[(v6)]] in the status output."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Rate-limit SSH",
            "text": "[[sudo ufw limit OpenSSH]] replaces a plain allow with a rule that denies an address after 6 or more connection attempts within 30 seconds. It is a cheap first filter that works even before Fail2Ban is installed."
          }
        ]
      },
      {
        "heading": "4. Expose only the services you serve",
        "blocks": [
          {
            "type": "p",
            "text": "Add one rule per public service. For a typical web server that means HTTP and HTTPS. Anything else, such as databases, Redis, admin dashboards, or dev servers, should listen on localhost or a private interface, or be allowed only from specific source addresses."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Common rule patterns",
            "code": "# Public web traffic\nsudo ufw allow 80/tcp\nsudo ufw allow 443/tcp\n\n# PostgreSQL only from a private subnet\nsudo ufw allow from 10.0.0.0/24 to any port 5432 proto tcp\n\n# SSH only from your office or VPN address (replace the IP)\nsudo ufw allow from 203.0.113.10 to any port 22 proto tcp\n\n# Review and remove rules by number\nsudo ufw status numbered\nsudo ufw delete 3"
          },
          {
            "type": "p",
            "text": "Rules are evaluated in order and the first match wins. [[ufw insert 1 deny from 198.51.100.7]] puts a block above existing allows, which is how you stop a specific address that an earlier allow rule would otherwise let through."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Delete by number carefully",
            "text": "Numbers shift after every deletion. Run [[sudo ufw status numbered]] again before each [[ufw delete]] so you do not remove your SSH rule by accident."
          },
          {
            "type": "p",
            "text": "Turn on logging if you want to see what is being dropped: [[sudo ufw logging low]]. Entries tagged [[UFW BLOCK]] appear in the kernel log and can be read with [[sudo journalctl -k | grep UFW]]."
          }
        ]
      },
      {
        "heading": "5. Docker published ports bypass UFW",
        "blocks": [
          {
            "type": "p",
            "text": "This is the most common surprise. When you publish a container port with [[-p 8080:80]] or a Compose [[ports:]] entry, Docker writes its own NAT and FORWARD rules. Traffic to that port is forwarded to the container before UFW's INPUT rules are consulted, so the port is reachable from the internet even though [[ufw status]] does not list it."
          },
          {
            "type": "flow",
            "nodes": [
              "Client :8080",
              "Docker DNAT",
              "FORWARD chain",
              "Container"
            ]
          },
          {
            "type": "p",
            "text": "There are two reliable fixes. The simplest is to bind published ports to the loopback address and let a reverse proxy on the host (Nginx, Caddy) serve the public traffic on 80 and 443, which UFW does control."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "compose.yaml: publish on localhost only",
            "code": "services:\n  app:\n    image: nginx:1.27\n    ports:\n      - \"127.0.0.1:8080:80\"   # reachable from the host, not from the internet"
          },
          {
            "type": "p",
            "text": "If a container really must be public, or you want to restrict who can reach it, put rules in the [[DOCKER-USER]] chain. With Docker's default iptables backend, Docker creates this chain and evaluates it before its own forwarding rules, and it does not overwrite it."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Allow a published port only from one source (example)",
            "code": "# Drop forwarded traffic to containers from anywhere except 203.0.113.10\nsudo iptables -I DOCKER-USER -i eth0 ! -s 203.0.113.10 -j DROP\n# Inserted above the DROP: keep replies to connections containers opened themselves\nsudo iptables -I DOCKER-USER -m conntrack --ctstate RELATED,ESTABLISHED -j RETURN\nsudo iptables -L DOCKER-USER -n -v"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Check your interface name and persistence",
            "text": "Replace [[eth0]] with your public interface ([[ip -br addr]]). Rules added with [[iptables -I]] do not survive a reboot unless you persist them, for example with [[iptables-persistent]] or a UFW [[after.rules]] block. Verify from outside with Nmap after every change."
          }
        ]
      },
      {
        "heading": "6. Install Fail2Ban and configure the sshd jail",
        "blocks": [
          {
            "type": "p",
            "text": "Install the package. Never edit [[jail.conf]] directly: package upgrades replace it. Put your settings in [[/etc/fail2ban/jail.local]] (or a file in [[/etc/fail2ban/jail.d/]]), which overrides the defaults."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install",
            "code": "sudo apt install -y fail2ban python3-systemd\ncat /etc/fail2ban/jail.d/defaults-debian.conf   # Ubuntu's package already enables [sshd]"
          },
          {
            "type": "p",
            "text": "On Ubuntu 24.04 and Debian 12, authentication events are reliably available in the systemd journal, and on minimal images there may be no [[/var/log/auth.log]] at all. Setting [[backend = systemd]] makes the jail read the journal directly, which avoids the common \"Have not found any log file for sshd jail\" startup failure."
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/fail2ban/jail.local",
            "code": "[DEFAULT]\n# Never ban yourself: loopback plus your own static IP or VPN range\nignoreip = 127.0.0.1/8 ::1 203.0.113.10\nbantime  = 1h\nfindtime = 10m\nmaxretry = 5\n# Escalate repeat offenders: each new ban lasts longer\nbantime.increment = true\n\n[sshd]\nenabled = true\nport    = ssh\nbackend = systemd"
          },
          {
            "type": "p",
            "text": "If SSH listens on a custom port, set [[port = 2222]] (or the real number) so the ban rule blocks the right port. The default ban action inserts its own iptables or nftables rules and works alongside UFW. If you prefer bans to appear in [[ufw status]], set [[banaction = ufw]] in the DEFAULT section."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Test config, start, and inspect",
            "code": "sudo fail2ban-client -t                 # parse config, report errors\nsudo systemctl enable --now fail2ban\nsudo systemctl restart fail2ban          # after editing jail.local\nsudo fail2ban-client status\nsudo fail2ban-client status sshd"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Confirm the jail sees failures",
            "text": "From another machine (not your ignoreip address), try a few logins with a wrong user. [[sudo fail2ban-client status sshd]] should show \"Currently failed\" increasing. If it stays at 0, check [[sudo journalctl -u fail2ban]] and that the journal actually contains sshd messages."
          }
        ]
      },
      {
        "heading": "7. Troubleshooting and recovery",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Locked out after ufw enable**: log in through the provider console and run [[sudo ufw allow OpenSSH]] or [[sudo ufw disable]], then fix the rule set and enable again.",
              "**Banned yourself with Fail2Ban**: from the console or another IP, run [[sudo fail2ban-client set sshd unbanip <your-ip>]], then add that address to [[ignoreip]].",
              "**Fail2Ban will not start**: run [[sudo fail2ban-client -t]] and [[sudo journalctl -u fail2ban -n 50]]. Typical causes are a typo in jail.local, a jail pointing at a log file that does not exist, or an outdated package (run [[sudo apt full-upgrade]], since early 24.04 builds had a Python 3.12 compatibility bug that later updates fixed).",
              "**Port open externally but not in UFW**: suspect Docker (section 5) or a service listening on a port you forgot. Compare [[sudo ss -tulpn]] with an external Nmap scan.",
              "**Rule mess**: [[sudo ufw reset]] disables UFW and removes all rules (it saves backups in [[/etc/ufw/]]). Re-add SSH before enabling again."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "ufw reset removes your SSH rule too",
            "text": "Run it only from a session that will survive (console access), and repeat the safe enable sequence from section 3 afterwards."
          },
          {
            "type": "p",
            "text": "If you see constant SSH brute-force attempts, longer bans are not the real fix. Disable password authentication, restrict SSH to known source addresses or a VPN, and consider a cloud firewall rule so the traffic never reaches the VM."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Provider console access tested, and first SSH session kept open.",
              "[[sudo ufw default deny incoming]] and [[default allow outgoing]] set.",
              "SSH allowed (correct port) and shown by [[ufw show added]] before [[ufw enable]].",
              "Second SSH session connects after UFW is enabled.",
              "Only required ports (usually 80 and 443) allowed publicly; databases bound to localhost or allowed by source.",
              "Docker ports bound to [[127.0.0.1]] or filtered in [[DOCKER-USER]].",
              "[[/etc/fail2ban/jail.local]] created with [[ignoreip]], [[backend = systemd]], and the [[sshd]] jail enabled.",
              "[[sudo fail2ban-client status sshd]] shows the jail running.",
              "External Nmap scan matches your intended port list, for both IPv4 and IPv6."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does UFW replace Fail2Ban?",
        "No. UFW is a static allow list that decides which ports are reachable. Fail2Ban reacts to behavior in logs and bans specific addresses for a while. Use UFW to shrink what is exposed and Fail2Ban to slow abuse of what must stay exposed, such as SSH."
      ],
      [
        "Why is my Docker container reachable even though UFW denies the port?",
        "Docker publishes ports with its own NAT and FORWARD rules, which are evaluated before UFW's INPUT rules. Bind the port to 127.0.0.1 and proxy it through Nginx, or add filtering rules in the DOCKER-USER chain. Always confirm with a scan from another network."
      ],
      [
        "Should I edit jail.conf?",
        "No. jail.conf belongs to the package and can be replaced on upgrade. Put overrides in /etc/fail2ban/jail.local or a .conf file in /etc/fail2ban/jail.d/, and only include the settings you change."
      ],
      [
        "Why use backend = systemd on Ubuntu 24.04?",
        "Modern Ubuntu and Debian log SSH authentication to the systemd journal, and minimal images may not write /var/log/auth.log at all. With backend = systemd, Fail2Ban reads the journal directly, so the sshd jail starts and sees failures without depending on rsyslog."
      ],
      [
        "Should I expose a database port publicly?",
        "Almost never. Bind the database to localhost or a private network interface and connect through an SSH tunnel, VPN, or private networking. If remote access is required, allow only specific source addresses with a rule like ufw allow from 10.0.0.0/24 to any port 5432 proto tcp."
      ],
      [
        "Is ufw limit enough without Fail2Ban?",
        "It is a reasonable minimum. ufw limit blocks an address that opens 6 or more connections in 30 seconds, which slows simple brute-force tools. Fail2Ban is more precise because it counts actual authentication failures and can escalate ban times for repeat offenders."
      ],
      [
        "Can Fail2Ban replace a WAF?",
        "No. It bans IPs that match specific log patterns after the fact. A web application firewall inspects HTTP requests in real time and can block attack payloads, which Fail2Ban does not do."
      ]
    ],
    "related": [
      "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
      "how-to-verify-your-server-firewall-rules-using-nmap",
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-configure-firewall-ufw-fail2ban-ubuntu"
      ],
      [
        "Ubuntu — UFW",
        "https://documentation.ubuntu.com/server/how-to/security/firewalls/"
      ],
      [
        "Fail2Ban",
        "https://github.com/fail2ban/fail2ban"
      ],
      [
        "UFW manual page (Ubuntu 24.04)",
        "https://manpages.ubuntu.com/manpages/noble/man8/ufw.8.html"
      ],
      [
        "Ubuntu community help: UFW",
        "https://help.ubuntu.com/community/UFW"
      ],
      [
        "Docker docs: Packet filtering and firewalls",
        "https://docs.docker.com/engine/network/packet-filtering-firewalls/"
      ]
    ]
  },
  {
    "slug": "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
    "title": "From IP Address to HTTPS: Connect a Domain, DNS, Nginx, and Let's Encrypt",
    "sourceTitle": "How to connect a custom domain and secure your server with SSL",
    "sourceDate": "April 6, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
    "category": "Web Deployment",
    "tags": [
      "dns",
      "ssl",
      "https",
      "letsencrypt",
      "certbot",
      "nginx"
    ],
    "playlist": "Web Mechanics",
    "readTime": "9 min read",
    "description": "Point a domain at your server with A/AAAA records, verify with dig, then issue a Let's Encrypt certificate via certbot --nginx and test renewal.",
    "intro": "A working HTTPS site needs four things to agree: the registrar, the DNS records, the Nginx server block, and a certificate the browser trusts. This guide walks through each layer on Ubuntu 24.04 or Debian 12, with a check after every step so you know which layer broke when something fails.",
    "answer": "Create an A record (and AAAA only if you serve IPv6) pointing at the server, confirm it with [[dig]], open ports 80 and 443, add an Nginx server block with matching [[server_name]], then run [[sudo certbot --nginx -d example.com -d www.example.com]]. Finish with [[sudo certbot renew --dry-run]] to prove renewal works.",
    "banner": "/blog/imported-how-to-connect-a-custom-domain-and-secure-your-server-with-ssl.svg",
    "bannerAlt": "Original StackShade diagram for From IP Address to HTTPS: Connect a Domain, DNS, Nginx, and Let's Encrypt",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why the chain matters",
        "blocks": [
          {
            "type": "p",
            "text": "Getting from [[http://203.0.113.10]] to [[https://example.com]] involves four separate systems: the registrar that owns the name, the DNS provider that answers lookups, Nginx that routes requests by hostname, and a certificate authority that proves the server is allowed to speak for that name. Each one can fail on its own, and the browser error you see rarely says which link broke."
          },
          {
            "type": "flow",
            "nodes": [
              "Registrar",
              "DNS records",
              "Nginx server_name",
              "Certbot / ACME",
              "HTTPS"
            ]
          },
          {
            "type": "p",
            "text": "Debug in that order. If [[dig]] returns the wrong address, nothing in Nginx matters yet. If Nginx serves the wrong site on port 80, Certbot validation fails. If the certificate is valid but renewal is broken, the site works for about 90 days and then goes dark. Treating the steps as a chain tells you which layer to look at when something goes wrong."
          },
          {
            "type": "bullets",
            "items": [
              "**Registrar**: where you bought the domain. It decides which nameservers are authoritative.",
              "**DNS provider**: often the registrar, sometimes Cloudflare or your cloud provider. This is where A, AAAA and CNAME records live.",
              "**Nginx**: matches the request's [[Host]] header against [[server_name]] to pick a server block.",
              "**Let's Encrypt**: issues free 90-day certificates over the ACME protocol after checking that you control the name."
            ]
          }
        ]
      },
      {
        "heading": "2. Create the DNS records",
        "blocks": [
          {
            "type": "p",
            "text": "Log in to the DNS provider that your registrar's nameservers point to. Editing records at the registrar while the domain uses another provider's nameservers is a common reason changes never appear. For a single server you usually need two records:"
          },
          {
            "type": "code",
            "language": "text",
            "title": "Typical records for one server",
            "code": "Type   Name   Value                 TTL\nA      @      203.0.113.10          300\nCNAME  www    example.com.          300\nAAAA   @      2001:db8::10          300   (only if the server really has IPv6)"
          },
          {
            "type": "bullets",
            "items": [
              "**A** maps a name to an IPv4 address. [[@]] means the apex, [[example.com]] itself.",
              "**AAAA** maps a name to an IPv6 address. Add it only when the server has a working public IPv6 address and Nginx listens on it.",
              "**CNAME** makes one name an alias of another. It cannot sit at the apex alongside other records, and a name with a CNAME cannot have any other record type.",
              "**TTL** is how long resolvers may cache the answer, in seconds. Lower it to 300 a day before a migration so mistakes clear quickly."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "A stale AAAA record breaks validation",
            "text": "Let's Encrypt prefers IPv6 when an AAAA record exists. If that record points at an old server, or Nginx does not listen on [[::]], validation fails even though IPv4 works. Delete AAAA records you cannot serve, and remove old A records left over from a previous host or parking page."
          },
          {
            "type": "p",
            "text": "Optionally add a CAA record such as [[example.com. CAA 0 issue \"letsencrypt.org\"]]. It tells other certificate authorities not to issue for your domain. Skip it if you also use certificates from another CA, or list each one."
          }
        ]
      },
      {
        "heading": "3. Verify DNS and understand propagation",
        "blocks": [
          {
            "type": "p",
            "text": "DNS changes are not pushed anywhere. Resolvers keep the previous answer until its old TTL expires, so \"propagation\" is really cache expiry. Query the authoritative nameserver first to confirm the record exists, then a public resolver to see what most users get."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check records with dig",
            "code": "# Install dig on Ubuntu/Debian if missing\nsudo apt install -y dnsutils\n\n# Which nameservers are authoritative?\ndig +short NS example.com\n\n# Ask an authoritative server directly (replace with a name from the NS output)\ndig +short A example.com @ns1.your-dns-provider.example\n\n# What public resolvers currently return\ndig +short A example.com @1.1.1.1\ndig +short A www.example.com @8.8.8.8\ndig +short AAAA example.com @1.1.1.1\n\n# Show the remaining TTL in the cached answer\ndig A example.com @1.1.1.1 +noall +answer"
          },
          {
            "type": "p",
            "text": "The authoritative answer should match your server's public IP immediately. Public resolvers may lag for up to the old TTL. If the NS lookup shows nameservers you do not recognise, you are editing the wrong DNS zone."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Proxied records hide your IP",
            "text": "If you use Cloudflare with the orange-cloud proxy enabled, [[dig]] returns Cloudflare addresses, not your server. That is expected. For the first certificate it is simpler to set the record to DNS only, issue the certificate, then turn the proxy back on with SSL mode Full (strict)."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Find the server's public IP",
            "code": "curl -4 https://ifconfig.me; echo\ncurl -6 https://ifconfig.me; echo   # fails if the server has no public IPv6"
          }
        ]
      },
      {
        "heading": "4. Open the firewall and make Nginx answer for the hostname",
        "blocks": [
          {
            "type": "p",
            "text": "The ACME HTTP-01 challenge connects to port 80 on the address in DNS, so port 80 must stay reachable even after you redirect everything to HTTPS. Open both web ports in UFW and in any cloud security group in front of the VM."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Allow SSH, HTTP and HTTPS with UFW",
            "code": "sudo apt update && sudo apt install -y nginx\nsudo ufw allow OpenSSH\nsudo ufw allow 'Nginx Full'     # ports 80 and 443\nsudo ufw enable\nsudo ufw status verbose"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not lock yourself out",
            "text": "Run [[sudo ufw allow OpenSSH]] (or your custom SSH port) before [[sudo ufw enable]]. Enabling UFW without an SSH rule drops your session, and you will need the provider's recovery console to get back in."
          },
          {
            "type": "p",
            "text": "Create a server block whose [[server_name]] lists every hostname you will request a certificate for. Certbot's Nginx plugin finds this block by name and edits it, so the names must match exactly."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/example.com",
            "code": "server {\n    listen 80;\n    listen [::]:80;          # remove if the server has no IPv6 / no AAAA record\n    server_name example.com www.example.com;\n\n    # Pick one: a static site root ...\n    root /var/www/example.com/html;\n    index index.html;\n\n    # ... or proxy to an app on localhost instead:\n    # location / {\n    #     proxy_pass http://127.0.0.1:3000;\n    #     proxy_set_header Host $host;\n    #     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    #     proxy_set_header X-Forwarded-Proto $scheme;\n    # }\n}"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable the site and test before reloading",
            "code": "sudo ln -s /etc/nginx/sites-available/example.com /etc/nginx/sites-enabled/\nsudo rm -f /etc/nginx/sites-enabled/default   # optional: stop the default site catching requests\nsudo nginx -t && sudo systemctl reload nginx\ncurl -I http://example.com"
          },
          {
            "type": "p",
            "text": "Always run [[nginx -t]] before a reload. A reload with a broken config is refused and the old config keeps running, but a restart with a broken config stops Nginx entirely. The final [[curl]] should return a 200 from your site, not the Nginx welcome page or another vhost."
          }
        ]
      },
      {
        "heading": "5. Install Certbot and issue the certificate",
        "blocks": [
          {
            "type": "p",
            "text": "Certbot's own instructions recommend the snap package because it tracks current releases and installs a renewal timer. The Ubuntu/Debian apt packages also work and are a reasonable choice if you avoid snaps. Use one method, not both."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option A: snap (upstream recommendation)",
            "code": "sudo apt remove -y certbot python3-certbot-nginx   # avoid two copies\nsudo snap install --classic certbot\nsudo ln -sf /snap/bin/certbot /usr/bin/certbot\ncertbot --version"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option B: distribution packages",
            "code": "sudo apt update\nsudo apt install -y certbot python3-certbot-nginx\ncertbot --version"
          },
          {
            "type": "p",
            "text": "If you want to rehearse without spending real rate limit, add [[--test-cert]] to issue from the staging CA first. Then request the real certificate for every hostname in the server block:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Issue a certificate and add the HTTPS redirect",
            "code": "sudo certbot --nginx -d example.com -d www.example.com \\\n  --redirect -m you@example.com --agree-tos\n\n# What Certbot now manages\nsudo certbot certificates"
          },
          {
            "type": "p",
            "text": "The [[--nginx]] plugin answers the HTTP-01 challenge through your running Nginx, saves the certificate under [[/etc/letsencrypt/live/example.com/]], adds [[listen 443 ssl]] plus the certificate paths to the matching server block, and with [[--redirect]] adds a 301 from HTTP to HTTPS. Read the edited file afterwards so you know what changed."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Wildcards need DNS-01",
            "text": "[[*.example.com]] cannot be validated over HTTP. Wildcard certificates require the DNS-01 challenge, which means a DNS plugin for your provider or manual TXT records. For a handful of hostnames, list them with repeated [[-d]] flags instead."
          }
        ]
      },
      {
        "heading": "6. Make HTTPS canonical and verify from outside",
        "blocks": [
          {
            "type": "p",
            "text": "Pick one canonical hostname, either the apex or [[www]], and redirect the other to it. One URL per page keeps analytics, cookies and search indexing consistent. A clean end state looks like this:"
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Canonical redirects after Certbot",
            "code": "# HTTP: everything to the canonical HTTPS host (Let's Encrypt follows this redirect when validating)\nserver {\n    listen 80;\n    listen [::]:80;\n    server_name example.com www.example.com;\n    return 301 https://example.com$request_uri;\n}\n\n# HTTPS www: redirect to apex\nserver {\n    listen 443 ssl;\n    listen [::]:443 ssl;\n    server_name www.example.com;\n    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;\n    include /etc/letsencrypt/options-ssl-nginx.conf;\n    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;\n    return 301 https://example.com$request_uri;\n}\n\n# HTTPS apex: the real site\nserver {\n    listen 443 ssl;\n    listen [::]:443 ssl;\n    server_name example.com;\n    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;\n    include /etc/letsencrypt/options-ssl-nginx.conf;\n    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;\n\n    root /var/www/example.com/html;\n    index index.html;\n}"
          },
          {
            "type": "p",
            "text": "The [[options-ssl-nginx.conf]] and [[ssl-dhparams.pem]] files are created by Certbot's Nginx plugin. If you installed certificates another way, remove those two lines. Test, reload, then check from a machine that is not the server:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "External verification",
            "code": "sudo nginx -t && sudo systemctl reload nginx\n\ncurl -I http://example.com          # expect 301 -> https://example.com/\ncurl -I http://www.example.com      # expect 301 -> https://example.com/\ncurl -I https://www.example.com     # expect 301 -> https://example.com/\ncurl -I https://example.com         # expect 200\n\n# Inspect the served certificate: subject, issuer and expiry\necho | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \\\n  | openssl x509 -noout -subject -issuer -dates"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Add HSTS only when you are sure",
            "text": "[[Strict-Transport-Security]] makes browsers refuse plain HTTP for your domain for the whole [[max-age]]. Start with a short value such as 300 seconds, raise it once every subdomain serves valid HTTPS, and do not add [[includeSubDomains]] or [[preload]] until you have checked all subdomains. Preload removal takes months."
          }
        ]
      },
      {
        "heading": "7. Renewal, monitoring and failure recovery",
        "blocks": [
          {
            "type": "p",
            "text": "Both install methods add a systemd timer that runs [[certbot renew]] twice a day. Certbot only renews certificates close to expiry and, with the Nginx installer, reloads Nginx afterwards. Confirm the timer exists and that a renewal would succeed:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check the timer and rehearse renewal",
            "code": "# snap install\nsystemctl list-timers | grep -i certbot     # snap.certbot.renew.timer\n# apt install\nsystemctl status certbot.timer\n\n# Simulate renewal against the staging CA (does not replace your certificate)\nsudo certbot renew --dry-run"
          },
          {
            "type": "p",
            "text": "Let's Encrypt stopped sending expiry reminder emails in 2025 and has announced shorter certificate lifetimes, so you need your own signal. An uptime monitor that checks certificate expiry, or a weekly cron that runs the [[openssl]] command above and alerts when fewer than 14 days remain, is enough for a single server."
          },
          {
            "type": "bullets",
            "items": [
              "**Timeout during connect**: port 80 is blocked by UFW, a cloud firewall, or the provider. Check [[sudo ufw status]] and the security group.",
              "**Unauthorized / 404 on the challenge**: DNS points to another machine, an AAAA record points elsewhere, or a different server block caught the request. Re-run the [[dig]] checks and [[curl -I http://example.com]].",
              "**Could not automatically find a matching server block**: [[server_name]] does not contain the exact names passed to [[-d]].",
              "**Too many failed authorizations / rate limited**: stop retrying, fix the cause, and test with [[--test-cert]] or [[--dry-run]] before the next real attempt.",
              "**Renewal fails months later**: someone removed the port 80 rule, changed DNS, or added a redirect that sends [[/.well-known/acme-challenge/]] somewhere unreachable."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Read the Certbot log",
            "text": "Details for every run are in [[/var/log/letsencrypt/letsencrypt.log]]. The challenge URL and the response Let's Encrypt received are usually printed there, which tells you exactly which layer failed."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Registrar nameservers point to the DNS provider you are editing.",
              "A record for the apex and an A or CNAME for [[www]] point to the server; no stale A or AAAA records remain.",
              "[[dig]] against the authoritative server and a public resolver returns the server IP.",
              "UFW and the cloud firewall allow SSH, 80 and 443, with SSH allowed before UFW was enabled.",
              "Nginx server block lists every hostname in [[server_name]]; [[sudo nginx -t]] passes before every reload.",
              "Certbot installed by one method (snap or apt), certificate issued with [[certbot --nginx]] for all names.",
              "HTTP and the non-canonical host return 301 to one canonical HTTPS URL; [[openssl s_client]] shows the expected subject and expiry.",
              "Renewal timer is active and [[sudo certbot renew --dry-run]] succeeds.",
              "Certificate expiry is monitored outside the server; HSTS added only with a short max-age at first."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Should I use an A record or a CNAME for www?",
        "Either works. A CNAME pointing [[www]] at [[example.com]] means you only update the apex A record when the server IP changes. An A record is fine too and avoids one extra lookup. The apex itself normally needs an A (and possibly AAAA) record, because a plain CNAME cannot coexist with the other records at the zone apex."
      ],
      [
        "How long does DNS propagation really take?",
        "As long as the previous TTL on the record, plus any caching a resolver applies beyond that. If the old TTL was 3600 seconds, some users can see the old address for an hour after you change it. Lowering the TTL a day before a planned change makes the switchover fast, and the authoritative server shows the new value immediately."
      ],
      [
        "Are Let's Encrypt certificates free and trusted?",
        "Yes. Let's Encrypt is a nonprofit CA whose root is trusted by all major browsers and operating systems, and it does not charge for certificates. It issues domain-validated certificates only, so it proves control of the name, not the identity of a company."
      ],
      [
        "Do I need to renew certificates manually?",
        "No, as long as the systemd timer is installed and the validation path still works. Run [[sudo certbot renew --dry-run]] after any change to DNS, firewall rules or Nginx redirects. Because reminder emails are no longer sent, add an external expiry check so a silent failure does not turn into an outage."
      ],
      [
        "Why does Certbot fail when the site loads fine in my browser?",
        "Your browser may be using cached DNS, IPv4 only, or a different hostname. Let's Encrypt resolves the name fresh, prefers IPv6 when an AAAA record exists, and requests [[/.well-known/acme-challenge/]] on port 80. Check each of those paths with [[dig]] and [[curl]] from outside the server."
      ],
      [
        "Snap or apt for Certbot?",
        "The Certbot project recommends the snap because it ships the current release and auto-updates. The apt package on Ubuntu 24.04 and Debian 12 is older but stable and fully capable of issuing and renewing with the Nginx plugin. Pick one, remove the other, and confirm which timer is active."
      ]
    ],
    "related": [
      "dns-resolution-explained",
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers",
      "how-to-optimize-global-performance-with-a-cdn-and-nginx-caching"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-connect-a-custom-domain-and-secure-your-server-with-ssl"
      ],
      [
        "Let's Encrypt",
        "https://letsencrypt.org/"
      ],
      [
        "Certbot",
        "https://eff-certbot.readthedocs.io/en/stable/"
      ],
      [
        "MDN — TLS",
        "https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security"
      ],
      [
        "Certbot instructions (Nginx)",
        "https://certbot.eff.org/instructions?ws=nginx&os=snap"
      ],
      [
        "Let's Encrypt: Challenge types",
        "https://letsencrypt.org/docs/challenge-types/"
      ],
      [
        "Let's Encrypt: Rate limits",
        "https://letsencrypt.org/docs/rate-limits/"
      ],
      [
        "Let's Encrypt: Staging environment",
        "https://letsencrypt.org/docs/staging-environment/"
      ],
      [
        "Nginx: server names",
        "https://nginx.org/en/docs/http/server_names.html"
      ],
      [
        "Nginx: configuring HTTPS servers",
        "https://nginx.org/en/docs/http/configuring_https_servers.html"
      ],
      [
        "MDN: Strict-Transport-Security",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security"
      ],
      [
        "Ubuntu community help: UFW",
        "https://help.ubuntu.com/community/UFW"
      ]
    ]
  },
  {
    "slug": "how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure",
    "title": "Laptop Thermal Throttling: How to Test Whether High-Pressure Cooling Actually Helps",
    "sourceTitle": "How to eliminate laptop thermal throttling with high static pressure",
    "sourceDate": "May 18, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure",
    "category": "Hardware Performance",
    "tags": [
      "laptop",
      "cooling",
      "thermal",
      "benchmarking",
      "python"
    ],
    "playlist": "Performance, Measured",
    "readTime": "7 min read",
    "description": "Test if a high static pressure laptop cooler cuts thermal throttling: log temps, clocks and power with lm-sensors, turbostat and stress-ng, then compare A/B.",
    "intro": "Cooling experiments are easy to overclaim. A lower peak temperature looks impressive, but sustained clocks, package power, and workload throughput are what tell you whether a cooler actually stops throttling on your laptop.",
    "answer": "Log temperature, clock speed, and package power under a fixed 15 to 20 minute load (stress-ng plus turbostat or s-tui), first without the cooler and then with it, repeating each run. A high static pressure cooler helps only if the sustained clocks or power rise, or the same performance runs cooler and quieter.",
    "banner": "/blog/imported-how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure.svg",
    "bannerAlt": "Original StackShade diagram for Laptop Thermal Throttling: How to Test Whether High-Pressure Cooling Actually Helps",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. What thermal throttling is and why peak temperature misleads",
        "blocks": [
          {
            "type": "p",
            "text": "A modern laptop CPU or GPU runs as fast as its limits allow. Those limits are temperature (often around 95 to 100 °C for the CPU), power (Intel PL1/PL2, AMD PPT), and current. When cooling cannot remove heat fast enough, firmware lowers clock speed and voltage until the chip stays inside its limits. That is throttling, and it is a protection mechanism, not a fault."
          },
          {
            "type": "flow",
            "nodes": [
              "Workload",
              "Heat",
              "Cooling path",
              "Temperature",
              "Clock limit"
            ]
          },
          {
            "type": "p",
            "text": "Because the chip regulates itself, a laptop under sustained load will often sit near its temperature ceiling whatever cooling you add. Better cooling then shows up as higher sustained clocks or power at a similar temperature, not as a dramatically lower temperature. That is why a fair test must log clocks and power, not just degrees."
          }
        ]
      },
      {
        "heading": "2. Why static pressure matters for laptop intakes",
        "blocks": [
          {
            "type": "p",
            "text": "Fans are rated on two axes: airflow (CFM or m³/h, how much air moves with nothing in the way) and static pressure (mmH₂O or Pa, how hard it can push against resistance). A laptop's intake is very restrictive: small slotted vents, dust filters, a few millimetres of clearance, and dense heatsink fins."
          },
          {
            "type": "p",
            "text": "A typical open-mesh cooling pad has decent airflow but low pressure, so most of its air escapes around the edges instead of entering the chassis. High static pressure coolers, usually a single blower with a foam gasket that seals against the laptop's underside, form a pressurized chamber that forces air through the intake. On laptops whose fans draw air from the bottom, that can lower heatsink temperature and let the CPU and GPU hold higher power."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Chassis design decides the outcome",
            "text": "If your laptop takes air from the keyboard deck or the sides, or its bottom vents do not line up with the cooler's seal, external pressure has nowhere useful to go. The original experiment showed gains on one laptop; it is evidence for that chassis, not a guarantee for yours."
          }
        ]
      },
      {
        "heading": "3. Install the measurement tools",
        "blocks": [
          {
            "type": "p",
            "text": "On Ubuntu 24.04 or Debian 12, these packages cover sensors, load generation, and CPU power telemetry."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install sensors, load, and monitoring tools",
            "code": "sudo apt update\nsudo apt install lm-sensors stress-ng s-tui\n\n# turbostat (Intel and recent AMD): Ubuntu\nsudo apt install linux-tools-common \"linux-tools-$(uname -r)\"\n# turbostat on Debian 12 is in the linux-cpupower package\n# sudo apt install linux-cpupower"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Detect and read sensors",
            "code": "sudo sensors-detect --auto\nsensors\nwatch -n 1 sensors"
          },
          {
            "type": "p",
            "text": "[[sensors]] shows [[coretemp]] (Intel: Package id 0 and per-core values) or [[k10temp]] (AMD: Tctl/Tccd). For an NVIDIA GPU, [[nvidia-smi]] reports temperature, power, and clocks; on Windows, HWiNFO can log the same values to CSV."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Check the tools before the real test",
            "text": "Run [[sudo turbostat --quiet --show Busy%,Bzy_MHz,PkgTmp,PkgWatt --interval 5]] for a few seconds. If the PkgWatt column is missing, your CPU or kernel does not expose RAPL power and you will compare clocks and temperature only."
          }
        ]
      },
      {
        "heading": "4. Build a repeatable baseline",
        "blocks": [
          {
            "type": "p",
            "text": "The test is only as good as its control. Fix everything except the variable you are testing."
          },
          {
            "type": "bullets",
            "items": [
              "Plug into AC power and use the same power profile every run, for example [[powerprofilesctl set performance]] if power-profiles-daemon is installed.",
              "Close browsers, sync clients, and anything that adds background load.",
              "Place the laptop on the same hard, flat surface, and note the room temperature. A 3 °C change in ambient can hide the whole effect.",
              "Let the machine idle for 10 minutes before each run so the heatsink starts from a similar temperature.",
              "Use a load long enough to saturate the heatsink: 15 to 20 minutes, not 60 seconds."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Fixed CPU load for 20 minutes",
            "code": "stress-ng --cpu 0 --cpu-method matrixprod --timeout 20m --metrics-brief"
          },
          {
            "type": "p",
            "text": "[[--cpu 0]] starts one worker per online CPU. [[--metrics-brief]] prints bogo-ops at the end, a rough throughput number that should be higher when the CPU throttles less. For GPU-bound laptops, use a game benchmark or a fixed render loop with a fixed duration instead."
          }
        ]
      },
      {
        "heading": "5. Log temperature, clocks, and power during each run",
        "blocks": [
          {
            "type": "p",
            "text": "Run the logger in a second terminal while the load runs. The turbostat line gives package temperature and power; the Python script gives a CSV you can compare later."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Terminal 2: turbostat log every 5 seconds",
            "code": "sudo turbostat --quiet --show Busy%,Bzy_MHz,PkgTmp,PkgWatt \\\n  --interval 5 --out turbostat-baseline.txt"
          },
          {
            "type": "code",
            "language": "python",
            "title": "thermal_log.py: stdlib CSV logger",
            "code": "#!/usr/bin/env python3\n\"\"\"Log CPU temperature and average clock to CSV once per second (Linux, stdlib only).\"\"\"\nimport csv, glob, os, sys, time\n\ndef cpu_temp_c():\n    # coretemp (Intel) or k10temp (AMD) hwmon drivers; fall back to thermal zones.\n    for hw in glob.glob(\"/sys/class/hwmon/hwmon*\"):\n        try:\n            name = open(f\"{hw}/name\").read().strip()\n        except OSError:\n            continue\n        if name in (\"coretemp\", \"k10temp\", \"zenpower\"):\n            vals = [int(open(p).read()) for p in glob.glob(f\"{hw}/temp*_input\")]\n            if vals:\n                return max(vals) / 1000\n    zones = [int(open(p).read()) for p in glob.glob(\"/sys/class/thermal/thermal_zone*/temp\")]\n    return max(zones) / 1000 if zones else float(\"nan\")\n\ndef avg_mhz():\n    f = [int(open(p).read()) for p in glob.glob(\"/sys/devices/system/cpu/cpu*/cpufreq/scaling_cur_freq\")]\n    return sum(f) / len(f) / 1000 if f else float(\"nan\")\n\nout = sys.argv[1] if len(sys.argv) > 1 else \"thermal-log.csv\"\nlabel = sys.argv[2] if len(sys.argv) > 2 else \"run\"\nwith open(out, \"a\", newline=\"\") as fh:\n    w = csv.writer(fh)\n    if fh.tell() == 0:\n        w.writerow([\"label\", \"t_s\", \"cpu_temp_c\", \"avg_mhz\"])\n    start = time.time()\n    try:\n        while True:\n            w.writerow([label, round(time.time() - start), round(cpu_temp_c(), 1), round(avg_mhz())])\n            fh.flush()\n            time.sleep(1)\n    except KeyboardInterrupt:\n        pass"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Run the logger with a label per condition",
            "code": "python3 thermal_log.py thermal-log.csv baseline-1\n# stop with Ctrl+C when stress-ng finishes"
          },
          {
            "type": "p",
            "text": "If you prefer a live dashboard, [[s-tui --csv]] shows frequency, utilization, temperature, and power and writes them to a CSV file at the same time. For an NVIDIA GPU, add [[nvidia-smi --query-gpu=temperature.gpu,power.draw,clocks.sm,utilization.gpu --format=csv -l 5]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Intel only: confirm throttling actually happened",
            "code": "cat /sys/devices/system/cpu/cpu0/thermal_throttle/core_throttle_count\ncat /sys/devices/system/cpu/cpu0/thermal_throttle/package_throttle_count"
          },
          {
            "type": "p",
            "text": "These counters increase every time the CPU hit its thermal limit. Read them before and after each run; if they do not move during the baseline, your laptop is power-limited, not heat-limited, and a cooler will change little."
          }
        ]
      },
      {
        "heading": "6. Run a fair A/B comparison and read the results",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Run the baseline (no cooler) three times, labelled [[baseline-1]] to [[baseline-3]], with the idle cool-down between runs.",
              "Fit the cooler exactly as its manual describes, including any gasket, and run three more times as [[cooler-1]] to [[cooler-3]].",
              "Keep room temperature, power profile, and fan mode identical across all six runs.",
              "Summarize only the last five minutes of each run, where the system has reached steady state."
            ]
          },
          {
            "type": "code",
            "language": "python",
            "title": "summarize.py: steady-state averages per run",
            "code": "#!/usr/bin/env python3\n\"\"\"Summarize the last N seconds of each labeled run in thermal-log.csv.\"\"\"\nimport csv, statistics, sys\nfrom collections import defaultdict\n\npath = sys.argv[1] if len(sys.argv) > 1 else \"thermal-log.csv\"\ntail = int(sys.argv[2]) if len(sys.argv) > 2 else 300  # last 5 minutes\nruns = defaultdict(list)\nfor row in csv.DictReader(open(path)):\n    runs[row[\"label\"]].append(row)\nfor label, rows in runs.items():\n    end = max(int(r[\"t_s\"]) for r in rows)\n    last = [r for r in rows if int(r[\"t_s\"]) >= end - tail]\n    t = [float(r[\"cpu_temp_c\"]) for r in last]\n    m = [float(r[\"avg_mhz\"]) for r in last]\n    print(f\"{label:12} temp avg {statistics.mean(t):5.1f} C  max {max(t):5.1f} C  clock avg {statistics.mean(m):6.0f} MHz\")"
          },
          {
            "type": "code",
            "language": "text",
            "title": "Example output (illustrative numbers)",
            "code": "baseline-1   temp avg  97.8 C  max  99.0 C  clock avg   2710 MHz\nbaseline-2   temp avg  97.5 C  max  99.0 C  clock avg   2745 MHz\ncooler-1     temp avg  94.1 C  max  96.0 C  clock avg   3180 MHz\ncooler-2     temp avg  93.6 C  max  96.0 C  clock avg   3205 MHz"
          },
          {
            "type": "p",
            "text": "A real improvement looks like this: sustained clock or package power rises clearly beyond run-to-run noise (compare the spread within the three baseline runs), throttle counters grow more slowly, and stress-ng or benchmark throughput goes up. A drop of a few degrees with no change in clocks or throughput is a cosmetic win; it can still be worth it if fans become quieter."
          }
        ]
      },
      {
        "heading": "7. Other fixes to try first, and safety notes",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**Clean the intake and fins**: dust mats on heatsink fins often cost more performance than any cooler recovers. Use short bursts of compressed air with the fans held still.",
              "**Raise the rear edge**: even 1 to 2 cm of clearance under a bottom-intake laptop helps, and it is free to test with the same method.",
              "**Check firmware and power settings**: update the BIOS, try the vendor's performance mode, and on Intel make sure [[thermald]] is running ([[systemctl status thermald]]).",
              "**Repaste**: dried thermal paste on older laptops can add 10 °C or more. This may void warranty, so check first."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not block or overpressure the laptop",
            "text": "Never cover exhaust vents with a sealed cooler, and do not let a gasket press on a flexing bottom panel or a battery bay. Skip stress tests on a laptop with a swollen battery, and stop any run if temperatures exceed the vendor's documented maximum or the system shuts down. Unplug the cooler from USB ports that cannot supply its current."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Confirmed your laptop draws air from the bottom, where an external cooler can help.",
              "Installed [[lm-sensors]], [[stress-ng]], [[s-tui]], and turbostat; checked that [[sensors]] and PkgWatt work.",
              "Fixed AC power, power profile, room temperature, surface, and idle cool-down for every run.",
              "Used a 15 to 20 minute load with [[stress-ng --cpu 0]] or a fixed GPU benchmark.",
              "Logged temperature, clocks, and power to CSV for each labelled run.",
              "Ran at least three baseline and three cooler runs.",
              "Compared only the steady-state last five minutes, plus throughput and throttle counters.",
              "Called it a win only if sustained clocks, power, or throughput rose beyond baseline noise, or noise dropped at equal performance.",
              "Cleaned dust and checked firmware settings before spending money on hardware."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "What exactly is thermal throttling?",
        "It is the CPU or GPU lowering its clock speed and voltage when it reaches a temperature limit, so it does not overheat. Power and current limits cause similar slowdowns but are separate mechanisms. On Linux you can see thermal events on Intel via the [[thermal_throttle]] counters in sysfs and the effect in turbostat's Bzy_MHz column."
      ],
      [
        "Will a high static pressure cooler work on every laptop?",
        "No. It helps when the laptop's fans draw air through bottom vents that the cooler can seal against. Laptops with keyboard-deck or side intakes, or bottoms with large flat areas between vents, often see little gain. Test with the A/B method before deciding."
      ],
      [
        "Why did my temperature barely change even though the cooler works?",
        "Laptops are tuned to use available thermal headroom, so the chip often climbs back to its temperature target by drawing more power. The benefit then appears as higher sustained clocks, power, and throughput at a similar temperature. That is why the logs need clock and power columns."
      ],
      [
        "Is stress-ng a realistic workload?",
        "It is a worst-case, repeatable CPU load, which is what you want for comparing two cooling setups. Real workloads such as compiling or gaming are burstier and may also stress the GPU. Once stress-ng shows a difference, confirm it with one run of your actual workload."
      ],
      [
        "Do I need root to read temperatures and clocks?",
        "No for [[sensors]], hwmon files, and [[scaling_cur_freq]]. turbostat needs root because it reads model-specific registers, and on recent kernels the RAPL energy counters under [[/sys/class/powercap]] are also root-only."
      ],
      [
        "Can a cooling pad damage my laptop?",
        "A properly fitted cooler should not, but a gasket that blocks exhaust vents can raise temperatures, and pressure on a thin bottom panel can stress components. Follow the cooler's fitting instructions and watch the first long run closely."
      ]
    ],
    "related": [
      "how-to-check-battery-capacity-on-linux"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure"
      ],
      [
        "HWiNFO",
        "https://www.hwinfo.com/"
      ],
      [
        "IETS",
        "https://www.ietstech.com/"
      ],
      [
        "Linux kernel: hwmon sysfs interface",
        "https://www.kernel.org/doc/html/latest/hwmon/sysfs-interface.html"
      ],
      [
        "lm-sensors on GitHub",
        "https://github.com/lm-sensors/lm-sensors"
      ],
      [
        "stress-ng on GitHub",
        "https://github.com/ColinIanKing/stress-ng"
      ],
      [
        "s-tui on GitHub",
        "https://github.com/amanusk/s-tui"
      ]
    ]
  },
  {
    "slug": "how-to-enforce-code-quality-locally-using-pre-commit-hooks",
    "title": "Pre-Commit Hooks: Catch Broken Code Before It Reaches CI",
    "sourceTitle": "How to enforce code quality locally using pre-commit hooks",
    "sourceDate": "May 1, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-enforce-code-quality-locally-using-pre-commit-hooks",
    "category": "Developer Productivity",
    "tags": [
      "git",
      "pre-commit",
      "husky",
      "lint-staged",
      "automation",
      "python",
      "javascript",
      "ci"
    ],
    "playlist": "Tools Under the Hood",
    "readTime": "8 min read",
    "description": "Set up the pre-commit framework with pinned hooks, Ruff, ESLint and gitleaks, mirror it in CI, and use SKIP, --no-verify and autoupdate safely.",
    "intro": "CI catches mistakes, but finding a trailing space or broken YAML after a remote build wastes minutes per push. Git pre-commit hooks run cheap checks on staged files before the commit exists. This guide sets up the pre-commit framework properly and keeps CI as the real gate.",
    "answer": "Install pre-commit with pipx or uv, commit a [[.pre-commit-config.yaml]] with pinned [[rev]] values, run [[pre-commit install]] and [[pre-commit run --all-files]], and run the same config in CI. Keep commit-time hooks to a few seconds so nobody reaches for [[--no-verify]].",
    "banner": "/blog/imported-how-to-enforce-code-quality-locally-using-pre-commit-hooks.svg",
    "bannerAlt": "Original StackShade diagram for Pre-Commit Hooks: Catch Broken Code Before It Reaches CI",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why local hooks are worth the setup",
        "blocks": [
          {
            "type": "p",
            "text": "Most CI failures on small teams are boring: a stray trailing space, a YAML file with a tab in it, an unformatted Python module, a lint rule nobody ran. Each one costs a push, a few minutes of queue time, and a context switch. A pre-commit hook catches the same mistake in a second or two, before the commit even exists."
          },
          {
            "type": "p",
            "text": "Hooks are also the cheapest place to stop secrets. Once an API key lands in a commit and gets pushed, rotating the key is the only safe fix, because the value lives on in clones, forks, and caches. A local secret scan turns that incident into a failed commit."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Hooks are a convenience layer, not a gate",
            "text": "Git does not copy hooks when someone clones a repository, and anyone can bypass them with [[git commit --no-verify]]. Treat hooks as fast feedback for people who opt in, and keep CI as the shared, enforced check that runs the same tools on every pull request."
          }
        ]
      },
      {
        "heading": "2. How Git hooks and the pre-commit framework fit together",
        "blocks": [
          {
            "type": "flow",
            "nodes": [
              "git commit",
              "hook script",
              "pre-commit run",
              "pass: commit",
              "fail: fix, re-add"
            ]
          },
          {
            "type": "p",
            "text": "Git looks for executable files in [[.git/hooks/]] (or the directory set by [[core.hooksPath]]). If [[.git/hooks/pre-commit]] exists and exits non-zero, Git aborts the commit. Writing those shell scripts by hand works, but they are not versioned with the project and every language needs its own tool installation."
          },
          {
            "type": "p",
            "text": "The **pre-commit** framework (pre-commit.com) solves both problems. You describe hooks in a versioned [[.pre-commit-config.yaml]] at the repository root. Running [[pre-commit install]] writes a small shim into [[.git/hooks/pre-commit]]. On each commit the shim reads the config, creates an isolated environment per hook repository (a Python virtualenv, a Node environment, and so on), and runs each hook only against the **staged** files that match its file filters."
          },
          {
            "type": "bullets",
            "items": [
              "Unstaged changes are stashed while hooks run, so the hooks see exactly what will be committed.",
              "Environments are cached under [[~/.cache/pre-commit]], so only the first run is slow.",
              "Each hook repository is pinned to a [[rev]] (a tag or commit SHA), so every developer runs the same tool version.",
              "Hooks that modify files (formatters, fixers) make the commit fail. You review the change, [[git add]] it, and commit again."
            ]
          }
        ]
      },
      {
        "heading": "3. Install pre-commit and write the first config",
        "blocks": [
          {
            "type": "p",
            "text": "On Ubuntu 24.04 and Debian 12, a plain [[pip install]] into the system Python is blocked by PEP 668 (the \"externally-managed-environment\" error). Install pre-commit as an isolated CLI tool instead. Pick one of the options below; pipx or uv gives you the newest release, while the distro package lags behind."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install the pre-commit CLI",
            "code": "# Option A: pipx (isolated install, current release)\nsudo apt install -y pipx\npipx ensurepath          # then open a new shell\npipx install pre-commit\n\n# Option B: uv\nuv tool install pre-commit\n\n# Option C: distro package (older version)\nsudo apt install -y pre-commit\n\npre-commit --version"
          },
          {
            "type": "p",
            "text": "Create [[.pre-commit-config.yaml]] at the repository root. Start with the generic hooks from the official [[pre-commit-hooks]] repository; they are fast and catch common mistakes in any project."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": ".pre-commit-config.yaml (starter)",
            "code": "# See https://pre-commit.com for more information\nrepos:\n  - repo: https://github.com/pre-commit/pre-commit-hooks\n    rev: v5.0.0\n    hooks:\n      - id: trailing-whitespace\n      - id: end-of-file-fixer\n      - id: check-yaml\n      - id: check-json\n      - id: check-merge-conflict\n      - id: check-added-large-files\n        args: [\"--maxkb=500\"]\n      - id: detect-private-key"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Activate and run once",
            "code": "cd /path/to/project\npre-commit install              # writes .git/hooks/pre-commit\npre-commit run --all-files      # check the whole repo, not just staged files\ngit add .pre-commit-config.yaml\ngit commit -m \"Add pre-commit config\""
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Verify the hook is active",
            "text": "Run [[ls -l .git/hooks/pre-commit]] and confirm the file exists and mentions pre-commit. Then stage a file with trailing whitespace and try to commit: the [[trailing-whitespace]] hook should report \"Failed\" and fix the file. If nothing happens, check [[git config core.hooksPath]]; another tool such as husky may have redirected hooks elsewhere."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Run --all-files before enforcing",
            "text": "The first [[pre-commit run --all-files]] on an old codebase can rewrite hundreds of files (whitespace, end-of-file newlines, formatting). Do it on a dedicated branch, commit the result as one \"apply formatting\" commit, and consider listing that commit in [[.git-blame-ignore-revs]] so [[git blame]] stays useful."
          }
        ]
      },
      {
        "heading": "4. Add language-specific checks",
        "blocks": [
          {
            "type": "p",
            "text": "Add tool hooks from their official pre-commit repositories. For Python, Ruff covers linting and formatting in one fast binary. For secrets, gitleaks scans the staged diff. Put the fixing linter before the formatter so the formatter has the last word."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "Python and secret scanning hooks",
            "code": "  - repo: https://github.com/astral-sh/ruff-pre-commit\n    rev: v0.8.0\n    hooks:\n      - id: ruff\n        args: [\"--fix\"]\n      - id: ruff-format\n\n  - repo: https://github.com/gitleaks/gitleaks\n    rev: v8.18.0\n    hooks:\n      - id: gitleaks"
          },
          {
            "type": "p",
            "text": "For JavaScript and TypeScript, the simplest reliable approach is a [[local]] hook that calls the tools already installed in [[node_modules]]. That keeps the hook on the exact ESLint and Prettier versions in your lockfile. [[language: system]] means pre-commit runs the command as-is without building an environment, so the developer must have run [[npm ci]] first."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "Local hooks that reuse project tooling",
            "code": "  - repo: local\n    hooks:\n      - id: eslint\n        name: eslint\n        entry: npx eslint --fix\n        language: system\n        files: \\.(js|jsx|ts|tsx)$\n      - id: prettier\n        name: prettier\n        entry: npx prettier --write --ignore-unknown\n        language: system\n        types: [text]\n      - id: typecheck\n        name: tsc (whole project)\n        entry: npx tsc --noEmit\n        language: system\n        pass_filenames: false\n        stages: [pre-push]"
          },
          {
            "type": "bullets",
            "items": [
              "[[files]] is a Python regex matched against paths; [[types]] uses pre-commit's file type detection ([[python]], [[yaml]], [[text]], and so on).",
              "[[pass_filenames: false]] is for tools that must see the whole project, such as [[tsc]] or a test runner.",
              "Setting [[stages]] to [[pre-push]] moves a slow hook to push time. Install that hook type with [[pre-commit install --hook-type pre-push]], or add a top-level [[default_install_hook_types]] list containing [[pre-commit]] and [[pre-push]] so a plain [[pre-commit install]] covers both."
            ]
          }
        ]
      },
      {
        "heading": "5. The husky and lint-staged alternative",
        "blocks": [
          {
            "type": "p",
            "text": "Pure JavaScript repositories often use **husky** to install hooks and **lint-staged** to run tools on staged files. The advantage is that [[npm install]] sets everything up through the [[prepare]] script, so contributors do not install a separate CLI. The trade-off is that it is Node-only; pre-commit handles polyglot repositories better."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Set up husky v9 and lint-staged",
            "code": "npm install --save-dev husky lint-staged\nnpx husky init        # creates .husky/pre-commit and adds \"prepare\": \"husky\"\necho \"npx lint-staged\" > .husky/pre-commit"
          },
          {
            "type": "code",
            "language": "json",
            "title": "package.json (lint-staged section)",
            "code": "{\n  \"scripts\": {\n    \"prepare\": \"husky\"\n  },\n  \"lint-staged\": {\n    \"*.{js,jsx,ts,tsx}\": [\"eslint --fix\", \"prettier --write\"],\n    \"*.{json,md,css,yml,yaml}\": \"prettier --write\"\n  }\n}"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not run both systems on the same hook",
            "text": "husky works by setting [[core.hooksPath]] to [[.husky/_]]. [[pre-commit install]] refuses to run while [[core.hooksPath]] is set, and if you force things the two systems overwrite each other. Choose one per repository. If you switch from husky to pre-commit, run [[git config --unset core.hooksPath]] first."
          }
        ]
      },
      {
        "heading": "6. Run the same checks in CI",
        "blocks": [
          {
            "type": "p",
            "text": "Because hooks are optional on each laptop, CI must run the same config. That way a contributor who never installed hooks, or who bypassed them, still gets the same result before merge. [[--show-diff-on-failure]] prints what a fixer would have changed, which makes CI failures easy to reproduce."
          },
          {
            "type": "code",
            "language": "yaml",
            "title": ".github/workflows/pre-commit.yml",
            "code": "name: pre-commit\non:\n  pull_request:\n  push:\n    branches: [main]\njobs:\n  pre-commit:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-python@v5\n        with:\n          python-version: \"3.12\"\n      - run: pip install pre-commit\n      - uses: actions/cache@v4\n        with:\n          path: ~/.cache/pre-commit\n          key: pre-commit-${{ hashFiles('.pre-commit-config.yaml') }}\n      - run: pre-commit run --all-files --show-diff-on-failure"
          },
          {
            "type": "p",
            "text": "If your [[local]] hooks call [[npx]], add [[actions/setup-node]] and [[npm ci]] before the pre-commit step. The hosted service pre-commit.ci is another option for public repositories: it runs the config on every pull request and can open autoupdate pull requests for you."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Checking only the changed range",
            "text": "On large repositories you can limit CI to the commits in a pull request with [[pre-commit run --from-ref origin/main --to-ref HEAD]]. This is faster, but it will not catch problems in files the pull request did not touch."
          }
        ]
      },
      {
        "heading": "7. Bypass, skip, and update safely",
        "blocks": [
          {
            "type": "p",
            "text": "Sometimes you need to commit work in progress or a hook is broken. Prefer the narrowest escape hatch."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Skip one hook, bypass all, or run one hook",
            "code": "# Skip specific hooks by id for this command only\nSKIP=eslint,typecheck git commit -m \"WIP: spike\"\n\n# Bypass every pre-commit and commit-msg hook (use sparingly)\ngit commit --no-verify -m \"Emergency fix\"\n\n# Run a single hook against all files\npre-commit run ruff --all-files"
          },
          {
            "type": "p",
            "text": "[[rev]] pins do not move on their own. Run [[pre-commit autoupdate]] to bump every hook repository to its latest tag, review the diff (new tool versions can add lint rules), run [[pre-commit run --all-files]], and commit the result. [[pre-commit autoupdate --freeze]] stores commit SHAs instead of tags, which protects against a tag being moved upstream."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Constant --no-verify is a design bug",
            "text": "If developers bypass hooks every day, the hook set is too slow, too noisy, or flaky. Move slow work to [[pre-push]] or CI, drop rules nobody agrees with, and keep the commit-time budget to a few seconds. A hook people disable protects nothing."
          }
        ]
      },
      {
        "heading": "8. Common failures and how to recover",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**\"externally-managed-environment\" on pip install:** install with pipx, uv, or apt as shown in section 3.",
              "**Hook runs forever the first time:** pre-commit is building environments. Later runs reuse the cache. Run [[pre-commit install --install-hooks]] to build them up front.",
              "**\"Cowardly refusing to install hooks with core.hooksPath set\":** another tool owns hooks. Unset it with [[git config --unset core.hooksPath]] or stop using pre-commit in that repo.",
              "**Formatter keeps failing the commit:** the hook fixed files that are now unstaged. Review with [[git diff]], run [[git add -u]], and commit again.",
              "**Hook works locally but fails in CI:** a [[language: system]] hook depends on something installed only on your machine. Install it in CI or switch to a hook repository that manages its own environment.",
              "**Broken or stale environment:** run [[pre-commit clean]] to delete the cache, or [[pre-commit gc]] to remove unused environments, then run again.",
              "**Need to remove hooks:** [[pre-commit uninstall]] removes the shim from [[.git/hooks]]; the config file stays."
            ]
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "pre-commit installed with pipx, uv, or apt (not system pip).",
              "[[.pre-commit-config.yaml]] committed at the repo root with every [[rev]] pinned.",
              "[[pre-commit install]] documented in the README or run by a setup script.",
              "One-time [[pre-commit run --all-files]] done on a branch and committed.",
              "Commit-time hooks finish in a few seconds; slow checks moved to [[pre-push]] or CI.",
              "Secret scanning (gitleaks or [[detect-private-key]]) enabled.",
              "CI runs [[pre-commit run --all-files --show-diff-on-failure]] on every pull request.",
              "Only one hook manager per repo (pre-commit or husky, not both).",
              "[[pre-commit autoupdate]] scheduled, for example monthly, with the diff reviewed."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Do pre-commit hooks replace CI?",
        "No. Hooks only run on machines where someone ran [[pre-commit install]], and [[git commit --no-verify]] skips them. CI runs the same config for every pull request, so it is the check you can rely on. Hooks just move the feedback earlier."
      ],
      [
        "Should every test run on every commit?",
        "No. A commit hook that takes more than a few seconds gets bypassed. Run fast, file-scoped tools (formatters, linters, secret scans) at commit time, put type checks or a quick unit test subset on [[pre-push]], and leave integration tests to CI."
      ],
      [
        "Can pre-commit run Node, Go, or shell tools?",
        "Yes. Hook repositories can declare languages such as [[node]], [[golang]], [[rust]], or [[docker]], and pre-commit builds an isolated environment for each. A [[repo: local]] hook with [[language: system]] runs any command already on the PATH, such as [[npx eslint]]."
      ],
      [
        "Why did my commit fail even though the hook fixed the file?",
        "Fixers like [[end-of-file-fixer]] or [[ruff-format]] change files on disk, and pre-commit treats any modification as a failure so you can review it. Stage the fixed files with [[git add]] and commit again; the second run should pass."
      ],
      [
        "What is the difference between SKIP and --no-verify?",
        "[[SKIP=hook-id]] skips only the named hooks for one command while the rest still run. [[--no-verify]] skips the pre-commit and commit-msg hooks entirely. Prefer SKIP so secret scanning and other cheap checks keep running."
      ],
      [
        "How often should I run pre-commit autoupdate?",
        "Monthly or quarterly works for most teams. Run it on a branch, review the version changes, run [[pre-commit run --all-files]] to catch new lint findings, and merge it like any dependency update."
      ],
      [
        "Should I use pre-commit or husky?",
        "Use husky with lint-staged in a Node-only repository where everyone already runs [[npm install]]. Use pre-commit when the repository mixes languages or you want hooks pinned and isolated from project dependencies. Do not run both in the same repository."
      ]
    ],
    "related": [
      "git-internals-explained",
      "nextjs-server-components"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-enforce-code-quality-locally-using-pre-commit-hooks"
      ],
      [
        "pre-commit",
        "https://pre-commit.com/"
      ],
      [
        "Git hooks",
        "https://git-scm.com/book/en/v2/Customizing-Git-Git-Hooks"
      ],
      [
        "pre-commit-hooks repository",
        "https://github.com/pre-commit/pre-commit-hooks"
      ],
      [
        "Ruff pre-commit integration",
        "https://github.com/astral-sh/ruff-pre-commit"
      ],
      [
        "gitleaks",
        "https://github.com/gitleaks/gitleaks"
      ],
      [
        "husky documentation",
        "https://typicode.github.io/husky/"
      ],
      [
        "lint-staged",
        "https://github.com/lint-staged/lint-staged"
      ],
      [
        "githooks(5) manual",
        "https://git-scm.com/docs/githooks"
      ]
    ]
  },
  {
    "slug": "how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx",
    "title": "Nginx SPA Security: Fix Soft 404s Without Breaking Client-Side Routing",
    "sourceTitle": "How to fix soft 404 vulnerabilities and block bots in Nginx",
    "sourceDate": "April 25, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx",
    "category": "Web Security",
    "tags": [
      "nginx",
      "security",
      "spa",
      "404",
      "bots"
    ],
    "playlist": "Web Mechanics",
    "readTime": "8 min read",
    "description": "Stop an Nginx SPA fallback from answering /.env and missing assets with 200: real 404s via try_files, return 444 for probes, bot maps, rate limits.",
    "intro": "A single-page app needs a catch-all so routes like /dashboard load index.html. Left unchecked, that same fallback answers /.env, /.git/config, and missing JavaScript files with the app shell and status 200. This guide keeps client-side routing working while making Nginx return honest status codes and drop obvious scanner traffic.",
    "answer": "Keep [[try_files $uri $uri/ /index.html]] only for HTML routes, use [[try_files $uri =404]] for assets, deny dotfiles except [[/.well-known/]], and [[return 444]] for probe paths and unknown hosts. Test with curl from outside and check the status codes.",
    "banner": "/blog/imported-how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx.svg",
    "bannerAlt": "Original StackShade diagram for Nginx SPA Security: Fix Soft 404s Without Breaking Client-Side Routing",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why a catch-all fallback creates soft 404s",
        "blocks": [
          {
            "type": "p",
            "text": "A soft 404 is a response that says 200 OK for something that does not exist. In an SPA it usually comes from one line: [[try_files $uri $uri/ /index.html;]]. Any path that is not a real file falls through to index.html, so the server reports success for everything."
          },
          {
            "type": "flow",
            "nodes": [
              "GET /.env",
              "location /",
              "try_files miss",
              "index.html 200",
              "False positive"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**Security scanners and bots** see 200 for [[/.env]], [[/wp-login.php]], or [[/.git/HEAD]] and keep probing, or flag your site as vulnerable in automated reports.",
              "**Search engines** may index junk URLs or label them soft 404s, which wastes crawl budget.",
              "**Monitoring and caches** cannot tell a broken asset link from a working one. A missing [[/assets/app-3f2a.js]] returns HTML, and the browser fails with a MIME-type error instead of a clear 404.",
              "**Your own debugging** gets harder because logs show 200 where there should be errors."
            ]
          },
          {
            "type": "p",
            "text": "The fix is not to remove the fallback. It is to narrow it: only requests that look like app routes should reach index.html, and everything else should get a truthful status."
          }
        ]
      },
      {
        "heading": "2. How Nginx picks a location block",
        "blocks": [
          {
            "type": "p",
            "text": "The order of location matching decides whether your protection rules run at all, so it is worth getting exact."
          },
          {
            "type": "steps",
            "items": [
              "Nginx checks exact matches ([[location = /path]]). An exact match stops the search.",
              "It finds the longest matching prefix location. If that prefix uses [[^~]], regex locations are skipped.",
              "It evaluates regex locations ([[~]] case-sensitive, [[~*]] case-insensitive) **in the order they appear** in the config. The first regex that matches wins.",
              "If no regex matches, the longest prefix from step 2 is used."
            ]
          },
          {
            "type": "p",
            "text": "Because [[location /]] is the shortest possible prefix, any regex that matches will override it. That is what lets the dotfile and probe rules below take effect before the SPA fallback. It also means a broad regex placed above a narrow one can swallow requests you meant for the narrow rule."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Use ^~ to protect ACME",
            "text": "[[location ^~ /.well-known/acme-challenge/]] is a prefix match that disables regex checks for that path, so no dotfile or probe rule can accidentally block Let's Encrypt HTTP-01 validation."
          }
        ]
      },
      {
        "heading": "3. A complete server block for an SPA",
        "blocks": [
          {
            "type": "p",
            "text": "This configuration assumes a built SPA (Vite, Create React App, Angular, Vue) in [[/var/www/example.com/dist]] with hashed assets under [[/assets/]]. Adjust paths and the extension list to match your build."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/example.com",
            "code": "server {\n    listen 443 ssl http2;        # Nginx 1.25.1+: use \"listen 443 ssl;\" plus \"http2 on;\"\n    listen [::]:443 ssl http2;\n    server_name example.com www.example.com;\n\n    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;\n\n    root /var/www/example.com/dist;\n    index index.html;\n\n    # 1. ACME challenges: plain prefix match, regexes skipped\n    location ^~ /.well-known/acme-challenge/ {\n        root /var/www/letsencrypt;\n        try_files $uri =404;\n    }\n\n    # 2. Hidden files and directories (.env, .git, .htaccess): close the connection\n    location ~ /\\.(?!well-known/) {\n        access_log /var/log/nginx/probes.log;\n        return 444;\n    }\n\n    # 3. Server-side scripts and backups this static site never serves\n    location ~* \\.(?:php\\d?|aspx?|jsp|cgi|sql|bak|old|swp)$ {\n        access_log /var/log/nginx/probes.log;\n        return 444;\n    }\n\n    # 4. Static assets: real 404 when the file is missing\n    location /assets/ {\n        try_files $uri =404;\n        expires 1y;\n        add_header Cache-Control \"public, immutable\";\n    }\n\n    location ~* \\.(?:js|mjs|css|map|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|json|txt|xml)$ {\n        try_files $uri =404;\n    }\n\n    # 5. Everything else is an app route: fall back to the SPA shell\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}"
          },
          {
            "type": "p",
            "text": "The extension rule is what fixes broken asset links: [[/assets/old-hash.js]] now returns 404 instead of index.html. Because [[robots.txt]], [[sitemap.xml]], and [[manifest.json]] match the extension list, they also 404 cleanly when absent."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not block extensions your app serves",
            "text": "If a backend on the same domain serves PHP or JSON through [[proxy_pass]], put that [[location /api/]] block in as a [[^~]] prefix or remove the matching extension from rule 3. Reload and test real API calls before you move on."
          },
          {
            "type": "p",
            "text": "HTTP-01 validation happens on port 80, so the plain-HTTP server block needs the same ACME location before its redirect. If you use [[certbot --nginx]] instead of [[--webroot -w /var/www/letsencrypt]], certbot injects its own challenge handling and you can drop the [[root]] line."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Port 80 block: ACME first, then redirect",
            "code": "server {\n    listen 80;\n    listen [::]:80;\n    server_name example.com www.example.com;\n\n    location ^~ /.well-known/acme-challenge/ {\n        root /var/www/letsencrypt;\n        try_files $uri =404;\n    }\n\n    location / {\n        return 301 https://$host$request_uri;\n    }\n}"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable, test, reload",
            "code": "sudo ln -s /etc/nginx/sites-available/example.com /etc/nginx/sites-enabled/\nsudo nginx -t && sudo systemctl reload nginx"
          }
        ]
      },
      {
        "heading": "4. return 444, 403, or 404?",
        "blocks": [
          {
            "type": "p",
            "text": "Nginx supports a non-standard code, [[444]], that closes the connection without sending any response. Clients see an empty reply. It costs almost nothing and gives scanners nothing to parse."
          },
          {
            "type": "bullets",
            "items": [
              "**444**: for traffic that has no legitimate purpose on your site, such as [[/.env]], [[/wp-login.php]] on a non-WordPress site, or requests to your bare IP. Not useful for humans, so do not use it on paths real users might hit.",
              "**404**: for paths that simply do not exist, including stale asset URLs. Honest and cacheable, and the right answer for search engines.",
              "**403**: for paths that exist but are forbidden. It confirms the path exists, which is why many admins prefer 404 or 444 for sensitive files.",
              "**429**: for rate limiting (section 6), so well-behaved clients know to back off."
            ]
          },
          {
            "type": "p",
            "text": "For unknown routes that still reach the SPA (for example [[/blog/this-post-was-deleted]]), Nginx cannot know they are invalid. Render a NotFound component in the app and add [[<meta name=\"robots\" content=\"noindex\">]] there. If your route list is small and stable, you can instead allow-list it in Nginx and return a real 404 for the rest."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Optional: allow-list known SPA routes",
            "code": "error_page 404 /404.html;\nlocation = /404.html { internal; }\n\nlocation ~ ^/(?:dashboard|settings|login|projects)(?:/|$) {\n    try_files $uri /index.html;\n}\n\nlocation = / {\n    try_files /index.html =404;\n}\n\nlocation / {\n    try_files $uri $uri/ =404;   # unknown paths get a real 404\n}"
          }
        ]
      },
      {
        "heading": "5. Drop scanners at the edge: default server and bot maps",
        "blocks": [
          {
            "type": "p",
            "text": "Many probes do not even use your domain name. They hit the server IP directly or send a random Host header. A catch-all default server answers those with 444 so they never reach your site config."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/00-default",
            "code": "server {\n    listen 80 default_server;\n    listen [::]:80 default_server;\n    listen 443 ssl default_server;\n    listen [::]:443 ssl default_server;\n    server_name _;\n\n    ssl_reject_handshake on;   # refuse TLS for unknown names, no certificate needed\n    return 444;\n}"
          },
          {
            "type": "p",
            "text": "[[ssl_reject_handshake]] (Nginx 1.19.4 and later) aborts the TLS handshake for names that do not match any server block, so you do not leak your real certificate to someone scanning the IP. Remove the Ubuntu [[default]] site in [[sites-enabled]] if it also claims [[default_server]], or [[nginx -t]] will complain about a duplicate."
          },
          {
            "type": "p",
            "text": "A [[map]] in the [[http]] context can flag user agents from common attack tools. This is noise reduction only: any attacker can change their user agent."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/conf.d/bad-bots.conf",
            "code": "map $http_user_agent $bad_bot {\n    default 0;\n    \"\"      1;   # empty user agent\n    ~*(?:sqlmap|nikto|masscan|zgrab|nmap|wpscan|dirbuster|gobuster) 1;\n}"
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Inside the server block",
            "code": "if ($bad_bot) {\n    return 444;\n}"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "if with return is safe",
            "text": "The Nginx docs warn about [[if]] inside location blocks, but [[if]] with only a [[return]] at server level is the documented safe case."
          }
        ]
      },
      {
        "heading": "6. Rate-limit expensive or abused paths",
        "blocks": [
          {
            "type": "p",
            "text": "Probing tools send hundreds of requests per minute. A per-IP rate limit caps the cost without affecting normal users. Define the zone in [[http]] context and apply it where it matters."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Rate limiting",
            "code": "# http context (e.g. /etc/nginx/conf.d/ratelimit.conf)\nlimit_req_zone $binary_remote_addr zone=perip:10m rate=10r/s;\nlimit_req_status 429;\n\n# server or location context\nlocation / {\n    limit_req zone=perip burst=40 nodelay;\n    try_files $uri $uri/ /index.html;\n}"
          },
          {
            "type": "p",
            "text": "[[burst=40 nodelay]] lets a browser load a page with many assets at once, then enforces the average rate. If the site sits behind a CDN or load balancer, every request appears to come from the proxy, so configure the [[realip]] module ([[set_real_ip_from]] and [[real_ip_header]]) first or you will rate-limit your own CDN."
          },
          {
            "type": "p",
            "text": "To ban repeat probers at the firewall, Fail2Ban ships an [[nginx-botsearch]] filter that matches 404s for common exploit paths. Point it at the access log that records those requests."
          }
        ]
      },
      {
        "heading": "7. Verify from outside the server",
        "blocks": [
          {
            "type": "p",
            "text": "Test from your laptop or another host, not from the server, so you exercise DNS, TLS, and any CDN in front of Nginx."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Status code checks",
            "code": "for p in / /dashboard /assets/missing.js /.env /.git/config /wp-login.php /robots.txt; do\n  printf '%-22s ' \"$p\"\n  curl -s -o /dev/null -w '%{http_code}\\n' \"https://example.com$p\" || echo \"no reply (444)\"\ndone\n\n# ACME path must not be blocked (404 is fine when no challenge is pending)\ncurl -sI http://example.com/.well-known/acme-challenge/test | head -1\n\n# Unknown host and bare IP should get no response\ncurl -skI https://<server-ip>/ ; echo \"exit $?\""
          },
          {
            "type": "p",
            "text": "Expected results: [[/]] and [[/dashboard]] return 200; [[/assets/missing.js]] returns 404; dotfile and PHP probes print no status (curl reports \"Empty reply from server\", exit code 52, which the loop shows as 000 followed by the 444 note); the bare IP request fails during the TLS handshake."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Dry-run certificate renewal",
            "text": "After any change near [[/.well-known/]], run [[sudo certbot renew --dry-run]]. It proves the ACME path still works long before a real renewal is due."
          },
          {
            "type": "bullets",
            "items": [
              "**Everything returns 444**: a regex is too broad. Check the order of regex locations and test the pattern with a single curl.",
              "**Assets 404 after deploy**: the HTML references hashed files that were not uploaded, or [[root]] points at the wrong build folder.",
              "**Deep links 404**: an app route is missing from the allow-list, or the request matched the extension rule (for example a route ending in [[.json]])."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "SPA fallback [[try_files $uri $uri/ /index.html]] only in [[location /]] (or an allow-list of routes).",
              "Assets and known file extensions use [[try_files $uri =404]].",
              "Dotfiles blocked with [[location ~ /\\.(?!well-known/)]] and [[return 444]] (or 404).",
              "[[location ^~ /.well-known/acme-challenge/]] in place and [[certbot renew --dry-run]] passes.",
              "Default server returns 444 and uses [[ssl_reject_handshake on]].",
              "Bot map and rate limit configured, with real client IPs restored if behind a proxy.",
              "[[sudo nginx -t]] passes before every reload.",
              "External curl loop shows 200 for routes, 404 for missing assets, and no reply for probes."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "What is a soft 404?",
        "It is a response that returns a success status, usually 200, for a page or file that does not exist. In SPAs it happens because the fallback serves index.html for every unknown path. Search engines, scanners, and monitoring tools all misread it as a working resource."
      ],
      [
        "Should I remove the SPA fallback?",
        "No. Client-side routes like /dashboard need it, or deep links and page refreshes break. Instead, limit it: send asset requests through try_files $uri =404, block sensitive paths before the fallback, and handle unknown app routes with a NotFound view or a route allow-list."
      ],
      [
        "Is return 444 safe to use?",
        "Yes, for traffic you never want to serve. 444 is an Nginx-specific code that closes the connection without a response, so it saves bandwidth and gives scanners nothing. Do not use it on paths real users might request, because they get a confusing connection error instead of a page."
      ],
      [
        "404 or 403 for sensitive files?",
        "404 or 444 is usually better than 403, because 403 confirms that something exists at that path. Pick one approach and apply it consistently. What matters most is that the file is never served and the response is never 200."
      ],
      [
        "Will blocking dotfiles break Let's Encrypt?",
        "Not if you exclude /.well-known/. The negative lookahead in location ~ /\\.(?!well-known/) skips that directory, and a separate location ^~ /.well-known/acme-challenge/ block keeps regex rules from touching it at all. Confirm with certbot renew --dry-run."
      ],
      [
        "Does user-agent blocking stop real attackers?",
        "No. Any client can send any user agent, so a bot map only filters lazy, default-configured tools. It is still worth doing because it cuts log noise, but rely on not exposing secrets, correct status codes, rate limits, and Fail2Ban for actual protection."
      ]
    ],
    "related": [
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers",
      "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
      "how-to-verify-your-server-firewall-rules-using-nmap"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx"
      ],
      [
        "Nginx docs",
        "https://nginx.org/en/docs/"
      ],
      [
        "MDN — 404",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/404"
      ],
      [
        "Nginx core module: location and try_files",
        "https://nginx.org/en/docs/http/ngx_http_core_module.html"
      ],
      [
        "Nginx: How nginx processes a request",
        "https://nginx.org/en/docs/http/request_processing.html"
      ],
      [
        "Nginx map module",
        "https://nginx.org/en/docs/http/ngx_http_map_module.html"
      ],
      [
        "Nginx limit_req module",
        "https://nginx.org/en/docs/http/ngx_http_limit_req_module.html"
      ],
      [
        "Nginx SSL module (ssl_reject_handshake)",
        "https://nginx.org/en/docs/http/ngx_http_ssl_module.html"
      ],
      [
        "Google Search Central: JavaScript SEO basics (soft 404s)",
        "https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics"
      ]
    ]
  },
  {
    "slug": "how-to-fix-sticky-hover-states-on-mobile-using-css-hover-media-queries",
    "title": "Responsive Hover States: Stop :hover from Fighting Touchscreens",
    "sourceTitle": "How to fix sticky hover states on mobile using CSS hover media queries",
    "sourceDate": "August 29, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-fix-sticky-hover-states-on-mobile-using-css-hover-media-queries",
    "category": "Frontend UX",
    "tags": [
      "css",
      "mobile",
      "hover",
      "accessibility",
      "ui"
    ],
    "playlist": "Modern Frontend Mechanics",
    "readTime": "7 min read",
    "description": "Stop sticky :hover on touchscreens with @media (hover: hover), any-hover and pointer queries, plus :focus-visible, :active and ARIA state styles.",
    "intro": "Mobile browsers emulate hover on tap, so a card or button can look stuck in its hover state after a touch. CSS media features let you apply hover effects only where a real hover-capable pointer exists. This guide covers the queries, hybrid devices, and the other states that should replace hover.",
    "answer": "Put decorative [[:hover]] rules inside [[@media (hover: hover) and (pointer: fine)]], never hide content behind hover, and style [[:focus-visible]], [[:active]], and ARIA state attributes separately so touch and keyboard users get clear feedback.",
    "banner": "/blog/imported-how-to-fix-sticky-hover-states-on-mobile-using-css-hover-media-queries.svg",
    "bannerAlt": "Original StackShade diagram for Responsive Hover States: Stop :hover from Fighting Touchscreens",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. What sticky hover looks like and why it happens",
        "blocks": [
          {
            "type": "p",
            "text": "You tap a card on a phone. It lifts, gains a shadow, and stays lifted after your finger leaves the screen. Tap a button that changes color on hover and it keeps the hover color until you tap somewhere else. Users read that as \"this thing is still selected\" or \"the page is stuck\"."
          },
          {
            "type": "code",
            "language": "css",
            "title": "The pattern that causes it",
            "code": ".card {\n  transition: transform 150ms ease, box-shadow 150ms ease;\n}\n\n.card:hover {\n  transform: translateY(-4px);\n  box-shadow: 0 12px 30px rgb(0 0 0 / 18%);\n}"
          },
          {
            "type": "p",
            "text": "Touchscreens have no cursor, so there is no real hover. To keep old desktop-only sites usable, mobile browsers emulate it: on tap they fire mouse events and put the tapped element into the [[:hover]] state. That state typically lasts until the user taps another element. Mobile Safari is the best-known case, but Android browsers do it too."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Hover is an input capability",
            "text": "Treat hover the way you treat screen width: something the device may or may not have. Media Queries Level 4 lets CSS ask that question directly with the [[hover]], [[any-hover]], [[pointer]], and [[any-pointer]] media features."
          }
        ]
      },
      {
        "heading": "2. The interaction media features",
        "blocks": [
          {
            "type": "p",
            "text": "There are four features. The two without the [[any-]] prefix describe the **primary** input device. The [[any-]] versions are true if **any** connected input has the capability."
          },
          {
            "type": "bullets",
            "items": [
              "[[hover: hover]]: the primary input can hover easily (mouse, trackpad). [[hover: none]]: it cannot, or only awkwardly (touchscreen, long-press emulation).",
              "[[pointer: fine]]: the primary input is precise (mouse, trackpad, many styluses). [[pointer: coarse]]: imprecise (finger, game controller, TV remote). [[pointer: none]]: no pointing device.",
              "[[any-hover: hover]] and [[any-pointer: fine]]: at least one available input has that capability, for example a touchscreen laptop with a trackpad.",
              "All four are supported in current Chrome, Edge, Firefox, and Safari."
            ]
          },
          {
            "type": "code",
            "language": "css",
            "title": "Quick reference",
            "code": "@media (hover: hover) { /* primary input hovers */ }\n@media (hover: none) { /* primary input does not hover */ }\n@media (pointer: coarse) { /* primary input is a finger or similar */ }\n@media (any-hover: hover) { /* some input can hover */ }"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "See what your device reports",
            "text": "Paste [[matchMedia('(hover: hover)').matches]] into the browser console on each device you test. Chrome DevTools device emulation switches these values when you enable a touch device profile, but always confirm on real hardware."
          }
        ]
      },
      {
        "heading": "3. Scope hover effects to devices that can hover",
        "blocks": [
          {
            "type": "p",
            "text": "Wrap decorative hover rules in a capability query. Touch devices skip the block entirely, so nothing sticks. Mouse and trackpad users keep the effect."
          },
          {
            "type": "code",
            "language": "css",
            "title": "Touch-aware hover",
            "code": "@media (hover: hover) and (pointer: fine) {\n  .card:hover {\n    transform: translateY(-4px);\n    box-shadow: 0 12px 30px rgb(0 0 0 / 18%);\n  }\n\n  .button:hover {\n    background-color: var(--button-bg-hover);\n  }\n}"
          },
          {
            "type": "p",
            "text": "Whether to add [[and (pointer: fine)]] is a judgment call. [[hover: hover]] alone is usually enough to exclude phones and tablets. Adding [[pointer: fine]] also excludes devices that can hover but point coarsely, such as some TV and console browsers. Either choice is fine as long as the hover effect is purely decorative."
          },
          {
            "type": "p",
            "text": "For a layered approach, write the base style for everyone, then add hover polish on top. Do not hide information inside the hover block: anything only visible on hover is invisible to touch users and often to keyboard users too."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not put essential content behind hover",
            "text": "Dropdown menus that open only on hover, tooltips that hold the only label for an icon, or actions that appear only on hover will be unreachable on touch devices once you scope hover correctly. Make those open on click or tap, and on focus, and use hover only as a shortcut."
          }
        ]
      },
      {
        "heading": "4. Primary input vs any input on hybrid devices",
        "blocks": [
          {
            "type": "p",
            "text": "Hybrid hardware makes the choice between [[hover]] and [[any-hover]] matter. A Windows touchscreen laptop with a trackpad usually reports a primary input that hovers. An iPad with a Magic Keyboard trackpad usually still reports touch as primary, but [[any-hover: hover]] becomes true. Values can change at runtime when someone attaches or detaches a mouse."
          },
          {
            "type": "bullets",
            "items": [
              "Use [[hover: hover]] when you want to follow the primary input. This is the safer default for decorative effects.",
              "Use [[any-hover: hover]] when it is acceptable for the effect to appear as long as some hover-capable input exists. On a hybrid device, a touch tap may then still leave the effect stuck.",
              "Use [[pointer: coarse]] (not screen width) to enlarge tap targets, because a large tablet still has a finger as its pointer."
            ]
          },
          {
            "type": "code",
            "language": "css",
            "title": "Bigger targets for coarse pointers",
            "code": "@media (pointer: coarse) {\n  .icon-button {\n    min-width: 44px;\n    min-height: 44px;\n  }\n}"
          },
          {
            "type": "code",
            "language": "js",
            "title": "React to capability changes in JavaScript",
            "code": "const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');\n\nfunction applyMode(e) {\n  document.documentElement.dataset.input = e.matches ? 'mouse' : 'touch';\n}\n\napplyMode(canHover);\ncanHover.addEventListener('change', applyMode);"
          }
        ]
      },
      {
        "heading": "5. Give each input its own state",
        "blocks": [
          {
            "type": "p",
            "text": "Hover is only one of several states an interactive element can be in. Style each one on purpose instead of letting hover stand in for all of them."
          },
          {
            "type": "bullets",
            "items": [
              "[[:hover]]: pointer is over the element. Decorative affordance only.",
              "[[:focus-visible]]: the element has focus and the browser decides a visible indicator is useful, typically for keyboard navigation. Unlike [[:focus]], it usually does not show a ring after a mouse click on a button.",
              "[[:active]]: the element is being pressed. Gives immediate feedback on touch and mouse alike.",
              "[[aria-expanded]], [[aria-pressed]], [[aria-selected]], or a [[data-state]] attribute: persistent component state such as an open menu or selected tab. Style it with attribute selectors so it is accessible and independent of input type."
            ]
          },
          {
            "type": "code",
            "language": "css",
            "title": "Focus, active, and state styles",
            "code": ".card:focus-visible,\n.button:focus-visible {\n  outline: 2px solid currentColor;\n  outline-offset: 3px;\n}\n\n.button:active {\n  transform: scale(0.98);\n}\n\n.menu-toggle[aria-expanded=\"true\"] {\n  background-color: var(--button-bg-active);\n}"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Never remove focus outlines without a replacement",
            "text": "[[outline: none]] on [[:focus]] with no [[:focus-visible]] style makes the page unusable with a keyboard and fails WCAG focus-visible requirements. If you dislike the default ring, restyle it; do not delete it."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Making a card focusable",
            "text": "A [[div]] with a click handler is not focusable. If the whole card is a link, make it an [[a]] element (or put a link inside and stretch its click area) so it gets focus, [[:focus-visible]], and Enter key activation for free."
          }
        ]
      },
      {
        "heading": "6. Motion, tap highlight, and framework defaults",
        "blocks": [
          {
            "type": "p",
            "text": "Hover lift and shadow animations are motion. Respect users who ask for less of it, and tidy up the tap highlight that mobile WebKit and Blink draw over tapped links."
          },
          {
            "type": "code",
            "language": "css",
            "title": "Reduced motion and tap highlight",
            "code": "@media (prefers-reduced-motion: reduce) {\n  .card,\n  .button {\n    transition: none;\n  }\n}\n\n/* Optional: replace the default gray tap flash with your own :active style */\n.card,\n.button {\n  -webkit-tap-highlight-color: transparent;\n}"
          },
          {
            "type": "p",
            "text": "Check what your CSS framework already does. Tailwind CSS v4 wraps the [[hover:]] variant in [[@media (hover: hover)]] by default, so [[hover:bg-blue-600]] no longer sticks on touch. Tailwind v3 does not do this unless you configure it. Older component libraries and hand-written CSS usually need the fix applied manually."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Audit an existing stylesheet",
            "text": "Search for hover rules outside any media query with [[rg -n \":hover\" src]] and review each hit. Decorative ones move into the capability block; ones that reveal content need a click or focus equivalent."
          }
        ]
      },
      {
        "heading": "7. Test on real devices",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "On a phone, tap each card and button once. Lift the finger and confirm nothing stays in a hover look.",
              "Tap twice and tap elsewhere. Confirm no state flickers or sticks between taps.",
              "Open and close every menu, tooltip, and disclosure with touch only, then with keyboard only (Tab, Enter, Space, Escape).",
              "On a desktop, confirm hover effects still appear with a mouse and that clicking a button does not leave a heavy focus ring (this is what [[:focus-visible]] is for).",
              "On a hybrid device (touch laptop or tablet with trackpad), test both inputs and attach or detach the pointer while the page is open.",
              "Enable reduced motion in the OS settings and confirm the lift animation stops."
            ]
          },
          {
            "type": "p",
            "text": "Emulators are useful for fast iteration, but synthesized hover is a browser behavior. An actual iPhone and an actual Android phone are the only reliable test for the sticky case."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Decorative [[:hover]] rules live inside [[@media (hover: hover)]] (optionally [[and (pointer: fine)]]).",
              "No content or action is reachable only by hovering.",
              "Every interactive element has a visible [[:focus-visible]] style.",
              "[[:active]] gives press feedback on touch.",
              "Persistent state uses [[aria-*]] or [[data-state]] attributes, not hover.",
              "Tap targets grow under [[@media (pointer: coarse)]].",
              "Hover motion is disabled under [[prefers-reduced-motion: reduce]].",
              "Framework defaults checked (Tailwind v4 already scopes [[hover:]]).",
              "Tested on a real iPhone, a real Android phone, a desktop, and a hybrid device."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does :hover always stick on mobile?",
        "Not always. It depends on the browser and the element, but both iOS Safari and Android browsers apply [[:hover]] after a tap to keep desktop-only sites usable, and the state usually lasts until another element is tapped. You should assume it can happen and scope decorative hover rules accordingly."
      ],
      [
        "Is (hover: hover) enough on its own?",
        "It is enough to stop sticky hover on phones and most tablets. It does not make an interface accessible: you still need [[:focus-visible]] for keyboard users, [[:active]] for press feedback, and non-hover ways to open menus and tooltips."
      ],
      [
        "What is the difference between hover and any-hover?",
        "[[hover]] describes only the primary input device, while [[any-hover]] is true if any connected input can hover. On a tablet with a trackpad attached, [[hover]] may say none while [[any-hover]] says hover. Use [[hover]] for decorative effects unless you have a reason to follow secondary inputs."
      ],
      [
        "Should I remove hover effects entirely?",
        "No. Hover is a useful affordance for mouse and trackpad users, showing what is clickable before they commit. Keep it for devices that support it and make sure the element works without it."
      ],
      [
        "Why not just detect touch with JavaScript?",
        "Checks like [['ontouchstart' in window]] report whether touch events exist, not whether the user is using touch. Many laptops support both. CSS media features describe the actual input capabilities, update when devices change, and need no script."
      ],
      [
        "Does :focus-visible replace :focus?",
        "For visual styling, usually yes. [[:focus-visible]] matches when the browser judges a visible indicator is helpful, mainly keyboard navigation, so mouse clicks on buttons do not show a ring. Keep [[:focus]] for cases where you want styling on every focus, such as text inputs."
      ]
    ],
    "related": [
      "nextjs-server-components",
      "how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-fix-sticky-hover-states-on-mobile-using-css-hover-media-queries"
      ],
      [
        "MDN — hover media feature",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover"
      ],
      [
        "MDN — focus-visible",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible"
      ],
      [
        "MDN: pointer media feature",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/pointer"
      ],
      [
        "MDN: any-hover media feature",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/any-hover"
      ],
      [
        "MDN: prefers-reduced-motion",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion"
      ],
      [
        "W3C Media Queries Level 4",
        "https://www.w3.org/TR/mediaqueries-4/"
      ],
      [
        "Tailwind CSS v4 upgrade guide",
        "https://tailwindcss.com/docs/upgrade-guide"
      ]
    ]
  },
  {
    "slug": "how-to-manually-deploy-a-vuejs-and-fastapi-application",
    "title": "Deploy Vue.js + FastAPI Manually: VM, Gunicorn, Supervisor, and Nginx",
    "sourceTitle": "How to manually deploy a Vue.js and FastAPI application",
    "sourceDate": "March 2, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-manually-deploy-a-vuejs-and-fastapi-application",
    "category": "Full-Stack Deployment",
    "tags": [
      "vue",
      "fastapi",
      "gunicorn",
      "supervisor",
      "ubuntu",
      "deployment"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "8 min read",
    "description": "Deploy Vue.js and FastAPI on Ubuntu 24.04: venv, Gunicorn with Uvicorn workers on localhost, Supervisor or systemd, a Vite build, and Nginx.",
    "intro": "A Vue and FastAPI app becomes two workloads on a server: static files from the Vite build and a long-running Python API. This guide deploys both by hand on Ubuntu 24.04 or Debian 12, with a check after each step and the failure modes you are most likely to hit.",
    "answer": "Create a non-root user, install the API into a venv, run it with [[gunicorn -k uvicorn.workers.UvicornWorker --bind 127.0.0.1:8000]] under Supervisor or systemd, build Vue with [[pnpm build]], and let Nginx serve [[dist/]] and proxy [[/api/]] to localhost.",
    "banner": "/blog/imported-how-to-manually-deploy-a-vuejs-and-fastapi-application.svg",
    "bannerAlt": "Original StackShade diagram for Deploy Vue.js + FastAPI Manually: VM, Gunicorn, Supervisor, and Nginx",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. What you are deploying",
        "blocks": [
          {
            "type": "p",
            "text": "A Vue.js and FastAPI app is two different workloads. After [[vite build]], the Vue app is just HTML, JavaScript and CSS files that any web server can hand out. FastAPI is a long-running Python process that has to stay up, restart when it crashes, and survive reboots. Nginx sits in front of both: it serves the static files directly and forwards [[/api/]] requests to the Python process on localhost."
          },
          {
            "type": "flow",
            "nodes": [
              "Browser",
              "Nginx :80/:443",
              "Vue dist/",
              "Gunicorn :8000",
              "FastAPI app"
            ]
          },
          {
            "type": "p",
            "text": "Doing this by hand once, before reaching for containers or a platform, shows you every moving part: users and permissions, Python environments, process supervision, and the proxy boundary. The layout below assumes Ubuntu 24.04 LTS (Python 3.12) or Debian 12, a VM with at least 1 GB of RAM, and a repository with [[backend/]] and [[frontend/]] directories."
          },
          {
            "type": "code",
            "language": "text",
            "title": "Target layout on the server",
            "code": "/srv/app/\n├── backend/            # FastAPI code, .venv/, .env (not in git)\n│   └── app/main.py     # defines: app = FastAPI()\n└── frontend/\n    └── dist/           # output of the Vue production build, served by Nginx"
          }
        ]
      },
      {
        "heading": "2. Prepare the VM",
        "blocks": [
          {
            "type": "p",
            "text": "Log in as a sudo user, update the system, and create a dedicated unprivileged user that owns the code and runs the API. Running the app as root means any remote code execution bug in a dependency owns the whole machine."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Base packages and deploy user",
            "code": "sudo apt update && sudo apt upgrade -y\nsudo apt install -y git nginx supervisor python3-venv python3-pip build-essential\n\nsudo adduser --disabled-password --gecos \"\" deploy\nsudo mkdir -p /srv/app\nsudo chown deploy:deploy /srv/app"
          },
          {
            "type": "p",
            "text": "Small VMs often run out of memory during [[pnpm install]] or the Vite build, and the kernel OOM killer ends the build with a terse [[Killed]]. A swap file absorbs short spikes. It is much slower than RAM, so treat it as a safety buffer, not capacity."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Add a 2 GB swap file",
            "code": "sudo fallocate -l 2G /swapfile\nsudo chmod 600 /swapfile\nsudo mkswap /swapfile\nsudo swapon /swapfile\necho '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab\nfree -h"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Firewall before exposure",
            "text": "If you enable UFW, run [[sudo ufw allow OpenSSH]] and [[sudo ufw allow 'Nginx Full']] before [[sudo ufw enable]]. Do not open port 8000: the API should only be reachable through Nginx. Keep the provider's web console login handy in case SSH access breaks."
          }
        ]
      },
      {
        "heading": "3. Set up the FastAPI backend",
        "blocks": [
          {
            "type": "p",
            "text": "Ubuntu 24.04 and Debian 12 mark the system Python as externally managed (PEP 668), so [[pip install]] outside a virtual environment fails with [[externally-managed-environment]]. That is intended. Create a venv inside the project and install everything there."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Clone and install as the deploy user",
            "code": "sudo -iu deploy\ncd /srv/app\ngit clone https://github.com/<your-user>/<your-repo>.git .\ncd backend\npython3 -m venv .venv\nsource .venv/bin/activate\npip install --upgrade pip\npip install -r requirements.txt\npip install gunicorn \"uvicorn[standard]\""
          },
          {
            "type": "p",
            "text": "Keep secrets such as database URLs and API keys in [[/srv/app/backend/.env]], readable only by the deploy user ([[chmod 600 .env]]), and load them in the app with [[pydantic-settings]] or [[python-dotenv]]. Never commit this file."
          },
          {
            "type": "p",
            "text": "Before adding Gunicorn, prove the app starts at all. A missing dependency or wrong import path is much easier to read here than in a supervisor log:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Smoke test with Uvicorn",
            "code": "# still inside /srv/app/backend with the venv active\nuvicorn app.main:app --host 127.0.0.1 --port 8000\n# in a second SSH session:\ncurl -s http://127.0.0.1:8000/api/health"
          },
          {
            "type": "p",
            "text": "The examples assume a [[GET /api/health]] route that returns something small like [[{\"status\": \"ok\"}]]. Add one if you do not have it; it makes every later check easier. Stop Uvicorn with Ctrl+C once it responds."
          }
        ]
      },
      {
        "heading": "4. Run FastAPI with Gunicorn and Uvicorn workers",
        "blocks": [
          {
            "type": "p",
            "text": "Gunicorn is a process manager: it starts several worker processes, restarts any that die, and handles signals for graceful reloads. The Uvicorn worker class lets each worker run the ASGI app. Bind it to [[127.0.0.1]] so only local processes, meaning Nginx, can connect."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Production command",
            "code": "/srv/app/backend/.venv/bin/gunicorn app.main:app \\\n  --worker-class uvicorn.workers.UvicornWorker \\\n  --workers 2 \\\n  --bind 127.0.0.1:8000 \\\n  --timeout 60 \\\n  --access-logfile - \\\n  --error-logfile -"
          },
          {
            "type": "bullets",
            "items": [
              "[[app.main:app]] is [[module.path:variable]]. If your file is [[backend/main.py]], use [[main:app]]. A wrong value fails with [[ModuleNotFoundError]] or [[Failed to find attribute 'app']].",
              "[[--workers]]: Gunicorn suggests [[(2 x CPU cores) + 1]] as a starting point. On a 1 to 2 GB VM, 2 workers is safer because each worker loads the full app into memory.",
              "[[--bind 127.0.0.1:8000]] keeps the API private. [[0.0.0.0]] would expose it on every interface.",
              "Never use [[--reload]] in production. It watches files, restarts on every change, and runs a single process."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Proxy headers are handled for you",
            "text": "Uvicorn enables proxy header support by default and trusts [[X-Forwarded-For]] and [[X-Forwarded-Proto]] only from [[127.0.0.1]]. Gunicorn's [[--forwarded-allow-ips]] also defaults to [[127.0.0.1]]. With Nginx on the same host, [[request.client.host]] and generated URLs come out right. If the proxy is on another machine, set [[--forwarded-allow-ips]] to that proxy's address, never to [[*]] on a public bind."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Newer worker package",
            "text": "Recent Uvicorn releases deprecate the bundled [[uvicorn.workers]] module in favour of the separate [[uvicorn-worker]] package. If you see a deprecation warning, run [[pip install uvicorn-worker]] and use [[--worker-class uvicorn_worker.UvicornWorker]]. Behaviour is the same."
          }
        ]
      },
      {
        "heading": "5. Keep the API alive with Supervisor (or systemd)",
        "blocks": [
          {
            "type": "p",
            "text": "A command typed in an SSH session dies when the session ends. Supervisor starts the process at boot, restarts it on crash, and captures its logs. Create a program file as root:"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/supervisor/conf.d/api.conf",
            "code": "[program:api]\ndirectory=/srv/app/backend\ncommand=/srv/app/backend/.venv/bin/gunicorn app.main:app --worker-class uvicorn.workers.UvicornWorker --workers 2 --bind 127.0.0.1:8000 --timeout 60\nuser=deploy\nautostart=true\nautorestart=true\nstopasgroup=true\nkillasgroup=true\nstopsignal=TERM\nredirect_stderr=true\nstdout_logfile=/var/log/supervisor/api.log\nstdout_logfile_maxbytes=10MB\nstdout_logfile_backups=5\nenvironment=PYTHONUNBUFFERED=\"1\""
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Load and check the program",
            "code": "sudo supervisorctl reread      # parse new/changed config files\nsudo supervisorctl update      # start/restart programs whose config changed\nsudo supervisorctl status api  # expect RUNNING\nsudo tail -n 50 /var/log/supervisor/api.log\ncurl -s http://127.0.0.1:8000/api/health"
          },
          {
            "type": "p",
            "text": "If status shows [[FATAL]] or [[BACKOFF]], the log almost always shows a Python traceback: a wrong import path, a missing environment variable, or a port already in use ([[sudo ss -tlnp | grep 8000]]). After deploying new code, run [[sudo supervisorctl restart api]]."
          },
          {
            "type": "p",
            "text": "If you prefer not to install Supervisor, systemd does the same job and is already present:"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/systemd/system/api.service (alternative)",
            "code": "[Unit]\nDescription=FastAPI via Gunicorn\nAfter=network.target\n\n[Service]\nUser=deploy\nGroup=deploy\nWorkingDirectory=/srv/app/backend\nEnvironmentFile=/srv/app/backend/.env\nExecStart=/srv/app/backend/.venv/bin/gunicorn app.main:app --worker-class uvicorn.workers.UvicornWorker --workers 2 --bind 127.0.0.1:8000\nRestart=on-failure\nRestartSec=3\n\n[Install]\nWantedBy=multi-user.target"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable the systemd unit",
            "code": "sudo systemctl daemon-reload\nsudo systemctl enable --now api\nsystemctl status api\njournalctl -u api -n 50 --no-pager"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Use one supervisor, not two",
            "text": "Running the same Gunicorn command under both Supervisor and systemd makes the second copy fail with [[Address already in use]] and restart in a loop. Choose one."
          }
        ]
      },
      {
        "heading": "6. Build the Vue frontend",
        "blocks": [
          {
            "type": "p",
            "text": "The production build needs Node.js 20 or newer for current Vite. Ubuntu's own [[nodejs]] package may be older, so install a current LTS from NodeSource or with nvm. Alternatively, build on your laptop or in CI and copy [[dist/]] to the server, which avoids needing Node and extra RAM on the VM at all."
          },
          {
            "type": "p",
            "text": "Point the frontend at the API with a relative path so it works under any domain. Vite only exposes variables prefixed with [[VITE_]] to client code, and their values are baked into the bundle at build time, so never put secrets in them."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "/srv/app/frontend/.env.production",
            "code": "VITE_API_BASE_URL=/api"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install and build as the deploy user",
            "code": "cd /srv/app/frontend\ncorepack enable pnpm        # or: npm install -g pnpm\npnpm install --frozen-lockfile\npnpm build                  # runs vite build, writes dist/\nls dist/                    # index.html plus assets/ with hashed filenames"
          },
          {
            "type": "p",
            "text": "In code, call [[fetch(import.meta.env.VITE_API_BASE_URL + \"/items\")]] or set it as the axios [[baseURL]]. Do not run [[pnpm dev]] or [[vite preview]] in production: they are development tools, not hardened web servers."
          }
        ]
      },
      {
        "heading": "7. Wire up Nginx",
        "blocks": [
          {
            "type": "p",
            "text": "Nginx serves [[dist/]] directly and proxies [[/api/]] to Gunicorn. The [[try_files]] fallback sends unknown paths to [[index.html]] so Vue Router history mode works on refresh. This is a minimal block; the reverse proxy guide covers security headers and TLS hardening in depth."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/app",
            "code": "server {\n    listen 80;\n    listen [::]:80;\n    server_name example.com;\n\n    root /srv/app/frontend/dist;\n    index index.html;\n    client_max_body_size 10m;\n\n    location /api/ {\n        proxy_pass http://127.0.0.1:8000;   # no trailing slash: /api prefix is kept\n        proxy_http_version 1.1;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;\n        proxy_read_timeout 60s;\n    }\n\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable, test, reload",
            "code": "sudo ln -s /etc/nginx/sites-available/app /etc/nginx/sites-enabled/app\nsudo rm -f /etc/nginx/sites-enabled/default\nsudo nginx -t && sudo systemctl reload nginx\n\ncurl -I http://example.com/\ncurl -s http://example.com/api/health\ncurl -I http://example.com/some/client/route    # expect 200 (index.html), not 404"
          },
          {
            "type": "p",
            "text": "Because [[proxy_pass]] has no URI part, Nginx forwards [[/api/health]] unchanged, so your FastAPI routes must include the [[/api]] prefix (for example with [[APIRouter(prefix=\"/api\")]]). A [[403 Forbidden]] on the frontend usually means the [[www-data]] user cannot traverse a parent directory; check with [[namei -l /srv/app/frontend/dist/index.html]]. A [[502 Bad Gateway]] means Gunicorn is not listening on [[127.0.0.1:8000]]."
          },
          {
            "type": "p",
            "text": "Once the domain resolves, add HTTPS with [[sudo certbot --nginx -d example.com]]. Confirm the API is not exposed by running [[sudo ss -tlnp | grep 8000]]: it should show [[127.0.0.1:8000]], not [[0.0.0.0:8000]]."
          }
        ]
      },
      {
        "heading": "8. Deploy updates safely",
        "blocks": [
          {
            "type": "p",
            "text": "A repeatable update script prevents half-finished deploys. Build the frontend into a fresh directory and switch only after the build succeeds, so users never see a partly written [[dist/]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "/srv/app/deploy.sh (run as deploy, with sudo rights for the restart)",
            "code": "#!/usr/bin/env bash\nset -euo pipefail\ncd /srv/app\ngit pull --ff-only\n\n# Backend\ncd backend\n.venv/bin/pip install -r requirements.txt\nsudo supervisorctl restart api      # or: sudo systemctl restart api\nsleep 2\ncurl -fsS http://127.0.0.1:8000/api/health\n\n# Frontend: build, then swap atomically\ncd ../frontend\npnpm install --frozen-lockfile\npnpm build --outDir dist.new --emptyOutDir\nrm -rf dist.old\n[ -d dist ] && mv dist dist.old\nmv dist.new dist\necho \"deploy ok\""
          },
          {
            "type": "bullets",
            "items": [
              "Run database migrations (for example [[alembic upgrade head]]) before restarting the API if the new code depends on them.",
              "Keep [[dist.old]] until you have checked the site, so a rollback is one [[mv]].",
              "Watch memory with [[free -h]] and [[htop]] after changing worker counts.",
              "Disable the interactive docs in production with [[FastAPI(docs_url=None, redoc_url=None)]] if the API is not meant to be public."
            ]
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "System updated; [[deploy]] user owns [[/srv/app]]; SSH allowed before UFW enabled; port 8000 not opened.",
              "Swap file active if the VM has 2 GB of RAM or less.",
              "Backend venv created with [[python3 -m venv]]; dependencies, [[gunicorn]] and [[uvicorn]] installed inside it.",
              "Secrets in [[.env]] with mode 600, not in git, not in [[VITE_]] variables.",
              "Gunicorn runs with [[-k uvicorn.workers.UvicornWorker]] bound to [[127.0.0.1:8000]], no [[--reload]].",
              "Supervisor program loaded with [[supervisorctl reread]] and [[supervisorctl update]] and shows RUNNING (or the systemd unit is enabled), not both.",
              "Vue built with [[pnpm build]]; Nginx [[root]] points at [[dist/]] with a [[try_files]] fallback.",
              "[[sudo nginx -t]] passes; [[/]], a deep client route and [[/api/health]] all respond through Nginx.",
              "HTTPS issued with Certbot; [[ss -tlnp]] confirms the API listens only on localhost."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Can I use uvicorn --reload in production?",
        "No. Reload mode watches the filesystem, restarts the server on every change, and runs a single process, which wastes CPU and drops in-flight requests. Use Gunicorn with Uvicorn workers, or Uvicorn's own [[--workers]] option, under a supervisor."
      ],
      [
        "Do I need Gunicorn, or is Uvicorn enough?",
        "Uvicorn can run multiple workers with [[--workers]], and FastAPI's docs show that as a valid option. Gunicorn adds mature worker management, graceful reloads on [[HUP]], and many tuning settings. Both are fine for a single VM; this guide uses Gunicorn because the pattern is widely documented and easy to supervise."
      ],
      [
        "Must FastAPI listen on 0.0.0.0?",
        "No. When Nginx runs on the same machine, binding to [[127.0.0.1]] is safer because the API is unreachable from the internet except through the proxy. Use [[0.0.0.0]] only when another host must connect directly, and then restrict it with a firewall."
      ],
      [
        "Supervisor or systemd?",
        "Both restart crashed processes and start them at boot. systemd is already installed and integrates with [[journalctl]]; Supervisor has a simple INI format and [[supervisorctl]] that some teams prefer. Pick one and document it so the next person restarts the right thing."
      ],
      [
        "Why does the Vue build get killed on the server?",
        "The Node build can need more than 1 GB of memory, and when the VM runs out the kernel OOM killer ends it with [[Killed]]. Add a swap file, close other memory-heavy processes during the build, or build in CI or locally and upload only [[dist/]]."
      ],
      [
        "Why do refreshes on a Vue route return 404?",
        "Vue Router in history mode uses real-looking paths such as [[/dashboard]] that do not exist as files. Nginx needs [[try_files $uri $uri/ /index.html;]] so unknown paths return the app shell and the router takes over. Keep the [[/api/]] location separate so API 404s still come from FastAPI."
      ]
    ],
    "related": [
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers",
      "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
      "how-to-optimize-global-performance-with-a-cdn-and-nginx-caching"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-manually-deploy-a-vuejs-and-fastapi-application"
      ],
      [
        "FastAPI — deployment",
        "https://fastapi.tiangolo.com/deployment/"
      ],
      [
        "Gunicorn docs",
        "https://docs.gunicorn.org/en/stable/"
      ],
      [
        "FastAPI: Behind a proxy",
        "https://fastapi.tiangolo.com/advanced/behind-a-proxy/"
      ],
      [
        "FastAPI: Server workers",
        "https://fastapi.tiangolo.com/deployment/server-workers/"
      ],
      [
        "Gunicorn settings",
        "https://docs.gunicorn.org/en/stable/settings.html"
      ],
      [
        "Uvicorn deployment",
        "https://www.uvicorn.org/deployment/"
      ],
      [
        "Supervisor configuration",
        "https://supervisord.org/configuration.html"
      ],
      [
        "Vite: Env variables and modes",
        "https://vite.dev/guide/env-and-mode.html"
      ],
      [
        "Vite: Deploying a static site",
        "https://vite.dev/guide/static-deploy.html"
      ],
      [
        "Nginx proxy module",
        "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"
      ]
    ]
  },
  {
    "slug": "how-to-optimize-global-performance-with-a-cdn-and-nginx-caching",
    "title": "CDN + Nginx Caching: Serve Global Assets Without Making HTML Stale",
    "sourceTitle": "How to optimize global performance with a CDN and Nginx caching",
    "sourceDate": "April 20, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-optimize-global-performance-with-a-cdn-and-nginx-caching",
    "category": "Web Performance",
    "tags": [
      "cdn",
      "cloudflare",
      "nginx",
      "caching",
      "performance"
    ],
    "playlist": "Web Mechanics",
    "readTime": "9 min read",
    "description": "Speed up a SPA globally: immutable caching for hashed assets, no-cache HTML, gzip, Nginx proxy_cache for public APIs, Cloudflare, and real client IPs.",
    "intro": "Distance adds latency that backend tuning cannot remove. This guide sets up a cache hierarchy for a Vite-built SPA behind Nginx: long-lived immutable assets, a revalidated HTML shell, origin API caching, a CDN, and correct client IPs, with a way to verify each layer.",
    "answer": "Serve hashed files under [[/assets/]] with [[Cache-Control: public, max-age=31536000, immutable]] and [[index.html]] with [[no-cache]], cache only public API routes with [[proxy_cache]], put a CDN in front in Full (strict) mode, and restore client IPs from a header trusted only from the CDN's ranges.",
    "banner": "/blog/imported-how-to-optimize-global-performance-with-a-cdn-and-nginx-caching.svg",
    "bannerAlt": "Original StackShade diagram for CDN + Nginx Caching: Serve Global Assets Without Making HTML Stale",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why distance and caching matter",
        "blocks": [
          {
            "type": "p",
            "text": "Every new HTTPS connection costs several round trips before the first byte arrives: DNS, TCP, TLS, then the request itself. From a server in Frankfurt to a visitor in Sydney, each round trip is roughly 250 to 300 ms, so a cold page load can spend over a second just waiting. No amount of backend tuning removes that physics. Two tools do: a CDN that answers from a nearby edge, and cache headers that let browsers skip requests entirely."
          },
          {
            "type": "flow",
            "nodes": [
              "Browser cache",
              "CDN edge",
              "Nginx origin",
              "FastAPI / files"
            ]
          },
          {
            "type": "p",
            "text": "Each layer should answer as much as it safely can. The browser reuses what it already has, the CDN serves repeat requests near the user, Nginx serves static files from disk and optionally caches API responses, and only the remaining requests reach the application. The headers you send from Nginx decide how every layer above it behaves."
          }
        ]
      },
      {
        "heading": "2. The mental model: immutable assets vs the HTML shell",
        "blocks": [
          {
            "type": "p",
            "text": "A Vite build for Vue or React writes files like [[assets/index-BMq3x7aZ.js]]. The hash in the name changes whenever the content changes, so a given URL always refers to the same bytes. Those files can be cached for a year. [[index.html]] is the opposite: its URL never changes, but its content does on every deploy, because it lists the current hashed filenames."
          },
          {
            "type": "bullets",
            "items": [
              "**Hashed assets** ([[/assets/*]]): [[Cache-Control: public, max-age=31536000, immutable]]. Browsers will not even revalidate them.",
              "**HTML entry point** ([[index.html]]): [[Cache-Control: no-cache]]. This does not mean \"do not store\"; it means \"revalidate before use\", so the browser sends [[If-None-Match]] and usually gets a tiny [[304 Not Modified]].",
              "**Unhashed public files** ([[favicon.ico]], [[robots.txt]], [[manifest.webmanifest]]): a short max-age such as one hour or one day.",
              "**Personalised or authenticated API responses**: [[Cache-Control: private, no-store]] or simply never cached by shared caches."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not freeze index.html",
            "text": "If [[index.html]] is cached for days at the browser or CDN, users keep loading the old shell after a deploy. It references asset hashes that may no longer exist on the server, which shows up as a blank page and 404s for JavaScript chunks."
          }
        ]
      },
      {
        "heading": "3. Configure Cache-Control in Nginx",
        "blocks": [
          {
            "type": "p",
            "text": "Scope the long cache to the directory that only holds hashed files rather than matching every [[.js]] or [[.png]] by extension. An extension regex also catches unhashed files such as a service worker or a logo referenced by a fixed URL, which then cannot be updated for a year."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Origin server block for a Vite SPA",
            "code": "server {\n    listen 443 ssl;\n    server_name example.com;\n    root /var/www/app/dist;\n    index index.html;\n    # ssl_certificate ... (from Certbot)\n\n    # Hashed build output: cache for a year, never revalidate\n    location /assets/ {\n        add_header Cache-Control \"public, max-age=31536000, immutable\" always;\n        try_files $uri =404;\n    }\n\n    # The HTML shell: always revalidate\n    location = /index.html {\n        add_header Cache-Control \"no-cache\" always;\n    }\n\n    # SPA routes fall back to the shell\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}"
          },
          {
            "type": "p",
            "text": "Requests for a client route like [[/dashboard]] are rewritten internally to [[/index.html]] by [[try_files]], which then matches [[location = /index.html]] and gets [[no-cache]]. Nginx sends [[ETag]] and [[Last-Modified]] for static files by default, so revalidation works with no extra settings. [[try_files $uri =404]] in the assets block stops a missing chunk from silently returning the HTML shell with a 200."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "add_header inheritance gotcha",
            "text": "[[add_header]] directives are inherited from the server level only if the location defines none of its own. The moment you add [[Cache-Control]] inside [[location /assets/]], every server-level header such as [[Strict-Transport-Security]] or [[X-Content-Type-Options]] disappears from those responses. Put shared headers in a snippet and [[include]] it in each location that has its own [[add_header]]. Add [[always]] so headers are also sent on 4xx and 5xx responses."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "expires vs add_header",
            "text": "The original pattern [[expires 1y; add_header Cache-Control \"public, immutable\";]] works but emits two [[Cache-Control]] header lines, one from [[expires]] and one from [[add_header]]. A single [[add_header Cache-Control]] with an explicit [[max-age]] is clearer and easier to audit."
          }
        ]
      },
      {
        "heading": "4. Compression",
        "blocks": [
          {
            "type": "p",
            "text": "Text assets shrink 60 to 80 percent with compression. Ubuntu's default [[nginx.conf]] already has [[gzip on;]] but only compresses [[text/html]], with the other gzip directives commented out. Add the tuning in a separate file (and leave those commented lines alone, or Nginx reports a duplicate directive). Compression is negotiated with the [[Accept-Encoding]] header, so caches must store per-encoding variants, which [[gzip_vary on]] signals."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/conf.d/compression.conf",
            "code": "# gzip on; is already set in Ubuntu/Debian nginx.conf. Repeating it here\n# fails nginx -t with a \"duplicate\" error, so only add the tuning directives.\ngzip_vary on;\ngzip_comp_level 5;\ngzip_min_length 1024;\ngzip_proxied any;\ngzip_types text/plain text/css application/javascript application/json\n           image/svg+xml application/xml application/manifest+json;\n# text/html is always compressed when gzip is on; do not list it"
          },
          {
            "type": "p",
            "text": "Do not add images like PNG, JPEG or WebP to [[gzip_types]]; they are already compressed. If you put a CDN in front, it will usually recompress with Brotli at the edge, so origin gzip mainly helps the CDN-to-origin hop and direct visitors. Brotli at the origin needs an extra module, available on recent Debian and Ubuntu as [[libnginx-mod-http-brotli-filter]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Apply and verify",
            "code": "sudo nginx -t && sudo systemctl reload nginx\ncurl -sI -H 'Accept-Encoding: gzip' https://example.com/assets/index-BMq3x7aZ.js \\\n  | grep -iE 'content-encoding|cache-control|vary'"
          }
        ]
      },
      {
        "heading": "5. Cache API responses at the origin with proxy_cache",
        "blocks": [
          {
            "type": "p",
            "text": "Static files are cheap for Nginx. Expensive responses are the ones FastAPI computes, such as a public product list that changes every few minutes. Nginx can store those on disk and serve them without touching the app. Define the cache zone once in the [[http]] context; files in [[/etc/nginx/conf.d/]] are included there on Ubuntu and Debian."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/conf.d/api-cache.conf",
            "code": "proxy_cache_path /var/cache/nginx/api levels=1:2 keys_zone=api_cache:10m\n                 max_size=1g inactive=60m use_temp_path=off;"
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Inside the server block",
            "code": "# Only public, non-personalised endpoints\nlocation /api/public/ {\n    proxy_pass http://127.0.0.1:8000;\n    proxy_set_header Host $host;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    proxy_set_header X-Forwarded-Proto $scheme;\n\n    proxy_cache api_cache;\n    proxy_cache_valid 200 5m;\n    proxy_cache_valid 404 1m;\n    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;\n    proxy_cache_background_update on;\n    proxy_cache_lock on;\n\n    # Never serve a cached answer to, or cache an answer for, an authenticated request\n    proxy_cache_bypass $http_authorization $cookie_session;\n    proxy_no_cache     $http_authorization $cookie_session;\n\n    add_header X-Cache-Status $upstream_cache_status always;\n}"
          },
          {
            "type": "bullets",
            "items": [
              "[[keys_zone=api_cache:10m]] is shared memory for keys; one megabyte holds about 8,000 keys. [[max_size]] caps disk use.",
              "The default key is [[$scheme$proxy_host$request_uri]], so query strings produce separate entries.",
              "Nginx caches only GET and HEAD by default and will not cache a response that carries [[Set-Cookie]] or [[Cache-Control: private]], [[no-cache]] or [[no-store]]. It also honours upstream [[Cache-Control: max-age]] over [[proxy_cache_valid]].",
              "[[proxy_cache_use_stale]] keeps serving the last good copy while the app is down or being refreshed."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Caching personal data is a data leak",
            "text": "Nginx does not look at the [[Authorization]] header on its own. If you cache an endpoint that returns user-specific data without the bypass lines above, one user's response can be served to the next. Cache only paths you have checked are public, and replace [[$cookie_session]] with the name of your real session cookie."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Verify the cache",
            "code": "sudo mkdir -p /var/cache/nginx && sudo nginx -t && sudo systemctl reload nginx\ncurl -sI https://example.com/api/public/products | grep -i x-cache-status   # MISS\ncurl -sI https://example.com/api/public/products | grep -i x-cache-status   # HIT"
          }
        ]
      },
      {
        "heading": "6. Put a CDN in front",
        "blocks": [
          {
            "type": "p",
            "text": "A CDN such as Cloudflare, Fastly or CloudFront caches your responses in many locations and terminates TLS close to the user. With Cloudflare, you move DNS to Cloudflare and enable the proxy (orange cloud) on the A records; visitors then connect to Cloudflare, which connects to your origin."
          },
          {
            "type": "steps",
            "items": [
              "Issue a certificate on the origin first (Certbot works fine) so the CDN can connect over HTTPS.",
              "Set Cloudflare SSL/TLS mode to **Full (strict)**. **Flexible** connects to your origin over plain HTTP; combined with an Nginx HTTP-to-HTTPS redirect, it causes an infinite redirect loop.",
              "Leave default caching on: Cloudflare caches by file extension (JS, CSS, images, fonts) and does not cache HTML unless you add a cache rule.",
              "Keep your origin [[Cache-Control]] headers correct; the CDN respects them for cacheable content.",
              "Check results with the [[cf-cache-status]] header: [[HIT]], [[MISS]], [[EXPIRED]], [[BYPASS]] or [[DYNAMIC]] (not eligible for caching)."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Inspect edge behaviour",
            "code": "curl -sI https://example.com/assets/index-BMq3x7aZ.js | grep -iE 'cf-cache-status|cache-control|age'\ncurl -sI https://example.com/ | grep -iE 'cf-cache-status|cache-control'"
          },
          {
            "type": "p",
            "text": "Because asset filenames change on every build, you normally do not need to purge the CDN after a deploy. Only the HTML must be fresh, and with [[no-cache]] and HTML not cached at the edge, it is. Purge only when you replace an unhashed file in place."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "The origin is still reachable",
            "text": "A proxied record hides your IP from casual lookups, but anyone who finds it can bypass the CDN, its caching and its WAF. Restrict ports 80 and 443 on the origin to the CDN's published IP ranges, or use Cloudflare Authenticated Origin Pulls, and keep SSH on its own rule so you do not lock yourself out."
          }
        ]
      },
      {
        "heading": "7. Restore real client IPs",
        "blocks": [
          {
            "type": "p",
            "text": "Behind a CDN, [[$remote_addr]] in Nginx is the CDN's edge address. Logs, [[limit_req]] rate limits and anything FastAPI reads from [[X-Forwarded-For]] then see a handful of Cloudflare IPs instead of users. The realip module, compiled into Ubuntu's and Debian's Nginx packages, replaces [[$remote_addr]] with the address from a trusted header."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Generate the trusted ranges from Cloudflare's published lists",
            "code": "{\n  echo \"# Generated $(date -u +%F) from https://www.cloudflare.com/ips/\"\n  for ip in $(curl -fsS https://www.cloudflare.com/ips-v4) $(curl -fsS https://www.cloudflare.com/ips-v6); do\n    echo \"set_real_ip_from $ip;\"\n  done\n  echo \"real_ip_header CF-Connecting-IP;\"\n} | sudo tee /etc/nginx/conf.d/cloudflare-realip.conf\n\nsudo nginx -t && sudo systemctl reload nginx"
          },
          {
            "type": "p",
            "text": "[[CF-Connecting-IP]] holds a single address, so [[real_ip_recursive]] is not needed with it. If you instead use [[real_ip_header X-Forwarded-For]] behind a chain of proxies, turn [[real_ip_recursive on]] so Nginx skips every trusted hop and picks the first untrusted address."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Trust only known proxy networks",
            "text": "[[set_real_ip_from 0.0.0.0/0]] lets any client set its own IP by sending the header, which defeats rate limiting and poisons logs. List only the CDN's ranges, and refresh the file on a schedule because the ranges occasionally change."
          }
        ]
      },
      {
        "heading": "8. Measure before and after",
        "blocks": [
          {
            "type": "p",
            "text": "Record numbers before enabling anything, from more than one region if you can. [[curl]] gives a quick per-phase breakdown; Lighthouse or WebPageTest shows the effect on real page loads."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Per-phase timing with curl",
            "code": "curl -o /dev/null -s -w 'dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\\n' \\\n  https://example.com/"
          },
          {
            "type": "bullets",
            "items": [
              "Compare time to first byte for HTML, a hashed asset and a cached API route, before and after the CDN.",
              "Load the page twice in DevTools with the cache enabled: on the second load, hashed assets should come from memory or disk cache with no network request.",
              "Deploy a change and confirm a normal reload shows it without a hard refresh. If it does not, HTML is being cached somewhere.",
              "Watch the origin access log: after the CDN warms up, requests for [[/assets/]] should mostly disappear.",
              "Re-run Lighthouse and compare LCP and total blocking time, not just the overall score."
            ]
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Hashed [[/assets/]] served with [[public, max-age=31536000, immutable]]; nothing unhashed matched by that rule.",
              "[[index.html]] served with [[no-cache]]; client routes fall back via [[try_files]] and inherit that header.",
              "Shared security headers re-included in every location that has its own [[add_header]], all with [[always]].",
              "gzip enabled for text types with [[gzip_vary on]]; verified with [[curl -H 'Accept-Encoding: gzip']].",
              "[[proxy_cache_path]] defined in the http context; only public API paths cached; [[proxy_no_cache]] and [[proxy_cache_bypass]] set for auth headers and session cookies.",
              "CDN proxy on, SSL mode Full (strict), [[cf-cache-status]] shows HIT for assets.",
              "Real IP restored from [[CF-Connecting-IP]] with [[set_real_ip_from]] limited to the CDN's ranges.",
              "Origin firewall limits web ports to the CDN without blocking SSH.",
              "[[sudo nginx -t]] run before every reload; timings recorded before and after."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Should HTML be cached for a year?",
        "No, not for an application shell that changes on every deploy. Serve [[index.html]] with [[Cache-Control: no-cache]] so browsers revalidate it; with ETags, that costs a small [[304]] response. Long caching belongs on hashed assets whose URL changes when their content does."
      ],
      [
        "What is the difference between no-cache and no-store?",
        "[[no-cache]] lets a cache store the response but requires it to check with the server before reusing it. [[no-store]] forbids storing it at all, so every request is a full download. Use [[no-cache]] for HTML and [[no-store]] for sensitive, per-user data."
      ],
      [
        "Does a CDN always reduce latency?",
        "Not for every request. Cache misses still travel to the origin, often over a faster backbone but not instantly, and dynamic API calls that cannot be cached gain little beyond closer TLS termination. The biggest wins are cacheable static assets for users far from the origin."
      ],
      [
        "Why does my site show a blank page after deploying?",
        "Usually a stale [[index.html]] is referencing old hashed chunks that were deleted, or a missing chunk request is answered with the HTML shell. Make sure HTML is revalidated, keep the previous build's assets for a while after a deploy, and use [[try_files $uri =404]] in the assets location so missing files fail loudly."
      ],
      [
        "Why do my security headers disappear on some files?",
        "Nginx only inherits [[add_header]] from the enclosing level when the current location has no [[add_header]] of its own. Adding a [[Cache-Control]] header in a location silently drops the server-level ones there. Put the shared headers in a snippet and include it in each such location."
      ],
      [
        "Is proxy_cache safe for API responses?",
        "It is safe for public responses that are identical for every user, and it can absorb traffic spikes. It is unsafe for anything that depends on the user, because Nginx does not skip caching for [[Authorization]] headers on its own. Use [[proxy_no_cache]] and [[proxy_cache_bypass]] for authenticated requests and limit caching to specific paths."
      ],
      [
        "Why does real IP configuration matter?",
        "Without it, every request appears to come from the CDN, so logs are useless, per-IP rate limits throttle everyone together, and IP-based blocks hit the wrong addresses. The fix is the realip module with [[set_real_ip_from]] restricted to the CDN's published ranges, never to all addresses."
      ]
    ],
    "related": [
      "http1-http2-http3",
      "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-optimize-global-performance-with-a-cdn-and-nginx-caching"
      ],
      [
        "Cloudflare cache docs",
        "https://developers.cloudflare.com/cache/"
      ],
      [
        "Nginx headers module",
        "https://nginx.org/en/docs/http/ngx_http_headers_module.html"
      ],
      [
        "MDN: HTTP caching",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching"
      ],
      [
        "MDN: Cache-Control",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control"
      ],
      [
        "Nginx proxy module (proxy_cache)",
        "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"
      ],
      [
        "Nginx realip module",
        "https://nginx.org/en/docs/http/ngx_http_realip_module.html"
      ],
      [
        "Nginx gzip module",
        "https://nginx.org/en/docs/http/ngx_http_gzip_module.html"
      ],
      [
        "Cloudflare IP ranges",
        "https://www.cloudflare.com/ips/"
      ],
      [
        "Cloudflare: Full (strict) SSL mode",
        "https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/"
      ],
      [
        "Vite: Building for production",
        "https://vite.dev/guide/build.html"
      ]
    ]
  },
  {
    "slug": "how-to-protect-your-home-server-from-power-outages-using-nut",
    "title": "UPS + NUT: Turn Battery Runtime into a Safe Server Shutdown",
    "sourceTitle": "How to protect your home server from power outages using NUT",
    "sourceDate": "April 26, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-protect-your-home-server-from-power-outages-using-nut",
    "category": "Self-Hosting",
    "tags": [
      "ups",
      "nut",
      "self-hosting",
      "linux",
      "automation"
    ],
    "playlist": "Self-Hosted Systems",
    "readTime": "7 min read",
    "description": "Set up Network UPS Tools on Ubuntu or Debian: detect a USB UPS, configure upsd and upsmon, shut down other hosts, and test the shutdown safely.",
    "intro": "A UPS only buys time. Network UPS Tools (NUT) turns that time into a controlled shutdown, so a long outage ends with services stopped cleanly instead of a hard power loss and a corrupted database.",
    "answer": "Install [[nut]], detect the UPS with [[nut-scanner -U]], define it in [[ups.conf]], set [[MODE=netserver]] (or [[standalone]]) in [[nut.conf]], add an [[upsmon primary]] user in [[upsd.users]], and point [[upsmon.conf]] at it with a [[SHUTDOWNCMD]]. Check status with [[upsc]] and test before the first real outage.",
    "banner": "/blog/imported-how-to-protect-your-home-server-from-power-outages-using-nut.svg",
    "bannerAlt": "Original StackShade diagram for UPS + NUT: Turn Battery Runtime into a Safe Server Shutdown",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. How NUT turns battery time into a shutdown",
        "blocks": [
          {
            "type": "p",
            "text": "NUT is split into three layers, and knowing which one does what makes every config file make sense."
          },
          {
            "type": "flow",
            "nodes": [
              "UPS over USB",
              "Driver",
              "upsd :3493",
              "upsmon",
              "Shutdown"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**Driver** (for example [[usbhid-ups]], [[blazer_usb]], [[nutdrv_qx]]): talks the UPS's protocol and turns it into standard variables such as [[ups.status]], [[battery.charge]], and [[battery.runtime]]. Configured in [[ups.conf]].",
              "**upsd**: the data server. It reads from the driver and serves the variables on TCP port 3493. Configured in [[upsd.conf]] (where to listen) and [[upsd.users]] (who may connect).",
              "**upsmon**: the policy engine. It watches a UPS through upsd and runs [[SHUTDOWNCMD]] when the UPS is on battery and low ([[OB LB]]) or when a forced shutdown ([[FSD]]) is raised. Configured in [[upsmon.conf]]."
            ]
          },
          {
            "type": "p",
            "text": "The machine connected to the UPS by USB runs all three and is the **primary**. Other machines on the same UPS run only upsmon as **secondaries** and connect over the network. When power runs low, the primary sets FSD, waits for secondaries to shut down, then shuts down itself and can tell the UPS to cut output so everything restarts cleanly when mains returns."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "primary and secondary in NUT 2.8",
            "text": "NUT 2.8 renamed master/slave to primary/secondary in [[upsmon.conf]] and [[upsd.users]]. Ubuntu 24.04 ships NUT 2.8.1 and Debian 12 ships 2.8.0, so use the new names; the old ones still work but are deprecated."
          }
        ]
      },
      {
        "heading": "2. Install NUT and detect the UPS",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Install and scan for USB UPS devices",
            "code": "sudo apt update\nsudo apt install nut\n\nlsusb                 # the UPS should appear here\nsudo nut-scanner -U   # prints a ready-made ups.conf section"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "Example nut-scanner output",
            "code": "[nutdev1]\n\tdriver = \"usbhid-ups\"\n\tport = \"auto\"\n\tvendorid = \"0764\"\n\tproductid = \"0501\"\n\tbus = \"001\""
          },
          {
            "type": "p",
            "text": "If nut-scanner finds nothing, unplug and replug the USB cable after installation so the udev rules shipped by the package apply, then try again. Check the NUT hardware compatibility list for your model; cheap units often need [[nutdrv_qx]] or [[blazer_usb]] instead of [[usbhid-ups]]."
          }
        ]
      },
      {
        "heading": "3. Configure the driver and the data server",
        "blocks": [
          {
            "type": "p",
            "text": "All files live in [[/etc/nut/]]. The package ships them full of comments; back them up once before editing with [[sudo cp -a /etc/nut /etc/nut.orig]]."
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/nut.conf",
            "code": "# standalone: UPS, upsd and upsmon on this host only\n# netserver:  same, plus other hosts connect over the network\nMODE=netserver"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/ups.conf",
            "code": "maxretry = 3\n\n[homeups]\n    driver = usbhid-ups\n    port = auto\n    desc = \"Home server UPS\"\n    # Optional: if you have several UPSes, pin by ID from nut-scanner\n    # vendorid = 0764\n    # productid = 0501"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/upsd.conf",
            "code": "LISTEN 127.0.0.1 3493\n# Add this only for MODE=netserver, using the server's LAN address\nLISTEN <server-ip> 3493"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/upsd.users",
            "code": "[upsmon_local]\n    password = CHANGE_ME_LOCAL\n    upsmon primary\n\n[upsmon_remote]\n    password = CHANGE_ME_REMOTE\n    upsmon secondary"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Protect upsd.users and port 3493",
            "text": "Use long random passwords and keep [[upsd.users]] readable only by root and the nut group ([[sudo chown root:nut /etc/nut/upsd.users]] then [[sudo chmod 640 /etc/nut/upsd.users]]). NUT traffic is plaintext by default, and anyone with primary credentials can trigger a shutdown, so never expose 3493 to the internet. Allow it only from your LAN, for example [[sudo ufw allow from 192.168.1.0/24 to any port 3493 proto tcp]]."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Start the driver and server, then read the UPS",
            "code": "# Regenerate driver units from ups.conf, then (re)start the driver and server\nsudo systemctl restart nut-driver-enumerator.service\nsudo systemctl restart nut-driver@homeups.service\nsudo systemctl restart nut-server.service\n\nupsc -l                      # list UPS names\nupsc homeups@localhost       # all variables\nupsc homeups ups.status      # OL = online, OB = on battery, LB = low battery"
          },
          {
            "type": "p",
            "text": "On NUT 2.8 the packaging creates one [[nut-driver@homeups.service]] per section in [[ups.conf]]. If the driver will not start, run it in the foreground to see the error: [[sudo upsdrvctl -D start homeups]] (stop the service first)."
          }
        ]
      },
      {
        "heading": "4. Configure upsmon on the primary",
        "blocks": [
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/upsmon.conf (primary)",
            "code": "MONITOR homeups@localhost 1 upsmon_local CHANGE_ME_LOCAL primary\nMINSUPPLIES 1\nSHUTDOWNCMD \"/sbin/shutdown -h +0\"\n\n# Seconds to wait for secondaries to disconnect after FSD\nHOSTSYNC 15\n# Seconds after the last good poll before a UPS is considered dead\nDEADTIME 15\n\nNOTIFYFLAG ONBATT SYSLOG+WALL\nNOTIFYFLAG ONLINE SYSLOG+WALL\nNOTIFYFLAG LOWBATT SYSLOG+WALL"
          },
          {
            "type": "p",
            "text": "The [[1]] after the UPS name is the power value: how many of this host's power supplies that UPS feeds. Leave the [[POWERDOWNFLAG]] line from the packaged file in place; the shutdown scripts use that flag file to know they should tell the UPS to cut power at the end."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Start upsmon and confirm it connected",
            "code": "sudo systemctl restart nut-monitor.service\nsudo systemctl status nut-monitor.service --no-pager\njournalctl -u nut-monitor -n 20 --no-pager"
          },
          {
            "type": "p",
            "text": "You should see a line saying upsmon is communicating with the UPS. Then enable all units so they start at boot: [[sudo systemctl enable nut-server nut-monitor]]."
          }
        ]
      },
      {
        "heading": "5. Choose when to shut down",
        "blocks": [
          {
            "type": "p",
            "text": "By default upsmon shuts down when the UPS itself reports low battery. Many units raise LB late, at 10 to 20% charge or two minutes of runtime, which is too little for a server running databases or a NAS with spinning disks."
          },
          {
            "type": "bullets",
            "items": [
              "**Measure your shutdown time**: time a real shutdown with your heaviest services running, then add generous margin for a battery that has aged.",
              "**Raise the low-battery threshold** in the driver: set [[ignorelb]] with [[override.battery.charge.low]] and [[override.battery.runtime.low]] so NUT computes LB itself.",
              "**Or shut down after a fixed time on battery** with [[upssched]], which avoids relying on the UPS's runtime estimate entirely."
            ]
          },
          {
            "type": "code",
            "language": "ini",
            "title": "ups.conf: earlier low-battery trigger",
            "code": "[homeups]\n    driver = usbhid-ups\n    port = auto\n    ignorelb\n    override.battery.charge.low = 40\n    override.battery.runtime.low = 600"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "upsmon.conf additions for a timer-based shutdown",
            "code": "NOTIFYCMD /sbin/upssched\nNOTIFYFLAG ONBATT SYSLOG+WALL+EXEC\nNOTIFYFLAG ONLINE SYSLOG+WALL+EXEC"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/upssched.conf",
            "code": "CMDSCRIPT /etc/nut/upssched-cmd\nPIPEFN /run/nut/upssched.pipe\nLOCKFN /run/nut/upssched.lock\n\n# Shut down after 5 minutes on battery; cancel if power returns\nAT ONBATT * START-TIMER onbatt_shutdown 300\nAT ONLINE * CANCEL-TIMER onbatt_shutdown"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "/etc/nut/upssched-cmd (chmod 755)",
            "code": "#!/bin/sh\ncase \"$1\" in\n  onbatt_shutdown)\n    logger -t upssched \"On battery for 5 minutes, starting forced shutdown\"\n    /sbin/upsmon -c fsd\n    ;;\n  *)\n    logger -t upssched \"Unknown timer: $1\"\n    ;;\nesac"
          },
          {
            "type": "p",
            "text": "[[upsmon -c fsd]] raises a forced shutdown through the primary, so secondaries shut down first exactly as in a real low-battery event. Restart [[nut-server]] and [[nut-monitor]] after changing [[ups.conf]], [[upsmon.conf]], or [[upssched.conf]]."
          }
        ]
      },
      {
        "heading": "6. Add secondary machines",
        "blocks": [
          {
            "type": "p",
            "text": "Each other server powered by the same UPS needs only the client side. Allow port 3493 from its address on the primary first."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "On each secondary",
            "code": "sudo apt install nut-client"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/nut.conf (secondary)",
            "code": "MODE=netclient"
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/nut/upsmon.conf (secondary)",
            "code": "MONITOR homeups@<server-ip> 1 upsmon_remote CHANGE_ME_REMOTE secondary\nMINSUPPLIES 1\nSHUTDOWNCMD \"/sbin/shutdown -h +0\""
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Verify from the secondary",
            "code": "upsc homeups@<server-ip> ups.status\nsudo systemctl restart nut-monitor.service\njournalctl -u nut-monitor -n 20 --no-pager"
          },
          {
            "type": "p",
            "text": "Make sure the primary's [[HOSTSYNC]] gives secondaries enough time. The primary waits that many seconds for secondaries to log out after FSD before it shuts itself down. Machines that take long to stop, such as a hypervisor with VMs, should be secondaries with generous margins, or have their own earlier trigger."
          }
        ]
      },
      {
        "heading": "7. Test the whole chain before a real outage",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "With everything running, watch status on the primary: [[watch -n 2 upsc homeups ups.status]].",
              "Pull the UPS's wall plug (not the server's plug). Status should change from [[OL]] to [[OB DISCHRG]] within a few seconds, and logged-in users should get a wall message.",
              "Plug it back in and confirm the status returns to [[OL]] and, with upssched, that the timer was cancelled ([[journalctl -t upssched]]).",
              "In a maintenance window, run the full test: [[sudo upsmon -c fsd]] on the primary. Secondaries should power off first, then the primary.",
              "Check that the UPS cut and restored output, and that each machine powers back on. Set the BIOS option for AC power recovery to power on or last state, or the servers will stay off."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "A forced shutdown test is real",
            "text": "[[upsmon -c fsd]] powers off every machine on that UPS and may make the UPS switch its outlets off for a while. Stop critical work, warn other users, and make sure you have physical or out-of-band access before running it."
          },
          {
            "type": "p",
            "text": "Also confirm unattended recovery: power returning after a full shutdown should bring the UPS, then the primary, then the secondaries back without anyone pressing a button."
          }
        ]
      },
      {
        "heading": "8. Monitor it and keep it healthy",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Check [[battery.charge]], [[battery.runtime]], [[ups.load]], and [[input.voltage]] from [[upsc]] occasionally. A shrinking runtime at the same load means the battery is wearing out.",
              "Log values for trends with [[upslog]], or feed them to Prometheus with an exporter or to Home Assistant's NUT integration (use a read-only user without [[upsmon]] rights for dashboards).",
              "Replace sealed lead-acid UPS batteries every 3 to 5 years; many units have a self-test you can trigger with [[upscmd]] if the driver supports [[test.battery.start]].",
              "After a NUT or OS upgrade, recheck [[upsc]] and the nut-monitor logs; driver names and units occasionally change between major versions."
            ]
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "[[nut]] installed; UPS visible in [[lsusb]] and [[nut-scanner -U]].",
              "[[ups.conf]] section with the right driver; [[upsc homeups]] shows [[OL]].",
              "[[nut.conf]] MODE set to [[standalone]] or [[netserver]] (primary) and [[netclient]] (secondaries).",
              "[[upsd.conf]] listens on localhost, plus the LAN IP only if needed; port 3493 firewalled to the LAN.",
              "[[upsd.users]] has strong passwords, [[upsmon primary]] and [[upsmon secondary]] users, and mode 640 root:nut.",
              "[[upsmon.conf]] has the MONITOR line, [[SHUTDOWNCMD]], and sensible [[HOSTSYNC]].",
              "Shutdown trigger based on measured shutdown time ([[override.battery.*.low]] or upssched timer).",
              "Pulled the wall plug and saw [[OB]] then [[OL]]; ran a full [[upsmon -c fsd]] test in a maintenance window.",
              "BIOS set to power on after AC loss so machines come back automatically."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Is a UPS enough by itself?",
        "No. Without NUT or similar software the UPS runs until the battery is empty and then drops power, which is the hard power loss you wanted to avoid. You also still need backups, because a UPS does not protect against disk failure, mistakes, or ransomware."
      ],
      [
        "Can several servers share one UPS?",
        "Yes. The machine connected by USB runs the driver, upsd, and upsmon as primary, and the others run upsmon as secondaries over the network. On low battery the primary raises FSD, waits for secondaries to log out, and then shuts itself down."
      ],
      [
        "How should I choose the shutdown threshold?",
        "Time how long your slowest machine takes to shut down cleanly with all services running, then double it. Compare that with the UPS's runtime at your real load ([[upsc homeups battery.runtime]]). Set [[override.battery.runtime.low]] or an upssched timer so shutdown starts with that margin left."
      ],
      [
        "What is the difference between standalone and netserver?",
        "Both run the driver, upsd, and upsmon on the same host. [[netserver]] additionally means upsd is expected to listen on a network address so other hosts can monitor the UPS. The MODE value mostly controls which services the distribution's init scripts start; the actual listening address comes from [[upsd.conf]]."
      ],
      [
        "Why does upsc work but upsmon says access denied?",
        "upsc reads public data without logging in, but upsmon must authenticate with a user from [[upsd.users]]. Check that the username, password, and primary or secondary role in the MONITOR line match exactly, and restart [[nut-server]] after editing [[upsd.users]]. The journal for nut-server shows the rejected login."
      ],
      [
        "My UPS is not detected. What now?",
        "Replug the USB cable after installing NUT so the udev rules apply, and confirm it shows in [[lsusb]]. Look up the vendor and product ID on the NUT hardware compatibility list to find the right driver. Running [[sudo upsdrvctl -D start homeups]] prints detailed errors such as permission or protocol problems."
      ]
    ],
    "related": [
      "system-design-internals",
      "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-protect-your-home-server-from-power-outages-using-nut"
      ],
      [
        "Network UPS Tools",
        "https://networkupstools.org/docs/"
      ],
      [
        "Ubuntu Server docs",
        "https://documentation.ubuntu.com/server/"
      ],
      [
        "NUT man page: ups.conf",
        "https://networkupstools.org/docs/man/ups.conf.html"
      ],
      [
        "NUT man page: upsmon.conf",
        "https://networkupstools.org/docs/man/upsmon.conf.html"
      ],
      [
        "NUT man page: upsd.users",
        "https://networkupstools.org/docs/man/upsd.users.html"
      ],
      [
        "NUT man page: upssched",
        "https://networkupstools.org/docs/man/upssched.html"
      ],
      [
        "NUT hardware compatibility list",
        "https://networkupstools.org/stable-hcl.html"
      ]
    ]
  },
  {
    "slug": "how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite",
    "title": "Replace Font Awesome Icon Fonts with Build-Time SVGs in Vite",
    "sourceTitle": "How to replace Font Awesome with compile-time inline SVGs in Vite",
    "sourceDate": "September 16, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite",
    "category": "Frontend Performance",
    "tags": [
      "vite",
      "svg",
      "iconify",
      "unplugin-icons",
      "font-awesome",
      "performance"
    ],
    "playlist": "Modern Frontend Mechanics",
    "readTime": "7 min read",
    "description": "Replace Font Awesome's icon font with build-time SVG components in Vite using unplugin-icons and @iconify-json/fa6-solid, then measure the gain.",
    "intro": "Font Awesome's web font ships thousands of glyphs and a CSS rule for each, even when your interface uses a few dozen icons. Build-time SVG components ship only the icons you import, with no extra font request. This guide migrates a Vite project with unplugin-icons and measures the result.",
    "answer": "Install [[unplugin-icons]] and the [[@iconify-json/fa6-solid]] (plus regular or brands) collections, add [[Icons()]] to [[vite.config.ts]], replace [[<i class=\"fa-solid ...\">]] with imports like [[~icons/fa6-solid/house]], then remove the Font Awesome package and compare a production build.",
    "banner": "/blog/imported-how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite.svg",
    "bannerAlt": "Original StackShade diagram for Replace Font Awesome Icon Fonts with Build-Time SVGs in Vite",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. What an icon font actually costs",
        "blocks": [
          {
            "type": "p",
            "text": "The usual Font Awesome setup loads one CSS file plus one or more font files ([[fa-solid-900.woff2]], [[fa-regular-400.woff2]], [[fa-brands-400.woff2]]). The CSS defines a class for every icon in the set, and each font contains every glyph, even if your interface uses 25 of them. The browser must download the CSS, parse it, then fetch the fonts before any icon can paint."
          },
          {
            "type": "bullets",
            "items": [
              "**Wasted bytes:** thousands of unused glyphs and class rules ship to every visitor.",
              "**Late rendering:** icons appear only after the font arrives, so you see empty squares, invisible icons, or a flash while it loads.",
              "**Layout shift:** icon-sized boxes can change size when the font swaps in.",
              "**Accessibility quirks:** glyphs live in private-use Unicode code points, which some screen readers announce as garbage unless every icon has [[aria-hidden]]."
            ]
          },
          {
            "type": "p",
            "text": "Build-time SVG icons flip the model. Each icon you import becomes a tiny inline [[<svg>]] in your JavaScript bundle at compile time. Icons you never import never ship, and there is no separate font request to wait for."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "The goal is the right bytes, not \"SVG is always smaller\"",
            "text": "One inline SVG is usually a few hundred bytes. A page with hundreds of distinct icons can end up larger than a subset font. The win comes from shipping only the icons the UI references and removing a render-blocking font chain. Measure before and after."
          }
        ]
      },
      {
        "heading": "2. Measure the baseline",
        "blocks": [
          {
            "type": "p",
            "text": "Measure a production build, not the dev server. Vite's dev server serves unbundled modules and is not representative."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Build and inspect the current bundle",
            "code": "cd /path/to/project\nnpm run build\nnpx vite preview --port 4173\n\n# In another shell: list font and CSS assets and their sizes\nls -lh dist/assets | grep -Ei '\\.(woff2?|ttf|css)$'\n\n# Count how many distinct Font Awesome icons the source uses\nrg -o \"fa-[a-z0-9-]+\" src | sort -u | wc -l"
          },
          {
            "type": "bullets",
            "items": [
              "In DevTools Network, filter by Font and by CSS, disable cache, and record transfer sizes for the Font Awesome files.",
              "Run Lighthouse against the preview URL and note LCP, total byte weight, and any \"Ensure text remains visible during webfont load\" findings.",
              "Throttle to Slow 4G and watch for icons that appear late or shift layout."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Keep the numbers",
            "text": "Write down transfer size, request count, and LCP before you start. The comparison in section 7 is the only proof the migration helped."
          }
        ]
      },
      {
        "heading": "3. Install unplugin-icons and the Font Awesome collections",
        "blocks": [
          {
            "type": "p",
            "text": "**unplugin-icons** is a Vite (and Rollup, webpack, esbuild) plugin that turns imports like [[~icons/fa6-solid/house]] into framework components at build time. It reads icon data from Iconify JSON packages. Font Awesome 6 Free is published as three Iconify collections, so you can keep the same icon names your team already knows."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install the plugin and icon data",
            "code": "npm install -D unplugin-icons \\\n  @iconify-json/fa6-solid \\\n  @iconify-json/fa6-regular \\\n  @iconify-json/fa6-brands"
          },
          {
            "type": "p",
            "text": "Install only the collections you use. The [[@iconify/json]] package contains every Iconify set and is very large; it works, but per-collection [[@iconify-json/*]] packages keep [[node_modules]] small. The JSON data is only read at build time and never shipped to the browser."
          },
          {
            "type": "p",
            "text": "React projects also need the SVGR packages that unplugin-icons uses to compile JSX components. Vue 3 projects already have [[@vue/compiler-sfc]] from the Vue plugin."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "React only: JSX compiler dependencies",
            "code": "npm install -D @svgr/core @svgr/plugin-jsx"
          }
        ]
      },
      {
        "heading": "4. Configure Vite",
        "blocks": [
          {
            "type": "p",
            "text": "Add the plugin next to your framework plugin and tell it which compiler to use. The [[scale]] option sets the default size relative to font size; [[1]] makes an icon exactly [[1em]], which matches how icon fonts behaved."
          },
          {
            "type": "code",
            "language": "ts",
            "title": "vite.config.ts (Vue 3)",
            "code": "import { defineConfig } from 'vite'\nimport vue from '@vitejs/plugin-vue'\nimport Icons from 'unplugin-icons/vite'\n\nexport default defineConfig({\n  plugins: [\n    vue(),\n    Icons({ compiler: 'vue3', scale: 1 }),\n  ],\n})"
          },
          {
            "type": "code",
            "language": "ts",
            "title": "vite.config.ts (React)",
            "code": "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\nimport Icons from 'unplugin-icons/vite'\n\nexport default defineConfig({\n  plugins: [\n    react(),\n    Icons({ compiler: 'jsx', jsx: 'react', scale: 1 }),\n  ],\n})"
          },
          {
            "type": "p",
            "text": "For TypeScript, add the matching type declarations so [[~icons/...]] imports resolve in the editor."
          },
          {
            "type": "code",
            "language": "json",
            "title": "tsconfig.json (excerpt)",
            "code": "{\n  \"compilerOptions\": {\n    \"types\": [\"vite/client\", \"unplugin-icons/types/vue\"]\n  }\n}"
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Type package per framework",
            "text": "Use [[unplugin-icons/types/react]] for React, [[unplugin-icons/types/svelte]] for Svelte, and [[unplugin-icons/types/vue]] for Vue 3. If your project already sets a [[types]] array, add the entry rather than replacing the list."
          }
        ]
      },
      {
        "heading": "5. Replace icon classes with components",
        "blocks": [
          {
            "type": "p",
            "text": "Each icon is a default import. The path is [[~icons/<collection>/<icon-name>]], and the icon names match Font Awesome 6 names without the [[fa-]] prefix. Icons inherit [[currentColor]], so existing text color rules keep working."
          },
          {
            "type": "code",
            "language": "vue",
            "title": "Before and after in a Vue component",
            "code": "<!-- Before -->\n<button class=\"search-btn\">\n  <i class=\"fa-solid fa-magnifying-glass\" aria-hidden=\"true\"></i>\n  Search\n</button>\n\n<!-- After -->\n<script setup lang=\"ts\">\nimport IconSearch from '~icons/fa6-solid/magnifying-glass'\nimport IconGithub from '~icons/fa6-brands/github'\n</script>\n\n<template>\n  <button class=\"search-btn\">\n    <IconSearch aria-hidden=\"true\" />\n    Search\n  </button>\n  <a href=\"https://github.com/example/repo\" aria-label=\"GitHub repository\">\n    <IconGithub aria-hidden=\"true\" />\n  </a>\n</template>"
          },
          {
            "type": "code",
            "language": "tsx",
            "title": "React usage (Header.tsx)",
            "code": "import IconHouse from '~icons/fa6-solid/house'\nimport IconBars from '~icons/fa6-solid/bars'\n\nexport function Header() {\n  return (\n    <nav>\n      <a href=\"/\"><IconHouse aria-hidden=\"true\" /> Home</a>\n      <button type=\"button\" aria-label=\"Open menu\">\n        <IconBars aria-hidden=\"true\" />\n      </button>\n    </nav>\n  )\n}"
          },
          {
            "type": "bullets",
            "items": [
              "Decorative icons next to visible text get [[aria-hidden=\"true\"]].",
              "Icon-only buttons and links need an accessible name via [[aria-label]] or visually hidden text.",
              "Size icons with [[font-size]] on the parent, or set [[width]] and [[height]] in CSS. Remove old [[fa-lg]], [[fa-2x]], and [[fa-fw]] classes and replace them with your own utility classes.",
              "Some Font Awesome 5 names changed in version 6 (for example [[fa-search]] became [[magnifying-glass]] and [[fa-times]] became [[xmark]]). Check names on icon-sets.iconify.design if an import fails."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Auto-import for large codebases",
            "text": "In Vue, [[unplugin-vue-components]] with [[IconsResolver]] from [[unplugin-icons/resolver]] lets templates use [[<i-fa6-solid-house />]] without manual imports. It is convenient, but explicit imports are easier to grep and review during a migration."
          }
        ]
      },
      {
        "heading": "6. Alternative: local SVG files with vite-svg-loader or SVGR",
        "blocks": [
          {
            "type": "p",
            "text": "If your icons are custom SVG files from a designer rather than Font Awesome, import the files directly. For Vue, **vite-svg-loader** turns [[.svg]] imports into components. For React, **vite-plugin-svgr** does the same with a [[?react]] query suffix."
          },
          {
            "type": "code",
            "language": "ts",
            "title": "vite.config.ts (Vue with vite-svg-loader)",
            "code": "import { defineConfig } from 'vite'\nimport vue from '@vitejs/plugin-vue'\nimport svgLoader from 'vite-svg-loader'\n\nexport default defineConfig({\n  plugins: [vue(), svgLoader()],\n})"
          },
          {
            "type": "code",
            "language": "vue",
            "title": "Importing a local SVG as a component",
            "code": "<script setup lang=\"ts\">\nimport LogoIcon from '@/assets/icons/logo.svg?component'\nimport logoUrl from '@/assets/icons/logo.svg?url'\n</script>\n\n<template>\n  <LogoIcon aria-hidden=\"true\" />\n  <img :src=\"logoUrl\" alt=\"Example Inc.\" width=\"120\" height=\"32\" />\n</template>"
          },
          {
            "type": "p",
            "text": "unplugin-icons can also load a local folder of SVGs as a custom collection through its [[customCollections]] option with [[FileSystemIconLoader]] from [[unplugin-icons/loaders]], so Font Awesome and custom icons share one import style."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Sanitize untrusted SVG",
            "text": "Inline SVG is markup. Never inline SVG files uploaded by users without sanitizing them (for example with DOMPurify), because SVG can carry scripts and event handlers. Build-time imports from your own repository are fine."
          }
        ]
      },
      {
        "heading": "7. Remove Font Awesome and verify the result",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Find any remaining class-based icons: [[rg -n \"fa-(solid|regular|brands|[a-z])\" src index.html]]. Replace each hit.",
              "Delete the Font Awesome import, typically [[import '@fortawesome/fontawesome-free/css/all.min.css']] in [[main.ts]], or a [[<link>]] to a CDN in [[index.html]].",
              "Uninstall the package: [[npm uninstall @fortawesome/fontawesome-free]] (and any [[@fortawesome/*]] packages you used).",
              "Rebuild with [[npm run build]] and confirm no Font Awesome [[.woff2]] files remain in [[dist/assets]].",
              "Run the same Lighthouse and Network measurements as section 2 on [[vite preview]] and compare.",
              "Click through every page to confirm icons render at the right size and color."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Confirm the font is gone",
            "code": "npm run build\nls dist/assets | grep -Ei 'fa-|fontawesome' || echo \"no Font Awesome assets\"\nrg -l \"fontawesome|fa-solid\" dist || echo \"no references in build output\""
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Uninstall last",
            "text": "Remove the package only after the search in step 1 returns nothing. Uninstalling first breaks the build if any import remains, and missing class-based icons fail silently as empty [[<i>]] elements, which are easy to miss in review."
          }
        ]
      },
      {
        "heading": "8. Common problems",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**\"Cannot find module '~icons/...'\" in the editor:** the types entry is missing from [[tsconfig.json]]. The build may still work.",
              "**Build error that an icon was not found:** the name is wrong or the collection package is not installed. Look up the exact name in the Iconify icon browser.",
              "**React build fails on the icon import:** [[@svgr/core]] and [[@svgr/plugin-jsx]] are missing, or [[compiler: 'jsx']] with [[jsx: 'react']] is not set.",
              "**Icons look slightly too large:** the default [[scale]] is [[1.2]]. Set [[scale: 1]] to match icon-font sizing.",
              "**Icons do not take the text color:** something sets [[fill]] explicitly. Font Awesome icons from Iconify use [[currentColor]], so remove conflicting [[fill]] rules.",
              "**Bundle grew instead of shrinking:** you may render hundreds of distinct icons, or a large illustration is inlined. Keep big artwork as [[<img>]] files and inline only small UI icons."
            ]
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Baseline transfer size, request count, and LCP recorded from a production build.",
              "[[unplugin-icons]] and only the needed [[@iconify-json/fa6-*]] collections installed as dev dependencies.",
              "Vite plugin configured with the right [[compiler]] and [[scale: 1]].",
              "TypeScript types entry added for your framework.",
              "Every [[<i class=\"fa-...\">]] replaced with an imported component.",
              "Decorative icons have [[aria-hidden]]; icon-only controls have an accessible name.",
              "Font Awesome CSS import, CDN link, and package removed.",
              "No Font Awesome fonts in [[dist/assets]]; measurements repeated and compared."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Are inline SVGs always faster than an icon font?",
        "No. Each inline icon adds markup to your JavaScript or HTML, and an interface with hundreds of distinct icons can exceed a well-subset font. For typical apps using a few dozen icons, build-time SVGs remove a large font download and a render-blocking request chain, which is where the gain comes from."
      ],
      [
        "Does unplugin-icons ship the Iconify JSON to the browser?",
        "No. The [[@iconify-json/*]] packages are read by the plugin during the build and only the SVG data for imported icons ends up in the bundle. That is why they belong in [[devDependencies]]."
      ],
      [
        "Can I use Font Awesome Pro icons this way?",
        "Iconify only publishes the free Font Awesome sets. For Pro icons, use Font Awesome's official SVG packages under your license, or load the Pro SVG files you are licensed to use as a custom collection through [[FileSystemIconLoader]]."
      ],
      [
        "What about the official @fortawesome/vue-fontawesome or react-fontawesome packages?",
        "They also render SVG and support tree shaking when you import individual icon definitions. They add a small runtime component library. unplugin-icons compiles each icon into a plain component with no runtime, and works with any Iconify set, not just Font Awesome."
      ],
      [
        "Should every icon be inlined?",
        "Inline small UI icons that need to inherit color and size from text. Large illustrations, logos used at many sizes, or images that rarely change are better as separate [[.svg]] files loaded with [[<img>]], so the browser can cache them independently of your JavaScript."
      ],
      [
        "Does this work with Vite 5 and Vite 6?",
        "Yes. unplugin-icons is a standard Vite plugin and works across current Vite versions. Keep the plugin updated alongside Vite and check its changelog when you upgrade major versions."
      ]
    ],
    "related": [
      "how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance",
      "nextjs-server-components",
      "how-to-enforce-code-quality-locally-using-pre-commit-hooks"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite"
      ],
      [
        "unplugin-icons",
        "https://github.com/unplugin/unplugin-icons"
      ],
      [
        "Iconify",
        "https://iconify.design/"
      ],
      [
        "Vite",
        "https://vite.dev/guide/"
      ],
      [
        "Iconify icon sets browser",
        "https://icon-sets.iconify.design/"
      ],
      [
        "vite-svg-loader",
        "https://github.com/jpkleemans/vite-svg-loader"
      ],
      [
        "vite-plugin-svgr",
        "https://github.com/pd4d10/vite-plugin-svgr"
      ],
      [
        "Vite: building for production",
        "https://vite.dev/guide/build"
      ],
      [
        "MDN: aria-hidden",
        "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-hidden"
      ]
    ]
  },
  {
    "slug": "how-to-self-host-and-securely-manage-meilisearch",
    "title": "Self-Host Meilisearch Safely: Production Mode, systemd, API Keys, and Backups",
    "sourceTitle": "How to self-host and securely manage Meilisearch",
    "sourceDate": "March 21, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-self-host-and-securely-manage-meilisearch",
    "category": "Search Infrastructure",
    "tags": [
      "meilisearch",
      "self-hosting",
      "search",
      "systemd",
      "security"
    ],
    "playlist": "Self-Hosted Systems",
    "readTime": "9 min read",
    "description": "Run Meilisearch on Linux with a master key, production mode, a loopback bind, a hardened systemd unit, scoped API keys, and tested dumps.",
    "intro": "Meilisearch gives you fast, typo-tolerant search with very little setup, but a default install is a development setup. This guide turns it into a private service: production mode, a strong master key, a loopback-only bind, a sandboxed systemd unit, scoped API keys, and backups you have actually restored.",
    "answer": "Install a pinned binary, run it as a dedicated user under systemd with [[env = \"production\"]], a master key of at least 16 bytes, and [[http_addr = \"127.0.0.1:7700\"]]. Let your backend call it with scoped API keys, and back it up with [[POST /dumps]] or snapshots unless a re-index is fast.",
    "banner": "/blog/imported-how-to-self-host-and-securely-manage-meilisearch.svg",
    "bannerAlt": "Original StackShade diagram for Self-Host Meilisearch Safely: Private Search, systemd, and Backups",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Decide whether you need a search engine",
        "blocks": [
          {
            "type": "p",
            "text": "Meilisearch is a separate process with its own storage, its own API, and its own upgrade cycle. Before adding it, check whether your primary database already covers the need. Exact filters, sorting by a column, and simple prefix matches are usually fine in PostgreSQL or SQLite. Meilisearch earns its place when users type free text and expect typo tolerance, relevance ranking, highlighting, and fast faceted filtering as they type."
          },
          {
            "type": "bullets",
            "items": [
              "**Exact filters and reports**: SQL with proper indexes is usually enough.",
              "**Typo-tolerant search-as-you-type**: a search engine like Meilisearch is a good fit.",
              "**Heavy log analytics or aggregations over billions of rows**: look at Elasticsearch, OpenSearch, or an analytical database instead.",
              "**Small app with a few thousand rows**: PostgreSQL full-text search or [[pg_trgm]] may be simpler to run than another service."
            ]
          },
          {
            "type": "p",
            "text": "Treat Meilisearch as a derived index. Your primary database stays the source of truth, and your application pushes changes into Meilisearch. That one decision shapes everything else in this guide: security (only the backend writes), backups (can you rebuild from the database?), and upgrades (dump and re-import, or re-index)."
          },
          {
            "type": "flow",
            "nodes": [
              "Browser",
              "Your API",
              "Meilisearch",
              "Index on disk"
            ]
          }
        ]
      },
      {
        "heading": "2. Install the binary and create a service account",
        "blocks": [
          {
            "type": "p",
            "text": "Meilisearch ships as a single static binary. Download a specific release from GitHub so you know which version you run, then put it in [[/usr/local/bin]]. Check the releases page for the current version and replace the version number below."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install a pinned Meilisearch release",
            "code": "MEILI_VERSION=v1.58.0   # replace with the release you have tested\ncurl -fL -o meilisearch \\\n  \"https://github.com/meilisearch/meilisearch/releases/download/${MEILI_VERSION}/meilisearch-linux-amd64\"\nchmod +x meilisearch\nsudo mv meilisearch /usr/local/bin/meilisearch\nmeilisearch --version"
          },
          {
            "type": "p",
            "text": "Run the service as an unprivileged system user with no login shell. If the process is ever compromised, the attacker gets that user's permissions, not yours and not root's. Give it one data directory and nothing else."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Service account and directories",
            "code": "sudo useradd --system --home-dir /var/lib/meilisearch --shell /usr/sbin/nologin meilisearch\nsudo mkdir -p /var/lib/meilisearch/{data,dumps,snapshots}\nsudo chown -R meilisearch:meilisearch /var/lib/meilisearch\nsudo chmod 750 /var/lib/meilisearch"
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "ARM servers",
            "text": "On ARM64 machines download the [[meilisearch-linux-aarch64]] asset instead. The official installer script ([[curl -L https://install.meilisearch.com | sh]]) also works, but it fetches the latest release, which makes upgrades less deliberate."
          }
        ]
      },
      {
        "heading": "3. Configure production mode and the master key",
        "blocks": [
          {
            "type": "p",
            "text": "Meilisearch reads settings from command-line flags, environment variables, or a TOML config file. A config file at [[/etc/meilisearch.toml]] keeps everything in one place. Two settings matter most: [[env = \"production\"]] and a strong [[master_key]]. In production mode Meilisearch refuses to start without a master key of at least 16 bytes, and it disables the built-in search preview page."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Generate a master key",
            "code": "openssl rand -base64 32"
          },
          {
            "type": "code",
            "language": "toml",
            "title": "/etc/meilisearch.toml",
            "code": "env = \"production\"\nmaster_key = \"YOUR_MASTER_KEY\"\nhttp_addr = \"127.0.0.1:7700\"\ndb_path = \"/var/lib/meilisearch/data\"\ndump_dir = \"/var/lib/meilisearch/dumps\"\nsnapshot_dir = \"/var/lib/meilisearch/snapshots\"\nschedule_snapshot = 86400\nno_analytics = true"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Lock down the config file",
            "code": "sudo chown root:meilisearch /etc/meilisearch.toml\nsudo chmod 640 /etc/meilisearch.toml"
          },
          {
            "type": "p",
            "text": "[[http_addr = \"127.0.0.1:7700\"]] binds the HTTP API to loopback only, so nothing outside the machine can reach it. If your app runs on another host, bind to a private network address (for example a WireGuard or VPC IP) rather than [[0.0.0.0]]."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not bind to 0.0.0.0 on a public server",
            "text": "Binding to every interface puts the API on the internet. The master key still protects it, but you are then relying on one secret and on Meilisearch itself being free of bugs. Keep it on loopback or a private network, and add a firewall rule that denies port 7700 from the outside as a second layer."
          }
        ]
      },
      {
        "heading": "4. Run it under systemd",
        "blocks": [
          {
            "type": "p",
            "text": "A systemd unit starts Meilisearch at boot, restarts it on crashes, and lets you add sandboxing. The hardening options below make most of the filesystem read-only for the process and allow writes only under [[/var/lib/meilisearch]]."
          },
          {
            "type": "code",
            "language": "ini",
            "title": "/etc/systemd/system/meilisearch.service",
            "code": "[Unit]\nDescription=Meilisearch\nAfter=network-online.target\nWants=network-online.target\n\n[Service]\nType=simple\nUser=meilisearch\nGroup=meilisearch\nWorkingDirectory=/var/lib/meilisearch\nExecStart=/usr/local/bin/meilisearch --config-file-path /etc/meilisearch.toml\nRestart=on-failure\nRestartSec=5\nLimitNOFILE=65535\n\nNoNewPrivileges=true\nPrivateTmp=true\nProtectSystem=strict\nProtectHome=true\nReadWritePaths=/var/lib/meilisearch\n\n[Install]\nWantedBy=multi-user.target"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable and verify",
            "code": "sudo systemctl daemon-reload\nsudo systemctl enable --now meilisearch\nsystemctl status meilisearch --no-pager\njournalctl -u meilisearch -n 50 --no-pager\ncurl -s http://127.0.0.1:7700/health\nss -ltnp | grep 7700"
          },
          {
            "type": "p",
            "text": "[[/health]] needs no key and should return [[{\"status\":\"available\"}]]. The [[ss]] output should show [[127.0.0.1:7700]], not [[0.0.0.0:7700]] or [[*:7700]]. If the service fails to start, the journal usually says why: a master key that is too short in production mode, a config path the service user cannot read, or a data directory owned by the wrong user."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Check what the process can touch",
            "text": "Run [[systemd-analyze security meilisearch]] to see an exposure score for the unit. It is a quick way to spot sandboxing options you have not set yet."
          }
        ]
      },
      {
        "heading": "5. Use API keys, not the master key",
        "blocks": [
          {
            "type": "p",
            "text": "The master key is an administrative secret. Its main job is to manage API keys through the [[/keys]] routes. When you set a master key, Meilisearch creates two default keys: a **Default Search API Key** (search only) and a **Default Admin API Key** (everything except key management). Your application should use those or, better, narrowly scoped keys you create yourself."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "List keys and create a scoped search key",
            "code": "export MEILI_MASTER_KEY='YOUR_MASTER_KEY'\n\ncurl -s http://127.0.0.1:7700/keys \\\n  -H \"Authorization: Bearer $MEILI_MASTER_KEY\"\n\ncurl -s -X POST http://127.0.0.1:7700/keys \\\n  -H \"Authorization: Bearer $MEILI_MASTER_KEY\" \\\n  -H 'Content-Type: application/json' \\\n  --data '{\n    \"description\": \"Backend search for products\",\n    \"actions\": [\"search\"],\n    \"indexes\": [\"products\"],\n    \"expiresAt\": null\n  }'"
          },
          {
            "type": "bullets",
            "items": [
              "**Backend indexing job**: a key with [[documents.add]], [[documents.delete]], [[indexes.create]], [[settings.update]] and [[tasks.get]] on the indexes it owns.",
              "**Backend search endpoint**: a key with only [[search]] on the indexes it queries.",
              "**Browser that queries Meilisearch directly**: only a search key, or a tenant token generated server-side when users must see different subsets of documents.",
              "**Master key**: stays on the server, in the config file and your secret manager. It never goes into application code or a frontend bundle."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Rotating a leaked key",
            "text": "If an API key leaks, delete it with [[DELETE /keys/<key-uid>]] and create a new one. If the master key leaks, change [[master_key]] in the config and restart. Changing the master key also regenerates the key values derived from it, so update every client after the restart."
          },
          {
            "type": "p",
            "text": "The safest default is still to keep Meilisearch completely private and let your API call it. Your backend authenticates the user, applies permission filters, limits [[limit]] and [[offset]], and only then sends [[POST /indexes/products/search]] with a search key."
          }
        ]
      },
      {
        "heading": "6. Index data and watch tasks",
        "blocks": [
          {
            "type": "p",
            "text": "Writes in Meilisearch are asynchronous. Adding documents or changing settings returns a task, and the work happens in the background. Your indexing code should check task status rather than assume success."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Add documents and check the task",
            "code": "export MEILI_ADMIN_KEY='YOUR_ADMIN_API_KEY'\n\ncurl -s -X POST 'http://127.0.0.1:7700/indexes/products/documents?primaryKey=id' \\\n  -H \"Authorization: Bearer $MEILI_ADMIN_KEY\" \\\n  -H 'Content-Type: application/json' \\\n  --data-binary @products.json\n\n# use the taskUid from the response\ncurl -s http://127.0.0.1:7700/tasks/TASK_UID \\\n  -H \"Authorization: Bearer $MEILI_ADMIN_KEY\""
          },
          {
            "type": "p",
            "text": "A task moves through [[enqueued]], [[processing]], and then [[succeeded]] or [[failed]]. Failed tasks include an error object, for example a missing primary key or an invalid document. Set [[filterableAttributes]] and [[sortableAttributes]] before your first large import, because changing them later forces a full re-index of that index."
          },
          {
            "type": "bullets",
            "items": [
              "Request bodies above the payload limit (100 MB by default, [[http_payload_size_limit]]) are rejected. Send large imports in batches.",
              "Indexing is memory and CPU heavy. On small VPS instances, cap it with [[max_indexing_memory]] and [[max_indexing_threads]] so search stays responsive.",
              "Watch disk usage. An index on disk can be several times larger than the raw JSON you sent."
            ]
          }
        ]
      },
      {
        "heading": "7. Back up with dumps and snapshots",
        "blocks": [
          {
            "type": "p",
            "text": "Start with one question: how long does a full re-index from the primary database take, and is that acceptable during an outage? If it takes minutes, re-indexing can be your recovery plan, as long as it is scripted and tested. If it takes hours, or the index holds data that exists nowhere else, you need backups."
          },
          {
            "type": "bullets",
            "items": [
              "**Dumps** export documents, settings, keys, and tasks into a portable [[.dump]] file. Create one with [[POST /dumps]]. Dumps are the supported way to move data between Meilisearch versions. Importing rebuilds the indexes, so it is slow on large datasets.",
              "**Snapshots** are an exact copy of the database files. Restoring is fast, but a snapshot only works with the same Meilisearch version that created it. Enable them with [[schedule_snapshot]] in the config: [[true]] uses the default daily interval, a number sets the interval in seconds. The config above takes one every 24 hours."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Create a dump and restore it",
            "code": "# create a dump (returns a task; the file lands in dump_dir)\ncurl -s -X POST http://127.0.0.1:7700/dumps \\\n  -H \"Authorization: Bearer $MEILI_ADMIN_KEY\"\nls -lh /var/lib/meilisearch/dumps/\n\n# restore into an empty database\nsudo systemctl stop meilisearch\nsudo -u meilisearch mv /var/lib/meilisearch/data /var/lib/meilisearch/data.old\nsudo -u meilisearch /usr/local/bin/meilisearch \\\n  --config-file-path /etc/meilisearch.toml \\\n  --import-dump /var/lib/meilisearch/dumps/YOUR_DUMP.dump\n# when the import finishes, stop it with Ctrl+C and start the service again\nsudo systemctl start meilisearch"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Import needs an empty database",
            "text": "Meilisearch refuses to import a dump or snapshot into a [[db_path]] that already has data. Move the old directory aside instead of deleting it, so you can roll back if the import fails."
          },
          {
            "type": "bullets",
            "items": [
              "Copy dumps and snapshots to storage on a different machine or provider. A backup on the same disk does not survive a disk failure.",
              "Keep several recovery points with a retention rule, for example daily for a week and weekly for a month.",
              "Test a restore on a scratch server at least once per Meilisearch upgrade. An untested backup is a guess."
            ]
          },
          {
            "type": "p",
            "text": "For upgrades, the classic path is: create a dump on the old version, stop the service, install the new binary, move the old data directory aside, and start the new version with [[--import-dump]]. Read the release notes first, since some releases offer faster upgrade paths and some change defaults."
          }
        ]
      },
      {
        "heading": "8. Expose it only when you must",
        "blocks": [
          {
            "type": "p",
            "text": "If a frontend has to query Meilisearch directly, put a reverse proxy with TLS in front of it instead of opening port 7700. The proxy terminates HTTPS, can rate limit, and can restrict which paths are reachable. Clients still need a search key or tenant token."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Nginx reverse proxy for search only",
            "code": "server {\n    listen 443 ssl;\n    server_name search.example.com;\n\n    ssl_certificate     /etc/letsencrypt/live/search.example.com/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/search.example.com/privkey.pem;\n\n    location ~ ^/indexes/[^/]+/search$ {\n        proxy_pass http://127.0.0.1:7700;\n        proxy_set_header Host $host;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    }\n\n    location / {\n        return 404;\n    }\n}"
          },
          {
            "type": "p",
            "text": "This only forwards search requests, so admin routes like [[/keys]], [[/dumps]], and document writes are not reachable from the internet even if a key leaks. Your backend keeps talking to [[127.0.0.1:7700]] directly for indexing."
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Binary pinned to a tested release in [[/usr/local/bin/meilisearch]].",
              "Dedicated [[meilisearch]] system user with [[nologin]] shell, owning only [[/var/lib/meilisearch]].",
              "[[env = \"production\"]] and a random master key of at least 16 bytes in a config file readable only by root and the service group.",
              "[[http_addr]] set to [[127.0.0.1:7700]] or a private address; [[ss -ltnp]] confirms it; firewall denies 7700 from outside.",
              "systemd unit enabled, with [[Restart=on-failure]] and sandboxing ([[ProtectSystem=strict]], [[ReadWritePaths]]).",
              "Application uses scoped API keys; the master key is never in code, logs, or the browser.",
              "Indexing code checks task status and handles [[failed]] tasks.",
              "A documented recovery path: scripted re-index, or dumps and snapshots copied off the server.",
              "A restore tested on a scratch machine, and a dump taken before every upgrade."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Should Meilisearch be reachable from the public internet?",
        "Usually not. Keep it on [[127.0.0.1]] or a private network and let your backend call it. If a frontend must query it directly, put a TLS reverse proxy in front that forwards only search routes, and give clients a search-only key or a tenant token."
      ],
      [
        "What is the difference between the master key and API keys?",
        "The master key is the root secret. It is used to create, list, and delete API keys through [[/keys]]. API keys carry specific actions and index scopes, so your application should use them instead of the master key. If an API key leaks you can delete just that key without restarting the server."
      ],
      [
        "Why does Meilisearch refuse to start in production mode?",
        "The most common cause is a missing or short master key: production mode requires one of at least 16 bytes. Other causes are a config file the service user cannot read, or a data directory owned by another user. [[journalctl -u meilisearch]] shows the exact error."
      ],
      [
        "Dumps or snapshots: which should I use?",
        "Use dumps for upgrades and for moving data between machines that may run different Meilisearch versions, because they are version-portable. Use snapshots for fast disaster recovery on the same version. Many setups schedule snapshots and also take a dump before every upgrade."
      ],
      [
        "Do I always need backups?",
        "Not if the index is fully derived from your database and a scripted re-index finishes within your acceptable downtime. Measure that time on production-sized data. If re-indexing takes hours, or the index holds data you cannot regenerate, back it up and copy the files off the server."
      ],
      [
        "Why run Meilisearch as a dedicated Linux user?",
        "It limits the damage if the process is compromised. The service can only read its config and write to its own data directory, and systemd sandboxing makes the rest of the filesystem read-only for it. Running it as root or as your login user gives an attacker far more to work with."
      ]
    ],
    "related": [
      "elasticsearch-change-heap-size",
      "how-to-configure-firewall-ufw-fail2ban-ubuntu",
      "how-to-protect-your-home-server-from-power-outages-using-nut"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-self-host-and-securely-manage-meilisearch"
      ],
      [
        "Meilisearch docs",
        "https://www.meilisearch.com/docs/"
      ],
      [
        "systemd",
        "https://www.freedesktop.org/wiki/Software/systemd/"
      ],
      [
        "Meilisearch: Running in production",
        "https://www.meilisearch.com/docs/guides/deployment/running_production"
      ],
      [
        "Meilisearch: Configure instance options",
        "https://www.meilisearch.com/docs/learn/self_hosted/configure_meilisearch_at_launch"
      ],
      [
        "Meilisearch: Securing your project",
        "https://www.meilisearch.com/docs/learn/security/basic_security"
      ],
      [
        "Meilisearch: Keys API reference",
        "https://www.meilisearch.com/docs/reference/api/keys"
      ],
      [
        "Meilisearch: Dumps API reference",
        "https://www.meilisearch.com/docs/reference/api/dump"
      ],
      [
        "Meilisearch releases",
        "https://github.com/meilisearch/meilisearch/releases"
      ],
      [
        "systemd.exec manual",
        "https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html"
      ]
    ]
  },
  {
    "slug": "how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance",
    "title": "Self-Host Google Fonts with Fontsource: Fewer External Requests, More Control",
    "sourceTitle": "How to self-host Google Fonts with Fontsource to improve web performance",
    "sourceDate": "September 6, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance",
    "category": "Web Performance",
    "tags": [
      "fonts",
      "fontsource",
      "css",
      "lighthouse",
      "frontend"
    ],
    "playlist": "Modern Frontend Mechanics",
    "readTime": "7 min read",
    "description": "Self-host Google Fonts with Fontsource: pick variable or static packages, import only used weights and subsets, preload safely, and verify in DevTools.",
    "intro": "A Google Fonts embed adds two third-party hosts to your critical rendering path and sends every visitor's IP address to Google. Fontsource packages the same open-source fonts as npm modules, so the files ship from your own origin with your build. This guide covers the migration, the loading details that matter, and how to verify it.",
    "answer": "Install [[@fontsource-variable/inter]] (or [[@fontsource/inter]] for static weights), import it in your entry file, set [[font-family: 'Inter Variable']] with a system fallback, remove the Google Fonts links, and confirm in the Network panel that fonts load from your origin.",
    "banner": "/blog/imported-how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance.svg",
    "bannerAlt": "Original StackShade diagram for Self-Host Google Fonts with Fontsource: Fewer External Requests, More Control",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why move fonts off the Google Fonts CDN",
        "blocks": [
          {
            "type": "flow",
            "nodes": [
              "HTML",
              "Google CSS",
              "gstatic font",
              "Text paint"
            ]
          },
          {
            "type": "p",
            "text": "A Google Fonts embed is a [[<link>]] to [[fonts.googleapis.com]]. The browser has to resolve that host, open a TLS connection, download a stylesheet, and only then learn the font URLs on a second host, [[fonts.gstatic.com]], which needs its own DNS lookup and connection. On a fast desktop this is barely visible. On a mobile network it can add hundreds of milliseconds before text renders in its final face."
          },
          {
            "type": "bullets",
            "items": [
              "**No shared cache benefit any more.** Browsers partition the HTTP cache by top-level site (Safari for years, Chrome since version 86), so a font cached on another site is not reused on yours.",
              "**Privacy.** Every visitor's IP address goes to a third party. A 2022 Munich regional court ruling found that embedding Google Fonts this way violated GDPR, which pushed many EU sites to self-host.",
              "**Control.** Self-hosted files ship with your deployment, use your cache headers, survive CDN outages, and simplify your Content Security Policy."
            ]
          },
          {
            "type": "p",
            "text": "**Fontsource** packages open-source fonts (including the Google Fonts catalog) as npm packages with ready-made CSS. Your bundler copies the font files into your build output, so they are served from your own origin."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Self-hosting is not automatically faster",
            "text": "If you self-host but ship more weights, more subsets, or serve files without long cache headers, you can end up slower than Google Fonts. The benefit comes from same-origin delivery plus loading only what you use. Measure before and after."
          }
        ]
      },
      {
        "heading": "2. Inventory what you use today",
        "blocks": [
          {
            "type": "p",
            "text": "Before installing anything, find every place fonts are loaded and list the families, weights, and styles the design actually renders."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Find remote font references",
            "code": "cd /path/to/project\nrg -n \"fonts.googleapis.com|fonts.gstatic.com\" --glob '!node_modules' .\nrg -n \"@import.*font|font-family\" src"
          },
          {
            "type": "bullets",
            "items": [
              "A typical embed URL such as [[family=Inter:wght@400;600;700]] tells you exactly which weights are loaded.",
              "Check whether italics are used anywhere. Each italic weight is another file.",
              "Note the scripts your content needs (Latin only, or also Cyrillic, Greek, Vietnamese).",
              "In DevTools Network, filter by Font, reload with cache disabled, and record the number of font requests and their total size."
            ]
          }
        ]
      },
      {
        "heading": "3. Install a Fontsource package: variable or static",
        "blocks": [
          {
            "type": "p",
            "text": "Fontsource publishes two kinds of packages. [[@fontsource-variable/<family>]] contains variable fonts, where one file covers a range of weights. [[@fontsource/<family>]] contains static fonts, one file per weight and style. Use the variable package when the family has a variable version and you need three or more weights."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install Inter",
            "code": "# Variable (one file covers weights 100-900)\nnpm install @fontsource-variable/inter\n\n# Or static (one file per weight)\nnpm install @fontsource/inter"
          },
          {
            "type": "code",
            "language": "ts",
            "title": "src/main.ts: variable import",
            "code": "// Default entry: the weight (wght) axis\nimport '@fontsource-variable/inter'\n// Equivalent explicit form:\n// import '@fontsource-variable/inter/wght.css'"
          },
          {
            "type": "code",
            "language": "ts",
            "title": "src/main.ts: static imports, only the weights you use",
            "code": "import '@fontsource/inter/400.css'\nimport '@fontsource/inter/600.css'\nimport '@fontsource/inter/700.css'\n// Italic, only if the design uses it:\n// import '@fontsource/inter/400-italic.css'"
          },
          {
            "type": "p",
            "text": "Then reference the family in CSS. Note the family names differ: variable packages register the font as [[Inter Variable]], static packages as [[Inter]]."
          },
          {
            "type": "code",
            "language": "css",
            "title": "Font stack with a system fallback",
            "code": ":root {\n  --font-sans: 'Inter Variable', 'Inter', system-ui, -apple-system,\n    'Segoe UI', Roboto, sans-serif;\n}\n\nbody {\n  font-family: var(--font-sans);\n}"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Check the package page",
            "text": "Each family's page on fontsource.org has an Install tab listing the exact import paths, available axes, weights, styles, and subsets for that family. Copy paths from there rather than guessing, since not every family has italics or a variable version."
          }
        ]
      },
      {
        "heading": "4. Subsets, unicode-range, and font-display",
        "blocks": [
          {
            "type": "p",
            "text": "Fontsource's CSS declares one [[@font-face]] per subset (for example [[latin]], [[latin-ext]], [[cyrillic]]) with a [[unicode-range]]. The browser downloads a subset file only when the page contains characters in that range, so an English page usually fetches only the Latin file even though the other files exist in your build."
          },
          {
            "type": "p",
            "text": "If you know you only need one subset, import it directly to keep the generated CSS smaller."
          },
          {
            "type": "code",
            "language": "ts",
            "title": "Subset-specific static import",
            "code": "import '@fontsource/inter/latin-400.css'\nimport '@fontsource/inter/latin-700.css'"
          },
          {
            "type": "p",
            "text": "Fontsource sets [[font-display: swap]] by default. The browser paints text immediately with the fallback font and swaps to Inter once it loads. That avoids invisible text, at the cost of a visible font swap. If you need a different value, such as [[optional]] for zero swap on slow connections, write your own [[@font-face]] rule pointing at the files in the package and skip the Fontsource CSS import."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not strip subsets your content needs",
            "text": "Importing only [[latin]] on a site with user names, product names, or translations in other scripts makes those characters fall back to a system font mid-word. Check real content, including user-generated text, before trimming subsets."
          }
        ]
      },
      {
        "heading": "5. Preload the critical font file (carefully)",
        "blocks": [
          {
            "type": "p",
            "text": "Fonts are discovered late: the browser only requests them after it parses CSS and finds text that uses them. A [[<link rel=\"preload\">]] starts the download earlier. With a bundler you cannot hard-code the URL because filenames are hashed, so import the file URL through Vite."
          },
          {
            "type": "code",
            "language": "ts",
            "title": "Preload from a Vite entry (src/main.ts)",
            "code": "import '@fontsource-variable/inter'\nimport interWoff2 from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'\n\nconst link = document.createElement('link')\nlink.rel = 'preload'\nlink.as = 'font'\nlink.type = 'font/woff2'\nlink.href = interWoff2\nlink.crossOrigin = 'anonymous'\ndocument.head.appendChild(link)"
          },
          {
            "type": "p",
            "text": "Injecting the preload from JavaScript helps less than a static tag in the HTML, because the script must run first. Frameworks with server rendering (Astro, Nuxt, SvelteKit, Remix) let you put the imported URL into a real [[<link>]] in the document head, which is the better option."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Preload mistakes cost bandwidth",
            "text": "Preload only the one or two files used above the fold, usually the Latin subset of the main weight. Preloading a subset or weight the page never uses downloads it anyway and competes with more important resources. Font preloads also require the [[crossorigin]] attribute even on the same origin, or the browser fetches the font twice."
          }
        ]
      },
      {
        "heading": "6. Reduce layout shift and cache the files",
        "blocks": [
          {
            "type": "p",
            "text": "With [[font-display: swap]], text first renders in the fallback and then reflows when Inter arrives. If the fallback has different metrics, lines rewrap and the page shifts. You can tune a fallback [[@font-face]] with [[size-adjust]], [[ascent-override]], [[descent-override]], and [[line-gap-override]] so it occupies nearly the same space. Tools such as fontaine and Capsize calculate those values for you."
          },
          {
            "type": "code",
            "language": "css",
            "title": "Metric-adjusted fallback (example values)",
            "code": "@font-face {\n  font-family: 'Inter Fallback';\n  src: local('Arial');\n  size-adjust: 107%;\n  ascent-override: 90%;\n  descent-override: 22%;\n  line-gap-override: 0%;\n}\n\n:root {\n  --font-sans: 'Inter Variable', 'Inter Fallback', system-ui, sans-serif;\n}"
          },
          {
            "type": "p",
            "text": "Font files built by Vite land in [[dist/assets/]] with content hashes in their names, so they can be cached for a year. Make sure your server sends long-lived headers for that directory."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Nginx: cache hashed assets",
            "code": "location /assets/ {\n    add_header Cache-Control \"public, max-age=31536000, immutable\";\n    try_files $uri =404;\n}"
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Next.js users",
            "text": "Next.js has [[next/font/google]], which downloads Google Fonts at build time and serves them from your own domain with automatic fallback metrics. In a Next.js app, prefer it over Fontsource unless you need a font that is only on Fontsource."
          }
        ]
      },
      {
        "heading": "7. Remove the old embed and verify",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "Delete the Google Fonts [[<link rel=\"preconnect\">]] and [[<link rel=\"stylesheet\">]] tags from [[index.html]] or your layout, and any [[@import url(https://fonts.googleapis.com/...)]] in CSS.",
              "Rerun [[rg -n \"fonts.googleapis.com|fonts.gstatic.com\" --glob '!node_modules' .]] and confirm it returns nothing.",
              "Build and preview the production output: [[npm run build]] then [[npx vite preview]].",
              "In DevTools Network, filter by Font. Every font request should come from your own origin and the count should match the weights you imported.",
              "In the console, run [[document.fonts.check('16px \"Inter Variable\"')]] after load. It returns true when the face is available.",
              "Run Lighthouse on the preview or deployed site and compare LCP, CLS, and total byte weight with your baseline."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Tighten your CSP",
            "text": "Once nothing loads from Google, remove [[fonts.googleapis.com]] from [[style-src]] and [[fonts.gstatic.com]] from [[font-src]] in your Content Security Policy. [[font-src 'self']] is enough for self-hosted fonts."
          },
          {
            "type": "bullets",
            "items": [
              "**Text renders in a system font:** the family name in CSS does not match the package ([[Inter Variable]] vs [[Inter]]), or the import is missing from the entry file.",
              "**Two sets of Inter files load:** both the variable and static packages are imported, or the old Google link is still present.",
              "**Font loads twice in Network:** a preload is missing [[crossorigin]], or the preloaded file differs from the one the CSS uses.",
              "**404 on font files in production:** the server or CDN does not serve [[.woff2]] from [[/assets/]], or a base path is misconfigured in [[vite.config.ts]]."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Every Google Fonts link and [[@import]] removed.",
              "One Fontsource package per family, variable or static, not both.",
              "Only the weights and styles the design uses are imported.",
              "Subsets cover all scripts in real content.",
              "CSS family name matches the package ([[Inter Variable]] for variable).",
              "System fallback stack defined; fallback metrics tuned if CLS matters.",
              "At most one or two critical files preloaded, with [[crossorigin]].",
              "Hashed font files served with long [[Cache-Control]] headers.",
              "CSP updated to drop Google font hosts.",
              "Network panel and Lighthouse checked on a production build."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does self-hosting always improve Lighthouse scores?",
        "Not automatically. It removes a cross-origin request chain, which often helps LCP on mobile, but the result depends on how many files you ship, cache headers, and layout shift from the font swap. Compare a production build before and after instead of assuming."
      ],
      [
        "Should I use @fontsource/inter or @fontsource-variable/inter?",
        "Use the variable package if you need several weights or smooth weight changes, because one file covers the whole range. If you use one or two weights, static files may total fewer bytes. Check the actual [[.woff2]] sizes for your subset in the Network panel."
      ],
      [
        "Why is my font not applying after the import?",
        "Most often the CSS uses the wrong family name. Variable packages register [[Inter Variable]] while static ones register [[Inter]]. Also confirm the import sits in a file that is part of your bundle entry, such as [[main.ts]] or the root layout."
      ],
      [
        "Does Fontsource handle font-display for me?",
        "Yes. Its CSS uses [[font-display: swap]], which shows fallback text immediately and swaps when the font loads. For a different strategy, write your own [[@font-face]] using the font files in the package."
      ],
      [
        "Is it legal to self-host Google Fonts?",
        "Fonts in the Google Fonts catalog are released under open licenses, mostly the SIL Open Font License, which allows redistribution and self-hosting. Fontsource keeps the license files in each package. Always check the license for any non-Google family you add."
      ],
      [
        "Can I keep Google Fonts as a fallback?",
        "You can, but that brings back the third-party request, privacy exposure, and CSP entries you removed. A system font stack is a better fallback because it needs no network request."
      ]
    ],
    "related": [
      "how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite",
      "http1-http2-http3",
      "nextjs-server-components"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance"
      ],
      [
        "Fontsource",
        "https://fontsource.org/docs/introduction"
      ],
      [
        "web.dev — web fonts",
        "https://web.dev/learn/performance/optimize-web-fonts"
      ],
      [
        "Fontsource: variable fonts",
        "https://fontsource.org/docs/getting-started/variable"
      ],
      [
        "Fontsource: Inter variable package",
        "https://fontsource.org/fonts/inter/install"
      ],
      [
        "MDN: font-display",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display"
      ],
      [
        "MDN: rel=preload",
        "https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/preload"
      ],
      [
        "MDN: size-adjust",
        "https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust"
      ],
      [
        "Next.js font optimization",
        "https://nextjs.org/docs/app/building-your-application/optimizing/fonts"
      ]
    ]
  },
  {
    "slug": "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
    "title": "Secure Ubuntu Server Setup: SSH Keys, Non-Root Access, and Recovery",
    "sourceTitle": "How to set up a secure cloud server with Ubuntu and SSH",
    "sourceDate": "January 18, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
    "category": "Server Security",
    "tags": [
      "ubuntu",
      "ssh",
      "devops",
      "security",
      "linux"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "8 min read",
    "description": "Harden a new Ubuntu 24.04 server: ed25519 keys, a sudo user, an sshd_config.d drop-in, sshd -t, ssh.socket port changes, and a tested recovery path.",
    "intro": "Most server compromises and most lockouts start at SSH. A sound baseline is a non-root sudo user that logs in with a key, password and root logins turned off, and a recovery path you have tested. This guide does that on Ubuntu 24.04, including the socket activation and config drop-in details that catch people out.",
    "answer": "Create a sudo user, install your ed25519 public key for it, and confirm a second session works. Then put [[PermitRootLogin no]] and [[PasswordAuthentication no]] in a low-numbered file in [[/etc/ssh/sshd_config.d/]], run [[sudo sshd -t]], restart ssh, and test again before closing your original session.",
    "banner": "/blog/imported-how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh.svg",
    "bannerAlt": "Original StackShade diagram for Secure Ubuntu Server Setup: SSH Keys, Non-Root Access, and Recovery",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Plan the recovery path first",
        "blocks": [
          {
            "type": "p",
            "text": "Every SSH hardening step can lock you out if it goes wrong. Before you change anything, make sure there is a way in that does not depend on SSH."
          },
          {
            "type": "bullets",
            "items": [
              "Find the provider's web or serial console and confirm you can log in through it. On many images this needs a user with a password, so set one for your admin user ([[sudo passwd <your-user>]]) even if SSH will be key-only.",
              "Record the server's public IPv4 and IPv6 addresses, region, and provider account.",
              "Take a snapshot if your provider supports it. Rolling back a snapshot is faster than debugging a broken sshd.",
              "Keep the session you are working in open until the very end. Test every change from a **second** terminal."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Never close your only working session",
            "text": "If a change breaks SSH, an already-open session usually keeps working, because existing connections are not affected by restarting the service. That open session is your fastest way to undo the change."
          }
        ]
      },
      {
        "heading": "2. Update the system and confirm automatic security updates",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Patch and check unattended upgrades",
            "code": "sudo apt update && sudo apt full-upgrade -y\ncat /etc/apt/apt.conf.d/20auto-upgrades     # both lines should be \"1\"\nsystemctl status unattended-upgrades --no-pager\n[ -f /var/run/reboot-required ] && echo \"Reboot needed\" && sudo reboot"
          },
          {
            "type": "p",
            "text": "Ubuntu Server installs [[unattended-upgrades]] and applies security updates daily by default. If [[20auto-upgrades]] is missing, run [[sudo dpkg-reconfigure -plow unattended-upgrades]]. Kernel updates still need a reboot, so check [[/var/run/reboot-required]] after big updates."
          }
        ]
      },
      {
        "heading": "3. Create an ed25519 key on your own machine",
        "blocks": [
          {
            "type": "p",
            "text": "Generate the key on your laptop or workstation, not on the server. The private key never leaves that machine. Only the [[.pub]] file goes to servers."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "On your local machine",
            "code": "ssh-keygen -t ed25519 -C \"<your-user>@laptop\"\n# Accept the default path (~/.ssh/id_ed25519) and set a passphrase\nls -l ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub"
          },
          {
            "type": "p",
            "text": "Ed25519 keys are short, fast, and supported by every current OpenSSH. Use a passphrase and let [[ssh-agent]] (or your OS keychain) cache it, so a stolen laptop disk does not equal a stolen server. If a service you connect to is very old and refuses ed25519, generate [[ssh-keygen -t rsa -b 4096]] for that one case."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Hardware keys",
            "text": "With a FIDO2 security key, [[ssh-keygen -t ed25519-sk]] creates a key whose private part stays on the token. Every login then requires a touch."
          }
        ]
      },
      {
        "heading": "4. Create a non-root admin user and install the key",
        "blocks": [
          {
            "type": "p",
            "text": "Cloud images usually let you in as [[root]] or as a default user like [[ubuntu]]. Create your own named admin account so actions are attributable and root login can be disabled."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "On the server (as root or the default user)",
            "code": "sudo adduser <your-user>\nsudo usermod -aG sudo <your-user>\ngroups <your-user>                # should list sudo"
          },
          {
            "type": "p",
            "text": "Then install your public key for the new user. From your local machine, [[ssh-copy-id]] does it in one step if password login still works. If the server only accepts keys, copy the key that is already authorized for the account you logged in with."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option A: from your local machine",
            "code": "ssh-copy-id -i ~/.ssh/id_ed25519.pub <your-user>@<server-ip>"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option B: on the server, reuse root's authorized key",
            "code": "sudo install -d -m 700 -o <your-user> -g <your-user> /home/<your-user>/.ssh\nsudo install -m 600 -o <your-user> -g <your-user> /root/.ssh/authorized_keys /home/<your-user>/.ssh/authorized_keys"
          },
          {
            "type": "p",
            "text": "On AWS and some other images, root's [[authorized_keys]] starts with a forced command that prints \"Please login as the user ubuntu\". In that case copy [[/home/ubuntu/.ssh/authorized_keys]] instead."
          },
          {
            "type": "p",
            "text": "Permissions matter. sshd ignores [[authorized_keys]] when the file or the [[.ssh]] directory is writable by others. The expected modes are 700 for [[~/.ssh]] and 600 for [[authorized_keys]], both owned by the user."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "From a second local terminal: test before going further",
            "code": "ssh -i ~/.ssh/id_ed25519 <your-user>@<server-ip>\nsudo -v && echo \"sudo works\""
          }
        ]
      },
      {
        "heading": "5. Disable root and password login with a drop-in",
        "blocks": [
          {
            "type": "p",
            "text": "Ubuntu's [[/etc/ssh/sshd_config]] starts with [[Include /etc/ssh/sshd_config.d/*.conf]]. Files are read in lexical order, and for most directives sshd uses the **first** value it sees. So a setting in a drop-in beats the same setting later in the main file, and [[01-hardening.conf]] beats [[50-cloud-init.conf]]."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Why your change may seem ignored",
            "text": "Many cloud images ship [[/etc/ssh/sshd_config.d/50-cloud-init.conf]] containing [[PasswordAuthentication yes]]. If you only edit the main sshd_config, that drop-in wins and passwords keep working. Use a file that sorts first, or fix the cloud-init file."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Create the drop-in",
            "code": "sudo tee /etc/ssh/sshd_config.d/01-hardening.conf >/dev/null <<'EOF'\nPermitRootLogin no\nPasswordAuthentication no\nKbdInteractiveAuthentication no\nPubkeyAuthentication yes\nAllowUsers <your-user>\nMaxAuthTries 4\nEOF\nls /etc/ssh/sshd_config.d/"
          },
          {
            "type": "p",
            "text": "[[AllowUsers]] is a strict allow list: any account not named cannot log in over SSH, including the default [[ubuntu]] user. Add every account that needs access, separated by spaces, or leave the line out."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Validate syntax and check effective settings",
            "code": "sudo sshd -t && echo \"config OK\"\nsudo sshd -T | grep -Ei '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication|allowusers|port) '"
          },
          {
            "type": "p",
            "text": "[[sshd -t]] checks syntax and exits non-zero on errors. [[sshd -T]] prints the effective configuration after all includes are merged, which is the only reliable way to see which value won."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Apply",
            "code": "sudo systemctl restart ssh"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Test before you log out",
            "text": "Restarting ssh keeps existing sessions alive, but new logins use the new rules. Open a fresh terminal and connect as [[<your-user>]] with your key. Also try [[ssh root@<server-ip>]] and [[ssh -o PubkeyAuthentication=no <your-user>@<server-ip>]]: both should be refused. Only then close the original session."
          }
        ]
      },
      {
        "heading": "6. Ubuntu 24.04 socket activation and changing the SSH port",
        "blocks": [
          {
            "type": "p",
            "text": "Since Ubuntu 22.10, SSH is socket-activated by default: systemd owns the listening socket ([[ssh.socket]]) and starts [[ssh.service]] when a connection arrives. Config directives like [[PermitRootLogin]] still come from sshd_config and apply after [[systemctl restart ssh]]. The listening **port and address** are different, because systemd, not sshd, opens the socket."
          },
          {
            "type": "p",
            "text": "On 24.04, a systemd generator reads [[Port]] and [[ListenAddress]] from sshd_config and its drop-ins and writes the socket's [[ListenStream]] settings. Restarting only [[ssh.service]] leaves sshd on the old port. You must regenerate the socket units and restart the socket."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Change the port on Ubuntu 24.04 (example: 2222)",
            "code": "# 1. Open the new port in the firewall FIRST\nsudo ufw allow 2222/tcp\n\n# 2. Listen on both ports during the switch (Port may appear more than once)\nprintf 'Port 22\nPort 2222\n' | sudo tee -a /etc/ssh/sshd_config.d/01-hardening.conf\nsudo sshd -t\n\n# 3. Regenerate socket config and restart the socket\nsudo systemctl daemon-reload\nsudo systemctl restart ssh.socket\n\n# 4. Confirm what is listening\nsudo ss -tlnp | grep 2222\nsystemctl status ssh.socket --no-pager"
          },
          {
            "type": "p",
            "text": "Test [[ssh -p 2222 <your-user>@<server-ip>]] from a second terminal, then delete the [[Port 22]] line, repeat the daemon-reload and socket restart, and remove the old firewall rule ([[sudo ufw delete allow OpenSSH]]). On Ubuntu 22.10 and 23.04, which lack the generator, you set the port with a socket override instead: [[sudo systemctl edit ssh.socket]] containing [[ListenStream=]] on one line (to clear the default) and [[ListenStream=2222]] on the next."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Open the firewall and provider rules first",
            "text": "If UFW or a cloud security group does not allow the new port before you restart the socket, the next connection attempt will time out. Keep port 22 allowed until the new port is proven to work."
          },
          {
            "type": "p",
            "text": "If you prefer the traditional model where sshd opens its own socket, switch back with [[sudo systemctl disable --now ssh.socket]] followed by [[sudo systemctl enable --now ssh.service]]. Then [[Port]] in sshd_config works with a normal [[systemctl restart ssh]]. Do this from a console session, since there is a brief moment with no listener."
          }
        ]
      },
      {
        "heading": "7. Client config, firewall, and recovery",
        "blocks": [
          {
            "type": "p",
            "text": "A client-side config entry saves typing and makes the key and port explicit."
          },
          {
            "type": "code",
            "language": "text",
            "title": "~/.ssh/config on your local machine",
            "code": "Host myserver\n    HostName <server-ip>\n    User <your-user>\n    Port 22\n    IdentityFile ~/.ssh/id_ed25519\n    IdentitiesOnly yes"
          },
          {
            "type": "p",
            "text": "Now [[ssh myserver]] connects with the right key. Next, enable a firewall with SSH allowed before [[ufw enable]] (see the UFW and Fail2Ban guide), and scan from outside with Nmap to confirm only the ports you expect are reachable."
          },
          {
            "type": "bullets",
            "items": [
              "**\"Permission denied (publickey)\"**: wrong key, wrong user, or bad permissions on [[~/.ssh]]. Run [[ssh -v]] locally and read [[sudo journalctl -u ssh -n 50]] on the server.",
              "**Connection refused or timeout after a port change**: socket not restarted, or the firewall does not allow the new port. Use the console and check [[ss -tlnp]].",
              "**Password login still works**: an earlier drop-in sets [[PasswordAuthentication yes]]. Check [[sshd -T]].",
              "**Lost your private key**: log in through the provider console (or add a key through the provider's dashboard or cloud-init), then add a new public key to [[authorized_keys]].",
              "**sshd will not start**: from the console run [[sudo sshd -t]] to see the line with the error, fix it, then restart."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Provider console access tested, snapshot taken, original session left open.",
              "System fully updated and unattended security upgrades active.",
              "Ed25519 key with a passphrase created locally; only the public key copied to the server.",
              "Named sudo user created and verified with key login from a second session.",
              "[[/etc/ssh/sshd_config.d/01-hardening.conf]] disables root and password login.",
              "[[sudo sshd -t]] passes and [[sudo sshd -T]] shows the intended values.",
              "[[sudo systemctl restart ssh]] applied; root and password logins confirmed refused.",
              "Port changes (if any) done with [[daemon-reload]] and [[restart ssh.socket]], firewall updated first.",
              "Firewall enabled with SSH allowed, and an external Nmap scan matches expectations."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Can I disable password login immediately?",
        "Only after key login works for your admin user in a separate session and you have console access as a fallback. Disabling passwords first is the most common way people lock themselves out. Make the change, run sshd -t, restart, and test from a new terminal before closing the old one."
      ],
      [
        "Why does my sshd_config change have no effect?",
        "Usually a drop-in in /etc/ssh/sshd_config.d/ sets the same directive earlier, and sshd keeps the first value it reads. Cloud images often include 50-cloud-init.conf with PasswordAuthentication yes. Run sudo sshd -T to see the effective value, then put your setting in a file that sorts first."
      ],
      [
        "Should I restart ssh or ssh.service or ssh.socket?",
        "For normal settings like PermitRootLogin, sudo systemctl restart ssh (the same unit as ssh.service) is enough. For Port or ListenAddress on Ubuntu 24.04, run sudo systemctl daemon-reload and then sudo systemctl restart ssh.socket, because systemd owns the listening socket."
      ],
      [
        "Is changing the SSH port worth it?",
        "It cuts down log noise from automated scanners but is not real security, because a port scan finds the new port quickly. Key-only login, no root login, a firewall, and Fail2Ban matter far more. If you change it, open the new port in every firewall layer before restarting the socket."
      ],
      [
        "Why avoid direct root login?",
        "Root is a known username on every Linux system, so it is the first target for guessing. A named sudo user makes attackers guess both the user and the key, records who did what in the logs, and requires an explicit sudo for privileged actions."
      ],
      [
        "What if I lose my private key?",
        "Log in through your provider's web or serial console, or use the provider's feature for resetting SSH keys, then add a new public key to ~/.ssh/authorized_keys. This is why you set a console password and test console access before hardening. Keep a second authorized key on another trusted device for the same reason."
      ]
    ],
    "related": [
      "how-to-configure-firewall-ufw-fail2ban-ubuntu",
      "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
      "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh"
      ],
      [
        "Ubuntu — OpenSSH",
        "https://documentation.ubuntu.com/server/how-to/security/openssh-server/"
      ],
      [
        "OpenSSH sshd_config",
        "https://man.openbsd.org/sshd_config"
      ],
      [
        "OpenSSH ssh-keygen manual",
        "https://man.openbsd.org/ssh-keygen"
      ],
      [
        "OpenSSH sshd manual",
        "https://man.openbsd.org/sshd"
      ],
      [
        "Ubuntu Discourse: SSHd now uses socket-based activation",
        "https://discourse.ubuntu.com/t/sshd-now-uses-socket-based-activation-ubuntu-22-10-and-later/30189"
      ],
      [
        "Launchpad bug 2069041: Port changes need daemon-reload on 24.04",
        "https://bugs.launchpad.net/ubuntu/+source/openssh/+bug/2069041"
      ]
    ]
  },
  {
    "slug": "how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers",
    "title": "Nginx Reverse Proxy for Vue + FastAPI: Routing, TLS, and Security Headers",
    "sourceTitle": "How to set up Nginx as a reverse proxy and configure security headers",
    "sourceDate": "March 16, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers",
    "category": "Reverse Proxy",
    "tags": [
      "nginx",
      "reverse-proxy",
      "security",
      "fastapi",
      "vue"
    ],
    "playlist": "Web Mechanics",
    "readTime": "9 min read",
    "description": "Run Nginx in front of Vue and FastAPI: proxy headers, the proxy_pass slash, add_header inheritance, HSTS, and a CSP rolled out in report-only mode.",
    "intro": "Nginx is the boundary where public HTTPS traffic meets a private FastAPI process and a static Vue build. This guide builds that boundary in order: routing, proxy headers, TLS, then security headers, with the inheritance and CSP traps that break real deployments.",
    "answer": "Serve [[dist/]] from Nginx, proxy [[/api/]] to FastAPI on [[127.0.0.1]] with [[Host]], [[X-Forwarded-For]] and [[X-Forwarded-Proto]] set, then add security headers from a snippet with [[always]], re-included in any location that has its own [[add_header]]. Roll out CSP in report-only mode and raise HSTS gradually.",
    "banner": "/blog/imported-how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers.svg",
    "bannerAlt": "Original StackShade diagram for Nginx Reverse Proxy for Vue + FastAPI: Routing, TLS, and Security Headers",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why put Nginx in front",
        "blocks": [
          {
            "type": "p",
            "text": "A reverse proxy is the one public process on the server. Browsers talk only to Nginx on ports 80 and 443; Nginx serves the Vue build straight from disk and forwards API calls to FastAPI on localhost. The backend port never appears in a URL and never needs a firewall rule."
          },
          {
            "type": "flow",
            "nodes": [
              "Browser",
              "Nginx :443",
              "Vue dist/",
              "FastAPI 127.0.0.1"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**One TLS endpoint**: certificates, redirects and HTTP/2 live in one place instead of inside the Python app.",
              "**Fast static delivery**: Nginx sends files with [[sendfile]] and handles thousands of idle keep-alive connections cheaply, which Python workers should not spend time on.",
              "**Same origin**: the frontend and [[/api/]] share one hostname, so you avoid CORS configuration entirely.",
              "**One place for policy**: security headers, body size limits, timeouts and rate limits apply to every response."
            ]
          },
          {
            "type": "p",
            "text": "The order matters. Get routing working and verified first, then add TLS, then add security headers one at a time. Adding a strict Content Security Policy before you know the app works makes it hard to tell a routing bug from a blocked script."
          }
        ]
      },
      {
        "heading": "2. Shared config: upstream, WebSocket map, rate limit",
        "blocks": [
          {
            "type": "p",
            "text": "Some directives are only valid in the [[http]] context. On Ubuntu and Debian, every file in [[/etc/nginx/conf.d/]] is included inside [[http { }]], so put them there. This assumes FastAPI is already running under Gunicorn or Uvicorn on [[127.0.0.1:8000]]."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/conf.d/app-upstream.conf",
            "code": "upstream fastapi {\n    server 127.0.0.1:8000;\n    keepalive 16;                 # reuse connections to the backend\n}\n\n# Pass WebSocket upgrades through; send an empty Connection header otherwise\nmap $http_upgrade $connection_upgrade {\n    default upgrade;\n    ''      '';\n}\n\n# 10 requests/second per client IP for the API\nlimit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;\n\nserver_tokens off;                # hide the Nginx version in headers and error pages"
          },
          {
            "type": "p",
            "text": "[[keepalive]] only works if Nginx speaks HTTP/1.1 to the backend and does not forward [[Connection: close]]. The default [[proxy_http_version]] is 1.0, which is why the location below sets it to 1.1 and uses the map for the [[Connection]] header."
          }
        ]
      },
      {
        "heading": "3. Route the frontend and the API",
        "blocks": [
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/app",
            "code": "server {\n    listen 80;\n    listen [::]:80;\n    server_name example.com;\n    return 301 https://example.com$request_uri;\n}\n\nserver {\n    listen 443 ssl;               # Nginx 1.24: \"listen 443 ssl http2;\"  1.25.1+: add \"http2 on;\"\n    listen [::]:443 ssl;\n    server_name example.com;\n\n    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;\n\n    root /srv/app/frontend/dist;\n    index index.html;\n    client_max_body_size 10m;\n\n    include snippets/security-headers.conf;\n    include snippets/csp.conf;\n\n    location /api/ {\n        limit_req zone=api burst=20 nodelay;\n\n        proxy_pass http://fastapi;                 # no URI: /api/... forwarded unchanged\n        proxy_http_version 1.1;\n        proxy_set_header Host              $host;\n        proxy_set_header X-Real-IP         $remote_addr;\n        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;\n        proxy_set_header Upgrade           $http_upgrade;\n        proxy_set_header Connection        $connection_upgrade;\n        proxy_read_timeout 60s;\n    }\n\n    location /assets/ {\n        include snippets/security-headers.conf;    # see section 5: add_header here drops the server-level ones\n        include snippets/csp.conf;\n        add_header Cache-Control \"public, max-age=31536000, immutable\" always;\n        try_files $uri =404;\n    }\n\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}"
          },
          {
            "type": "p",
            "text": "If you do not have a certificate yet, start with only the port 80 block serving the same locations, run [[sudo certbot --nginx -d example.com]], and then reshape the file as above. The [[try_files]] fallback returns [[index.html]] for client-side routes so Vue Router history mode survives a refresh."
          },
          {
            "type": "bullets",
            "items": [
              "[[Host $host]]: FastAPI sees the public hostname, not [[fastapi]] or [[127.0.0.1]]. Without it, redirects and absolute URLs point at the upstream name.",
              "[[X-Forwarded-For $proxy_add_x_forwarded_for]]: appends the client IP to any existing chain, which is what Uvicorn reads to set [[request.client.host]].",
              "[[X-Forwarded-Proto $scheme]]: tells the app the original request was HTTPS, so [[request.url_for()]] builds [[https://]] links and redirect-slashes do not downgrade to HTTP.",
              "Nginx does not pass the upstream's [[Server]] and [[Date]] headers by default, so [[server: uvicorn]] is not leaked to clients."
            ]
          }
        ]
      },
      {
        "heading": "4. The proxy_pass slash and the FastAPI side",
        "blocks": [
          {
            "type": "p",
            "text": "Whether [[proxy_pass]] has a URI part changes the path FastAPI receives. Pick one design and make the app match it."
          },
          {
            "type": "code",
            "language": "text",
            "title": "How the path is rewritten",
            "code": "location /api/ { proxy_pass http://fastapi; }     # /api/users -> /api/users\nlocation /api/ { proxy_pass http://fastapi/; }    # /api/users -> /users  (prefix replaced)"
          },
          {
            "type": "p",
            "text": "Keeping the prefix (no trailing slash) is simplest: declare routes under [[APIRouter(prefix=\"/api\")]] and the app behaves the same with or without Nginx. If you strip the prefix instead, start the app with [[--root-path /api]] (or [[FastAPI(root_path=\"/api\")]]) so the docs and generated URLs include it. Also note that [[location /api]] without a trailing slash would match [[/apiary]] too."
          },
          {
            "type": "p",
            "text": "On the app side, Uvicorn trusts [[X-Forwarded-*]] headers only from addresses in [[--forwarded-allow-ips]], which defaults to [[127.0.0.1]] (and proxy header support is on by default). Gunicorn has the same setting. With Nginx on the same host, the defaults are correct:"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Explicit proxy settings (same host)",
            "code": "# Uvicorn directly\nuvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers --forwarded-allow-ips 127.0.0.1\n\n# Gunicorn with Uvicorn workers\ngunicorn app.main:app -k uvicorn.workers.UvicornWorker -w 2 \\\n  --bind 127.0.0.1:8000 --forwarded-allow-ips 127.0.0.1"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Do not trust forwarded headers from everyone",
            "text": "[[--forwarded-allow-ips '*']] lets any client that can reach the app forge its IP and scheme. Only use it when the app is bound to a socket or address that nothing but the proxy can reach. Confirm the bind with [[sudo ss -tlnp | grep 8000]]: it must show [[127.0.0.1:8000]]."
          }
        ]
      },
      {
        "heading": "5. Security headers and the add_header inheritance trap",
        "blocks": [
          {
            "type": "p",
            "text": "Keep headers in a snippet so every location can include the same set. Each line uses [[always]], otherwise Nginx adds the header only to 200, 201, 204, 206, 301, 302, 303, 304, 307 and 308 responses and your error pages go out without them."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/snippets/security-headers.conf",
            "code": "add_header X-Content-Type-Options \"nosniff\" always;\nadd_header Referrer-Policy \"strict-origin-when-cross-origin\" always;\nadd_header X-Frame-Options \"DENY\" always;\nadd_header Permissions-Policy \"camera=(), microphone=(), geolocation=(), payment=()\" always;\nadd_header Cross-Origin-Opener-Policy \"same-origin\" always;\n# Start low; raise to 31536000 once HTTPS is stable everywhere (section 7)\nadd_header Strict-Transport-Security \"max-age=300\" always;"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Location add_header replaces, it does not merge",
            "text": "Nginx inherits [[add_header]] from the server block only into locations that define no [[add_header]] of their own. The [[location /assets/]] block above sets [[Cache-Control]], so without the two [[include]] lines it would serve JavaScript with none of the security headers. Repeat the includes in every location that adds a header."
          },
          {
            "type": "bullets",
            "items": [
              "[[X-Content-Type-Options: nosniff]] stops browsers guessing a script type from content.",
              "[[X-Frame-Options: DENY]] blocks your pages being framed (clickjacking). CSP [[frame-ancestors]] is the modern equivalent; send both for older browsers.",
              "[[Referrer-Policy]] keeps full URLs, which may contain tokens, from leaking to other sites.",
              "Skip [[X-XSS-Protection]]: the filter it controlled is gone from modern browsers, and enabling it could create issues in old ones."
            ]
          }
        ]
      },
      {
        "heading": "6. Content Security Policy without breaking the app",
        "blocks": [
          {
            "type": "p",
            "text": "CSP tells the browser which origins may supply scripts, styles, images, fonts and API connections. A default Vite production build loads only same-origin module scripts with no inline code, so a strict policy usually works, but third-party analytics, fonts, maps or UI libraries that inject [[<style>]] tags each need an explicit entry. Roll it out in report-only mode first."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/snippets/csp.conf (stage 1: report only)",
            "code": "add_header Content-Security-Policy-Report-Only \"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'\" always;"
          },
          {
            "type": "steps",
            "items": [
              "Deploy the report-only header, reload, and use every part of the app with DevTools open. Violations appear in the Console but nothing is blocked.",
              "Add each legitimate source you see, for example [[https://plausible.io]] to [[script-src]] and [[connect-src]], or [[https://fonts.gstatic.com]] to [[font-src]].",
              "Add [[style-src 'self' 'unsafe-inline']] only if a component library injects style tags and you cannot avoid it. Never add [[unsafe-inline]] to [[script-src]].",
              "When the console is clean, rename the header to [[Content-Security-Policy]] in the snippet, run [[sudo nginx -t]] and reload."
            ]
          },
          {
            "type": "p",
            "text": "FastAPI's Swagger UI is a special case: it is an HTML page with an inline script that loads its JS and CSS from [[cdn.jsdelivr.net]], so the strict policy blocks it. Either disable it in production with [[FastAPI(docs_url=None, redoc_url=None)]], or give it its own location with a looser policy. If routes live under [[/api]], set [[docs_url=\"/api/docs\"]] and [[openapi_url=\"/api/openapi.json\"]] so the docs go through the proxy."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Separate policy for the API docs page",
            "code": "location = /api/docs {\n    include snippets/security-headers.conf;    # repeat: this location has its own add_header\n    add_header Content-Security-Policy \"default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: https://fastapi.tiangolo.com; frame-ancestors 'none'\" always;\n    proxy_pass http://fastapi;\n    proxy_set_header Host $host;\n    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    proxy_set_header X-Forwarded-Proto $scheme;\n}"
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Headers on API responses",
            "text": "The server-level CSP also lands on JSON responses from [[/api/]]. That is harmless: browsers apply CSP to documents, not to data fetched by [[fetch()]]. You do not need a separate header set for the API."
          }
        ]
      },
      {
        "heading": "7. HSTS, TLS defaults and unknown hostnames",
        "blocks": [
          {
            "type": "p",
            "text": "[[Strict-Transport-Security]] tells browsers to use HTTPS for your domain for [[max-age]] seconds, even if the user types [[http://]]. A mistake is cached in every visitor's browser for that duration, so raise it in steps: 300 seconds, then a week, then a year once you have confirmed that every hostname, including subdomains, serves valid HTTPS."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "Final HSTS line (only after testing)",
            "code": "add_header Strict-Transport-Security \"max-age=31536000; includeSubDomains\" always;"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Preload is hard to undo",
            "text": "Adding [[preload]] and submitting to hstspreload.org bakes the domain into browser releases. Removing it takes months, during which any subdomain without HTTPS is unreachable. Only preload when every current and future subdomain will use HTTPS."
          },
          {
            "type": "p",
            "text": "For TLS settings, Certbot's [[/etc/letsencrypt/options-ssl-nginx.conf]] is a sound default (TLS 1.2 and 1.3 with modern ciphers). Mozilla's SSL Configuration Generator produces equivalent blocks if you manage certificates another way."
          },
          {
            "type": "p",
            "text": "Finally, catch requests for hostnames you do not serve, such as scanners hitting the bare IP. Without a default server, Nginx hands them to the first server block, which is your app."
          },
          {
            "type": "code",
            "language": "nginx",
            "title": "/etc/nginx/sites-available/00-default",
            "code": "# Remove the stock site first (sudo rm /etc/nginx/sites-enabled/default):\n# it also claims default_server on port 80 and nginx -t would fail.\n# Enable with: sudo ln -s /etc/nginx/sites-available/00-default /etc/nginx/sites-enabled/\nserver {\n    listen 80 default_server;\n    listen [::]:80 default_server;\n    listen 443 ssl default_server;\n    listen [::]:443 ssl default_server;\n    server_name _;\n    ssl_reject_handshake on;      # Nginx 1.19.4+: refuse TLS for unknown names, no cert needed\n    return 444;                   # close the connection without a response\n}"
          }
        ]
      },
      {
        "heading": "8. Validate and troubleshoot",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Test, reload, then check from outside",
            "code": "sudo nginx -t && sudo systemctl reload nginx\n\ncurl -I http://example.com                     # 301 to https\ncurl -sI https://example.com/ | grep -iE 'strict-transport|content-security|x-content-type|x-frame|referrer'\ncurl -sI https://example.com/assets/index-BMq3x7aZ.js | grep -iE 'cache-control|x-content-type'   # both present?\ncurl -s  https://example.com/api/health\ncurl -sI https://example.com/some/client/route  # 200, the SPA shell\n\nsudo ss -tlnp | grep -E ':80|:443|:8000'       # 8000 only on 127.0.0.1\ncurl -m 5 http://<server-ip>:8000/ || echo \"backend not public: good\"   # run from another machine"
          },
          {
            "type": "bullets",
            "items": [
              "**502 Bad Gateway**: the backend is not listening. Check [[sudo supervisorctl status]] or [[systemctl status api]] and [[/var/log/nginx/error.log]] for [[connect() failed (111: Connection refused)]].",
              "**504 Gateway Timeout**: the app took longer than [[proxy_read_timeout]]. Fix the slow endpoint or raise the timeout for that location only.",
              "**404 from FastAPI on every API call**: prefix mismatch. Compare the [[proxy_pass]] slash with your route prefix (section 4).",
              "**Redirect loop or http:// links from the API**: [[X-Forwarded-Proto]] is missing or the app does not trust it.",
              "**413 Request Entity Too Large**: uploads exceed [[client_max_body_size]] (default 1m).",
              "**Blank page after enabling CSP**: open the browser console; the violation message names the directive and the blocked URL.",
              "**Headers missing on some responses**: a location has its own [[add_header]] and lacks the [[include]]."
            ]
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "External scanners",
            "text": "After deploying, run the site through Mozilla HTTP Observatory or securityheaders.com. They check the headers as a browser sees them, which catches inheritance mistakes that reading the config misses."
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "steps",
            "items": [
              "FastAPI bound to [[127.0.0.1:8000]]; port 8000 unreachable from outside.",
              "Upstream, WebSocket map, rate limit zone and [[server_tokens off]] in [[conf.d]].",
              "[[proxy_set_header]] for [[Host]], [[X-Real-IP]], [[X-Forwarded-For]] and [[X-Forwarded-Proto]]; [[proxy_http_version 1.1]].",
              "[[proxy_pass]] slash matches the FastAPI route prefix or [[root_path]]; [[--forwarded-allow-ips]] limited to the proxy.",
              "Security headers in a snippet with [[always]], included at server level and in every location that adds its own header.",
              "CSP tested in report-only mode, then enforced; Swagger UI disabled or given its own policy.",
              "HSTS raised gradually; [[preload]] only with a deliberate decision.",
              "Default server rejects unknown hostnames; HTTP redirects to the canonical HTTPS host.",
              "[[sudo nginx -t]] before every reload; [[curl -sI]] checks confirm headers on HTML, assets and errors."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Why put FastAPI behind Nginx instead of exposing Uvicorn?",
        "Nginx gives you one public entry point for TLS, redirects, static files, body size limits, rate limits and headers. It also buffers slow clients so Python workers are not tied up by them. Uvicorn is a capable server, but this division keeps the app process simple and private."
      ],
      [
        "Should FastAPI bind to localhost?",
        "Yes, when Nginx runs on the same server. Binding to [[127.0.0.1]] means the API cannot be reached except through the proxy, so headers, limits and TLS can never be bypassed. If Nginx runs on another host, bind to a private interface and firewall it to that host only."
      ],
      [
        "What does the trailing slash on proxy_pass change?",
        "With a URI part, such as [[http://fastapi/]], Nginx replaces the matched location prefix with that URI, so [[/api/users]] becomes [[/users]]. Without one, the original path is forwarded unchanged. Choose deliberately and align FastAPI's router prefix or [[root_path]] with it."
      ],
      [
        "Why are my security headers missing on some responses?",
        "Either [[always]] is missing, so error responses are skipped, or a location defines its own [[add_header]] and therefore stops inheriting the server-level ones. Put the headers in a snippet, include it in each such location, and verify with [[curl -sI]] against an asset, a page and a 404."
      ],
      [
        "Is CSP mandatory?",
        "No, but it is the most effective defence against injected scripts when it is accurate. A wrong policy breaks the app, which is why report-only mode exists. Start strict for a Vite build, add only the sources you observe, and avoid [[unsafe-inline]] in [[script-src]]."
      ],
      [
        "Is HSTS risky?",
        "It is safe once HTTPS works on every hostname it covers, and it protects users from downgrade attacks. The risk is a long [[max-age]] or [[includeSubDomains]] set before a subdomain has a certificate, which makes that subdomain unreachable for returning visitors. Ramp up the max-age and treat preload as near-permanent."
      ],
      [
        "Do I still need X-Frame-Options if I set frame-ancestors?",
        "Modern browsers use CSP [[frame-ancestors]] and ignore [[X-Frame-Options]] when both are present. Sending both is cheap and covers older clients. Keep their values consistent, such as [[DENY]] and [[frame-ancestors 'none']]."
      ]
    ],
    "related": [
      "how-to-connect-a-custom-domain-and-secure-your-server-with-ssl",
      "how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx",
      "how-to-manually-deploy-a-vuejs-and-fastapi-application"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers"
      ],
      [
        "Nginx docs",
        "https://nginx.org/en/docs/"
      ],
      [
        "MDN — Content Security Policy",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP"
      ],
      [
        "Nginx proxy module",
        "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"
      ],
      [
        "Nginx headers module (add_header)",
        "https://nginx.org/en/docs/http/ngx_http_headers_module.html"
      ],
      [
        "Nginx upstream module",
        "https://nginx.org/en/docs/http/ngx_http_upstream_module.html"
      ],
      [
        "Nginx WebSocket proxying",
        "https://nginx.org/en/docs/http/websocket.html"
      ],
      [
        "Nginx limit_req module",
        "https://nginx.org/en/docs/http/ngx_http_limit_req_module.html"
      ],
      [
        "FastAPI: Behind a proxy",
        "https://fastapi.tiangolo.com/advanced/behind-a-proxy/"
      ],
      [
        "Uvicorn settings",
        "https://www.uvicorn.org/settings/"
      ],
      [
        "MDN: Strict-Transport-Security",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security"
      ],
      [
        "MDN: Content-Security-Policy-Report-Only",
        "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy-Report-Only"
      ],
      [
        "Mozilla SSL Configuration Generator",
        "https://ssl-config.mozilla.org/"
      ],
      [
        "HSTS preload list",
        "https://hstspreload.org/"
      ]
    ]
  },
  {
    "slug": "how-to-verify-your-server-firewall-rules-using-nmap",
    "title": "Nmap from the Outside: Verify Which Ports Your Server Actually Exposes",
    "sourceTitle": "How to verify your server firewall rules using nmap",
    "sourceDate": "April 25, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-verify-your-server-firewall-rules-using-nmap",
    "category": "Security Validation",
    "tags": [
      "nmap",
      "firewall",
      "networking",
      "security"
    ],
    "playlist": "Linux Operations, Without the Mystery",
    "readTime": "7 min read",
    "description": "Scan your own server from outside with Nmap: -Pn, SYN vs connect scans, full-port, UDP and IPv6 checks, reading filtered states, and finding Docker leaks.",
    "intro": "A firewall rule is a statement of intent. What actually matters is which ports another machine on the internet can reach. An Nmap scan from a separate network answers that, and it catches the gaps that ufw status cannot show, such as Docker-published ports and forgotten IPv6 listeners.",
    "answer": "From a machine outside your server's network, run [[sudo nmap -Pn -sS -p- <server-ip>]] against a host you own, then compare the open ports with the services you intend to expose. Repeat for UDP top ports and the IPv6 address, and investigate anything unexpected.",
    "banner": "/blog/imported-how-to-verify-your-server-firewall-rules-using-nmap.svg",
    "bannerAlt": "Original StackShade diagram for Nmap from the Outside: Verify Which Ports Your Server Actually Exposes",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why scan from the outside",
        "blocks": [
          {
            "type": "p",
            "text": "[[sudo ufw status]] shows the rules UFW manages. It does not show rules Docker inserted, a cloud security group in front of the VM, a service bound to IPv6 you forgot about, or a mistake in rule order. A scan from another network tests the result of all those layers together, which is what an attacker sees."
          },
          {
            "type": "bullets",
            "items": [
              "**Scan from outside**: another VPS at a different provider, a home connection, or a phone hotspot. Scanning from the server itself, or from a VM in the same private network, can bypass the cloud firewall and give a false sense of safety.",
              "**Compare two lists**: what the server listens on ([[sudo ss -tulpn]]) and what the outside can reach (Nmap). A listener that is not reachable is fine. A reachable port you did not expect is a finding.",
              "**Repeat after changes**: firewall edits, new containers, reverse-proxy changes, and OS upgrades."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Only scan hosts you own or are authorized to test",
            "text": "Port scanning systems without permission can breach provider terms, your employer's policy, or the law in some places. Scan your own servers, a lab, or [[scanme.nmap.org]], which the Nmap project provides for light testing. Check your cloud provider's acceptable use policy, and avoid scanning shared infrastructure such as a CDN's edge servers."
          }
        ]
      },
      {
        "heading": "2. Install Nmap and know what the defaults do",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "Install on the scanning machine",
            "code": "sudo apt update && sudo apt install -y nmap\nnmap --version"
          },
          {
            "type": "p",
            "text": "Nmap's defaults change depending on whether you run it as root, which explains many confusing results."
          },
          {
            "type": "bullets",
            "items": [
              "**As root** ([[sudo nmap]]): default TCP scan is a SYN scan ([[-sS]]). It sends a SYN and reads the reply without completing the handshake. Fast and accurate, and it needs raw sockets, which is why it requires root.",
              "**As a normal user**: Nmap falls back to a connect scan ([[-sT]]) using the operating system's normal [[connect()]] call. It works, is a bit slower, and the target logs complete connections.",
              "**Ports**: by default Nmap scans the 1,000 most common TCP ports, not all 65,535. Use [[-p-]] for all of them.",
              "**Host discovery**: before scanning, Nmap pings the host. A firewall that drops pings makes Nmap report \"Host seems down\" and skip it. [[-Pn]] skips discovery and scans anyway."
            ]
          }
        ]
      },
      {
        "heading": "3. Run the scans",
        "blocks": [
          {
            "type": "p",
            "text": "Start with a quick scan, then widen it. Replace [[<server-ip>]] with your server's public address. Use the IP, not a hostname that might resolve to a CDN or load balancer."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Core TCP scans",
            "code": "# Quick look at the top 1000 TCP ports\nsudo nmap -Pn <server-ip>\n\n# Every TCP port, with the reason for each state, no reverse DNS\nsudo nmap -Pn -sS -p- -n --reason <server-ip>\n\n# Identify what is running on the open ports\nsudo nmap -Pn -sV -p 22,80,443 <server-ip>"
          },
          {
            "type": "p",
            "text": "A full [[-p-]] scan against a host that drops packets can take several minutes, because Nmap waits for timeouts on every filtered port. [[-T4]] speeds it up on a reliable connection. Avoid [[-T5]] and [[--min-rate]] values in the thousands; they cause missed ports and look like an attack to your provider."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "UDP and IPv6",
            "code": "# UDP is slow; check the most common ports first\nsudo nmap -Pn -sU --top-ports 50 <server-ip>\n\n# IPv6 address (find it with: ip -6 addr show scope global, on the server)\nsudo nmap -6 -Pn -sS -p- <server-ipv6>"
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Do not skip IPv6",
            "text": "Many VMs get a public IPv6 address automatically. If UFW's IPv6 support is off or a service binds to [[::]], a port can be closed on IPv4 and wide open on IPv6. Your scanning machine needs IPv6 connectivity for this test."
          }
        ]
      },
      {
        "heading": "4. Read the port states",
        "blocks": [
          {
            "type": "p",
            "text": "Nmap reports each port as one of six states. The first three cover almost everything you will see against a firewalled server."
          },
          {
            "type": "bullets",
            "items": [
              "**open**: something accepted the connection. This should match your intended service list exactly.",
              "**closed**: the host answered with a TCP RST. The host is reachable and no firewall dropped the packet, but nothing listens there. With UFW, ports set to [[reject]] also appear closed.",
              "**filtered**: no reply, or an ICMP unreachable message. A firewall dropped the probe. With UFW's default deny incoming, most ports look like this, which is what you want.",
              "**unfiltered**: only from ACK scans ([[-sA]]); the port is reachable but its open or closed state is unknown.",
              "**open|filtered** and **closed|filtered**: Nmap cannot tell which. Common in UDP scans, where an open port often sends no reply at all."
            ]
          },
          {
            "type": "code",
            "language": "text",
            "title": "Example output (illustrative)",
            "code": "PORT    STATE    SERVICE REASON\n22/tcp  open     ssh     syn-ack ttl 52\n80/tcp  open     http    syn-ack ttl 52\n443/tcp open     https   syn-ack ttl 52\nNot shown: 65532 filtered tcp ports (no-response)"
          },
          {
            "type": "p",
            "text": "That is a clean result for a web server: three expected ports open, everything else silently dropped. If you see many ports [[closed]] instead of [[filtered]], the host has no firewall dropping traffic, and only the absence of listeners protects it."
          }
        ]
      },
      {
        "heading": "5. Compare with what the server listens on",
        "blocks": [
          {
            "type": "code",
            "language": "bash",
            "title": "On the server",
            "code": "sudo ss -tulpn                     # every listening TCP/UDP socket and its process\nsudo ufw status verbose\nsudo iptables -L DOCKER-USER -n 2>/dev/null; sudo iptables -t nat -L DOCKER -n 2>/dev/null"
          },
          {
            "type": "p",
            "text": "Look at the Local Address column. [[127.0.0.1:5432]] or an address on [[::1]] means localhost only, which cannot be reached from outside regardless of the firewall. [[0.0.0.0:8080]] or [[*:8080]] means all interfaces, so only the firewall stands between that service and the internet."
          },
          {
            "type": "flow",
            "nodes": [
              "ss: listening",
              "UFW + cloud FW",
              "nmap: reachable",
              "Match intent?"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**Listening on 0.0.0.0, filtered externally**: the firewall is doing its job. Consider binding the service to localhost anyway, as defense in depth.",
              "**Open externally, not allowed in UFW**: almost always a Docker published port ([[-p 8080:80]]). Docker's NAT rules forward the traffic before UFW sees it. Bind to [[127.0.0.1:8080:80]] or filter in the [[DOCKER-USER]] chain, then scan again.",
              "**Open externally, not in ss output**: the port may be answered by a load balancer or NAT device in front of the server, or you scanned the wrong IP.",
              "**Filtered externally but you expected open**: a cloud security group, provider firewall, or UFW rule is missing. Check each layer from the outside in."
            ]
          }
        ]
      },
      {
        "heading": "6. Save results and detect drift",
        "blocks": [
          {
            "type": "p",
            "text": "A single scan is a snapshot. Saving results lets you compare over time and notice when a deploy opened something new."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Save and compare scans",
            "code": "sudo nmap -Pn -sS -p- -oA scan-$(date +%F) <server-ip>\n# Creates scan-YYYY-MM-DD.nmap, .gnmap and .xml\n\nsudo apt install -y ndiff      # packaged separately on recent Ubuntu/Debian\nndiff scan-2026-11-01.xml scan-2026-11-29.xml"
          },
          {
            "type": "p",
            "text": "[[ndiff]] prints only the differences, such as a port that changed from filtered to open. Running the same scan on a schedule from a small external VM, and alerting when the diff is not empty, is a cheap form of exposure monitoring."
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Behind a CDN",
            "text": "If your domain is proxied by a CDN, scanning the hostname tests the CDN edge, not your server. Scan the origin IP directly. If the origin should only accept traffic from the CDN, the scan from your own network should show 80 and 443 as filtered."
          }
        ]
      },
      {
        "heading": "7. Common mistakes and how to fix them",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "**\"Host seems down\"**: the firewall drops ICMP and Nmap's other discovery probes. Add [[-Pn]].",
              "**\"You requested a scan type which requires root privileges\"**: you used [[-sS]], [[-sU]], or [[-O]] without sudo. Run with [[sudo]] or use [[-sT]].",
              "**Everything filtered, including SSH**: your scanning IP may be banned by Fail2Ban or rate-limited by [[ufw limit]]. Check [[sudo fail2ban-client status sshd]] on the server, and add your scanner to [[ignoreip]] if appropriate.",
              "**Results differ between runs**: packet loss or rate limiting. Slow down with [[-T3]] or add [[--max-retries 3]], and scan specific ports to confirm.",
              "**Scanning from the server itself**: traffic to your own public IP may never cross the cloud firewall, so ports look open that the internet cannot reach (or the reverse). Always use a separate network."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Target is a host you own or have written permission to test.",
              "Scan runs from a different network than the server.",
              "Full TCP scan done with [[sudo nmap -Pn -sS -p- <server-ip>]].",
              "UDP top ports and the IPv6 address scanned too.",
              "Every open port maps to a service you intend to expose; no surprises.",
              "Unexpected ports traced with [[sudo ss -tulpn]], including Docker-published ports.",
              "Fixes applied (bind to localhost, firewall rule, DOCKER-USER) and the scan repeated.",
              "Results saved with [[-oA]] and compared with [[ndiff]] after future changes."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Why scan externally instead of checking ufw status?",
        "ufw status only shows the rules UFW manages. It cannot show Docker's NAT rules, cloud firewall behavior, or IPv6 listeners outside its control. An external scan measures what the internet can actually reach, which is the thing you care about."
      ],
      [
        "What does -Pn do and when do I need it?",
        "It tells Nmap to skip host discovery and treat the target as online. Firewalled servers often drop pings, so without -Pn Nmap may decide the host is down and scan nothing. For your own server, which you know is up, -Pn is almost always the right choice."
      ],
      [
        "Why does -sS need root?",
        "A SYN scan crafts raw TCP packets and reads replies without finishing the handshake, which requires raw socket access. Without root, Nmap uses a connect scan (-sT) that relies on the normal operating system connect() call. Both find open TCP ports; SYN scans are faster and leave fewer log entries."
      ],
      [
        "What does filtered mean?",
        "Nmap got no response, or an ICMP unreachable error, so something dropped the probe. On a server with UFW default deny incoming, filtered is the expected state for every port you have not opened. It is a better result than closed, which shows the host answers but nothing is listening."
      ],
      [
        "Is it legal to scan my own cloud server?",
        "Scanning servers you own or control is a normal defensive practice, and most major cloud providers allow it for your own instances under their acceptable use policies. Check your provider's current policy, keep scan rates reasonable, and never scan addresses you do not control, including shared CDN or load balancer IPs."
      ],
      [
        "How often should I scan?",
        "After every firewall change, new container, or reverse-proxy change, plus on a regular schedule such as weekly. Saving results with -oA and comparing with ndiff turns the scan into a simple drift detector that flags newly opened ports."
      ]
    ],
    "related": [
      "how-to-configure-firewall-ufw-fail2ban-ubuntu",
      "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
      "how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-verify-your-server-firewall-rules-using-nmap"
      ],
      [
        "Nmap docs",
        "https://nmap.org/docs.html"
      ],
      [
        "Nmap reference guide",
        "https://nmap.org/book/man.html"
      ],
      [
        "Nmap: Port scanning basics (port states)",
        "https://nmap.org/book/man-port-scanning-basics.html"
      ],
      [
        "Nmap: Port scanning techniques",
        "https://nmap.org/book/man-port-scanning-techniques.html"
      ],
      [
        "Nmap: Host discovery",
        "https://nmap.org/book/man-host-discovery.html"
      ],
      [
        "Nmap: Legal issues",
        "https://nmap.org/book/legal-issues.html"
      ],
      [
        "Docker docs: Packet filtering and firewalls",
        "https://docs.docker.com/engine/network/packet-filtering-firewalls/"
      ]
    ]
  },
  {
    "slug": "how-to-warp-and-angle-your-designs-in-inkscape",
    "title": "Inkscape Perspective Mockups: Warp Logos and Text to Match Angled or Curved Surfaces",
    "sourceTitle": "How to place text and logos in perspective in Inkscape",
    "sourceDate": "January 31, 2026",
    "sourceUrl": "https://imadsaddik.com/blogs/how-to-warp-and-angle-your-designs-in-inkscape",
    "category": "Design Tools",
    "tags": [
      "inkscape",
      "svg",
      "perspective",
      "design",
      "mockups"
    ],
    "playlist": "Visual Design Systems",
    "readTime": "9 min read",
    "description": "Warp logos and text onto angled or curved mockup surfaces in Inkscape 1.x with the Perspective/Envelope and Envelope Deformation path effects.",
    "intro": "A logo only looks printed on a mockup when its shape follows the surface underneath. This guide shows how to trace the target surface in Inkscape 1.x, convert artwork to paths, and use the Perspective/Envelope and Envelope Deformation path effects to fit flat and curved faces.",
    "answer": "Convert text to paths, group the logo, and apply **Path > Path Effects > Perspective/Envelope** (Perspective mode) for flat faces, dragging its four handles onto the surface corners. For mugs, bottles, and other curves, use **Envelope Deformation** and bend the top and bottom paths into arcs.",
    "banner": "/blog/imported-how-to-warp-and-angle-your-designs-in-inkscape.svg",
    "bannerAlt": "Original StackShade diagram for Inkscape Perspective Mockups: Warp Logos and Text to Match Angled or Curved Surfaces",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why flat artwork looks fake on a mockup",
        "blocks": [
          {
            "type": "p",
            "text": "Put a flat logo on a photo of a tilted box or a mug and the eye spots it at once. Real surfaces recede. Edges that are parallel in the artwork converge in the photo, the far side looks smaller than the near side, and curved surfaces bend horizontal lines into arcs. A logo that ignores that geometry looks like a sticker on the screen, not print on the object."
          },
          {
            "type": "p",
            "text": "The fix is to make the artwork follow the surface. In Inkscape 1.x you do that with **Path Effects** (live path effects, or LPEs). They change the rendered shape of a path while keeping the original geometry editable underneath, so you can still adjust the logo after warping it."
          },
          {
            "type": "bullets",
            "items": [
              "**Flat surface seen at an angle** (box side, sign, laptop screen, poster on a wall): use the **Perspective/Envelope** effect in Perspective mode.",
              "**Gently curved or bulging surface** (mug, bottle label, pillow, flag): use **Envelope Deformation**, which lets each side of the box bend.",
              "**Strong arc along one direction** (text around a cylinder seen from the front): **Bend** or **Envelope Deformation** with curved top and bottom paths."
            ]
          },
          {
            "type": "flow",
            "nodes": [
              "Photo surface",
              "Guide outline",
              "Vector artwork",
              "Path effect",
              "Mockup"
            ]
          }
        ]
      },
      {
        "heading": "2. Prepare the document and the artwork",
        "blocks": [
          {
            "type": "p",
            "text": "Path effects work on paths and groups of paths. They do not work on live text, and they cannot bend raster images. So the preparation step is mostly about getting your artwork into vector paths while keeping an editable copy."
          },
          {
            "type": "steps",
            "items": [
              "Import the mockup photo with **File > Import** ([[Ctrl+I]]). Put it on its own layer, named for example [[photo]], and lock that layer so you do not move it by accident.",
              "Create a second layer, [[artwork]], above the photo. All warping happens here.",
              "Paste or import your logo. If it is an SVG, check it is vector: the Node tool ([[N]]) should show nodes, not a single image frame.",
              "For text, duplicate it first ([[Ctrl+D]]), hide the original in **Layers and Objects**, and keep it as your live-text backup.",
              "Select the duplicate and run **Path > Object to Path** ([[Shift+Ctrl+C]]). In Inkscape 1.x text becomes a group of letter paths.",
              "Group the whole logo ([[Ctrl+G]]) so one effect deforms everything together."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Raster logos",
            "text": "If your logo is only a PNG or JPG, path effects will not change it. Either get the vector source, or trace a simple flat logo with **Path > Trace Bitmap** and clean the result before warping. Photos and screenshots need a raster editor (see the FAQ)."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Check the font is gone",
            "text": "After Object to Path, open the **XML Editor** ([[Shift+Ctrl+X]]). The selected node should be an [[svg:g]] containing [[svg:path]] elements, not [[svg:text]]. That also means the mockup no longer depends on the font being installed."
          }
        ]
      },
      {
        "heading": "3. Trace the target surface",
        "blocks": [
          {
            "type": "p",
            "text": "Before warping anything, record where the artwork must land. Zoom in on the photo and use the Pen tool ([[B]]) to click once on each of the four corners of the flat face, then close the path. This guide outline is your reference: the warped logo's corners should sit on its nodes."
          },
          {
            "type": "bullets",
            "items": [
              "Pick corners of the printable area, not the outer edge of the object. Labels usually have margins.",
              "If a corner is hidden or rounded, extend the visible edges in your head (or with temporary lines) and place the node where they would meet.",
              "Give the outline a thin bright stroke and no fill so it stays visible over the photo.",
              "Turn on snapping ([[%]] toggles it) with snapping to nodes enabled, so effect handles click onto the outline corners."
            ]
          },
          {
            "type": "p",
            "text": "For curved surfaces, draw the outline with curves: the top and bottom edges of a label on a mug are arcs. Click-drag with the Pen tool to make curved segments, or draw straight lines and bend them with the Node tool afterward."
          }
        ]
      },
      {
        "heading": "4. Warp onto a flat face with Perspective/Envelope",
        "blocks": [
          {
            "type": "p",
            "text": "Perspective/Envelope maps the bounding box of your artwork onto any four-cornered shape. In Perspective mode it behaves like a real projection: lines stay straight, and the far side compresses the way it does in a photo."
          },
          {
            "type": "steps",
            "items": [
              "Select the grouped logo on the [[artwork]] layer.",
              "Open **Path > Path Effects** ([[Ctrl+&]], that is [[Shift+Ctrl+7]] on most layouts).",
              "Click the add button and choose **Perspective/Envelope**.",
              "In the effect settings, set the type to **Perspective**.",
              "Switch to the Node tool ([[N]]). Four diamond handles appear at the corners of the artwork.",
              "Drag each handle onto the matching corner of your guide outline. With snapping on they lock onto the nodes.",
              "Zoom in on each corner to confirm it lands exactly, then hide the guide outline and look at the result at normal size."
            ]
          },
          {
            "type": "p",
            "text": "If the artwork looks mirrored or folded after dragging, two handles were swapped, for example top-left dragged to the top-right corner. Put them back or undo ([[Ctrl+Z]]) and drag them in order. The original geometry is still there, so you can also edit the logo itself: enter the group and change paths, and the effect updates live."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Perspective versus envelope",
            "text": "Inside the same effect, the **Envelope deformation** type stretches the artwork between the four corners without true projection. On a strongly angled plane it looks subtly wrong, because the spacing does not shrink toward the far edge. Use Perspective for flat surfaces in photos."
          }
        ]
      },
      {
        "heading": "5. Bend onto curved surfaces with Envelope Deformation",
        "blocks": [
          {
            "type": "p",
            "text": "A plane cannot follow a cylinder. Envelope Deformation gives you four editable paths, one per side of the artwork's bounding box, and you can curve each of them. Bending the top and bottom edges into arcs is what makes a label look wrapped around a mug or bottle."
          },
          {
            "type": "steps",
            "items": [
              "Select the grouped artwork (remove any Perspective effect first, or start from a fresh duplicate).",
              "In **Path Effects**, add **Envelope Deformation**.",
              "Keep both **Enable top & bottom paths** and **Enable left & right paths** checked unless you only need one direction.",
              "With the Node tool, edit the side paths. Click a side's edit button in the effect panel if its handles are not shown.",
              "Drag the middle of the top edge down (or up, depending on camera angle) so it follows the rim of the object, and match the bottom edge to the base.",
              "Move the corner nodes onto your curved guide outline."
            ]
          },
          {
            "type": "bullets",
            "items": [
              "For a cylinder seen slightly from above, the top and bottom arcs curve the same way, with the bottom arc deeper because it is closer to the camera.",
              "Keep the side edges straight and vertical on a cylinder. Bending them adds a barrel effect that real mugs do not have.",
              "Use smooth nodes on the arcs. A cusp node in the middle of an arc creates a visible kink in letters that cross it.",
              "For one-directional arcs, the **Bend** effect is simpler: it bends artwork along a single editable path."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "When you need more control",
            "text": "**Lattice Deformation 2** puts a grid of control points over the artwork. It handles irregular shapes like a crumpled bag or a pillow, at the cost of more points to place by hand."
          }
        ]
      },
      {
        "heading": "6. Make it sit in the photo",
        "blocks": [
          {
            "type": "p",
            "text": "Correct geometry is most of the work. The rest is light and edges. A logo printed on a surface picks up the same shading and highlights as the surface."
          },
          {
            "type": "bullets",
            "items": [
              "**Clip to the surface**: draw a shape covering the visible part of the object, select it together with the artwork (shape on top), and use **Object > Clip > Set Clip**. This hides any part of the logo that would extend past an edge.",
              "**Add shading**: put a copy of the surface shape over the logo, fill it with a linear gradient from transparent to dark, and set its blend mode to **Multiply** in **Fill and Stroke** or **Layers and Objects**.",
              "**Reduce opacity slightly** (90 to 95%) for printed or screen-printed looks, so texture in the photo shows through.",
              "**Match softness**: if the photo is slightly blurred, add a very small blur in **Fill and Stroke** so the logo edges are not sharper than everything else."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Baking the effect is one-way",
            "text": "**Path > Object to Path** on an object with a path effect makes the warped shape permanent and drops the effect. You cannot adjust the handles afterwards. Do it only on a copy, and keep the version with the live effect in your working file."
          }
        ]
      },
      {
        "heading": "7. Export and verify",
        "blocks": [
          {
            "type": "p",
            "text": "Inkscape stores the warped result in each path's [[d]] attribute and keeps the original geometry in an [[inkscape:original-d]] attribute. Browsers and other viewers read [[d]], so a saved SVG renders warped even without baking. Bake (Object to Path) only when you want to strip editor data or hand the file to a tool that might re-apply effects."
          },
          {
            "type": "steps",
            "items": [
              "Hide the guide outline and any helper layers.",
              "Open **File > Export** ([[Shift+Ctrl+E]]), choose **Page** or **Selection**, set the DPI or pixel size, and export a PNG.",
              "Open the PNG in an image viewer at 100% and look at the corners and thin strokes.",
              "Check text is legible at the size the mockup will be used. Strong perspective makes far-side letters shrink fast.",
              "If you save the SVG for the web, save a copy as Plain SVG or Optimized SVG and open it in a browser to compare."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Quick export check from the command line",
            "code": "inkscape mockup.svg --export-type=png --export-dpi=150 --export-filename=mockup-check.png\nls -lh mockup-check.png"
          },
          {
            "type": "p",
            "text": "Common problems at this stage: a hairline gap between the clip and the logo (move the clip path slightly outside the surface edge), a blend mode that looks fine in Inkscape but different in another app (export a PNG for sharing), and a logo that still looks flat because the shading layer sits under the artwork instead of over it."
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Logo is vector, grouped, and text is converted with **Path > Object to Path**, with a hidden live-text backup.",
              "Photo on its own locked layer, artwork on a separate layer.",
              "Guide outline traced on the printable area of the surface, snapping to nodes enabled.",
              "Flat faces use **Perspective/Envelope** in Perspective mode; all four handles land on the outline corners.",
              "Curved faces use **Envelope Deformation**, **Bend**, or **Lattice Deformation 2**, with smooth nodes on arcs.",
              "Artwork clipped to the visible surface and shaded with a Multiply gradient.",
              "Live-effect version saved; baked copy made only if needed.",
              "PNG exported and checked at 100% and at final display size."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Why does Perspective fail on a cylinder?",
        "Perspective projects the artwork onto a flat plane, so every straight line stays straight. A label on a cylinder has curved top and bottom edges in the photo. Use Envelope Deformation and bend the top and bottom paths into arcs instead."
      ],
      [
        "Why can I not apply a path effect to my text?",
        "Path effects act on path data, and live text is a [[text]] element. Duplicate the text, keep the original hidden as a backup, and convert the copy with **Path > Object to Path** ([[Shift+Ctrl+C]]). Group the resulting letter paths and apply the effect to the group."
      ],
      [
        "Can I warp a screenshot or photo in Inkscape?",
        "Not with path effects. They change vector paths and leave raster images untouched. Warp the image in a raster editor such as GIMP (its Perspective transform tool works well), then import the result into Inkscape and place it like any other image."
      ],
      [
        "Will the warp show up correctly in a browser?",
        "Yes. Inkscape writes the warped geometry into the standard [[d]] attribute of each path, which every SVG renderer reads. The original shape is kept in Inkscape-only attributes that other software ignores. Converting with Object to Path removes those extras if you want a cleaner file."
      ],
      [
        "My artwork flipped or folded when I moved the handles. What happened?",
        "The corner handles were dragged to the wrong corners, so the mapping crossed over itself. Undo, or drag each handle back to its own corner in order: top-left, top-right, bottom-right, bottom-left. Snapping to the guide outline's nodes makes this hard to get wrong."
      ],
      [
        "Should I bake the effect before sending files to a client?",
        "For a PNG or JPG preview, no: the export already contains the final pixels. For an SVG that someone else will edit, baking with Object to Path prevents accidental changes to the effect and drops Inkscape-specific data. Keep your own working file with the live effect so you can adjust it later."
      ]
    ],
    "related": [
      "inkscape-clean-up-document",
      "how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/how-to-warp-and-angle-your-designs-in-inkscape"
      ],
      [
        "Inkscape documentation",
        "https://inkscape.org/doc/"
      ],
      [
        "Inkscape Beginners' Guide: Live Path Effects",
        "https://inkscape-manuals.readthedocs.io/en/latest/live-path-effects.html"
      ],
      [
        "Inkscape Beginners' Guide: Objects to Paths",
        "https://inkscape-manuals.readthedocs.io/en/latest/objects-to-paths.html"
      ],
      [
        "Inkscape Beginners' Guide: Clipping and Masking",
        "https://inkscape-manuals.readthedocs.io/en/latest/clipping-and-masking.html"
      ],
      [
        "Inkscape command line manual",
        "https://inkscape.org/doc/inkscape-man.html"
      ]
    ]
  },
  {
    "slug": "inkscape-clean-up-document",
    "title": "Clean Up Inkscape SVGs: Remove Hidden Data and Shrink Files Without Breaking Them",
    "sourceTitle": "How to remove hidden data from Inkscape files to reduce the file size",
    "sourceDate": "December 21, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/inkscape-clean-up-document",
    "category": "Design Optimization",
    "tags": [
      "inkscape",
      "svg",
      "optimization",
      "assets"
    ],
    "playlist": "Visual Design Systems",
    "readTime": "8 min read",
    "description": "Shrink Inkscape SVGs: find hidden objects and embedded images, run File > Clean Up Document, then save Plain or Optimized SVG (Scour) and compare.",
    "intro": "Inkscape files carry more than the visible artwork: orphaned gradients, hidden layers, embedded images, and editor metadata. This guide shows how to find each kind of baggage, remove it with Clean Up Document and manual cleanup, export a lean web copy, and check that nothing changed visually.",
    "answer": "Back up the master, delete hidden objects and unneeded embedded images, then run **File > Clean Up Document** to drop unused definitions. Publish a copy saved as **Plain SVG** or **Optimized SVG** (Scour), optionally run SVGO, and compare renders before replacing anything.",
    "banner": "/blog/imported-inkscape-clean-up-document.svg",
    "bannerAlt": "Original StackShade diagram for Clean Up Inkscape SVGs: Remove Hidden Baggage Without Breaking the Design",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. Why an Inkscape SVG gets bigger than it looks",
        "blocks": [
          {
            "type": "p",
            "text": "An SVG is an XML document, and Inkscape keeps a lot in it that never shows on the canvas. Delete a shape and its gradient can stay behind in [[<defs>]]. Hide a layer and every object in it is still saved. Paste a screenshot as a reference and Inkscape may embed it as base64 text that is a third larger than the original PNG. After a few rounds of edits, a logo that should be 8 KB can be 2 MB."
          },
          {
            "type": "bullets",
            "items": [
              "**Unused definitions**: gradients, patterns, markers, filters, and clip paths no longer referenced by any object.",
              "**Hidden or locked objects**: anything with [[display:none]], hidden layers, and reference images you forgot about.",
              "**Embedded raster images**: [[<image>]] elements with [[data:image/png;base64,...]] content. Usually the single biggest cause.",
              "**Objects off the page**: drafts and alternatives parked outside the page area are saved and, in many viewers, still rendered off-screen.",
              "**Editor data**: [[inkscape:]] and [[sodipodi:]] attributes, the [[sodipodi:namedview]] block, RDF metadata, and original path data kept by path effects.",
              "**Excess precision**: coordinates like [[143.27519843]] where three significant decimals would render the same."
            ]
          },
          {
            "type": "p",
            "text": "Each of these needs a different tool. **File > Clean Up Document** handles the first one. The rest need inspection, manual deletion, or an optimizing save. Mixing them up is how people end up with a file that is still huge, or a file that is small but broken."
          },
          {
            "type": "flow",
            "nodes": [
              "Back up source",
              "Inspect",
              "Clean",
              "Export web copy",
              "Compare"
            ]
          }
        ]
      },
      {
        "heading": "2. Keep the editable master safe",
        "blocks": [
          {
            "type": "p",
            "text": "Treat the Inkscape SVG as source code and the web SVG as a build artifact. You edit the master. You publish the optimized copy. Never optimize the only copy you have, because some cleanup steps remove things Inkscape needs for editing: layer names, guides, path-effect parameters, and text that was converted to paths."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Make a working copy before cleaning",
            "code": "cp logo.svg logo.master.svg\nls -lh logo.svg logo.master.svg"
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Optimized output is not a working file",
            "text": "Optimized SVG and SVGO can merge groups, drop IDs, and strip [[inkscape:]] attributes. Reopening that file in Inkscape still works, but layers become plain groups and live path effects are gone. Keep the master in version control or a backup folder, and generate web copies from it."
          }
        ]
      },
      {
        "heading": "3. Inspect what the file contains",
        "blocks": [
          {
            "type": "p",
            "text": "Start with the numbers. A few shell commands tell you where the bytes are before you touch anything in Inkscape."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Find the heavy parts of an SVG",
            "code": "# total size\nls -lh logo.svg\n\n# embedded raster images and their type\ngrep -o 'data:image/[a-z+]*;base64' logo.svg | sort | uniq -c\n\n# rough size of all base64 data in bytes\ngrep -o 'base64,[A-Za-z0-9+/=]*' logo.svg | wc -c\n\n# hidden objects and elements in <defs>\ngrep -c 'display:none' logo.svg\nxmllint --xpath 'count(//*[local-name()=\"defs\"]/*)' logo.svg"
          },
          {
            "type": "p",
            "text": "[[xmllint]] comes from the [[libxml2-utils]] package on Ubuntu and Debian. If the base64 count is close to the total file size, the problem is an embedded image, and no amount of path cleanup will help."
          },
          {
            "type": "p",
            "text": "Then inspect inside Inkscape:"
          },
          {
            "type": "bullets",
            "items": [
              "**Layers and Objects** ([[Shift+Ctrl+L]] in Inkscape 1.2 and later): expand every layer and look for closed-eye (hidden) and padlock (locked) entries.",
              "**Edit > XML Editor** ([[Shift+Ctrl+X]]): open [[svg:defs]] to see every definition, and click [[svg:image]] nodes to check whether their [[xlink:href]] or [[href]] starts with [[data:]] (embedded) or a file path (linked).",
              "**Edit > Find/Replace** ([[Ctrl+F]]): search by object type, for example only **Images**, with **Include hidden** and **Include locked** checked. This selects every image, including the ones you cannot see.",
              "**View > Zoom > Drawing** ([[4]]): zooms to everything in the document, which reveals objects parked far outside the page."
            ]
          }
        ]
      },
      {
        "heading": "4. Remove hidden and unneeded objects",
        "blocks": [
          {
            "type": "p",
            "text": "Clean Up Document does not delete hidden objects or embedded images, because they are still part of the drawing. You have to decide which ones go."
          },
          {
            "type": "steps",
            "items": [
              "Run **Object > Unhide All** and **Object > Unlock All** so nothing is invisible to selection tools.",
              "Look at what appeared. Reference images, old drafts, and duplicate copies of the logo are the usual finds.",
              "Use **Edit > Find/Replace** with **Include hidden** checked to select all images, then decide image by image whether each one belongs in the final artwork.",
              "Delete what you do not need. Delete entire layers you no longer use from **Layers and Objects**.",
              "Zoom to the drawing ([[4]]) and delete anything left outside the page area.",
              "Run **Edit > Resize Page to Selection** ([[Shift+Ctrl+R]]) only if you intend the page to fit the artwork exactly."
            ]
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Hidden does not always mean unused",
            "text": "Some files keep hidden objects on purpose: an alternate colour version, a dark-mode variant toggled by CSS, or source geometry for a path effect. Check with whoever owns the design before deleting them, and work on the copy."
          },
          {
            "type": "p",
            "text": "For images that must stay, reduce their weight instead of deleting them. Export the image at the size it is actually displayed, compress it (WebP or a properly sized PNG or JPEG), and re-import it. Or switch it to a linked image so the SVG references an external file rather than carrying its bytes."
          }
        ]
      },
      {
        "heading": "5. Run File > Clean Up Document",
        "blocks": [
          {
            "type": "p",
            "text": "With the drawing trimmed, open **File > Clean Up Document**. It removes definitions in [[<defs>]] that nothing references: leftover gradients, patterns, markers, filters, symbols, and clip paths. It runs immediately with no dialog, and the status bar reports how many unused definitions it removed."
          },
          {
            "type": "bullets",
            "items": [
              "Run it after deleting objects, not before. A gradient is only unused once the shape that used it is gone.",
              "Run it again after a second round of deletions. Removing one definition can orphan another one it pointed to (for example a gradient that references another gradient).",
              "If the status bar says no unused definitions were found, the size is coming from somewhere else: images, hidden objects, or precision."
            ]
          },
          {
            "type": "p",
            "text": "The same operation is available from the command line. Without an export option, [[--vacuum-defs]] rewrites the input file in place, so run it on a copy. Combined with [[--export-plain-svg]], only the exported file is affected."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Vacuum defs and export Plain SVG in one step",
            "code": "inkscape logo.master.svg --vacuum-defs --export-plain-svg --export-filename=logo.plain.svg\nls -lh logo.master.svg logo.plain.svg"
          }
        ]
      },
      {
        "heading": "6. Save a lean copy: Plain SVG or Optimized SVG",
        "blocks": [
          {
            "type": "p",
            "text": "Inkscape offers two SVG flavours besides its default. Use **File > Save a Copy** ([[Shift+Ctrl+Alt+S]]) so your open document stays the master."
          },
          {
            "type": "bullets",
            "items": [
              "**Plain SVG**: drops the [[inkscape:]] and [[sodipodi:]] namespaces and RDF metadata. It does not change geometry or merge anything, so it is the safe choice when other people will edit the file in other tools.",
              "**Optimized SVG**: runs the file through Scour. It can reduce coordinate precision, shorten colours, collapse groups, remove unused IDs, strip comments and metadata, and enable viewboxing. It produces the smallest Inkscape output, but it can change structure."
            ]
          },
          {
            "type": "p",
            "text": "Good starting settings for Optimized SVG in Inkscape 1.x:"
          },
          {
            "type": "bullets",
            "items": [
              "**Number of significant digits for coordinates**: 5 (the default). Lower values save bytes but can shift small details. Try 3 or 4 only for simple icons, and compare.",
              "**Shorten color values** and **Convert CSS attributes to XML attributes**: on.",
              "**Collapse groups**: on for icons, off if your CSS or JavaScript targets specific groups.",
              "**Keep editor data**: off for the web copy.",
              "**Remove metadata** and **Remove comments**: on.",
              "**Remove unused IDs**: on, unless code references IDs (sprites, animations, [[<use>]] links from outside the file).",
              "**Enable viewboxing**: on, so the SVG scales cleanly in CSS."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Optimized SVG needs Scour",
            "text": "If Inkscape reports that the output extension failed, the Scour Python module is missing. Distribution packages may ship it separately (on Ubuntu and Debian: [[sudo apt install python3-scour]]). The Flatpak and AppImage builds include it."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Same idea with the scour CLI",
            "code": "scour -i logo.plain.svg -o logo.scour.svg \\\n  --enable-viewboxing --enable-id-stripping \\\n  --enable-comment-stripping --shorten-ids --indent=none\nls -lh logo.plain.svg logo.scour.svg"
          }
        ]
      },
      {
        "heading": "7. Verify nothing broke, then optimize further",
        "blocks": [
          {
            "type": "p",
            "text": "A smaller file is only a win if it renders the same. Compare the master and the cleaned copy as images, then open the cleaned file in a browser, since that is where it will live."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Render both versions and compare pixels",
            "code": "inkscape logo.master.svg --export-type=png --export-dpi=96 --export-filename=a.png\ninkscape logo.scour.svg  --export-type=png --export-dpi=96 --export-filename=b.png\ncompare -metric AE a.png b.png diff.png   # ImageMagick; prints the number of differing pixels"
          },
          {
            "type": "p",
            "text": "A result of [[0]] or a handful of anti-aliasing pixels means the output matches. A large number means something changed: open [[diff.png]] to see where. Typical causes are reduced precision on small curves, a clip path or mask whose ID was removed, a filter that was dropped, or text that relied on a font the other machine lacks. For text, convert to paths in a copy with **Path > Object to Path** before export if the font will not be available."
          },
          {
            "type": "bullets",
            "items": [
              "For web delivery you can run SVGO on top: [[npx svgo logo.scour.svg -o logo.min.svg --multipass]]. Check the [[viewBox]] attribute survives and that inline styles your site depends on are still there.",
              "Measure what users download, not just file size. Servers usually send SVG with gzip or Brotli. [[gzip -9 -k logo.min.svg && ls -lh logo.min.svg*]] gives a realistic transfer size.",
              "Large SVGs with thousands of nodes also cost render time. If a traced illustration is still heavy, simplify paths (**Path > Simplify**, [[Ctrl+L]]) on the master and re-export, or ship a WebP instead."
            ]
          }
        ]
      },
      {
        "heading": "8. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Master copy saved and backed up before any cleanup.",
              "Sizes checked with [[ls -lh]], and base64 image data measured with [[grep]].",
              "Hidden, locked, and off-page objects reviewed with **Object > Unhide All**, **Unlock All**, and **Find/Replace** with hidden and locked included.",
              "Unneeded images and layers deleted; needed images resized, compressed, or linked.",
              "**File > Clean Up Document** run after deletions, and again until it finds nothing.",
              "Web copy saved with **Save a Copy** as Plain SVG or Optimized SVG, never over the master.",
              "Rendered output compared against the master, and the file opened in a browser.",
              "Optional SVGO pass done, [[viewBox]] and required IDs still present, transfer size measured with gzip."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Does Clean Up Document delete hidden objects?",
        "No. It only removes definitions in [[<defs>]] that nothing references, such as orphaned gradients, markers, filters, and patterns. Hidden layers, hidden objects, and embedded images stay in the file. Find those with **Find/Replace** (with Include hidden checked) or **Layers and Objects** and delete them yourself."
      ],
      [
        "Why is my small logo several megabytes?",
        "Almost always because of an embedded raster image, often a reference photo or a screenshot pasted in and later hidden. Run [[grep -o 'data:image/[a-z+]*;base64' logo.svg | sort | uniq -c]] to confirm. Delete the image, or replace it with a properly sized and compressed version."
      ],
      [
        "Should I save as Plain SVG or Optimized SVG?",
        "Use Plain SVG when someone will edit the file in another tool, because it only strips Inkscape namespaces and metadata. Use Optimized SVG for web delivery, where the smaller size matters more than structure. In both cases save a copy and keep the Inkscape SVG master."
      ],
      [
        "Can cleanup make the file look different?",
        "Clean Up Document itself should not, because it only removes unreferenced definitions. Optimized SVG and SVGO can, mainly through lower coordinate precision, collapsed groups, or removed IDs that CSS or scripts reference. Render both versions and compare before publishing."
      ],
      [
        "Does cleanup always shrink SVGs?",
        "No. A simple file drawn from scratch may have nothing unused, so Clean Up Document reports no changes. The bigger savings usually come from removing images and editor data and reducing precision, which is what Optimized SVG and SVGO do."
      ],
      [
        "Should I also run SVGO?",
        "Often, for files going on a website. Run it on the exported web copy, not the master, and check the [[viewBox]] and any IDs your code relies on are still there. Combining an Inkscape Optimized SVG export with an SVGO pass usually gives a small extra saving."
      ]
    ],
    "related": [
      "how-to-warp-and-angle-your-designs-in-inkscape",
      "how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/inkscape-clean-up-document"
      ],
      [
        "Inkscape docs",
        "https://inkscape.org/doc/"
      ],
      [
        "SVGO",
        "https://github.com/svg/svgo"
      ],
      [
        "Inkscape command line manual",
        "https://inkscape.org/doc/inkscape-man.html"
      ],
      [
        "Inkscape Beginners' Guide: Saving files",
        "https://inkscape-manuals.readthedocs.io/en/latest/saving.html"
      ],
      [
        "Inkscape Beginners' Guide: Objects to Paths",
        "https://inkscape-manuals.readthedocs.io/en/latest/objects-to-paths.html"
      ],
      [
        "Scour SVG optimizer",
        "https://github.com/scour-project/scour"
      ],
      [
        "SVGO documentation",
        "https://svgo.dev/docs/introduction/"
      ]
    ]
  },
  {
    "slug": "local-ai-stack-on-linux",
    "title": "Build a Local AI Stack on Linux: llama.cpp, Model Switching, Chat UI, Embeddings, and Speech",
    "sourceTitle": "How to build your own local AI stack on Linux with llama.cpp, llama-swap, LibreChat and more",
    "sourceDate": "December 27, 2025",
    "sourceUrl": "https://imadsaddik.com/blogs/local-ai-stack-on-linux",
    "category": "Local AI",
    "tags": [
      "linux",
      "llama.cpp",
      "gguf",
      "librechat",
      "llm",
      "whisper",
      "local-ai"
    ],
    "playlist": "AI Systems, Demystified",
    "readTime": "11 min read",
    "description": "Build a private local AI stack on Linux: llama.cpp with CUDA or Vulkan, GGUF models, llama-swap, LibreChat, embeddings, and whisper.cpp.",
    "intro": "A local AI setup is a small stack: an inference runtime, model files, a model switcher, a chat UI, and extra services for embeddings and speech. This guide builds each layer on Ubuntu or Debian with llama.cpp, llama-swap, LibreChat, and whisper.cpp, keeps everything private by default, and shows how to verify and run it as services.",
    "answer": "Build llama.cpp with [[-DGGML_CUDA=ON]] or [[-DGGML_VULKAN=ON]], pick a GGUF quantization that fits your VRAM, and serve it with [[llama-server -m ... -c ... -ngl 99 --host 127.0.0.1 --port ...]]. Put llama-swap in front to switch models on demand, connect LibreChat through a custom endpoint, and run embeddings and whisper.cpp as separate services.",
    "banner": "/blog/imported-local-ai-stack-on-linux.svg",
    "bannerAlt": "Original StackShade diagram for Build a Local AI Stack on Linux: llama.cpp, Model Switching, Chat UI, Embeddings, and Speech",
    "author": "Shaswat Raj",
    "sections": [
      {
        "heading": "1. The architecture and why each layer exists",
        "blocks": [
          {
            "type": "p",
            "text": "A useful local AI setup is a small stack of services, each with one job. Keeping them separate means you can swap a model, upgrade the runtime, or replace the chat UI without rebuilding everything else."
          },
          {
            "type": "flow",
            "nodes": [
              "LibreChat",
              "llama-swap",
              "llama-server",
              "GGUF models",
              "CPU / GPU"
            ]
          },
          {
            "type": "bullets",
            "items": [
              "**llama.cpp ([[llama-server]])**: the inference runtime. It loads one GGUF model and exposes an OpenAI-compatible HTTP API ([[/v1/chat/completions]], [[/v1/embeddings]], [[/v1/models]]) plus a built-in web UI.",
              "**GGUF model files**: quantized weights on disk. The quantization level decides how much memory a model needs and how much quality it gives up.",
              "**llama-swap**: a small Go proxy that starts the right [[llama-server]] process for the [[model]] named in each request, and stops idle ones. One machine can then offer many models without holding them all in VRAM.",
              "**LibreChat**: a multi-user chat interface with conversation history, presets, and file uploads. It talks to llama-swap as a custom OpenAI-compatible endpoint.",
              "**Embeddings and speech**: an embedding model served by [[llama-server --embedding]] for search and RAG, and whisper.cpp for speech-to-text.",
              "**systemd**: keeps the services running, restarts them on failure, and starts them at boot."
            ]
          },
          {
            "type": "p",
            "text": "The examples assume Ubuntu 24.04 or Debian 12, a user account named [[<your-user>]], models in [[~/models]], and an NVIDIA GPU. CPU-only and Vulkan (AMD, Intel, and NVIDIA) builds are covered too. Everything binds to [[127.0.0.1]] by default; section 8 covers exposing it safely."
          }
        ]
      },
      {
        "heading": "2. Size models to your hardware",
        "blocks": [
          {
            "type": "p",
            "text": "The first constraint is memory. A model runs fast when its weights and its KV cache (the memory for the context window) fit in VRAM. When part of it spills to system RAM, speed drops sharply, and when it does not fit anywhere, loading fails."
          },
          {
            "type": "bullets",
            "items": [
              "**Weights**: roughly parameters times bits per weight divided by 8. A 7 to 8B model at Q4_K_M (about 4.5 to 5 bits per weight) is around 4.5 to 5 GB; at Q8_0 it is about 8 GB; at F16 it is about 16 GB.",
              "**KV cache**: grows linearly with context length ([[-c]]) and with the number of parallel slots. A large context window can cost several GB on its own.",
              "**Headroom**: leave 1 to 2 GB of VRAM for the CUDA runtime, compute buffers, and your desktop if the GPU also drives a display."
            ]
          },
          {
            "type": "p",
            "text": "Practical defaults: **Q4_K_M** is the usual balance of quality and size, **Q5_K_M** or **Q6_K** when you have spare memory, **Q8_0** when quality matters and memory does not. Below Q4, quality loss becomes noticeable on most models. A smaller model at a good quantization usually beats a bigger model squeezed to Q2 or Q3."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Check what you have",
            "code": "nvidia-smi                       # GPU model, driver version, free VRAM\nfree -h                          # system RAM\nnproc                            # CPU threads\ndf -h ~                          # disk space for model files"
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Converting and quantizing your own GGUF",
            "text": "Most popular models are already published as GGUF on Hugging Face. If you need to make one, convert the original weights with [[python convert_hf_to_gguf.py /path/to/hf-model --outfile model-f16.gguf --outtype f16]] from the llama.cpp repo, then quantize with [[./build/bin/llama-quantize model-f16.gguf model-Q4_K_M.gguf Q4_K_M]]."
          }
        ]
      },
      {
        "heading": "3. Build llama.cpp for your backend",
        "blocks": [
          {
            "type": "p",
            "text": "Building from source gives you the newest model support and a binary compiled for your GPU. The CMake flag picks the backend: none for CPU only, [[-DGGML_CUDA=ON]] for NVIDIA, [[-DGGML_VULKAN=ON]] for Vulkan."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Dependencies and source",
            "code": "sudo apt update\nsudo apt install -y build-essential cmake git libssl-dev\ngit clone https://github.com/ggml-org/llama.cpp.git ~/llama.cpp\ncd ~/llama.cpp"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option A: NVIDIA CUDA build",
            "code": "# needs the NVIDIA driver and the CUDA toolkit (nvcc)\n# Ubuntu package: sudo apt install -y nvidia-cuda-toolkit\n# or install a newer toolkit from NVIDIA's repository\nnvcc --version\ncmake -B build -DGGML_CUDA=ON\ncmake --build build --config Release -j\"$(nproc)\""
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option B: Vulkan build (AMD, Intel, or NVIDIA)",
            "code": "sudo apt install -y libvulkan-dev glslc spirv-headers mesa-vulkan-drivers vulkan-tools\nvulkaninfo --summary             # should list your GPU\ncmake -B build -DGGML_VULKAN=ON\ncmake --build build --config Release -j\"$(nproc)\""
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Option C: CPU only, then verify any build",
            "code": "cmake -B build\ncmake --build build --config Release -j\"$(nproc)\"\n\nls build/bin/ | grep -E 'llama-(server|cli|bench|quantize)'\n./build/bin/llama-server --version\n./build/bin/llama-server --list-devices"
          },
          {
            "type": "p",
            "text": "[[--list-devices]] should show [[CUDA0]] or a Vulkan device. If it only shows the CPU, the backend was not compiled in. Delete the [[build]] directory and run CMake again; a cached configuration from an earlier CPU build is a common cause."
          },
          {
            "type": "bullets",
            "items": [
              "**CMake cannot find CUDA**: [[nvcc]] is not on [[PATH]]. For NVIDIA's packages add [[/usr/local/cuda/bin]] to [[PATH]], or pass [[-DCMAKE_CUDA_COMPILER=/usr/local/cuda/bin/nvcc]].",
              "**Very long CUDA compile**: by default kernels are built for several GPU generations. Building only for yours with [[-DCMAKE_CUDA_ARCHITECTURES=89]] (use your card's compute capability) cuts build time.",
              "**Updates**: [[git pull]] then rebuild. llama.cpp moves fast, so note the commit or release tag that works ([[git rev-parse --short HEAD]]) and check it out again if a new build misbehaves."
            ]
          }
        ]
      },
      {
        "heading": "4. Download a model and serve it",
        "blocks": [
          {
            "type": "p",
            "text": "Download a GGUF file from Hugging Face with the [[hf]] CLI, or let [[llama-server -hf <user>/<repo>:<quant>]] download it into its cache on first start. Explicit files in [[~/models]] are easier to manage in config files, so this guide uses that. The repository and file names below are examples: check the exact filename on the model page."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Download a GGUF model",
            "code": "pipx install huggingface_hub      # or: python3 -m pip install --user huggingface_hub\nmkdir -p ~/models\nhf download Qwen/Qwen3-8B-GGUF Qwen3-8B-Q4_K_M.gguf --local-dir ~/models\nls -lh ~/models"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Start llama-server on localhost",
            "code": "~/llama.cpp/build/bin/llama-server \\\n  -m ~/models/Qwen3-8B-Q4_K_M.gguf \\\n  -c 16384 \\\n  -ngl 99 \\\n  --host 127.0.0.1 \\\n  --port 8081"
          },
          {
            "type": "bullets",
            "items": [
              "[[-m]]: path to the GGUF file.",
              "[[-c]]: context size in tokens. Larger values cost KV-cache memory. [[0]] uses the model's trained maximum, which can be far more than you need.",
              "[[-ngl]]: how many layers to offload to the GPU. [[99]] means all of them; lower it if loading fails with an out-of-memory error. Recent builds default to automatic fitting.",
              "[[--host]] and [[--port]]: always set both explicitly so you know exactly where it listens."
            ]
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Verify from another terminal",
            "code": "curl -s http://127.0.0.1:8081/health\ncurl -s http://127.0.0.1:8081/v1/models\ncurl -s http://127.0.0.1:8081/v1/chat/completions \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"messages\":[{\"role\":\"user\",\"content\":\"Say hello in five words.\"}]}'"
          },
          {
            "type": "p",
            "text": "In the server log, look for a line saying how many layers were offloaded to the GPU. If it says something like 0 of 37 layers, the model is running on the CPU. For a speed baseline, run [[~/llama.cpp/build/bin/llama-bench -m ~/models/Qwen3-8B-Q4_K_M.gguf -ngl 99]], which reports prompt processing and generation speed in tokens per second."
          },
          {
            "type": "callout",
            "tone": "tip",
            "title": "Vision models",
            "text": "Multimodal models ship a separate projector file. Start them with [[--mmproj /path/to/mmproj.gguf]] next to [[-m]], and the chat endpoint accepts images."
          }
        ]
      },
      {
        "heading": "5. Switch models on demand with llama-swap",
        "blocks": [
          {
            "type": "p",
            "text": "One [[llama-server]] process serves one model. llama-swap sits in front on a single port, reads the [[model]] field of each OpenAI-style request, starts the matching command, waits for its [[/health]] check, and proxies the request. If another model was running, it is stopped first. A [[ttl]] unloads a model after it has been idle for that many seconds."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Install llama-swap from a release",
            "code": "cd /tmp\ncurl -fLO https://github.com/mostlygeek/llama-swap/releases/download/v277/llama-swap_277_linux_amd64.tar.gz\ntar -xzf llama-swap_277_linux_amd64.tar.gz llama-swap\nmkdir -p ~/.local/bin ~/.config/llama-swap\ninstall -m 755 llama-swap ~/.local/bin/llama-swap\n~/.local/bin/llama-swap -version"
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "~/.config/llama-swap/config.yaml",
            "code": "healthCheckTimeout: 300\n\nmacros:\n  \"server\": \"${env.HOME}/llama.cpp/build/bin/llama-server --host 127.0.0.1 --port ${PORT}\"\n  \"models\": \"${env.HOME}/models\"\n\nmodels:\n  \"qwen3-8b\":\n    cmd: |\n      ${server}\n      -m ${models}/Qwen3-8B-Q4_K_M.gguf\n      -c 16384\n      -ngl 99\n    ttl: 900\n\n  \"qwen3-14b\":\n    cmd: |\n      ${server}\n      -m ${models}/Qwen3-14B-Q4_K_M.gguf\n      -c 8192\n      -ngl 99\n    ttl: 900"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Run and test it",
            "code": "~/.local/bin/llama-swap --config ~/.config/llama-swap/config.yaml --listen 127.0.0.1:8080\n\n# in another terminal\ncurl -s http://127.0.0.1:8080/v1/models\ncurl -s http://127.0.0.1:8080/v1/chat/completions \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"model\":\"qwen3-8b\",\"messages\":[{\"role\":\"user\",\"content\":\"ping\"}]}'"
          },
          {
            "type": "bullets",
            "items": [
              "The key under [[models:]] is the model ID clients send. Keep it short and stable, and use [[aliases]] if a client insists on another name.",
              "[[${PORT}]] is assigned by llama-swap. Do not hard-code ports in [[cmd]] unless you also set [[proxy]].",
              "[[cmd]] is executed directly, not through a shell, so [[~]] is not expanded. Use absolute paths or the [[${env.HOME}]] macro as above.",
              "Raise [[healthCheckTimeout]] for large models on slow disks; the first load reads the whole file.",
              "llama-swap also serves a web UI on the same port showing loaded models and their logs, which is the first place to look when a model fails to start."
            ]
          },
          {
            "type": "callout",
            "tone": "info",
            "title": "Built-in alternatives",
            "text": "Recent [[llama-server]] builds include a router mode that can load and unload several models itself. llama-swap is still handy when you mix different backends (llama.cpp, whisper-server, other OpenAI-compatible servers) behind one endpoint."
          }
        ]
      },
      {
        "heading": "6. Connect LibreChat as the chat UI",
        "blocks": [
          {
            "type": "p",
            "text": "LibreChat runs in Docker with Docker Compose v2 and reads custom endpoints from [[librechat.yaml]]. It needs to reach llama-swap on the host, which takes one networking decision."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Get LibreChat",
            "code": "git clone https://github.com/danny-avila/LibreChat.git ~/LibreChat\ncd ~/LibreChat\ncp .env.example .env"
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "~/LibreChat/librechat.yaml",
            "code": "version: 1.3.19   # use the version shown in librechat.example.yaml of your checkout\ncache: true\n\nendpoints:\n  custom:\n    - name: \"Local\"\n      apiKey: \"local-no-key\"\n      baseURL: \"http://host.docker.internal:8080/v1\"\n      models:\n        default: [\"qwen3-8b\"]\n        fetch: true\n      titleConvo: true\n      titleModel: \"current_model\"\n      modelDisplayLabel: \"Local\""
          },
          {
            "type": "code",
            "language": "yaml",
            "title": "~/LibreChat/docker-compose.override.yml",
            "code": "services:\n  api:\n    volumes:\n      - type: bind\n        source: ./librechat.yaml\n        target: /app/librechat.yaml"
          },
          {
            "type": "p",
            "text": "LibreChat's compose file maps [[host.docker.internal]] to the host gateway. From inside the container that address is the Docker bridge IP, not the host's loopback, so a llama-swap bound to [[127.0.0.1]] is unreachable from LibreChat. Bind llama-swap to the bridge address instead, and allow container networks through the firewall if UFW is active."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Make llama-swap reachable from containers only",
            "code": "ip -4 addr show docker0          # usually 172.17.0.1\n~/.local/bin/llama-swap --config ~/.config/llama-swap/config.yaml --listen 172.17.0.1:8080\nsudo ufw allow from 172.16.0.0/12 to any port 8080 proto tcp   # only if ufw is enabled\n\ncd ~/LibreChat\ndocker compose up -d\ndocker compose logs -f api       # watch for librechat.yaml load errors"
          },
          {
            "type": "p",
            "text": "Open [[http://localhost:3080]], register the first account, and pick the **Local** endpoint. With [[fetch: true]], the model list comes from llama-swap's [[/v1/models]]. [[apiKey]] must be a non-empty string even though llama-swap does not check it by default."
          },
          {
            "type": "callout",
            "tone": "warning",
            "title": "Close registration and do not publish the ports",
            "text": "After creating your accounts, set [[ALLOW_REGISTRATION=false]] in [[.env]] and restart. Never bind llama-swap to [[0.0.0.0]] on a machine with a public IP: anyone who finds the port can use your GPU and read prompts. Put a TLS reverse proxy with authentication in front if you need remote access, or use a VPN such as WireGuard or Tailscale."
          }
        ]
      },
      {
        "heading": "7. Add embeddings and speech-to-text",
        "blocks": [
          {
            "type": "p",
            "text": "Embeddings turn text into vectors for semantic search and RAG. Serve a dedicated embedding model with [[--embedding]] and a pooling type; the model card says which (many use [[mean]], some use [[cls]])."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Embedding server and test request",
            "code": "hf download nomic-ai/nomic-embed-text-v1.5-GGUF nomic-embed-text-v1.5.Q8_0.gguf --local-dir ~/models\n\n~/llama.cpp/build/bin/llama-server \\\n  -m ~/models/nomic-embed-text-v1.5.Q8_0.gguf \\\n  --embedding --pooling mean \\\n  -c 8192 -ngl 99 \\\n  --host 127.0.0.1 --port 8082\n\ncurl -s http://127.0.0.1:8082/v1/embeddings \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"input\":[\"search_query: what is GGUF?\"]}' | head -c 300"
          },
          {
            "type": "p",
            "text": "Run the embedding server as its own always-on service rather than as a swapped model. Otherwise every embedding request during a chat makes llama-swap unload the chat model, load the embedder, and swap back. Embedding models are small (a few hundred MB), so they fit next to a chat model or run acceptably on the CPU with [[-ngl 0]]. llama-swap's groups feature can also keep one model resident while others swap; see its example config."
          },
          {
            "type": "p",
            "text": "For speech, whisper.cpp uses the same ggml backends. Build it the same way, download a model, and convert audio to 16 kHz mono 16-bit WAV with ffmpeg, which is the format [[whisper-cli]] expects."
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Build whisper.cpp and transcribe a file",
            "code": "sudo apt install -y ffmpeg\ngit clone https://github.com/ggml-org/whisper.cpp.git ~/whisper.cpp\ncd ~/whisper.cpp\ncmake -B build -DGGML_CUDA=1          # omit the flag for a CPU build\ncmake --build build -j --config Release\nsh ./models/download-ggml-model.sh base.en\n\nffmpeg -i meeting.mp3 -ar 16000 -ac 1 -c:a pcm_s16le meeting.wav\n./build/bin/whisper-cli -m models/ggml-base.en.bin -f meeting.wav -l en -otxt"
          },
          {
            "type": "p",
            "text": "[[-otxt]] writes [[meeting.wav.txt]]; [[-osrt]] writes subtitles. For an HTTP service, [[./build/bin/whisper-server -m models/ggml-base.en.bin --host 127.0.0.1 --port 8090]] accepts multipart uploads on [[/inference]]. Larger models ([[small]], [[medium]], [[large-v3]]) are more accurate and slower; [[.en]] models are English-only and a bit better at it."
          }
        ]
      },
      {
        "heading": "8. Run it as services and keep it healthy",
        "blocks": [
          {
            "type": "p",
            "text": "User-level systemd units run the stack as your account, without root, and restart it on failure. Enable lingering so they start at boot without a login session."
          },
          {
            "type": "code",
            "language": "ini",
            "title": "~/.config/systemd/user/llama-swap.service",
            "code": "[Unit]\nDescription=llama-swap model proxy\nAfter=network-online.target\n\n[Service]\nExecStart=%h/.local/bin/llama-swap --config %h/.config/llama-swap/config.yaml --listen 172.17.0.1:8080\nRestart=on-failure\nRestartSec=5\n\n[Install]\nWantedBy=default.target"
          },
          {
            "type": "code",
            "language": "bash",
            "title": "Enable, check, and read logs",
            "code": "sudo loginctl enable-linger <your-user>\nsystemctl --user daemon-reload\nsystemctl --user enable --now llama-swap\nsystemctl --user status llama-swap --no-pager\njournalctl --user -u llama-swap -f\nss -ltnp | grep -E ':(8080|8082|8090)'"
          },
          {
            "type": "p",
            "text": "Create matching units for the embedding server and [[whisper-server]] with their full command lines in [[ExecStart]]. If you bind llama-swap to [[172.17.0.1]], Docker must be running first, because that address only exists once [[docker0]] is up; if the bind fails at boot, the [[Restart=on-failure]] retry picks it up."
          },
          {
            "type": "bullets",
            "items": [
              "**Out of memory on load**: lower [[-ngl]], reduce [[-c]], pick a smaller quantization, or check [[nvidia-smi]] for another process holding VRAM.",
              "**Model loads but is slow**: check the offload line in the log and [[nvidia-smi]] during generation. A CPU-only build or a model larger than VRAM are the usual causes.",
              "**llama-swap returns an error for a model**: the [[cmd]] failed. Copy it from the config, run it in a terminal, and read the error directly.",
              "**LibreChat shows no models**: test [[curl http://172.17.0.1:8080/v1/models]] from the host, then from the container with [[docker compose exec api node -e \"fetch('http://host.docker.internal:8080/v1/models').then(r=>r.text()).then(console.log)\"]].",
              "**Security**: keep every service on loopback or the Docker bridge, add [[--api-key]] to [[llama-server]] or [[apiKeys]] to llama-swap if anything else on the network can reach them, and never run [[whisper-server]] as root since it processes uploaded files."
            ]
          },
          {
            "type": "p",
            "text": "Back up the small things that are hard to recreate: [[config.yaml]], [[librechat.yaml]], [[.env]], your systemd units, and LibreChat's MongoDB volume. Model files can be downloaded again, so they rarely need backups, but record which file and quantization each model ID points to."
          }
        ]
      },
      {
        "heading": "9. Checklist",
        "blocks": [
          {
            "type": "bullets",
            "items": [
              "Hardware sized: model weights plus KV cache fit in VRAM with 1 to 2 GB to spare.",
              "llama.cpp built with the right backend; [[llama-server --list-devices]] shows the GPU.",
              "Model served with explicit [[-m]], [[-c]], [[-ngl]], [[--host 127.0.0.1]], [[--port]], and verified with [[/health]] and a chat completion.",
              "llama-swap config uses absolute paths or [[${env.HOME}]], [[${PORT}]], and a [[ttl]]; [[/v1/models]] lists every model.",
              "LibreChat custom endpoint in [[librechat.yaml]], mounted via [[docker-compose.override.yml]], reaching llama-swap through [[host.docker.internal]].",
              "llama-swap bound to loopback or the Docker bridge only, never [[0.0.0.0]] on a public machine; registration closed after setup.",
              "Embedding server running separately with [[--embedding]] and the correct [[--pooling]].",
              "whisper.cpp built, audio converted to 16 kHz mono WAV, [[whisper-cli]] transcription tested.",
              "systemd user units enabled with lingering; configs and LibreChat data backed up; working llama.cpp commit recorded."
            ]
          }
        ]
      }
    ],
    "faqs": [
      [
        "Why use GGUF?",
        "GGUF is the file format llama.cpp loads. It stores quantized weights together with the tokenizer and model metadata in a single file, so one download is enough to run a model. Most open models are published in GGUF at several quantization levels, which lets you pick the size that fits your memory."
      ],
      [
        "Which quantization should I pick?",
        "Start with Q4_K_M: it keeps most of the model's quality at about a quarter of the F16 size. Move up to Q5_K_M, Q6_K, or Q8_0 if the model fits with room for your context window. If a model only fits at Q2 or Q3, a smaller model at Q4 or above usually gives better answers."
      ],
      [
        "What does llama-swap add over running llama-server directly?",
        "It gives every model one shared endpoint and starts or stops [[llama-server]] processes based on the [[model]] field in each request. Idle models unload after their [[ttl]], so you can offer many models without keeping them all in VRAM. It also shows process logs in its web UI, which helps when a model fails to start."
      ],
      [
        "Why can LibreChat not reach my local model?",
        "LibreChat runs in a container, and [[host.docker.internal]] points to the Docker bridge address, not to the host's [[127.0.0.1]]. A llama-swap bound to loopback is invisible to it. Bind llama-swap to the bridge IP (often [[172.17.0.1]]), allow the Docker subnet in UFW if enabled, and test with curl from inside the container."
      ],
      [
        "Do I need an NVIDIA GPU?",
        "No. llama.cpp runs on the CPU, and the Vulkan backend supports AMD and Intel GPUs as well as NVIDIA. CPU inference works well for small models and embeddings but is much slower for 7B and larger chat models. CUDA on NVIDIA is usually the fastest option on Linux."
      ],
      [
        "Is a larger model always better?",
        "No. A larger model that spills out of VRAM can be several times slower, and heavy quantization erases part of its advantage. Task fit matters too: a smaller model tuned for code or instructions can beat a larger general one. Benchmark with [[llama-bench]] and try your real prompts before settling."
      ],
      [
        "Is it safe to expose the stack to my LAN or the internet?",
        "Only with care. None of these services is meant to sit on a public port without authentication, and an open endpoint lets others run your GPU and read prompts. Keep services on loopback or the Docker bridge, use a VPN for remote access, and if you must publish something, put a TLS reverse proxy with authentication in front and set API keys."
      ]
    ],
    "related": [
      "nlp-from-text-to-transformers",
      "elasticsearch-pre-filtering-with-knn-search",
      "how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh",
      "how-to-configure-firewall-ufw-fail2ban-ubuntu"
    ],
    "sources": [
      [
        "Original guide by Imad Saddik",
        "https://imadsaddik.com/blogs/local-ai-stack-on-linux"
      ],
      [
        "llama.cpp",
        "https://github.com/ggml-org/llama.cpp"
      ],
      [
        "LibreChat",
        "https://www.librechat.ai/docs"
      ],
      [
        "llama-swap",
        "https://github.com/mostlygeek/llama-swap"
      ],
      [
        "whisper.cpp",
        "https://github.com/ggml-org/whisper.cpp"
      ],
      [
        "llama.cpp build documentation",
        "https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"
      ],
      [
        "llama.cpp server README",
        "https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md"
      ],
      [
        "llama.cpp quantize README",
        "https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md"
      ],
      [
        "llama-swap example configuration",
        "https://github.com/mostlygeek/llama-swap/blob/main/docs/config.example.yaml"
      ],
      [
        "LibreChat: custom endpoint configuration",
        "https://www.librechat.ai/docs/configuration/librechat_yaml/object_structure/custom_endpoint"
      ],
      [
        "LibreChat: Docker setup",
        "https://www.librechat.ai/docs/local/docker"
      ],
      [
        "whisper.cpp server README",
        "https://github.com/ggml-org/whisper.cpp/blob/master/examples/server/README.md"
      ],
      [
        "systemd.unit manual (specifiers)",
        "https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html"
      ]
    ]
  }
] as ImportedBlog[];
export const IMPORTED_ARTICLES: Article[] = IMPORTED_BLOGS.map((blog) => ({
  slug: blog.slug, title: blog.title, description: blog.description, category: blog.category,
  tags: blog.tags, playlist: blog.playlist, date: "2026-09-24", displayDate: "September 24, 2026",
  readTime: blog.readTime, banner: blog.banner, bannerAlt: blog.bannerAlt, author: blog.author,
  toc: [
    ...blog.sections.map((section) => ({ id: sectionId(section.heading), label: section.heading.replace(/^\d+\.\s*/, "") })),
    { id: "faq", label: "FAQ" },
  ],
}));
/** Stable anchor id for an imported section heading. */
export function sectionId(heading: string) {
  return heading.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function getImportedBlog(slug: string) { return IMPORTED_BLOGS.find((blog) => blog.slug === slug); }
