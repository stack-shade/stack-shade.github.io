/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";

const article = getArticle("dns-resolution-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

type RecordRow = { id: string; type: string; holds: string; note: string };

const RECORD_COLUMNS: TableColumn<RecordRow>[] = [
  { key: "type", header: "Type" },
  { key: "holds", header: "Holds" },
  { key: "note", header: "Watch out for" },
];

const RECORD_ROWS: RecordRow[] = [
  { id: "a", type: "A / AAAA", holds: "IPv4 / IPv6 address", note: "A broken AAAA makes IPv6 clients slow or fail while IPv4 works" },
  { id: "cname", type: "CNAME", holds: "Alias to another name", note: "Cannot coexist with other records at the same name, so not at the zone apex" },
  { id: "mx", type: "MX", holds: "Mail servers with priority", note: "Must point to a hostname, not an IP or a CNAME" },
  { id: "txt", type: "TXT", holds: "Free text: SPF, DKIM, DMARC, domain verification", note: "Only one SPF record per name; long values are split into 255-byte strings" },
  { id: "ns", type: "NS", holds: "Authoritative servers for a zone", note: "Parent and child NS sets should match" },
  { id: "soa", type: "SOA", holds: "Zone metadata, serial, negative-cache TTL", note: "The last field controls how long NXDOMAIN is cached" },
  { id: "caa", type: "CAA", holds: "Which CAs may issue certificates", note: "A wrong CAA blocks certificate renewal" },
  { id: "https", type: "HTTPS / SVCB", holds: "Service parameters: ALPN, ports, address hints", note: "Lets clients learn about HTTP/3 before connecting" },
  { id: "ptr", type: "PTR", holds: "Reverse lookup, IP to name", note: "Controlled by whoever owns the IP block, not the domain" },
];

export default function DnsResolutionPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        You change a DNS record, test it, and it works. Ten minutes later a colleague in another office still reaches the
        old server, your monitoring reports a mix of both, and someone says "DNS propagation takes 48 hours". That
        sentence is not quite true, and believing it makes outages longer. DNS does not propagate. Caches expire, and
        every cache expires on its own schedule.
      </Text>
      <Text as="p" display="block">
        This article walks through exactly who asks whom during a lookup, how caching and TTLs really behave, how to read
        {" "}<Code>dig</Code> output, and the failure modes that make DNS the punchline of so many incident reviews.
      </Text>

      <Heading level={2} id="mental-model">The mental model</Heading>
      <Text as="p" display="block">
        DNS is a distributed, hierarchical database where each level <Text weight="semibold">delegates</Text>
        {" "}authority for the level below it, and where every answer can be cached for a time chosen by its owner.
        Four roles take part:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">Stub resolver.</Text> The small client in your OS (glibc,
          {" "}<Code>systemd-resolved</Code>, macOS <Code>mDNSResponder</Code>). It asks one question and expects a final
          answer.</>} />
        <ListItem label={<><Text weight="semibold">Recursive resolver.</Text> Your ISP's resolver, your company's, or a
          public one like <Code>1.1.1.1</Code> or <Code>8.8.8.8</Code>. It does the legwork and caches results for
          everyone who uses it.</>} />
        <ListItem label={<><Text weight="semibold">Root and TLD servers.</Text> They do not know addresses for your
          domain. They only know who to ask next.</>} />
        <ListItem label={<><Text weight="semibold">Authoritative server.</Text> The server that holds the zone for a
          domain, run by your DNS provider. Its answers are the source of truth.</>} />
      </List>
      <Text as="p" display="block">
        The stub resolver sends a <Text weight="semibold">recursive</Text> query ("give me the answer"). The recursive
        resolver sends <Text weight="semibold">iterative</Text> queries ("tell me the answer or who knows more") and
        follows referrals down the tree.
      </Text>

      <Heading level={2} id="full-lookup">A full lookup, step by step</Heading>
      <Text as="p" display="block">
        Take a cold lookup of <Code>api.shop.example.com</Code>, with nothing cached anywhere:
      </Text>
      <List listStyle="decimal">
        <ListItem label={<>The application calls <Code>getaddrinfo()</Code>. The OS checks <Code>/etc/hosts</Code> and its
          own cache, finds nothing, and sends a UDP query to the resolver listed in its configuration.</>} />
        <ListItem label={<>The recursive resolver asks a <Text weight="semibold">root server</Text> for
          {" "}<Code>api.shop.example.com</Code>. There are 13 root server identities (<Code>a.root-servers.net</Code>
          {" "}to <Code>m.root-servers.net</Code>), served by well over a thousand anycast instances worldwide. The root
          does not know the answer and replies with a <Text weight="semibold">referral</Text>: the NS records for
          {" "}<Code>.com</Code> plus their IP addresses.</>} />
        <ListItem label={<>The resolver asks a <Code>.com</Code> TLD server, for example
          {" "}<Code>a.gtld-servers.net</Code>. It replies with another referral: the NS records for
          {" "}<Code>example.com</Code>.</>} />
        <ListItem label={<>The resolver asks one of <Code>example.com</Code>'s authoritative servers. That server
          answers with the A or AAAA record, and sets the <Code>aa</Code> (authoritative answer) flag.</>} />
        <ListItem label={<>The resolver caches every record it received, each for its own TTL, and returns the answer to
          the stub, which hands an address to the application.</>} />
      </List>
      <Text as="p" display="block">
        There is a chicken-and-egg problem in step 3. If <Code>example.com</Code>'s name server is
        {" "}<Code>ns1.example.com</Code>, the resolver needs to resolve a name inside the zone in order to reach the
        zone. The parent solves this with <Text weight="semibold">glue records</Text>: it includes the name server's IP
        address in the referral itself.
      </Text>
      <Text as="p" display="block">
        You can watch this whole chain with <Code>dig +trace</Code>, which does the iteration itself instead of asking
        your resolver:
      </Text>
      <CodeBlock
        title="dig +trace (abbreviated; servers and timings will differ)"
        language="bash"
        width="100%"
        code={`$ dig +trace www.example.com

.                   518400  IN  NS  a.root-servers.net.
.                   518400  IN  NS  b.root-servers.net.
;; Received 239 bytes from 127.0.0.53#53 in 1 ms

com.                172800  IN  NS  a.gtld-servers.net.
com.                172800  IN  NS  b.gtld-servers.net.
;; Received 1170 bytes from 198.41.0.4#53(a.root-servers.net) in 12 ms

example.com.        172800  IN  NS  <provider name server>.
;; Received 330 bytes from 192.5.6.30#53(a.gtld-servers.net) in 20 ms

www.example.com.    300     IN  A   <address>
;; Received 60 bytes from <provider name server> in 18 ms`}
      />
      <Text as="p" display="block">
        Note the TTLs on the referrals: the root delegates <Code>.com</Code> for 172,800 seconds (two days). A busy
        resolver almost never talks to the root or TLD servers for popular zones, which is why a full cold lookup with
        three or four round trips (perhaps 50 to 200 ms in total) is rare in practice and a cache hit at the resolver
        takes a few milliseconds.
      </Text>

      <Heading level={2} id="caching-and-ttl">Caching and TTL, precisely</Heading>
      <Text as="p" display="block">
        A lookup can be answered by several caches before it reaches an authoritative server: the browser's own short
        cache, the OS cache, a local forwarder (a home router or <Code>systemd-resolved</Code>), and the recursive
        resolver. Each record carries a <Text weight="semibold">TTL</Text> in seconds, set by the zone owner. When a
        resolver caches a record, it counts the TTL down. Ask it again and the TTL in the answer will be smaller. When it
        reaches zero, the next query triggers a fresh lookup.
      </Text>
      <Text as="p" display="block">
        So "propagation" is really this: after you change a record, every cache that holds the old value keeps serving it
        until its copy expires. The worst case is the old TTL, measured from the last time each resolver fetched it.
        Some resolvers also enforce their own minimum or maximum TTLs, and some applications cache indefinitely.
      </Text>
      <Text as="p" display="block">
        Negative answers are cached too. If you query a name before creating it, resolvers cache the NXDOMAIN for the
        lesser of the SOA record's TTL and its last field, the negative-caching TTL (RFC 2308). Querying a record right
        before you create it can make it "missing" for an hour.
      </Text>

      <Heading level={2} id="ttl-migration">Worked example: migrating a server with no stale traffic</Heading>
      <Text as="p" display="block">
        <Code>www.example.com</Code> has an A record pointing to <Code>203.0.113.10</Code> with a TTL of 86,400 seconds
        (24 hours). You want to move it to <Code>203.0.113.20</Code> with minimal stale traffic.
      </Text>
      <List listStyle="decimal">
        <ListItem label={<><Text weight="semibold">T − 24 h:</Text> lower the TTL to 300 seconds. Resolvers that cached
          the record just before this change will hold the 24-hour copy until it expires, so you must wait the full old
          TTL.</>} />
        <ListItem label={<><Text weight="semibold">T:</Text> every cache now holds the record for at most 5 minutes.
          Change the address to <Code>203.0.113.20</Code>, and keep the old server running.</>} />
        <ListItem label={<><Text weight="semibold">T + 5 min:</Text> well-behaved caches have the new address. Watch
          traffic on the old server fall toward zero. Some long-lived clients will lag.</>} />
        <ListItem label={<><Text weight="semibold">T + 1 day or later:</Text> once traffic on the old server has stopped,
          raise the TTL back to an hour or more and decommission the old host.</>} />
      </List>
      <Text as="p" display="block">
        The arithmetic of the trade-off: at a 300-second TTL, each resolver re-queries at most 12 times per hour per
        record; at 86,400 seconds, once a day. Your authoritative provider can handle the extra queries easily. What you
        lose with short TTLs is a little latency on cache misses and some resilience: if your DNS provider has an outage,
        long TTLs keep answers alive in caches for longer.
      </Text>

      <Heading level={2} id="record-types">Record types that matter</Heading>
      <Table<RecordRow> data={RECORD_ROWS} columns={RECORD_COLUMNS} idKey="id" density="compact" verticalAlign="top" />
      <Text as="p" display="block">
        The CNAME restriction is the most common surprise. The zone apex (<Code>example.com</Code> itself) must have SOA
        and NS records, so it cannot also have a CNAME. Providers work around this with non-standard
        {" "}<Code>ALIAS</Code> or "CNAME flattening" records, which they resolve server-side and return as plain A and
        AAAA answers.
      </Text>

      <Heading level={2} id="reading-dig">Reading dig output</Heading>
      <CodeBlock
        title="Everyday debugging commands"
        language="bash"
        width="100%"
        code={`dig example.com A +short              # just the answer
dig @1.1.1.1 example.com AAAA          # ask a specific resolver
dig @ns1.provider.net example.com A +norecurse   # ask the authority directly
dig example.com TXT                    # SPF, DKIM, verification records
dig -x 203.0.113.10                    # reverse (PTR) lookup
dig +dnssec example.com A              # show RRSIG records, check the ad flag
dig +tcp example.com ANY               # force TCP

resolvectl query example.com           # what systemd-resolved returns
getent hosts example.com               # what applications see (includes /etc/hosts)`}
      />
      <Text as="p" display="block">
        In a full <Code>dig</Code> response, read the header first:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Code>status:</Code> <Code>NOERROR</Code> means the name exists (the answer section may still
          be empty, which is NODATA: the name exists but has no record of that type). <Code>NXDOMAIN</Code> means the
          name does not exist. <Code>SERVFAIL</Code> means the resolver could not get a usable answer, often because of
          DNSSEC validation failure or unreachable authoritative servers. <Code>REFUSED</Code> means the server will not
          answer you.</>} />
        <ListItem label={<><Code>flags:</Code> <Code>rd</Code> recursion desired, <Code>ra</Code> recursion available,
          {" "}<Code>aa</Code> authoritative answer, <Code>ad</Code> DNSSEC-validated data, <Code>tc</Code> truncated.</>} />
        <ListItem label={<>The second column of each answer is the remaining TTL. Run the query twice against a
          resolver and watch it decrease.</>} />
      </List>
      <Text as="p" display="block">
        The <Code>getent</Code> check matters because applications do not use <Code>dig</Code>. They go through the
        system resolver, which reads <Code>/etc/hosts</Code>, <Code>/etc/nsswitch.conf</Code> and search domains first.
        If <Code>dig</Code> and your app disagree, the difference is usually in that layer.
      </Text>

      <Heading level={2} id="transport-and-security">Transport, size limits and security</Heading>
      <Text as="p" display="block">
        Classic DNS uses UDP port 53. The original limit was 512 bytes per message; EDNS(0) lets clients advertise a
        larger buffer, and since DNS Flag Day 2020 the recommended value is 1,232 bytes to avoid IP fragmentation. If an
        answer does not fit, the server sets the <Code>tc</Code> flag and the client retries over TCP. Firewalls that
        block TCP port 53 break large responses, such as DNSSEC-signed answers or long TXT records.
      </Text>
      <Text as="p" display="block">
        Plain DNS is unencrypted and unauthenticated. Two separate mechanisms address that:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">DNSSEC</Text> provides authenticity. Zones sign their records
          (<Code>RRSIG</Code>), publish their keys (<Code>DNSKEY</Code>), and the parent vouches for the child's key with a
          {" "}<Code>DS</Code> record, forming a chain of trust up to the root. It does not encrypt anything.</>} />
        <ListItem label={<><Text weight="semibold">DNS over TLS</Text> (port 853) and <Text weight="semibold">DNS over
          HTTPS</Text> (port 443) provide privacy between the client and its resolver. They do not prove the resolver's
          answer is genuine.</>} />
      </List>

      <Heading level={2} id="dns-and-cdns">DNS as a traffic router</Heading>
      <Text as="p" display="block">
        Authoritative servers do not have to give everyone the same answer. CDNs and global load balancers use GeoDNS to
        return the address of an edge close to the resolver, remove unhealthy regions from answers, and shift weights
        during deploys. Because the authoritative server sees the resolver's address, not yours, a user in Mumbai using a
        resolver in Frankfurt can be routed to Europe. The EDNS Client Subnet extension passes a truncated client prefix
        to fix this, at some privacy cost. Many CDNs instead use anycast, where the same IP is announced from every edge
        and BGP routing picks the nearest one.
      </Text>

      <Heading level={2} id="failure-modes">Failure modes</Heading>
      <Banner
        status="warning"
        title="A DNS change is a production deploy"
        description={
          <>
            It affects every client, it cannot be rolled back faster than the TTL you published, and caches you do not
            control will keep the bad answer. Review it like code.
          </>
        }
      />
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">Expired DNSSEC signatures or a mismatched DS record</Text> after
          changing providers. Validating resolvers return SERVFAIL for the whole domain while non-validating ones work
          fine, so the outage looks partial and random.</>} />
        <ListItem label={<><Text weight="semibold">Lame delegation:</Text> the parent lists a name server that no longer
          serves the zone. Some lookups time out and retry, adding seconds of latency.</>} />
        <ListItem label={<><Text weight="semibold">Kubernetes search domains:</Text> pods default to
          {" "}<Code>ndots:5</Code>, so a lookup of <Code>api.stripe.com</Code> (two dots) first tries
          {" "}<Code>api.stripe.com.default.svc.cluster.local</Code> and other search suffixes, each for A and AAAA.
          One external lookup becomes up to eight or more queries. Use fully qualified names with a trailing dot or lower
          {" "}<Code>ndots</Code>.</>} />
        <ListItem label={<><Text weight="semibold">Applications that cache forever.</Text> The JVM caches successful
          lookups indefinitely when a security manager is installed, and for 30 seconds otherwise; connection pools may
          never re-resolve at all. Long-lived clients keep talking to the old IP after a migration.</>} />
        <ListItem label={<><Text weight="semibold">Resolver outages.</Text> If the recursive resolver is down or slow,
          every name fails, even though authoritative DNS is healthy.</>} />
        <ListItem label={<><Text weight="semibold">DNS is fine, something else is not.</Text> A correct answer that
          points at a server with an expired certificate or a stopped process looks like "the site is down", not like
          DNS. Check the layer after DNS before changing records.</>} />
      </List>

      <Heading level={2} id="common-mistakes">Common mistakes</Heading>
      <List listStyle="disc">
        <ListItem label={<>Lowering the TTL at the same time as changing the record. Caches already hold the old record
          with the old long TTL.</>} />
        <ListItem label={<>Testing a record before creating it, which caches the NXDOMAIN.</>} />
        <ListItem label={<>Putting a CNAME at the apex, or a CNAME alongside MX or TXT records at the same name.</>} />
        <ListItem label={<>Publishing two SPF TXT records, which makes SPF evaluation fail.</>} />
        <ListItem label={<>Debugging with <Code>dig</Code> against a public resolver while the app uses a different
          internal resolver with split-horizon zones.</>} />
        <ListItem label={<>Forgetting the trailing dot in zone files, so <Code>www.example.com</Code> becomes
          {" "}<Code>www.example.com.example.com</Code>.</>} />
        <ListItem label={<>Flushing your laptop's cache (<Code>resolvectl flush-caches</Code>, or on macOS
          {" "}<Code>sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder</Code>) and assuming the world is now
          updated too.</>} />
      </List>

      <Heading level={2} id="recap">Recap checklist</Heading>
      <List listStyle="disc">
        <ListItem label={<>Stub asks recursive; recursive iterates root, TLD, authoritative and caches everything.</>} />
        <ListItem label={<>DNS does not propagate: caches expire. The worst case is the previous TTL.</>} />
        <ListItem label={<>Lower TTLs one full old-TTL before a change, then raise them again afterwards.</>} />
        <ListItem label={<>Negative answers are cached according to the SOA record.</>} />
        <ListItem label={<>Use <Code>dig +trace</Code> for delegation, <Code>dig @authority +norecurse</Code> for the
          source of truth, and <Code>getent hosts</Code> for what applications see.</>} />
        <ListItem label={<>DNSSEC gives authenticity, DoT and DoH give privacy; neither gives both.</>} />
      </List>

      <Text as="p" display="block">
        DNS is only the first step of a request. Follow the rest of the path in
        {" "}<Link href="/blog/what-happens-when-you-type-url">what happens when you type a URL</Link>,
        then see what happens once the connection opens in the
        {" "}<Link href="/blog/http1-http2-http3">HTTP/1.1, HTTP/2 and HTTP/3 guide</Link>.
      </Text>
    </ArticleShell>
  );
}
