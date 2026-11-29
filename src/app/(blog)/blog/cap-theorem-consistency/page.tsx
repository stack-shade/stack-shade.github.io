import type { Metadata } from "next";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("cap-theorem-consistency")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function CapTheoremPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Distributed systems become difficult when data is split across machines that can
        fail independently and communicate over networks. CAP is a useful way to reason
        about one specific tradeoff: what guarantees a system can provide when a network
        partition prevents nodes from communicating reliably.
      </Text>

      <Heading level={2}>The three terms</Heading>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">Consistency:</Text> reads behave according to a defined ordering of writes.</>} />
        <ListItem label={<><Text weight="semibold">Availability:</Text> a non-failing node returns a response to a request.</>} />
        <ListItem label={<><Text weight="semibold">Partition tolerance:</Text> the system continues operating despite a communication partition.</>} />
      </List>

      <Heading level={2}>The important nuance</Heading>
      <Text as="p" display="block">
        CAP is not a menu where an engineer simply picks two letters during normal
        operation. When a partition occurs, a distributed system must choose whether to
        reject or delay some operations in order to preserve stronger consistency, or
        continue serving operations with weaker consistency guarantees.
      </Text>

      <Heading level={2}>A simple example</Heading>
      <Text as="p" display="block">
        Imagine two replicas of an account service. A network partition means replica A
        cannot reach replica B. A client asks A to withdraw money while another client
        updates B. If the system continues accepting both operations independently, it
        may temporarily allow states that cannot be presented as one globally ordered
        history.
      </Text>

      <Heading level={2}>Consistency is a spectrum</Heading>
      <Text as="p" display="block">
        Real systems often expose more than “strong” or “eventual” consistency.
        Linearizability gives operations a behavior close to a single global timeline.
        Eventual consistency allows replicas to converge after updates propagate.
        Session-level guarantees can provide useful properties for a single user without
        imposing the cost of global ordering everywhere.
      </Text>

      <Heading level={2}>Availability has context too</Heading>
      <Text as="p" display="block">
        Saying a system is “available” is incomplete without defining the failure model,
        timeout behavior, and which operations are allowed. A system can return quickly
        but still provide stale or rejected results depending on its contract.
      </Text>

      <Heading level={2}>Design questions to ask</Heading>
      <List listStyle="decimal">
        <ListItem label={<>What must never happen, even during a failure?</>} />
        <ListItem label={<>Can temporary stale reads be tolerated?</>} />
        <ListItem label={<>Which operations can safely be retried?</>} />
        <ListItem label={<>How are conflicting writes detected or merged?</>} />
        <ListItem label={<>What happens when a replica or region becomes unreachable?</>} />
      </List>

      <Heading level={2}>How this connects to system design</Heading>
      <Text as="p" display="block">
        CAP becomes useful when you connect it to replication, quorum reads and writes,
        failover, leader election, and client retry behavior. Our
        {" "}<Link href="/blog/system-design-internals">
          distributed systems deep dive
        </Link>{" "}
        explores those mechanisms from an architecture perspective.
      </Text>

      <Heading level={2}>Key takeaway</Heading>
      <Text as="p" display="block">
        CAP is best used as a failure-mode reasoning tool. It does not say that one
        database is universally better than another; it asks what behavior your product
        can accept when the network itself stops cooperating.
      </Text>
    </ArticleShell>
  );
}
