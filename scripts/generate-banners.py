#!/usr/bin/env python3
"""Generate StackShade article banners (1200x630 SVG).

Layout: left column = kicker, title, tagline, wordmark.
Right panel = a small topic diagram (flow | stack | tree | grid | compare).
Usage: python3 scripts/generate-banners.py public/blog
Add a new article with add(...) below, then rerun.
"""
import sys, html, os

W, H = 1200, 630
FONT = "Inter,'Segoe UI',Helvetica,Arial,sans-serif"
MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace"

# accent, soft tint, deep
PAL = {
    "blue":   ("#2563eb", "#dbeafe", "#1e3a8a"),
    "violet": ("#7c3aed", "#ede9fe", "#4c1d95"),
    "teal":   ("#0d9488", "#ccfbf1", "#134e4a"),
    "orange": ("#ea580c", "#ffedd5", "#7c2d12"),
    "rose":   ("#e11d48", "#ffe4e6", "#881337"),
    "green":  ("#16a34a", "#dcfce7", "#14532d"),
    "amber":  ("#d97706", "#fef3c7", "#78350f"),
    "slate":  ("#475569", "#e2e8f0", "#0f172a"),
}

INK = "#0f172a"
MUTED = "#475569"
PAPER = "#fbfaf7"
LINE = "#e5e7eb"


def esc(s):
    return html.escape(s, quote=True)


def wrap(text, size, max_w, max_lines):
    per = max(6, int(max_w / (size * 0.56)))
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if len(t) <= per:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1].rstrip(".,:;") + "…"
    return lines


def fit_title(text, max_w=490):
    for size in (64, 58, 52, 46, 42):
        lines = wrap(text, size, max_w, 3)
        if not lines[-1].endswith("…"):
            return size, lines
    return 42, wrap(text, 42, max_w, 3)


def text_w(s, size):
    return len(s) * size * 0.56


# ---------- diagrams (panel origin x0,y0 size pw,ph) ----------

def node(x, y, w, h, label, acc, tint, idx=None, mono=False, fill="#fff"):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fill}" stroke="{INK}" stroke-opacity=".14"/>',
           f'<rect x="{x}" y="{y+12}" width="5" height="{h-24}" rx="2.5" fill="{acc}"/>']
    size = 20 if len(label) <= 16 else 17
    while text_w(label, size) > w - 54 and size > 12:
        size -= 1
    tx = x + 24
    if idx is not None:
        out.append(f'<circle cx="{x+w-24}" cy="{y+h/2}" r="13" fill="{tint}"/>'
                   f'<text x="{x+w-24}" y="{y+h/2+5}" text-anchor="middle" font-family="{MONO}" font-size="13" font-weight="700" fill="{acc}">{idx}</text>')
    fam = MONO if mono else FONT
    out.append(f'<text x="{tx}" y="{y+h/2+size*0.36}" font-family="{fam}" font-size="{size}" font-weight="650" fill="{INK}">{esc(label)}</text>')
    return "".join(out)


def arrow_v(x, y1, y2, acc):
    return (f'<path d="M{x} {y1}V{y2-8}" stroke="{acc}" stroke-width="2.5" stroke-linecap="round"/>'
            f'<path d="M{x-6} {y2-10}L{x} {y2-2}L{x+6} {y2-10}" fill="none" stroke="{acc}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')


def d_flow(nodes, pal, x0, y0, pw, ph):
    acc, tint, _ = pal
    n = len(nodes)
    gap = 18
    h = min(64, (ph - gap * (n - 1)) / n)
    total = n * h + (n - 1) * gap
    y = y0 + (ph - total) / 2
    out = []
    for i, lab in enumerate(nodes):
        # zig-zag offset gives the flow some motion
        off = (i % 2) * 36
        w = pw - 36
        out.append(node(x0 + off, y, w, h, lab, acc, tint, idx=f"{i+1:02d}"))
        if i < n - 1:
            out.append(arrow_v(x0 + w / 2 + 18, y + h, y + h + gap, acc))
        y += h + gap
    return "".join(out)


def d_stack(layers, pal, x0, y0, pw, ph):
    acc, tint, deep = pal
    n = len(layers)
    gap = 8
    h = min(58, (ph - gap * (n - 1)) / n)
    total = n * h + (n - 1) * gap
    y = y0 + (ph - total) / 2
    out = []
    for i, lab in enumerate(layers):
        inset = i * 10
        op = 0.25 + 0.75 * (i / max(1, n - 1))
        out.append(f'<rect x="{x0+inset}" y="{y}" width="{pw-2*inset}" height="{h}" rx="12" fill="{acc}" fill-opacity="{op*0.22+0.06:.2f}" stroke="{acc}" stroke-opacity=".35"/>')
        size = 19 if h > 44 else 16
        out.append(f'<text x="{x0+inset+20}" y="{y+h/2+size*0.36}" font-family="{FONT}" font-size="{size}" font-weight="650" fill="{deep}">{esc(lab)}</text>')
        out.append(f'<text x="{x0+pw-inset-20}" y="{y+h/2+5}" text-anchor="end" font-family="{MONO}" font-size="13" fill="{acc}">L{n-i}</text>')
        y += h + gap
    return "".join(out)


def d_tree(spec, pal, x0, y0, pw, ph):
    """spec = (root, [children], [grandchildren per child or None])"""
    acc, tint, deep = pal
    root, kids, leaves = spec
    out = []
    rw, rh = 190, 56
    rx, ry = x0 + pw / 2 - rw / 2, y0 + 20
    k = len(kids)
    kw = min(170, (pw - 16 * (k - 1)) / k)
    ky = y0 + ph / 2 - 28
    kxs = [x0 + (pw - (k * kw + (k - 1) * 16)) / 2 + i * (kw + 16) for i in range(k)]
    for kx in kxs:
        out.append(f'<path d="M{rx+rw/2} {ry+rh}C{rx+rw/2} {ky-20} {kx+kw/2} {ry+rh+20} {kx+kw/2} {ky}" fill="none" stroke="{acc}" stroke-width="2.2" stroke-opacity=".7"/>')
    out.append(node(rx, ry, rw, rh, root, acc, tint, mono=True, fill=tint))
    ly = y0 + ph - 70
    for i, kx in enumerate(kxs):
        out.append(node(kx, ky, kw, 56, kids[i], acc, tint, mono=True))
        if leaves and leaves[i]:
            lab = leaves[i]
            out.append(f'<path d="M{kx+kw/2} {ky+56}V{ly}" stroke="{acc}" stroke-width="2" stroke-dasharray="4 5"/>')
            out.append(f'<rect x="{kx+8}" y="{ly}" width="{kw-16}" height="46" rx="10" fill="{tint}"/>'
                       f'<text x="{kx+kw/2}" y="{ly+28}" text-anchor="middle" font-family="{MONO}" font-size="14" fill="{deep}">{esc(lab)}</text>')
    return "".join(out)


def d_grid(cells, pal, x0, y0, pw, ph):
    """cells = [(big, small, colorkey)]"""
    n = len(cells)
    cols = 2 if n <= 4 else 3
    rows = (n + cols - 1) // cols
    gap = 16
    cw = (pw - gap * (cols - 1)) / cols
    ch = min(150, (ph - gap * (rows - 1)) / rows)
    top = y0 + (ph - (rows * ch + (rows - 1) * gap)) / 2
    out = []
    for i, (big, small, ck) in enumerate(cells):
        a, t, d = PAL[ck]
        cx = x0 + (i % cols) * (cw + gap)
        cy = top + (i // cols) * (ch + gap)
        out.append(f'<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" rx="16" fill="{t}" stroke="{a}" stroke-opacity=".3"/>')
        bs = 44 if len(big) <= 4 else 30
        out.append(f'<text x="{cx+20}" y="{cy+ch/2+4}" font-family="{MONO}" font-size="{bs}" font-weight="800" fill="{a}">{esc(big)}</text>')
        out.append(f'<text x="{cx+20}" y="{cy+ch/2+36}" font-family="{FONT}" font-size="16" font-weight="600" fill="{d}">{esc(small)}</text>')
    return "".join(out)


def d_compare(spec, pal, x0, y0, pw, ph):
    """spec = ((titleA, [rows]), (titleB, [rows]))"""
    acc, tint, deep = pal
    out = []
    gap = 18
    cw = (pw - gap) / 2
    n_max = max(len(r) for _, r in spec)
    need = 70 + n_max * 62 + 14
    y0 = y0 + (ph - need) / 2
    ph = need
    for j, (title, rows) in enumerate(spec):
        cx = x0 + j * (cw + gap)
        fill = "#fff" if j == 0 else tint
        out.append(f'<rect x="{cx}" y="{y0}" width="{cw}" height="{ph}" rx="18" fill="{fill}" stroke="{INK}" stroke-opacity=".12"/>')
        out.append(f'<text x="{cx+cw/2}" y="{y0+44}" text-anchor="middle" font-family="{FONT}" font-size="22" font-weight="800" fill="{deep}">{esc(title)}</text>')
        n = len(rows)
        rh = 52
        ry = y0 + 70
        for i, r in enumerate(rows):
            op = 0.10 + 0.08 * i if j == 1 else 0.06
            out.append(f'<rect x="{cx+16}" y="{ry}" width="{cw-32}" height="{rh}" rx="10" fill="{acc}" fill-opacity="{op:.2f}" stroke="{acc}" stroke-opacity=".25"/>'
                       f'<text x="{cx+cw/2}" y="{ry+rh/2+6}" text-anchor="middle" font-family="{FONT}" font-size="{min(16, int((cw-48)/(len(r)*0.6)))}" font-weight="600" fill="{INK}">{esc(r)}</text>')
            ry += rh + 10
    return "".join(out)


DIAGRAMS = {"flow": d_flow, "stack": d_stack, "tree": d_tree, "grid": d_grid, "compare": d_compare}


def motif(pal):
    acc, tint, _ = pal
    # soft concentric arcs in the top-right corner + dot grid
    return (f'<circle cx="1200" cy="0" r="300" fill="{tint}" fill-opacity=".55"/>'
            f'<circle cx="1200" cy="0" r="200" fill="none" stroke="{acc}" stroke-opacity=".12" stroke-width="2"/>'
            f'<circle cx="1200" cy="0" r="400" fill="none" stroke="{acc}" stroke-opacity=".08" stroke-width="2"/>')


def banner(b):
    pal = PAL[b["color"]]
    acc, tint, deep = pal
    size, lines = fit_title(b["title"])
    p = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="t d">',
         f'<title id="t">{esc(b["title"])}</title><desc id="d">{esc(b["tagline"])}</desc>',
         '<defs><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">'
         f'<circle cx="2" cy="2" r="1.3" fill="{INK}" fill-opacity=".07"/></pattern></defs>',
         f'<rect width="{W}" height="{H}" fill="{PAPER}"/>',
         f'<rect width="{W}" height="{H}" fill="url(#dots)"/>',
         motif(pal),
         f'<rect x="0" y="0" width="{W}" height="8" fill="{acc}"/>']
    # kicker pill
    kick = b["kicker"].upper()
    kw = len(kick) * (15 * 0.74 + 1.6) + 34
    p.append(f'<rect x="72" y="76" width="{kw:.0f}" height="34" rx="17" fill="{tint}"/>'
             f'<text x="89" y="99" font-family="{FONT}" font-size="15" font-weight="800" letter-spacing="1.6" fill="{deep}">{esc(kick)}</text>')
    # title
    y = 150 + size
    for ln in lines:
        p.append(f'<text x="72" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="800" letter-spacing="-1.2" fill="{INK}">{esc(ln)}</text>')
        y += size * 1.12
    # tagline
    tl = wrap(b["tagline"], 22, 500, 2)
    y += 14
    for ln in tl:
        p.append(f'<text x="72" y="{y}" font-family="{FONT}" font-size="22" font-weight="500" fill="{MUTED}">{esc(ln)}</text>')
        y += 32
    # wordmark
    p.append(f'<g transform="translate(72 534)">'
             f'<rect width="40" height="40" rx="10" fill="{INK}"/>'
             f'<path d="M10 25l10 5 10-5M10 20l10 5 10-5M20 10l10 5-10 5-10-5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'
             f'<text x="54" y="27" font-family="{FONT}" font-size="20" font-weight="800" fill="{INK}">StackShade</text>'
             f'<text x="196" y="27" font-family="{FONT}" font-size="17" fill="{MUTED}">· stack-shade.github.io</text></g>')
    # diagram panel
    x0, y0, pw, ph = 660, 70, 470, 490
    p.append(DIAGRAMS[b["kind"]](b["data"], pal, x0, y0, pw, ph))
    p.append("</svg>")
    return "".join(p)


B = []
def add(file, title, kicker, tagline, color, kind, data):
    B.append(dict(file=file, title=title, kicker=kicker, tagline=tagline, color=color, kind=kind, data=data))

# ---- original articles ----
add("http-status-codes-banner.svg", "HTTP Status Codes Explained", "Web Protocols",
    "Every 1xx to 5xx response, and what it tells you when debugging.", "blue", "grid",
    [("1xx", "Informational", "slate"), ("2xx", "Success", "green"), ("3xx", "Redirection", "blue"),
     ("4xx", "Client error", "amber"), ("5xx", "Server error", "rose"), ("418", "Legacy & odd", "violet")])
add("jev-model-banner.svg", "Jev and Typed AI Decisions", "Artificial Intelligence",
    "From state and question to a typed decision an agent can act on.", "violet", "flow",
    ["State", "Question", "Typed decision", "Policy check", "Action"])
add("nlp-from-text-to-transformers-banner.svg", "NLP: From Raw Text to Transformers", "Artificial Intelligence",
    "Tokens, embeddings, attention and the systems built on top.", "violet", "stack",
    ["LLM systems & RAG", "Transformer blocks", "Self-attention", "Embeddings", "Tokens", "Raw text"])
add("url-journey-banner.svg", "What Happens When You Type a URL", "Web Foundations",
    "DNS, TCP, TLS, HTTP and rendering, one hop at a time.", "blue", "flow",
    ["DNS lookup", "TCP handshake", "TLS handshake", "HTTP request", "Render page"])
add("dns-resolution-explained-banner.svg", "DNS Resolution Explained", "Networking",
    "How a name becomes an IP address through the resolver hierarchy.", "teal", "tree",
    (". root", ["com.", "org.", "io."], ["example.com", None, "github.io"]))
add("http1-http2-http3-banner.svg", "HTTP/1.1 vs HTTP/2 vs HTTP/3", "Web Protocols",
    "Connections, multiplexing, head-of-line blocking and QUIC.", "blue", "stack",
    ["HTTP/3 over QUIC (UDP)", "HTTP/2 multiplexed streams", "HTTP/1.1 one request per connection", "TCP + TLS"])
add("database-indexes-btree-banner.svg", "Database Indexes and B-Trees", "Databases",
    "Why the right index turns a full scan into a few page reads.", "amber", "tree",
    ("[ 40 | 80 ]", ["< 40", "40 to 80", "> 80"], ["leaf pages", "leaf pages", "leaf pages"]))
add("redis-caching-banner.svg", "Redis Caching Patterns", "Backend Engineering",
    "Cache-aside, TTLs, invalidation and surviving a stampede.", "rose", "flow",
    ["Request", "Redis: hit?", "Miss: read DB", "SET key EX 300", "Response"])
add("cap-theorem-consistency-banner.svg", "CAP Theorem and Consistency", "Distributed Systems",
    "What a system gives up when the network partitions.", "teal", "grid",
    [("C", "Consistency", "teal"), ("A", "Availability", "blue"), ("P", "Partition tolerance", "violet"),
     ("CP", "Refuse stale reads", "slate")])
add("docker-containers-vs-vms-banner.svg", "Containers vs Virtual Machines", "DevOps",
    "Shared kernel isolation versus full hardware virtualization.", "blue", "compare",
    (("Containers", ["App A | App B", "Container runtime", "Host kernel", "Hardware"]),
     ("VMs", ["App A | App B", "Guest OS x2", "Hypervisor", "Hardware"])))
add("kafka-event-driven-banner.svg", "Kafka and Event-Driven Design", "Backend Engineering",
    "Topics, partitions, consumer groups and replayable logs.", "slate", "flow",
    ["Producer", "Topic: orders", "Partition 0..N", "Consumer group", "Replay from offset"])
add("nextjs-server-components-banner.svg", "Next.js Server Components", "Next.js",
    "Render on the server, ship only the interactive islands.", "slate", "tree",
    ("layout (server)", ["page (server)", "data (server)", "Button (client)"], [None, None, '"use client"']))
add("git-internals-explained-banner.svg", "Git Internals Explained", "Developer Tools",
    "Blobs, trees, commits and refs: a content-addressed store.", "orange", "flow",
    ["refs/heads/main", "commit a1f3", "tree 9c2e", "blob 7d41 (file)"])
add("osi-model-banner.svg", "The OSI Model, Layer by Layer", "Networking Fundamentals",
    "Seven layers that explain where every networking problem lives.", "teal", "stack",
    ["Application", "Presentation", "Session", "Transport", "Network", "Data link", "Physical"])
add("system-design-banner.svg", "Scaling High-Throughput Systems", "Advanced Architecture",
    "Load balancing, sharding, caching and queues under real load.", "violet", "flow",
    ["Clients", "Load balancer", "Stateless services", "Cache + queue", "Sharded storage"])

# ---- imported guides ----
I = "imported-{}.svg".format
add(I("elasticsearch-change-heap-size"), "Elasticsearch Heap Size", "Elasticsearch",
    "Tune JVM heap without starving the OS page cache.", "amber", "stack",
    ["Other services", "Filesystem cache", "Native memory", "JVM heap (Xms = Xmx)"])
add(I("elasticsearch-collapse-search-results"), "Elasticsearch Field Collapsing", "Elasticsearch",
    "Return one best result per group with collapse and inner_hits.", "amber", "flow",
    ["Many matches", "Group by field", "Top hit per group", "inner_hits"])
add(I("elasticsearch-pre-filtering-with-knn-search"), "Filtered kNN Search", "Vector Search",
    "Apply hard constraints before nearest-neighbour retrieval.", "violet", "flow",
    ["Query", "Embedding", "Eligibility filter", "kNN candidates", "Ranked results"])
add(I("fix-kernel-panic-linux"), "Recover from a Bad Kernel", "Linux Troubleshooting",
    "Boot an older kernel from GRUB, then fix the broken one.", "rose", "flow",
    ["Power on", "GRUB menu", "Advanced options", "Older kernel", "Repair & update"])
add(I("how-to-check-battery-capacity-on-linux"), "Linux Battery Health", "Linux Hardware",
    "Compare design capacity with today's full charge.", "green", "grid",
    [("100%", "energy-full-design", "slate"), ("82%", "energy-full", "green"),
     ("64%", "current charge", "amber"), ("upower", "read it with", "blue")])
add(I("how-to-configure-firewall-ufw-fail2ban-ubuntu"), "UFW + Fail2Ban on Ubuntu", "Server Security",
    "Deny by default, allow what you serve, ban brute-forcers.", "rose", "stack",
    ["Your service", "Fail2Ban bans abusers", "UFW allow 22, 80, 443", "Default deny incoming", "Internet"])
add(I("how-to-connect-a-custom-domain-and-secure-your-server-with-ssl"), "From IP Address to HTTPS", "Web Deployment",
    "DNS records, an Nginx server block and a Let's Encrypt certificate.", "teal", "flow",
    ["example.com", "A / AAAA record", "Server IP", "Nginx :443", "Let's Encrypt"])
add(I("how-to-eliminate-laptop-thermal-throttling-with-high-static-pressure"), "Laptop Thermal Throttling", "Hardware Performance",
    "Measure whether better airflow actually keeps clocks up.", "orange", "flow",
    ["Workload", "Heat", "Cooling path", "Temperature", "Clock speed"])
add(I("how-to-enforce-code-quality-locally-using-pre-commit-hooks"), "Pre-Commit Hooks", "Developer Productivity",
    "Catch lint, format and secret leaks before they reach CI.", "green", "flow",
    ["Edit files", "git commit", "pre-commit hooks", "Pass: commit", "Fail: fix & retry"])
add(I("how-to-fix-soft-404-vulnerabilities-and-block-bots-in-nginx"), "Fix Soft 404s in Nginx", "Web Security",
    "Stop SPA fallbacks from answering /.env with 200 OK.", "rose", "compare",
    (("Before", ["GET /.env", "try_files → index.html", "200 OK (soft 404)"]),
     ("After", ["GET /.env", "deny dotfiles", "404 / 403"])))
add(I("how-to-fix-sticky-hover-states-on-mobile-using-css-hover-media-queries"), "Hover States on Touchscreens", "Frontend UX",
    "Scope :hover to devices that can actually hover.", "blue", "compare",
    (("Mouse", ["hover: hover", "pointer: fine", ":hover applies"]),
     ("Touch", ["hover: none", "pointer: coarse", "use :active"])))
add(I("how-to-manually-deploy-a-vuejs-and-fastapi-application"), "Deploy Vue.js + FastAPI", "Full-Stack Deployment",
    "One VM, Gunicorn, Supervisor and Nginx, set up by hand.", "green", "tree",
    ("Nginx :443", ["Vue dist/", "/api → :8000"], ["static files", "Gunicorn + FastAPI"]))
add(I("how-to-optimize-global-performance-with-a-cdn-and-nginx-caching"), "CDN + Nginx Caching", "Web Performance",
    "Cache hashed assets for a year, keep HTML fresh.", "blue", "flow",
    ["Visitor", "CDN edge", "Origin Nginx", "Assets / API"])
add(I("how-to-protect-your-home-server-from-power-outages-using-nut"), "UPS + NUT Shutdown", "Self-Hosting",
    "Turn battery runtime into a clean, automatic shutdown.", "amber", "flow",
    ["Mains power", "UPS", "NUT: upsd", "upsmon", "Clean shutdown"])
add(I("how-to-replace-font-awesome-with-compile-time-inline-svgs-in-vite"), "Icon Fonts to Inline SVGs", "Frontend Performance",
    "Ship only the icons you use, resolved at build time in Vite.", "violet", "compare",
    (("Icon font", ["Whole font file", "Extra request", "Flash of missing icon"]),
     ("Build-time SVG", ["Only used icons", "Inlined in HTML", "Styled with CSS"])))
add(I("how-to-self-host-and-securely-manage-meilisearch"), "Self-Host Meilisearch", "Search Infrastructure",
    "Keep the engine private and expose search through your API.", "violet", "flow",
    ["Browser", "Your API", "Meilisearch (private)", "Index + backups"])
add(I("how-to-self-host-google-fonts-with-fontsource-to-improve-web-performance"), "Self-Host Fonts with Fontsource", "Web Performance",
    "Fewer third-party requests and full control over loading.", "blue", "compare",
    (("Google Fonts CDN", ["HTML", "fonts.googleapis.com", "fonts.gstatic.com", "Text paints"]),
     ("Fontsource", ["HTML", "Bundled CSS", "Same-origin woff2", "Text paints"])))
add(I("how-to-set-up-a-secure-cloud-server-with-ubuntu-and-ssh"), "Secure Ubuntu Server Setup", "Server Security",
    "SSH keys, a non-root user and a way back in if you lock up.", "rose", "stack",
    ["Your apps", "sudo user, root login off", "SSH keys only", "Firewall", "Fresh Ubuntu VM"])
add(I("how-to-set-up-nginx-as-a-reverse-proxy-and-configure-security-headers"), "Nginx Reverse Proxy", "Reverse Proxy",
    "Route, terminate TLS and add security headers in one place.", "green", "tree",
    ("Nginx :443", ["/ → Vue files", "/api → :8000"], ["HSTS, CSP", "X-Forwarded-*"]))
add(I("how-to-verify-your-server-firewall-rules-using-nmap"), "Verify Firewalls with Nmap", "Security Validation",
    "Scan from outside to see what your server really exposes.", "rose", "grid",
    [("open", "service answers", "rose"), ("closed", "host replies, no service", "amber"),
     ("filtered", "firewall drops it", "green"), ("nmap", "-sS -p- host", "slate")])
add(I("how-to-warp-and-angle-your-designs-in-inkscape"), "Inkscape Perspective Mockups", "Design Tools",
    "Warp logos and text onto angled or curved surfaces.", "orange", "flow",
    ["Target surface", "Guide shape", "Perspective / Envelope", "Mockup"])
add(I("inkscape-clean-up-document"), "Clean Up Inkscape SVGs", "Design Optimization",
    "Strip hidden baggage without breaking the artwork.", "orange", "flow",
    ["Duplicate file", "Inspect defs", "Clean up document", "Save optimized", "Compare visually"])
add(I("local-ai-stack-on-linux"), "A Local AI Stack on Linux", "Local AI",
    "llama.cpp, model switching, a chat UI, embeddings and speech.", "violet", "stack",
    ["LibreChat UI", "llama-swap router", "llama.cpp server", "GGUF models", "CPU / GPU"])

if __name__ == "__main__":
    out = sys.argv[1]
    for b in B:
        with open(os.path.join(out, b["file"]), "w") as f:
            f.write(banner(b))
    print(len(B), "banners")
