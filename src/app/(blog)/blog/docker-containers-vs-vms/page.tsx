/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("docker-containers-vs-vms")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function DockerVsVmPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Containers and virtual machines both isolate workloads, but they do it at
        different layers. A virtual machine virtualizes hardware and runs a complete
        guest operating system. A container usually shares the host kernel while isolating
        processes, filesystems, networking, and resource limits.
      </Text>

      <Heading level={2}>What a virtual machine contains</Heading>
      <Text as="p" display="block">
        A VM includes a guest operating system, its libraries, and the application. A
        hypervisor provides virtual hardware so multiple guest systems can share one
        physical host. This creates a strong boundary and lets different operating
        systems run on the same machine.
      </Text>

      <Heading level={2}>What a container contains</Heading>
      <Text as="p" display="block">
        A container packages an application's filesystem and dependencies, but the
        processes ultimately use the host kernel. Linux namespaces provide isolation,
        while control groups help manage resources such as CPU and memory.
      </Text>

      <Heading level={2}>Why containers start quickly</Heading>
      <Text as="p" display="block">
        Starting a container typically means creating isolated processes rather than
        booting another operating system. That makes containers attractive for web
        services, CI pipelines, local development, and platforms that need to schedule
        many short-lived workloads.
      </Text>

      <Heading level={2}>Containers are not tiny VMs</Heading>
      <Text as="p" display="block">
        This distinction matters operationally. Containers share the host kernel, so
        kernel compatibility and hardening matter. Isolation is strong enough for many
        workloads, but the security boundary is different from a full virtual machine.
      </Text>

      <Heading level={2}>A practical comparison</Heading>
      <ScrollableArea axis="inline" label="Comparison table">
        <table>
          <thead><tr><th>Aspect</th><th>Container</th><th>Virtual machine</th></tr></thead>
          <tbody>
            <tr><td>Kernel</td><td>Usually shared with host</td><td>Guest kernel</td></tr>
            <tr><td>Startup</td><td>Usually very fast</td><td>Usually slower</td></tr>
            <tr><td>Image size</td><td>Often smaller</td><td>Often larger</td></tr>
            <tr><td>Isolation model</td><td>Process/kernel isolation</td><td>Hardware virtualization boundary</td></tr>
          </tbody>
        </table>
      </ScrollableArea>

      <Heading level={2}>Where Docker fits</Heading>
      <Text as="p" display="block">
        Docker provides tooling and conventions for building images, running containers,
        networking them, mounting storage, and moving workloads between environments.
        Docker is not the same thing as containers themselves; it is a platform built
        around container technologies.
      </Text>

      <Heading level={2}>Why this matters for deployment</Heading>
      <Text as="p" display="block">
        A container image can make an application's runtime more reproducible. The
        same image can be tested in CI and deployed to staging or production with fewer
        environment differences. That reduces an entire class of “works on my machine”
        problems, though operational configuration still matters.
      </Text>

      <Heading level={2}>When a VM is still a natural choice</Heading>
      <Text as="p" display="block">
        VMs are useful when you need a different operating system, a stronger isolation
        boundary, legacy software, or workloads that benefit from a full guest environment.
        Cloud platforms also commonly use VMs under the services that run containers.
      </Text>

      <Heading level={2}>Keep the mental model simple</Heading>
      <Text as="p" display="block">
        A VM virtualizes a machine. A container isolates a process environment. Modern
        infrastructure frequently uses both together rather than treating them as
        competing technologies.
      </Text>

      <Text as="p" display="block">
        For the next step, connect deployment with the network stack using our
        {" "}<Link href="/blog/http1-http2-http3">
          HTTP protocol guide
        </Link>{" "}
        and distributed architecture guide.
      </Text>
    </ArticleShell>
  );
}
