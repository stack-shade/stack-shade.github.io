/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";

const article = getArticle("git-internals-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

const resetRows = [
  { id: "soft", mode: "--soft", ref: "Moved", index: "Unchanged", tree: "Unchanged" },
  { id: "mixed", mode: "--mixed (default)", ref: "Moved", index: "Reset to the target commit", tree: "Unchanged" },
  { id: "hard", mode: "--hard", ref: "Moved", index: "Reset to the target commit", tree: "Overwritten to match" },
];

const resetColumns = [
  { key: "mode" as const, header: "git reset" },
  { key: "ref" as const, header: "Branch ref" },
  { key: "index" as const, header: "Index" },
  { key: "tree" as const, header: "Working tree" },
];

export default function GitInternalsPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Most Git confusion comes from learning commands before learning the data model.
        "Detached HEAD," "your branch has diverged," "rebase rewrote history" and "I reset
        and lost my work" all sound alarming until you see what Git actually stores. It
        turns out to be small: a key-value store of four object types, plus a handful of
        files that point into it. Once you can picture those, almost every command reduces
        to "create some objects" or "move a pointer."
      </Text>
      <Text as="p" display="block">
        This guide builds that picture from the bottom up, creates a commit by hand with
        plumbing commands so you can see each object appear, and then uses the model to
        explain branches, the index, merge, rebase, reset and recovery.
      </Text>

      <Heading level={2} id="mental-model">
        The mental model: content-addressed snapshots
      </Heading>
      <Text as="p" display="block">
        Git's core is a <Text weight="semibold">content-addressed object database</Text>{" "}
        in <Code>.git/objects</Code>. Every object is stored under the hash of its own
        content. By default the hash is SHA-1, computed over a header (the type, a space,
        the size in bytes, and a NUL byte) followed by the content. Repositories can also
        be created with SHA-256 (<Code>git init --object-format=sha256</Code>), though
        most hosting still expects SHA-1.
      </Text>
      <Text as="p" display="block">Three properties follow from content addressing:</Text>
      <List listStyle="decimal">
        <ListItem
          label={
            <>
              <Text weight="semibold">Objects are immutable.</Text> Changing content
              changes the hash, so "editing" an object really means creating a new one.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Identical content is stored once.</Text> A file
              that did not change between 500 commits is one object referenced 500 times.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">A hash identifies an entire history.</Text> A commit
              hash covers its tree and its parent hashes, so it transitively covers every
              file and every ancestor. Two clones with the same commit hash have the same
              history.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Git stores <Text weight="semibold">snapshots, not diffs</Text>. Each commit
        records the full state of the project. Diffs are computed on demand when you run{" "}
        <Code>git diff</Code> or <Code>git log -p</Code>. (Packfiles, covered below, use
        delta compression for storage, but that is an encoding detail, not the data
        model.)
      </Text>

      <Heading level={2} id="object-types">
        The four object types
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Blob</Text>: the bytes of a file. No name, no
              permissions, no timestamp. Two files with identical bytes share one blob.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Tree</Text>: one directory listing. Each entry has a
              mode, a name and a hash. Modes are <Code>100644</Code> (regular file),{" "}
              <Code>100755</Code> (executable), <Code>120000</Code> (symlink),{" "}
              <Code>040000</Code> (subdirectory, pointing to another tree) and{" "}
              <Code>160000</Code> (submodule commit).
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Commit</Text>: a pointer to one root tree, zero or
              more parent commits, an author and committer with timestamps, and a message.
              A root commit has no parents; a merge commit has two or more.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Tag</Text> (annotated): a pointer to another object,
              usually a commit, with a tagger, a message and optionally a signature.
              Lightweight tags are just refs and create no object.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        You can compute a blob hash without Git. The content <Code>hello\n</Code> is 6
        bytes, so the stored form is <Code>blob 6\0hello\n</Code>:
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ echo 'hello' | git hash-object --stdin
ce013625030ba8dba906f756967f9e9ca394464a

$ printf 'blob 6\\0hello\\n' | sha1sum
ce013625030ba8dba906f756967f9e9ca394464a  -`}
      />
      <Text as="p" display="block">
        Same input, same hash, on every machine in the world. That is the whole trick
        behind fast clones, cheap branches and integrity checks.
      </Text>

      <Heading level={2} id="build-a-commit">
        Build a commit by hand
      </Heading>
      <Text as="p" display="block">
        Porcelain commands like <Code>git add</Code> and <Code>git commit</Code> are
        wrappers around plumbing commands. Running the plumbing yourself in an empty
        directory makes each step visible. The blob and tree hashes below are
        deterministic; the commit hash will differ on your machine unless you pin the same
        author and dates.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ git init -b main demo && cd demo
$ echo 'hello' > greeting.txt

# 1. Store the file as a blob (-w writes it to the object database)
$ git hash-object -w greeting.txt
ce013625030ba8dba906f756967f9e9ca394464a
$ find .git/objects -type f
.git/objects/ce/013625030ba8dba906f756967f9e9ca394464a

# 2. Stage it: record path + mode + blob hash in the index
$ git update-index --add greeting.txt
$ git ls-files --stage
100644 ce013625030ba8dba906f756967f9e9ca394464a 0	greeting.txt

# 3. Turn the index into a tree object
$ git write-tree
57e9529754dc514a3ec10db2ff882018fbe1fcbf
$ git cat-file -p 57e9529
100644 blob ce013625030ba8dba906f756967f9e9ca394464a	greeting.txt

# 4. Wrap the tree in a commit
$ git commit-tree 57e9529 -m "First commit"
fe63f703af62f2405e6427d7835ff6b01b645ffa
$ git cat-file -p fe63f70
tree 57e9529754dc514a3ec10db2ff882018fbe1fcbf
author Ada <ada@example.com> 1767225600 +0000
committer Ada <ada@example.com> 1767225600 +0000

First commit

# 5. Point the branch at it
$ git update-ref refs/heads/main fe63f70
$ git log --oneline
fe63f70 First commit`}
      />
      <Text as="p" display="block">
        That is all <Code>git commit</Code> does: write a tree from the index, write a
        commit whose parent is the current <Code>HEAD</Code> commit, and move the current
        branch to the new commit. The loose object files are zlib-compressed; decompress
        one and you see the header and content exactly as hashed:
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ python3 -c "import zlib; print(zlib.decompress(open('.git/objects/ce/013625030ba8dba906f756967f9e9ca394464a','rb').read()))"
b'blob 6\\x00hello\\n'`}
      />

      <Heading level={2} id="refs-and-head">
        Refs, branches and HEAD
      </Heading>
      <Text as="p" display="block">
        Objects are immutable and anonymous. Names live in{" "}
        <Text weight="semibold">refs</Text>, which are tiny files containing a hash. A
        branch is a ref under <Code>refs/heads/</Code>. Creating a branch writes 41 bytes
        (a 40-character hash and a newline); it does not copy any files, which is why
        branching in Git is instant regardless of repository size.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ cat .git/HEAD
ref: refs/heads/main          # HEAD is a symbolic ref to the current branch

$ git switch -c feature
$ echo 'bye' > bye.txt && git add bye.txt && git commit -qm "Add bye"
$ cat .git/refs/heads/feature
6a6950e402dc6edd033bfd4cd528a8dda67f7de6
$ git cat-file -p HEAD
tree 951017798f943956cd2036b172c6ba002b5ec6df
parent fe63f703af62f2405e6427d7835ff6b01b645ffa
...`}
      />
      <Text as="p" display="block">
        The new tree contains two entries, and one of them is the same{" "}
        <Code>ce0136…</Code> blob as before. Only the new file and the new tree were
        written. Committing moved <Code>feature</Code>, the branch <Code>HEAD</Code>{" "}
        pointed to; <Code>main</Code> still points at <Code>fe63f70</Code>.
      </Text>
      <Text as="p" display="block">
        <Text weight="semibold">Detached HEAD</Text> just means <Code>.git/HEAD</Code>{" "}
        holds a commit hash instead of <Code>ref: refs/heads/...</Code>. You get there with{" "}
        <Code>git checkout &lt;hash&gt;</Code> or by checking out a tag. Commits made in
        that state are real, but no branch points at them, so switching away leaves them
        reachable only through the reflog. Create a branch (
        <Code>git switch -c rescue</Code>) before you leave.
      </Text>
      <Text as="p" display="block">
        Remote-tracking refs such as <Code>refs/remotes/origin/main</Code> are your
        local copy of where the remote's branch was at the last fetch. "Your branch is
        ahead by 2 and behind by 3" is Git counting commits reachable from one ref and not
        the other. Many refs are also consolidated into <Code>.git/packed-refs</Code>, so
        always use <Code>git rev-parse</Code> rather than reading ref files directly in
        scripts.
      </Text>

      <Heading level={2} id="the-index">
        The index: the next commit, in progress
      </Heading>
      <Text as="p" display="block">
        Git has three versions of every tracked file: the one in the{" "}
        <Code>HEAD</Code> commit, the one in the <Text weight="semibold">index</Text>{" "}
        (<Code>.git/index</Code>, also called the staging area), and the one in your
        working tree. The index is a sorted list of paths, each with a mode, a blob hash
        and cached file-system metadata (size, modification time, inode) that lets{" "}
        <Code>git status</Code> skip re-hashing unchanged files.
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Code>git add</Code> writes a blob and updates that path's entry in the index.</>} />
        <ListItem label={<><Code>git diff</Code> compares working tree to index.</>} />
        <ListItem label={<><Code>git diff --staged</Code> compares index to <Code>HEAD</Code>.</>} />
        <ListItem label={<><Code>git commit</Code> turns the index, not the working tree, into a tree object.</>} />
      </List>
      <Text as="p" display="block">
        This is why editing a file after <Code>git add</Code> and then committing commits
        the staged version: the index holds a hash of the content at the moment you added
        it.
      </Text>

      <Heading level={2} id="commands-as-graph-operations">
        Merge, rebase and reset as graph operations
      </Heading>
      <Heading level={3}>Merge</Heading>
      <Text as="p" display="block">
        Git finds the <Text weight="semibold">merge base</Text>, the best common ancestor
        of the two branches (<Code>git merge-base main feature</Code>), and does a
        three-way merge of base, ours and theirs. If <Code>main</Code> has no commits the
        other branch lacks, Git just moves the ref forward: a fast-forward, no new commit.
        Otherwise it writes a merge commit with two parents. Existing commits are
        untouched.
      </Text>
      <Heading level={3}>Rebase</Heading>
      <Text as="p" display="block">
        Rebase replays each of your commits on top of a new base. Because the parent
        changes, each replayed commit has a different hash: rebasing three commits
        creates three new commit objects and moves the branch to the last one. The
        originals still exist until garbage collection. That is why you should not rebase
        commits others have already pulled: their history still contains the old hashes,
        and the next merge will bring both versions together.
      </Text>
      <Heading level={3}>Reset</Heading>
      <Text as="p" display="block">
        <Code>git reset &lt;commit&gt;</Code> moves the current branch ref. The mode
        decides how much else it touches:
      </Text>
      <Table data={resetRows} columns={resetColumns} idKey="id" density="compact" />
      <Text as="p" display="block">
        Only <Code>--hard</Code> can destroy data, and only uncommitted data: changes in
        the working tree that were never staged are gone for good. Staged content survives
        as dangling blobs (findable with <Code>git fsck --lost-found</Code>) and committed
        work survives in the reflog.
      </Text>

      <Heading level={2} id="storage-and-packfiles">
        Storage: loose objects and packfiles
      </Heading>
      <Text as="p" display="block">
        Snapshots sound expensive. Edit one line in a 40 KB file and Git writes a new 40
        KB blob (around 10 KB after zlib). Over 1,000 edits that is roughly 10 MB of loose
        objects for one file. Git fixes this periodically: <Code>git gc</Code> (which Git also
        triggers automatically after commands such as commit, merge and fetch) packs objects into{" "}
        <Code>.git/objects/pack/*.pack</Code> files, storing similar objects as deltas
        against each other, with an <Code>.idx</Code> file for fast lookup. The same 1,000
        versions typically pack into a small fraction of that size.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ git count-objects -vH       # loose vs packed object counts and sizes
$ git gc                      # pack loose objects, prune old unreachable ones
$ git verify-pack -v .git/objects/pack/pack-*.idx | sort -k3 -n | tail -5
# ^ the five largest objects in the pack: useful for finding committed binaries`}
      />
      <Text as="p" display="block">
        Deltas work well for text and poorly for compressed binaries such as images,
        videos or zip files, where a small change rewrites most bytes. A 200 MB asset
        committed ten times costs close to 2 GB forever, for every clone, even after you
        delete it in a later commit. Use Git LFS for large binaries, and remove
        accidentally committed ones with <Code>git filter-repo</Code> (which rewrites
        history and requires everyone to re-clone).
      </Text>

      <Heading level={2} id="recovery">
        Recovering "lost" work
      </Heading>
      <Text as="p" display="block">
        Because commits are immutable and refs are just pointers, almost every mistake is
        a pointer in the wrong place. The <Text weight="semibold">reflog</Text> records
        every value <Code>HEAD</Code> and each branch has had in this clone, by default
        for 90 days for reachable entries and 30 days for unreachable ones.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`$ git reset --hard HEAD~3        # oops: three commits "gone"
$ git reflog
a1b2c3d HEAD@{0}: reset: moving to HEAD~3
9f8e7d6 HEAD@{1}: commit: Add payment retries
...
$ git reset --hard 9f8e7d6       # branch points back at the lost commit

# A rebase went wrong: return to where the branch was before it started
$ git reset --hard ORIG_HEAD

# A deleted branch: find its tip in the reflog, then recreate it
$ git branch recovered HEAD@{5}`}
      />
      <Banner
        status="info"
        title="The reflog is local"
        description="It is not pushed or cloned. A fresh clone has no record of commits that were never pushed, so recover in the clone where the work happened."
      />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Thinking a branch is a copy.</Text> It is a pointer.
              Deleting a branch deletes the pointer, not the commits.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Rebasing shared history.</Text> Rebased commits are
              new objects. Rebase only commits that exist only in your clone, or that you
              have agreed to force-push.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Force-pushing with --force.</Text> Use{" "}
              <Code>--force-with-lease</Code>, which refuses to overwrite the remote branch
              if someone pushed since your last fetch.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Running reset --hard with unstaged changes.</Text>{" "}
              Run <Code>git stash</Code> first; stashes are commits and can be recovered.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Committing secrets and deleting them later.</Text>{" "}
              The blob stays in history. Rotate the secret immediately; rewriting history
              does not help copies others already fetched.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Committing large binaries.</Text> They never leave
              the history and every clone pays for them.
            </>
          }
        />
      </List>

      <Heading level={2} id="recap">
        Recap checklist
      </Heading>
      <List listStyle="disc">
        <ListItem label={<>Git is a content-addressed store of blobs, trees, commits and annotated tags.</>} />
        <ListItem label={<>Each commit is a full snapshot that names its parents; the hash covers all history.</>} />
        <ListItem label={<>Branches and tags are refs: small files holding a hash. <Code>HEAD</Code> usually points to a branch.</>} />
        <ListItem label={<>The index is the draft of the next commit; <Code>git commit</Code> snapshots the index.</>} />
        <ListItem label={<>Merge adds commits; rebase creates new ones; reset moves a ref.</>} />
        <ListItem label={<>Packfiles delta-compress text well and binaries badly.</>} />
        <ListItem label={<>When something looks lost, check <Code>git reflog</Code> before anything else.</>} />
      </List>
      <Text as="p" display="block">
        Content addressing shows up well beyond Git: container images identify layers by
        digest in the same way, covered in{" "}
        <Link href="/blog/docker-containers-vs-vms">containers vs virtual machines</Link>.
        For another look at how a well-chosen data structure makes lookups cheap, see{" "}
        <Link href="/blog/database-indexes-btree">how database B-tree indexes work</Link>.
      </Text>
    </ArticleShell>
  );
}
