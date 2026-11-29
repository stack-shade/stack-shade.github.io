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

const article = getArticle("docker-containers-vs-vms")!;
export const metadata: Metadata = buildArticleMetadata(article);

type CompareRow = { id: string; aspect: string; container: string; vm: string };

const COMPARE_COLUMNS: TableColumn<CompareRow>[] = [
  { key: "aspect", header: "Aspect" },
  { key: "container", header: "Container" },
  { key: "vm", header: "Virtual machine" },
];

const COMPARE_ROWS: CompareRow[] = [
  { id: "kernel", aspect: "Kernel", container: "Shared with the host", vm: "Its own guest kernel" },
  { id: "boundary", aspect: "Isolation boundary", container: "Kernel features: namespaces, cgroups, seccomp, LSMs", vm: "Hardware virtualization enforced by the hypervisor" },
  { id: "startup", aspect: "Typical startup", container: "Tens to hundreds of milliseconds", vm: "Seconds to tens of seconds (microVMs: ~125 ms)" },
  { id: "overhead", aspect: "Memory overhead", container: "Only the processes you run", vm: "Guest kernel, init system, page cache, agents" },
  { id: "image", aspect: "Image size", container: "Megabytes to a few hundred MB, layered", vm: "Hundreds of MB to many GB, usually one disk file" },
  { id: "os", aspect: "Guest OS choice", container: "Must match the host kernel (Linux on Linux)", vm: "Any OS the hypervisor can boot" },
  { id: "escape", aspect: "Escape requires", container: "A kernel or runtime bug, or a misconfiguration", vm: "A hypervisor or virtual device bug" },
];

export default function DockerVsVmPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        "Containers are lightweight VMs" is the most common explanation you will hear, and it is wrong in a way that
        eventually costs money or causes an incident. Someone runs an untrusted workload with
        {" "}<Code>--privileged</Code>, a Java service gets killed with exit code 137 for no visible reason, or a team
        expects a container to run a Windows binary on a Linux host. Each of these comes from the same gap: not knowing
        which layer is actually doing the isolation.
      </Text>
      <Text as="p" display="block">
        This article builds a precise model of both technologies, shows the kernel features behind a container with
        commands you can run, puts numbers on density and startup, and ends with the failure modes that show up in
        production.
      </Text>

      <Heading level={2} id="mental-model">The mental model</Heading>
      <Text as="p" display="block">
        A <Text weight="semibold">virtual machine</Text> virtualizes hardware. The hypervisor presents virtual CPUs,
        memory, disks and network cards, and a complete guest operating system boots on top of them, kernel included.
        The guest kernel believes it owns a machine.
      </Text>
      <Text as="p" display="block">
        A <Text weight="semibold">container</Text> is an ordinary process on the host, started with a restricted view
        of the system. The host kernel runs it, schedules it, and handles its syscalls. What makes it a "container" is
        that the kernel gives it its own process table, mount table, network stack and hostname, caps how much CPU and
        memory it can use, and filters which syscalls it may make.
      </Text>
      <CodeBlock
        title="Where the boundary sits"
        language="plaintext"
        width="100%"
        code={`Virtual machines                      Containers
+-----------+ +-----------+           +-----------+ +-----------+
|   app     | |   app     |           |   app     | |   app     |
| libs/bins | | libs/bins |           | libs/bins | | libs/bins |
| guest OS  | | guest OS  |           +-----------+ +-----------+
| (kernel)  | | (kernel)  |           namespaces + cgroups + seccomp
+-----------+ +-----------+           +---------------------------+
|        hypervisor       |  <- wall  |   host kernel (shared)    |  <- wall
+-------------------------+           +---------------------------+
|        hardware         |           |         hardware          |
+-------------------------+           +---------------------------+`}
      />
      <Text as="p" display="block">
        The wall is in a different place. For a VM, the hypervisor and the CPU's virtualization extensions enforce it.
        For a container, the kernel enforces it, and every container talks to that same kernel. Almost every practical
        difference follows from this one fact.
      </Text>

      <Heading level={2} id="how-vms-work">How a virtual machine works</Heading>
      <Text as="p" display="block">
        Modern hypervisors rely on hardware support: Intel VT-x or AMD-V let the guest kernel run directly on the CPU
        in a special mode, and the CPU traps to the hypervisor on privileged operations. Second-level address
        translation (Intel EPT, AMD NPT) lets the hardware translate guest-physical memory to host-physical memory
        without the hypervisor intervening on every page table update. Disk and network usually go through
        paravirtualized <Code>virtio</Code> devices, which are much faster than emulating real hardware.
      </Text>
      <Text as="p" display="block">
        A <Text weight="semibold">type 1</Text> hypervisor runs on bare metal (Xen, VMware ESXi, Hyper-V). A
        {" "}<Text weight="semibold">type 2</Text> hypervisor runs as a program on a host OS (VirtualBox, VMware
        Workstation). KVM blurs the line: it is a Linux kernel module that turns Linux into a hypervisor, usually paired
        with QEMU or a lighter user-space monitor for device emulation.
      </Text>
      <Text as="p" display="block">
        The cost of this model is that every VM carries a full operating system. A minimal Linux guest needs its own
        kernel, init system, logging, and page cache before your application allocates a single byte. MicroVM monitors
        such as Firecracker strip the device model down to the essentials and report boot times around 125 ms and
        under 5 MiB of monitor overhead per VM, which is why AWS Lambda and Fargate use them. A general-purpose cloud VM
        still typically takes many seconds to boot.
      </Text>

      <Heading level={2} id="how-containers-work">How a container works</Heading>
      <Text as="p" display="block">
        There is no "container" object in the Linux kernel. A container runtime combines several independent kernel
        features:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">Namespaces</Text> control what a process can see. Linux has
          {" "}<Code>pid</Code>, <Code>mnt</Code>, <Code>net</Code>, <Code>uts</Code> (hostname), <Code>ipc</Code>,
          {" "}<Code>user</Code>, <Code>cgroup</Code> and <Code>time</Code> namespaces. A process in a new pid namespace
          sees itself as PID 1.</>} />
        <ListItem label={<><Text weight="semibold">Control groups (cgroups v2)</Text> control how much a process can
          use: <Code>memory.max</Code>, <Code>cpu.max</Code>, <Code>pids.max</Code>, and I/O weights.</>} />
        <ListItem label={<><Text weight="semibold">Capabilities</Text> split root's power into pieces. Docker drops
          most of them by default, so root inside a container cannot, for example, load kernel modules.</>} />
        <ListItem label={<><Text weight="semibold">Seccomp</Text> filters syscalls. Docker's default profile blocks
          around 44 of the 300+ syscalls, including <Code>kexec_load</Code> and <Code>reboot</Code>.</>} />
        <ListItem label={<><Text weight="semibold">AppArmor or SELinux</Text> add mandatory access control on top.</>} />
        <ListItem label={<><Text weight="semibold">A layered filesystem</Text>, usually OverlayFS, stacks read-only
          image layers under a thin writable layer, and <Code>pivot_root</Code> makes it the process's root.</>} />
      </List>
      <Text as="p" display="block">
        You can build a crude container yourself with nothing but <Code>unshare</Code> from util-linux. This gives a
        shell with its own PID, mount, hostname and network namespaces:
      </Text>
      <CodeBlock
        title="A container without Docker"
        language="bash"
        width="100%"
        code={`sudo unshare --fork --pid --mount-proc --uts --net bash

# inside the new namespaces
hostname sandbox && hostname      # sandbox (host is unaffected)
ps aux                            # only bash and ps; bash is PID 1
ip link                           # only a down loopback interface
exit`}
      />
      <Text as="p" display="block">
        Now look at a real Docker container from the host side. The container is just a process with a PID in the
        host's process table, a set of namespace links, and a cgroup directory holding its limits:
      </Text>
      <CodeBlock
        title="Inspecting a container from the host"
        language="bash"
        width="100%"
        code={`docker run -d --name web --memory=512m --cpus=1.5 nginx:1.27

PID=$(docker inspect -f '{{.State.Pid}}' web)
ps -o pid,user,cmd -p "$PID"        # nginx: master process, visible on the host
sudo ls -l /proc/$PID/ns            # links like net:[4026532573], different from PID 1's

CID=$(docker inspect -f '{{.Id}}' web)
CG=/sys/fs/cgroup/system.slice/docker-$CID.scope   # systemd cgroup driver, cgroups v2
cat $CG/memory.max                  # 536870912  (512 MiB)
cat $CG/cpu.max                     # 150000 100000  (150 ms of CPU per 100 ms period)`}
      />
      <Text as="p" display="block">
        The <Code>cpu.max</Code> line is worth reading closely: <Code>--cpus=1.5</Code> does not reserve 1.5 cores. It
        lets the container's threads run for 150 ms of CPU time per 100 ms window, spread across any cores. That
        detail matters later when we talk about throttling.
      </Text>

      <Heading level={2} id="docker-stack">Where Docker fits</Heading>
      <Text as="p" display="block">
        Docker is a toolchain built around these kernel features, not the features themselves. When you run
        {" "}<Code>docker run</Code>, the request travels through several layers:
      </Text>
      <List listStyle="decimal">
        <ListItem label={<>The <Code>docker</Code> CLI sends an API call to <Code>dockerd</Code> over
          {" "}<Code>/var/run/docker.sock</Code>.</>} />
        <ListItem label={<><Code>dockerd</Code> hands the container to <Code>containerd</Code>, which manages images,
          snapshots and container lifecycle.</>} />
        <ListItem label={<><Code>containerd</Code> starts a small shim process per container and calls
          {" "}<Code>runc</Code>, which creates the namespaces and cgroups, applies seccomp, and executes your entrypoint.</>} />
        <ListItem label={<><Code>runc</Code> exits. The shim stays as the container's parent, so restarting
          {" "}<Code>dockerd</Code> does not kill running containers.</>} />
      </List>
      <Text as="p" display="block">
        Images and runtimes follow the Open Container Initiative (OCI) specs, so an image built with Docker runs under
        Podman, containerd on Kubernetes, or any other OCI runtime. An image is a stack of content-addressed tar layers
        plus a JSON config. Each Dockerfile instruction that changes the filesystem creates a layer, and unchanged layers
        are cached and shared between images. Ordering instructions so that rarely changing steps come first is the
        single biggest build-speed win:
      </Text>
      <CodeBlock
        title="Dockerfile"
        language="dockerfile"
        width="100%"
        code={`FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci                      # cached until the lockfile changes
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
USER node                       # do not run as root inside the container
CMD ["node", "dist/server.js"]`}
      />

      <Heading level={2} id="worked-numbers">Worked numbers: density and startup</Heading>
      <Text as="p" display="block">
        Take a host with 64 GiB of RAM and a service whose process needs about 300 MiB resident. Leave 4 GiB for the
        host itself, so 60 GiB is available.
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">As VMs:</Text> each guest needs the 300 MiB for the app plus,
          conservatively, 500 MiB to 1 GiB for the guest kernel, systemd, logging, monitoring agents and a reasonable
          page cache. At roughly 1.1 GiB per VM, you fit about 54 instances.</>} />
        <ListItem label={<><Text weight="semibold">As containers:</Text> each instance costs its 300 MiB plus a few MiB
          for the shim. You fit around 190 instances, all sharing one kernel and one page cache.</>} />
      </List>
      <Text as="p" display="block">
        Image layers compound the effect. Twenty containers from the same <Code>node:22-alpine</Code> base share those
        base layers on disk and in the page cache. Twenty VMs each have their own copy of the operating system on their
        own virtual disk, unless you add copy-on-write disks or memory deduplication (KSM), which cost CPU.
      </Text>
      <Text as="p" display="block">
        Startup follows the same pattern. Starting a container is creating a few namespaces, mounting an overlay and
        calling <Code>execve</Code>. With the image already pulled, <Code>docker run --rm alpine true</Code> usually
        completes in a few hundred milliseconds, most of it in Docker's own API and networking setup. A VM must run
        firmware, a bootloader, a kernel and an init system before your process starts. That is why autoscaling and CI
        systems that create thousands of short-lived workloads lean on containers, or on microVMs when they need the
        stronger boundary.
      </Text>

      <Heading level={2} id="security-boundary">The security boundary is different</Heading>
      <Text as="p" display="block">
        Because every container shares the host kernel, a kernel bug reachable through an allowed syscall can become a
        container escape. Dirty Pipe (CVE-2022-0847) let an unprivileged process overwrite read-only files, including
        ones in image layers shared by other containers. A runtime bug can do the same: CVE-2019-5736 let a malicious
        container overwrite the host's <Code>runc</Code> binary. A VM escape requires a bug in the hypervisor or an
        emulated device, which is a much smaller attack surface than the full Linux syscall interface.
      </Text>
      <Banner
        status="warning"
        title="Root in a container is root on the host, minus the filters"
        description={
          <>
            Without user namespaces, UID 0 inside the container is UID 0 on the host. Capabilities, seccomp and LSMs are
            what stop it. <Code>--privileged</Code> removes nearly all of them, and mounting
            {" "}<Code>/var/run/docker.sock</Code> into a container hands it full control of the host.
          </>
        }
      />
      <Text as="p" display="block">
        Containers are strong enough for workloads you trust, such as your own services on your own nodes. For code you
        do not trust (multi-tenant platforms, user-submitted builds, sandboxes), add a layer: rootless Docker or
        {" "}<Code>userns-remap</Code> so container root maps to an unprivileged host UID, gVisor to intercept syscalls in
        a user-space kernel, or Kata Containers and Firecracker to put each container inside its own lightweight VM.
      </Text>

      <Heading level={2} id="comparison">Side-by-side comparison</Heading>
      <Table<CompareRow> data={COMPARE_ROWS} columns={COMPARE_COLUMNS} idKey="id" density="compact" verticalAlign="top" />

      <Heading level={2} id="docker-desktop">What happens on macOS and Windows</Heading>
      <Text as="p" display="block">
        Linux containers need a Linux kernel. On macOS and Windows, Docker Desktop runs a small Linux VM (via Apple's
        Virtualization framework, or WSL 2 on Windows) and your containers run inside it. This is why bind-mounting a
        large source tree from macOS is slow: every file access crosses the VM boundary through a file-sharing layer. It
        is also why an image built on an Apple Silicon laptop is <Code>linux/arm64</Code> by default and may fail on an
        x86 server with <Code>exec format error</Code> unless you build with <Code>--platform linux/amd64</Code> or a
        multi-arch manifest. Windows containers exist, but they need a Windows kernel and cannot run on a Linux host.
      </Text>

      <Heading level={2} id="failure-modes">Failure modes you will meet</Heading>
      <Heading level={3}>Exit code 137 and the OOM killer</Heading>
      <Text as="p" display="block">
        When a container exceeds <Code>memory.max</Code>, the kernel's OOM killer sends SIGKILL to a process in that
        cgroup. The exit code is 128 + 9 = 137, and <Code>docker inspect</Code> shows <Code>OOMKilled: true</Code>.
        Page cache and tmpfs writes count toward the limit too. Runtimes that size themselves from total system memory
        are the classic cause. Modern JVMs (8u191 and later) read the cgroup limit, but an explicit
        {" "}<Code>-XX:MaxRAMPercentage=75</Code> still leaves room for off-heap memory and threads.
      </Text>
      <Heading level={3}>CPU throttling with plenty of idle cores</Heading>
      <Text as="p" display="block">
        With <Code>cpu.max = 150000 100000</Code>, a service with 8 busy threads burns its 150 ms budget in about 19 ms
        of wall time, then sits throttled for the remaining 81 ms of the period. Average CPU looks low while p99
        latency spikes by up to 80 ms. Check <Code>nr_throttled</Code> in <Code>cpu.stat</Code>, match thread pools to
        the quota, or raise the limit.
      </Text>
      <Heading level={3}>PID 1 does not behave like a normal process</Heading>
      <Text as="p" display="block">
        Your entrypoint runs as PID 1 inside its namespace. The kernel does not apply default signal handlers to PID 1,
        so a process that never installed a SIGTERM handler ignores <Code>docker stop</Code> and gets killed after the
        10 second grace period. PID 1 must also reap orphaned children, or zombies accumulate. Use
        {" "}<Code>docker run --init</Code> (which injects tini) or handle signals properly. Shell-form
        {" "}<Code>CMD npm start</Code> makes <Code>/bin/sh</Code> PID 1, which usually does not forward signals; use the
        exec form.
      </Text>
      <Heading level={3}>Kernel features differ between hosts</Heading>
      <Text as="p" display="block">
        An image bundles user space, not the kernel. A workload that depends on io_uring, a specific eBPF feature or a
        newer syscall can work on a laptop and fail on an older production kernel. "Same image" does not mean "same
        environment" at the kernel layer.
      </Text>

      <Heading level={2} id="common-mistakes">Common mistakes</Heading>
      <List listStyle="disc">
        <ListItem label={<>Treating containers as a security sandbox for untrusted code without user namespaces,
          gVisor, or a VM layer.</>} />
        <ListItem label={<>Running with <Code>--privileged</Code> or mounting the Docker socket to "fix" a permission
          error.</>} />
        <ListItem label={<>Running as root inside the image because no <Code>USER</Code> instruction was set.</>} />
        <ListItem label={<>Setting no memory limit, then having one leaking container trigger the host-level OOM killer
          and take down its neighbours.</>} />
        <ListItem label={<>Storing state in the container's writable layer. It disappears with the container; use a
          volume.</>} />
        <ListItem label={<>Using <Code>:latest</Code> tags in production, so two nodes pull two different images. Pin
          a version or a digest.</>} />
        <ListItem label={<>Running SSH, cron and the app in one container like a small VM. One process per container
          keeps signals, logs and restarts simple.</>} />
      </List>

      <Heading level={2} id="choosing">Choosing between them</Heading>
      <Text as="p" display="block">
        Pick containers when you control the code, want fast and dense scheduling, and need reproducible builds from CI
        to production. Pick VMs when you need a different kernel or OS, a hard multi-tenant boundary, kernel-level
        tuning per workload, or legacy software that expects a whole machine. In practice you get both: managed
        Kubernetes runs your containers on VMs, and serverless platforms run each function in a microVM. The question is
        rarely "which one", it is "where does each boundary belong".
      </Text>

      <Heading level={2} id="recap">Recap checklist</Heading>
      <List listStyle="disc">
        <ListItem label={<>A VM virtualizes hardware and boots its own kernel. A container is a host process with
          namespaces, cgroups, capabilities and seccomp applied.</>} />
        <ListItem label={<>Containers win on startup time, density and image sharing because they skip the guest OS.</>} />
        <ListItem label={<>The shared kernel is the security trade-off. Add user namespaces, gVisor or microVMs for
          untrusted workloads.</>} />
        <ListItem label={<>Set memory and CPU limits, and size runtimes and thread pools to them.</>} />
        <ListItem label={<>Use an init process or exec-form entrypoints so signals and zombies are handled.</>} />
        <ListItem label={<>Pin image versions and build for the target architecture.</>} />
      </List>

      <Text as="p" display="block">
        Containers usually sit behind load balancers and talk to each other over HTTP. Continue with the
        {" "}<Link href="/blog/http1-http2-http3">HTTP/1.1, HTTP/2 and HTTP/3 guide</Link>{" "}
        or the broader view in
        {" "}<Link href="/blog/system-design-internals">system design internals</Link>.
      </Text>
    </ArticleShell>
  );
}
