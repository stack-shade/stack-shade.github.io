import type { Metadata } from "next";
import React, { Fragment } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("http-status-codes-explained")!;

export const metadata: Metadata = buildArticleMetadata(article);

type StatusKind = "info" | "success" | "redirect" | "client" | "server" | "legacy";

interface StatusEntry {
  code: number;
  name: string;
  kind: StatusKind;
  summary: string;
  practical: string;
}

const groups: Array<{
  range: string;
  title: string;
  intro: string;
  entries: StatusEntry[];
}> = [
  {
    range: "1xx",
    title: "Informational responses",
    intro:
      "These are interim responses. The final outcome of the request has not necessarily arrived yet. They are most useful when the transport or server needs to communicate progress, protocol changes, or hints without ending the exchange.",
    entries: [
      { code: 100, name: "Continue", kind: "info", summary: "The server is saying that the request headers look acceptable so far, so the client may continue sending the request body.", practical: "You will most often see this around Expect: 100-continue for potentially large uploads. It lets clients avoid sending a large body when the server is likely to reject the request immediately." },
      { code: 101, name: "Switching Protocols", kind: "info", summary: "The server agrees to change protocols in response to an Upgrade request.", practical: "This is associated with protocol upgrades such as WebSocket over HTTP/1.1. Treat the Upgrade and Connection headers as part of the negotiation rather than reading 101 as ordinary application success." },
      { code: 102, name: "Processing", kind: "legacy", summary: "An old WebDAV interim status that signaled a request had been received while work was still happening.", practical: "MDN marks 102 as deprecated and notes it was removed from WebDAV by RFC 4918. Do not design a new API around it; recognize it when reading historical documentation or server traces." },
      { code: 103, name: "Early Hints", kind: "info", summary: "An interim response that can give the browser resource-loading hints before the final response is ready.", practical: "It is primarily paired with Link headers so a user agent can begin preload or preconnect work early. The 103 is not the page response; the final response still follows." },
    ],
  },
  {
    range: "2xx",
    title: "Successful responses",
    intro:
      "A 2xx response means the request was successfully processed at the HTTP level. Success still has different shapes: fetching data, creating something, accepting asynchronous work, returning no body, or returning a partial representation.",
    entries: [
      { code: 200, name: "OK", kind: "success", summary: "The request succeeded; the exact meaning depends on the request method and resource.", practical: "GET returns the representation, HEAD returns the same headers without a body, and POST can return the result of the action. Do not use 200 as a substitute for every possible business outcome." },
      { code: 201, name: "Created", kind: "success", summary: "The request resulted in a new resource being created.", practical: "This is a natural response for resource-creating POST or PUT operations. Include a Location header pointing at the new resource so the client does not have to guess its URL." },
      { code: 202, name: "Accepted", kind: "success", summary: "The server accepted the request for processing, but the work is not complete yet.", practical: "Use this for asynchronous jobs, imports, report generation, queues, and batch processing. HTTP does not later turn the same 202 into a final response, so a useful API commonly returns a job identifier or status URL." },
      { code: 203, name: "Non-Authoritative Information", kind: "success", summary: "The response metadata is not exactly the same as the origin's because the response came through a transformed or third-party copy.", practical: "It is specialized and much less common than 200. Prefer 200 for ordinary application responses unless the distinction about non-origin metadata matters." },
      { code: 204, name: "No Content", kind: "success", summary: "The operation succeeded and there is intentionally no response body.", practical: "This fits actions such as successful deletes or updates where the client already has everything it needs. Headers can still carry useful metadata." },
      { code: 205, name: "Reset Content", kind: "success", summary: "The server is asking the client to reset the document or input state that initiated the request.", practical: "It is uncommon in modern API design. A form-like interaction is the simplest mental model: submit successfully, then clear or reset the controls that produced the request." },
      { code: 206, name: "Partial Content", kind: "success", summary: "The server is returning only the requested range or ranges of a representation.", practical: "This is important for resumable downloads, media seeking, and Range requests. Content-Range describes which part is being returned." },
      { code: 207, name: "Multi-Status", kind: "success", summary: "A WebDAV response that can carry different outcomes for multiple resources inside one higher-level operation.", practical: "It is useful when one operation spans several resources and one yes/no result would hide important detail. Outside WebDAV, many APIs use their own response envelopes." },
      { code: 208, name: "Already Reported", kind: "success", summary: "A WebDAV-specific response used to avoid repeatedly enumerating the same internal collection members.", practical: "You are unlikely to need it in ordinary REST APIs. Recognize it as a WebDAV optimization rather than a general-purpose application status." },
      { code: 226, name: "IM Used", kind: "success", summary: "A GET response that reflects one or more instance manipulations applied to the selected representation.", practical: "It belongs to a specialized HTTP feature family and is rarely encountered in mainstream application code. For debugging, understand it as a successful transformed representation." },
    ],
  },
  {
    range: "3xx",
    title: "Redirection and cache responses",
    intro:
      "3xx responses do not simply mean failure. They change how the client should continue the interaction. Some move a URL, some preserve a cached representation, and some exist for protocol compatibility.",
    entries: [
      { code: 300, name: "Multiple Choices", kind: "redirect", summary: "More than one representation or destination could satisfy the request.", practical: "It is uncommon because HTTP does not mandate one universal automatic selection algorithm. Explicit application-level choices are usually easier for modern clients." },
      { code: 301, name: "Moved Permanently", kind: "redirect", summary: "The requested resource has a new permanent URL.", practical: "Use it for stable migrations such as old pages moving to canonical locations. Browsers cache 301s aggressively, so a mistaken one can stick for a long time. Most clients turn a redirected POST into a GET, so use 308 for non-GET endpoints." },
      { code: 302, name: "Found", kind: "redirect", summary: "The requested resource is temporarily available at another URI.", practical: "Treat it as temporary. Like 301, most clients change a redirected POST into a GET; use 307 when the method must be kept." },
      { code: 303, name: "See Other", kind: "redirect", summary: "The client should retrieve another URI using GET.", practical: "A classic use is POST/Redirect/GET: accept a mutation, then send the browser to a GET page representing the resulting state." },
      { code: 304, name: "Not Modified", kind: "redirect", summary: "The cached representation is still valid, so the client can reuse its existing copy.", practical: "304 is about conditional requests and cache validation, not a missing resource. It avoids transferring a representation that the client already has." },
      { code: 305, name: "Use Proxy", kind: "legacy", summary: "A historical status asking the client to use a proxy for the requested resource.", practical: "MDN marks 305 as deprecated because its in-band proxy configuration created security problems. New systems should not rely on it." },
      { code: 306, name: "Unused", kind: "legacy", summary: "A reserved status number that is no longer used.", practical: "IANA currently lists 306 as unused. Treat it as protocol history, not as an application response you should emit." },
      { code: 307, name: "Temporary Redirect", kind: "redirect", summary: "The resource is temporarily elsewhere, and the client must keep the original HTTP method when following the redirect.", practical: "This is especially important for POST, PUT, PATCH, and other non-GET requests. Use 307 when method preservation must be explicit." },
      { code: 308, name: "Permanent Redirect", kind: "redirect", summary: "The resource has permanently moved and the client must preserve the original method when following the new location.", practical: "Use 308 when you need the permanence of 301 plus explicit method preservation. It works well for API endpoint migrations." },
    ],
  },
  {
    range: "4xx",
    title: "Client error responses",
    intro:
      "A 4xx response tells you that the request could not be processed because something about the request, access context, target resource, or a client-controlled limit prevented success.",
    entries: [
      { code: 400, name: "Bad Request", kind: "client", summary: "The request is malformed or otherwise invalid from the server's point of view.", practical: "Use it for broken syntax, invalid framing, or malformed request structures. It is the broad request-invalid bucket, so prefer a more precise status when one fits." },
      { code: 401, name: "Unauthorized", kind: "client", summary: "The client has not successfully authenticated for the requested operation.", practical: "Despite the name, the key distinction is authentication rather than permission. The response must include a WWW-Authenticate header describing how to authenticate, for example Bearer or Basic." },
      { code: 402, name: "Payment Required", kind: "client", summary: "Originally reserved for digital payment scenarios without a single standardized real-world convention.", practical: "Some SaaS products use 402 for subscription or payment gates, but that is an application convention. Document the meaning explicitly if you adopt it." },
      { code: 403, name: "Forbidden", kind: "client", summary: "The server will not grant access to the requested resource.", practical: "Think authorization rather than authentication. A server can intentionally return 404 instead when revealing that a protected resource exists would itself be sensitive." },
      { code: 404, name: "Not Found", kind: "client", summary: "The server cannot find the requested resource or endpoint.", practical: "This is normal for missing pages, unknown routes, and API resources that do not exist. It can also be used for deliberate information hiding." },
      { code: 405, name: "Method Not Allowed", kind: "client", summary: "The server understands the HTTP method, but the target resource does not allow that method.", practical: "For example, an API might expose GET and PATCH for a resource but not DELETE. The response must include an Allow header listing the methods the resource does support." },
      { code: 406, name: "Not Acceptable", kind: "client", summary: "Server-driven content negotiation cannot produce a representation satisfying the client's stated preferences.", practical: "This can arise from Accept, language, encoding, or related negotiation rules. The request can be structurally valid while no acceptable representation exists." },
      { code: 407, name: "Proxy Authentication Required", kind: "client", summary: "A proxy between the client and origin requires authentication before it will forward the request.", practical: "Read it as the proxy equivalent of 401. The authentication context belongs to the intermediary rather than the origin application." },
      { code: 408, name: "Request Timeout", kind: "client", summary: "The server is ending an idle or incomplete connection because it waited too long.", practical: "It can appear around pre-connections or other idle connections. A server can also simply close the connection without sending 408." },
      { code: 409, name: "Conflict", kind: "client", summary: "The request conflicts with the current state of the target resource or server.", practical: "Use it when the request is valid in isolation but cannot be applied to current state, such as conflicting edits or uniqueness constraints." },
      { code: 410, name: "Gone", kind: "client", summary: "The server knows the resource was removed permanently and has no forwarding location.", practical: "It communicates stronger removal intent than 404, but APIs do not need to use it for every deleted database row." },
      { code: 411, name: "Length Required", kind: "client", summary: "The server requires a Content-Length field before processing the request.", practical: "It is mainly a protocol-level framing requirement. It can surface when custom clients and servers disagree about request framing." },
      { code: 412, name: "Precondition Failed", kind: "client", summary: "A conditional request included preconditions that are not satisfied by the current resource state.", practical: "This is central to optimistic concurrency. If-Match can mean 'update only when the representation is still the version I read'." },
      { code: 413, name: "Content Too Large", kind: "client", summary: "The request body exceeds a limit imposed by the server.", practical: "CDNs, WAFs, reverse proxies, and applications can enforce different ceilings. Compare the payload against the limit at each layer." },
      { code: 414, name: "URI Too Long", kind: "client", summary: "The request URI is longer than the server is willing or able to process.", practical: "Huge query strings, encoded state blobs, or recursive URL construction can trigger it. Simplify the URL or move suitable state into the request body." },
      { code: 415, name: "Unsupported Media Type", kind: "client", summary: "The server does not support the media format of the request content.", practical: "A common example is sending application/xml to an endpoint that accepts only application/json. Check Content-Type and the actual payload first." },
      { code: 416, name: "Range Not Satisfiable", kind: "client", summary: "A Range request asks for bytes that cannot be fulfilled from the selected representation.", practical: "It commonly appears around downloads or media clients that have stale byte offsets. Compare the requested range with the current representation size." },
      { code: 417, name: "Expectation Failed", kind: "client", summary: "The server cannot satisfy the expectation expressed in the request's Expect header.", practical: "This is a protocol negotiation problem, not a generic application validation error. It is uncommon in ordinary browser traffic." },
      { code: 418, name: "I'm a teapot", kind: "legacy", summary: "A humorous status from an April Fools specification, associated with refusing to brew coffee using a teapot.", practical: "MDN documents 418, while IANA currently lists it as unused. The practical lesson is historical: do not build production control flow around the joke." },
      { code: 421, name: "Misdirected Request", kind: "client", summary: "The request reached a server that cannot serve the combination of scheme and authority in the request.", practical: "It can surface with connection reuse, virtual hosting, or HTTP/2 authority routing when a connection lands on a server that cannot correctly answer for that origin." },
      { code: 422, name: "Unprocessable Content", kind: "client", summary: "The request is syntactically valid, but semantic rules prevent it from being carried out.", practical: "This is a useful API distinction from 400: the JSON can parse correctly while a field value, state transition, or validation rule still makes the operation impossible." },
      { code: 423, name: "Locked", kind: "client", summary: "The target resource is locked, historically in WebDAV workflows.", practical: "The request may be valid, but the lock prevents the operation. Modern APIs often model similar state with domain-specific conflicts." },
      { code: 424, name: "Failed Dependency", kind: "client", summary: "A request failed because a dependent operation failed first, particularly in WebDAV.", practical: "It expresses causal dependency inside a multi-operation exchange. Ordinary JSON APIs often communicate the same relationship inside an error envelope." },
      { code: 425, name: "Too Early", kind: "client", summary: "The server declines to process the request because it is concerned the request may be replayed.", practical: "Defined for TLS 1.3 early data (0-RTT), which an attacker can replay. The client can retry the request after the handshake completes." },
      { code: 426, name: "Upgrade Required", kind: "client", summary: "The server refuses the current protocol but indicates that the client could succeed after upgrading.", practical: "The Upgrade header describes acceptable protocol alternatives. It is a compatibility signal rather than a generic software-version error." },
      { code: 428, name: "Precondition Required", kind: "client", summary: "The origin requires the client to send a conditional request.", practical: "It is designed to prevent lost updates. An API can require If-Match so stale clients cannot overwrite newer representations without re-reading them." },
      { code: 429, name: "Too Many Requests", kind: "client", summary: "The client has exceeded a request-rate policy.", practical: "Defined in RFC 6585 rather than the core HTTP spec. Respect Retry-After when supplied and use exponential backoff with jitter rather than retrying at full speed." },
      { code: 431, name: "Request Header Fields Too Large", kind: "client", summary: "The request headers are too large for the server to process.", practical: "Large cookies, custom headers, authentication metadata, or proxy-added fields can contribute. Measure header size across the whole request path." },
      { code: 451, name: "Unavailable For Legal Reasons", kind: "client", summary: "The resource cannot be supplied because a legal requirement prevents delivery.", practical: "Use it when the cause of unavailability is specifically legal rather than technical. A useful response can make that distinction clear to users and operators." },
    ],
  },
  {
    range: "5xx",
    title: "Server and gateway errors",
    intro:
      "A 5xx response means a server-side layer could not fulfil a request that may well have been valid. During incidents, separating application failure, upstream failure, temporary unavailability, and gateway timeout saves a lot of time.",
    entries: [
      { code: 500, name: "Internal Server Error", kind: "server", summary: "The server encountered an unexpected condition and could not produce a more specific server-error response.", practical: "Think unexpected failure inside this server. Check application logs, exception traces, data-store errors, and recent deploys before blaming the client." },
      { code: 501, name: "Not Implemented", kind: "server", summary: "The server does not support the requested method or functionality.", practical: "This differs from 405: 405 is method known but not allowed on a resource, while 501 is about the server not implementing the method at all. HTTP requires GET and HEAD support." },
      { code: 502, name: "Bad Gateway", kind: "server", summary: "A gateway or proxy received an invalid response while trying to satisfy the request through an upstream server.", practical: "Start at the boundary: reverse proxy, load balancer, CDN, API gateway, or service mesh. Then inspect the upstream response and connection lifecycle." },
      { code: 503, name: "Service Unavailable", kind: "server", summary: "The service is temporarily unable to handle the request, commonly because of maintenance or overload.", practical: "Use it for temporary service states. Retry-After can tell clients when to try again, and operators should account for cache behavior." },
      { code: 504, name: "Gateway Timeout", kind: "server", summary: "A gateway did not receive a timely response from an upstream server.", practical: "A 504 is about the intermediary waiting too long. Trace the chain from client to proxy to application to database or external service." },
      { code: 505, name: "HTTP Version Not Supported", kind: "server", summary: "The server does not support the HTTP version used by the request.", practical: "This is a protocol-compatibility problem. Check client/server support and whether an intermediary is introducing a version mismatch." },
      { code: 506, name: "Variant Also Negotiates", kind: "server", summary: "Content negotiation configuration creates a circular selection path in which a chosen variant negotiates again.", practical: "This is usually a configuration problem in specialized negotiation systems. Inspect representation selection and variant rules." },
      { code: 507, name: "Insufficient Storage", kind: "server", summary: "The method cannot be completed because the server cannot store the representation needed, with WebDAV as the classic context.", practical: "Do not assume this always means the operating system disk is full. The limiting storage abstraction can belong to the resource repository." },
      { code: 508, name: "Loop Detected", kind: "server", summary: "The server detected an infinite loop while processing a request, historically in WebDAV binding traversal.", practical: "When encountered outside that context, investigate recursive routing, proxy loops, redirect cycles, or repeated dependency resolution." },
      { code: 510, name: "Not Extended", kind: "legacy", summary: "A status associated with an HTTP extension experiment that is now obsolete.", practical: "IANA marks it obsoleted. Treat it as protocol history rather than a modern application response." },
      { code: 511, name: "Network Authentication Required", kind: "server", summary: "The client must authenticate with the network before it can access the requested resource.", practical: "This is aimed at intermediary-controlled network access such as captive portals rather than application login. Distinguish it from 401." },
    ],
  },
];

const comparisonRows = [
  ["200", "The request completed successfully", "Normal successful response"],
  ["201", "A new resource was created", "POST /resources"],
  ["202", "Work was accepted but is still pending", "Async job / batch"],
  ["204", "Success with no response body", "Successful mutation with nothing else to return"],
  ["301", "Permanent move", "Canonical page migration"],
  ["302", "Temporary move", "Temporary redirect"],
  ["303", "Follow a different URI with GET", "POST/Redirect/GET"],
  ["304", "Cached representation is still valid", "Conditional GET"],
  ["307", "Temporary move; preserve method", "Temporary API redirect"],
  ["308", "Permanent move; preserve method", "Permanent API migration"],
  ["400", "Request itself is invalid", "Malformed input"],
  ["401", "Authentication is required or failed", "Missing/invalid credentials"],
  ["403", "Access is not permitted", "Authorization failure"],
  ["404", "Resource or route cannot be found", "Missing page or record"],
  ["405", "Method is not allowed here", "DELETE not exposed"],
  ["409", "Request conflicts with current state", "State or uniqueness conflict"],
  ["412", "Conditional request failed", "Stale If-Match"],
  ["415", "Payload media type is unsupported", "Wrong Content-Type"],
  ["422", "Semantics are invalid although syntax is valid", "Domain validation"],
  ["429", "Rate limit was exceeded", "Throttled API client"],
  ["500", "Unexpected error inside this server", "Unhandled application failure"],
  ["502", "Gateway got an invalid upstream response", "Proxy to app failure"],
  ["503", "Service is temporarily unavailable", "Maintenance or overload"],
  ["504", "Gateway waited too long for upstream", "Slow downstream dependency"],
];

const faqs = [
  { q: "What is the difference between 401 and 403?", a: "401 is about authentication: the client has not successfully authenticated. 403 is about authorization: the server will not grant access to the resource." },
  { q: "When should an API return 400 vs 422?", a: "Use 400 for malformed or otherwise invalid request structure. 422 is useful when the request is well-formed but its meaning violates domain or semantic rules." },
  { q: "What is the difference between 301, 302, 307, and 308?", a: "301 and 308 communicate permanent moves; 302 and 307 communicate temporary moves. 307 and 308 explicitly preserve the original method when the client follows the redirect." },
  { q: "What is the difference between 500, 502, 503, and 504?", a: "500 is an unexpected failure in the responding server. 502 points to an invalid upstream response through a gateway. 503 means the service is temporarily unavailable. 504 means a gateway did not get an upstream response in time." },
  { q: "Is 404 always a missing page?", a: "No. It can mean a missing API resource or route, and servers can intentionally use it instead of 403 when they do not want to reveal that a protected resource exists." },
  { q: "Is 429 a network error?", a: "No. 429 is an explicit HTTP response saying a request-rate policy was exceeded. A network error occurs when the client cannot successfully exchange an HTTP response at all." },
  { q: "Should an API return 200 with an error object instead of a 4xx?", a: "Usually, no. When the HTTP request failed according to HTTP semantics, a matching 4xx or 5xx gives browsers, proxies, SDKs, monitoring systems, and developers a clearer signal." },
];

const kindBadge: Record<StatusKind, "purple" | "success" | "info" | "warning" | "error" | "neutral"> = {
  info: "purple",
  success: "success",
  redirect: "info",
  client: "warning",
  server: "error",
  legacy: "neutral",
};

function CodeCardGrid({ rows, minWidth = 200 }: { rows: string[][]; minWidth?: number }) {
  return (
    <Grid columns={{ minWidth, max: rows.length }} gap={3}>
      {rows.map(([code, title, body]) => (
        <Card key={code}>
          <VStack gap={2}>
            <Text type="code" weight="bold">{code}</Text>
            <Text weight="semibold">{title}</Text>
            <Text type="supporting" color="secondary">{body}</Text>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

function SimpleTable({ label, headers, rows }: { label: string; headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <ScrollableArea axis="inline" label={label}>
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((header) => (
              <TableHeaderCell key={header}>{header}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <TableCell key={cellIndex}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollableArea>
  );
}

export default function HTTPStatusCodesPage() {
  const allEntries = groups.flatMap((group) => group.entries);
  const legacyEntries = allEntries.filter((entry) => entry.kind === "legacy");
  const activeEntries = allEntries.filter((entry) => entry.kind !== "legacy");

  return (
    <ArticleShell article={article}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((faq) => ({
              "@type": "Question",
              name: faq.q,
              acceptedAnswer: { "@type": "Answer", text: faq.a },
            })),
          }),
        }}
      />

      <Text as="p" display="block">
        HTTP status codes are tiny numbers with enormous debugging value. A browser, reverse proxy, API gateway, service,
        CDN, cache, and observability system can all make different decisions based on the same three digits. The trick is
        not memorizing a wall of numbers; it is learning what each family says about the state of the exchange.
      </Text>

      <Banner
        status="info"
        title="The mental model"
        description={
          <>
            Read the first digit first. <Text weight="semibold">1xx</Text> means the exchange is still progressing. <Text weight="semibold">2xx</Text> means
            success. <Text weight="semibold">3xx</Text> changes where or how the client should continue. <Text weight="semibold">4xx</Text> points toward
            the request or client context. <Text weight="semibold">5xx</Text> points toward the responding server or upstream chain.
          </>
        }
      />

      <Heading level={2} id="at-a-glance">Five families, five questions</Heading>
      <Grid columns={{ minWidth: 150, max: 5 }} gap={3}>
        {([
          ["1xx", "Informational", "Is the exchange still progressing?", "purple"],
          ["2xx", "Success", "Did the server complete the request?", "success"],
          ["3xx", "Redirect / cache", "Should the client continue differently?", "info"],
          ["4xx", "Client error", "What about the request or access context failed?", "warning"],
          ["5xx", "Server error", "What broke in this server or upstream chain?", "error"],
        ] as const).map(([code, title, question, variant]) => (
          <Card key={code}>
            <VStack gap={2}>
              <Link href={"#status-" + code}>
                <Badge label={code} variant={variant} />
              </Link>
              <Text weight="semibold">{title}</Text>
              <Text type="supporting" color="secondary">{question}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Heading level={2} id="common-codes">The codes worth recognizing instantly</Heading>
      <Text as="p" display="block">
        These are the everyday signals that matter most during API design, browser debugging, cache analysis, authentication
        failures, rate limiting, and incident response.
      </Text>
      <SimpleTable
        label="Common HTTP status codes"
        headers={["Code", "Interpretation", "Common context"]}
        rows={comparisonRows.map(([code, interpretation, context]) => [
          <Code key={code}>{code}</Code>,
          interpretation,
          context,
        ])}
      />

      <Heading level={2} id="full-reference">The full reference</Heading>
      <Text as="p" display="block">
        The sections below cover every status code listed in MDN&apos;s reference, grouped by family. The semantics come
        from RFC 9110, plus a few codes defined elsewhere (429 in RFC 6585, the WebDAV codes in RFC 4918). Deprecated,
        unused and obsolete values are kept and marked, because they still appear in old systems and traffic captures. The
        IANA registry lists 306 and 418 as unused and 510 as obsoleted.
      </Text>
      <Text type="supporting" color="secondary" display="block">
        Reference snapshot checked September 24, 2026. MDN page last modified September 17, 2026.
      </Text>

      {groups.map((group) => {
        return (
          <Fragment key={group.range}>
            <Heading level={2} id={"status-" + group.range}>
              {group.range} · {group.title}
            </Heading>
            <Text as="p" display="block">{group.intro}</Text>
            <VStack gap={3}>
              {group.entries.map((entry) => (
                <Card key={entry.code}>
                  <VStack gap={2}>
                    <HStack gap={2} align="center" wrap="wrap">
                      <Badge label={String(entry.code)} variant={kindBadge[entry.kind]} />
                      <Heading level={3} id={"status-" + entry.code}>{entry.name}</Heading>
                      {entry.kind === "legacy" && <Badge label="Legacy / special" />}
                    </HStack>
                    <Text color="secondary" display="block">{entry.summary}</Text>
                    <Card variant="muted" padding={3}>
                      <VStack gap={1}>
                        <Text type="label" color="secondary">When you see it</Text>
                        <Text type="supporting" display="block">{entry.practical}</Text>
                      </VStack>
                    </Card>
                  </VStack>
                </Card>
              ))}
            </VStack>
          </Fragment>
        );
      })}

      <Heading level={2} id="auth-codes-compared">401 vs 403 vs 404</Heading>
      <CodeCardGrid
        rows={[
          ["401", "You have not authenticated successfully.", "Think credentials, session, or authentication challenge."],
          ["403", "The server will not let this request access the resource.", "Think authorization, permissions, or deliberate resource hiding."],
          ["404", "The resource cannot be found.", "Think missing route, missing record, or deliberate information hiding."],
        ]}
      />

      <Heading level={2} id="redirect-codes-compared">301 vs 302 vs 303 vs 307 vs 308</Heading>
      <Text as="p" display="block">
        Redirect bugs happen when a developer treats &quot;redirect&quot; as one thing. Two questions separate the codes: is
        the move permanent, and must the client keep the original method?
      </Text>
      <CodeCardGrid
        minWidth={150}
        rows={[
          ["301", "Permanent", "Clients usually change POST to GET when following it."],
          ["302", "Temporary", "Clients usually change POST to GET when following it."],
          ["303", "See other", "The follow-up request is GET."],
          ["307", "Temporary", "Explicitly preserve the original method."],
          ["308", "Permanent", "Explicitly preserve the original method."],
        ]}
      />

      <Heading level={2} id="conflict-codes-compared">409 vs 412 vs 428</Heading>
      <CodeCardGrid
        rows={[
          ["409", "The current server state conflicts with the requested action.", "Useful for application-level state conflicts."],
          ["412", "A supplied conditional precondition is now false.", "Think If-Match and optimistic concurrency."],
          ["428", "The server requires conditional requests.", "Think policy: updates must carry a precondition."],
        ]}
      />

      <Heading level={2} id="read-by-layer">Read status codes by layer</Heading>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        {([
          ["Browser or API client", "Check the final URL, request method, request headers, content type, credentials, body size, and whether the client followed a redirect."],
          ["Authentication and authorization", "Separate 401 from 403. Confirm token freshness, session scope, ownership rules, proxy authentication, and any deliberate information-hiding behavior."],
          ["Application and data layer", "For 409, 412, 422, and 500, inspect state transitions, validation, optimistic concurrency, database constraints, and uncaught exceptions."],
          ["Rate limits and infrastructure", "For 413, 429, 431, 502, 503, and 504, identify which hop enforced the limit or failed: CDN, WAF, proxy, gateway, app, or upstream."],
          ["Proxy and upstream chain", "A 502 or 504 often says more about the relationship between layers than about the application. Trace the request through every intermediary."],
          ["Legacy protocol signals", "102, 305, 306, 418, and 510 can appear in historical traces. Mark them as special cases instead of inventing business meaning for them."],
        ] as const).map(([title, body]) => (
          <Card key={title}>
            <VStack gap={2}>
              <Heading level={3}>{title}</Heading>
              <Text type="supporting" color="secondary">{body}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Heading level={2} id="common-mistakes">Common mistakes</Heading>
      <Heading level={3}>Collapsing every outcome into 200</Heading>
      <Text as="p" display="block">
        HTTP is part of your API&apos;s vocabulary. Returning 200 with an application-specific error forces every client to
        decode a second protocol before it can use ordinary HTTP behavior. A more expressive response gives proxies, SDKs,
        monitoring tools, and humans a clearer signal.
      </Text>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <CodeBlock
          title="Less expressive"
          language="http"
          width="100%"
          code={'HTTP/1.1 200 OK\n{"ok":false,"error":"rate_limited"}'}
        />
        <CodeBlock
          title="HTTP carries part of the meaning"
          language="http"
          width="100%"
          code={"HTTP/1.1 429 Too Many Requests\nRetry-After: 30"}
        />
      </Grid>

      <Heading level={3}>Retrying the wrong status</Heading>
      <Text as="p" display="block">
        Retries help with transient failures and hurt with everything else. A 4xx other than 408 and 429 will fail the same
        way next time, so retrying it only adds load. For 5xx, retry only idempotent requests (GET, PUT, DELETE) or requests
        that carry an idempotency key, or a retried POST can charge a customer twice.
      </Text>
      <CodeCardGrid
        rows={[
          ["429", "Back off according to rate-limit policy.", "Immediate hot-loop retries increase pressure."],
          ["503", "Treat the service as potentially temporary.", "Backoff, load shedding, and Retry-After can cooperate."],
          ["504", "Investigate upstream slowness first.", "Blind retries can multiply work in the dependency chain."],
        ]}
      />

      <Heading level={3}>Treating 304 as an error</Heading>
      <Text as="p" display="block">
        It is easy to file every 3xx under &quot;redirect&quot;. A <Text weight="semibold">304 Not Modified</Text>{" "}
        response is primarily about cache validation: the client already has a representation and can reuse it instead of
        downloading it again. That makes 304 a performance and correctness signal, not a failure.
      </Text>
      <Card variant="muted">
        <HStack gap={2} wrap="wrap" align="center" justify="center">
          {["Cached copy", "Conditional request", "304", "Reuse cached representation"].map((step, index) => (
            <HStack key={step} gap={2} align="center">
              <Badge label={step} />
              {index < 3 && (
                <Text color="secondary" aria-hidden>
                  →
                </Text>
              )}
            </HStack>
          ))}
        </HStack>
      </Card>

      <Heading level={3}>More mistakes worth checking for</Heading>
      <List listStyle="disc">
        <ListItem label={<>Returning 403 to a client that sent no credentials. That is a 401, and it must carry WWW-Authenticate.</>} />
        <ListItem label={<>Returning 500 for validation errors. The client sent bad input, so use 400 or 422 and say which field failed.</>} />
        <ListItem label={<>Redirecting a POST endpoint with 301 or 302. Clients replay it as GET; use 307 or 308.</>} />
        <ListItem label={<>Shipping a 301 by mistake. Browsers cache it, so reverting the server config does not fix existing visitors.</>} />
        <ListItem label={<>Returning 404 for a route whose method is wrong. 405 with an Allow header tells the client what to do instead.</>} />
        <ListItem label={<>Sending 429 or 503 without Retry-After, which leaves every client to guess its own backoff.</>} />
      </List>

      <Heading level={2} id="security">Status codes are part of your security surface</Heading>
      <Text as="p" display="block">
        A status code can reveal more than you intended. A careful application may return 404 for a resource that exists but
        should not be disclosed to an untrusted requester. A 401 can indicate missing authentication; a 403 can indicate that
        authentication succeeded but authorization failed. Neither pattern is universally correct, so the strategy belongs in
        the threat model rather than in a copy-pasted controller convention.
      </Text>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Authentication</Heading>
            <Text type="supporting" color="secondary">Use 401 when the client needs a valid authentication context for the requested resource.</Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Authorization and disclosure</Heading>
            <Text type="supporting" color="secondary">Use 403 when refusal is the right signal, or deliberately choose 404 when exposing existence would itself be sensitive.</Text>
          </VStack>
        </Card>
      </Grid>

      <Heading level={2} id="production-checklist">When you see a status code in production</Heading>
      <List listStyle="decimal">
        {[
          "Identify the hop that generated the response: browser, CDN, proxy, gateway, application, or upstream.",
          "Record the request method, final URL, response headers, and a request correlation ID if available.",
          "Classify the status by family before reading the body.",
          "For 3xx, inspect Location and cache-validation headers.",
          "For 4xx, inspect authentication, authorization, request syntax, content type, payload size, and domain validation.",
          "For 5xx, trace upstream calls, timeouts, recent deploys, resource pressure, and gateway logs.",
          "For 429 and 503, check Retry-After and the service's backoff or load-shedding behavior.",
          "Compare client-visible behavior with server and proxy logs; the first 5xx you see may be an intermediary translating a deeper failure.",
        ].map((item) => (
          <ListItem key={item} label={item} />
        ))}
      </List>

      <Heading level={2} id="references">Primary references</Heading>
      <Text as="p" display="block">
        This article is an original rewrite and expansion based on the MDN HTTP status-code reference (by Mozilla
        Contributors) and the IANA registry. MDN prose is available under CC BY-SA 2.5 or later, and MDN&apos;s attribution
        guidance asks reusers to credit Mozilla Contributors, link to the source, and describe their changes. This page
        links the sources instead of reproducing them; the wording, examples, structure and debugging advice are new.
      </Text>
      <Text as="p" display="block">
        Because this page is a derivative educational work based on MDN material, this article is offered under{" "}
        <Link isExternalLink href="https://creativecommons.org/licenses/by-sa/2.5/" target="_blank" rel="noopener noreferrer">CC BY-SA 2.5 or later</Link>{" "}
        with attribution. Changes from the source: the content has been rewritten, expanded with implementation guidance,
        and reorganized for study.
      </Text>
      <List listStyle="disc">
        <ListItem label={<>
          <Link isExternalLink href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status" target="_blank" rel="noopener noreferrer">MDN — HTTP response status codes</Link>
          : current reference and explanations for the five status-code families.
        </>} />
        <ListItem label={<>
          <Link isExternalLink href="https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml" target="_blank" rel="noopener noreferrer">IANA — HTTP Status Code Registry</Link>
          : registry assignments and the special status of unused, deprecated, and obsoleted values.
        </>} />
        <ListItem label={<>
          <Link isExternalLink href="https://www.rfc-editor.org/rfc/rfc9110.html" target="_blank" rel="noopener noreferrer">RFC 9110 — HTTP Semantics</Link>
          : the core HTTP semantics specification referenced by the registry and MDN.
        </>} />
        <ListItem label={<>
          <Link isExternalLink href="https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Attrib_copyright_license" target="_blank" rel="noopener noreferrer">MDN — Attribution &amp; copyright licensing</Link>
          : reuse and attribution guidance for MDN content.
        </>} />
      </List>

      <Heading level={2} id="faq">Questions developers ask most</Heading>
      <CollapsibleGroup type="multiple" hasDividers>
        {faqs.map((faq) => (
          <Collapsible key={faq.q} value={faq.q} trigger={<Text weight="semibold">{faq.q}</Text>}>
            <Text color="secondary" display="block">{faq.a}</Text>
          </Collapsible>
        ))}
      </CollapsibleGroup>

      <Card variant="muted" padding={6}>
        <VStack gap={3} align="start">
          <Badge label="Next step" variant="info" />
          <Heading level={3}>Go from response codes to the whole HTTP journey</Heading>
          <Text color="secondary" display="block">
            The next useful mental model is how the browser gets from a URL through DNS, transport, TLS, HTTP, the edge,
            the application, and finally pixels.
          </Text>
          <Button href="/blog/what-happens-when-you-type-url" label="Read the URL journey" variant="primary" />
        </VStack>
      </Card>

      <Text type="supporting" color="secondary" display="block">
        Coverage note: this article covers every status code in MDN&apos;s reference, including the legacy entries 102, 305,
        306, 418 and 510: {activeEntries.length} current codes plus {legacyEntries.length} legacy or special ones.
      </Text>
    </ArticleShell>
  );
}
