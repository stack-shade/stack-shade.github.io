/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("git-internals-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function GitInternalsPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Git becomes much easier to use when you stop thinking about it as a folder full
        of version numbers and start thinking about it as a content-addressed object
        database. Commits, trees, and blobs describe project state, while refs such as
        branches and tags give humans convenient names for important commits.
      </Text>

      <Heading level={2}>Blobs store file content</Heading>
      <Text as="p" display="block">
        A blob is Git's basic object for file contents. It does not need to know whether
        the file is called <Code>app.tsx</Code> or <Code>README.md</Code>; the directory
        structure lives in tree objects. Content is addressed by a hash, which lets Git
        identify identical objects efficiently.
      </Text>

      <Heading level={2}>Trees describe directories</Heading>
      <Text as="p" display="block">
        A tree records entries such as filenames, modes, and the object IDs they point to.
        A repository snapshot is therefore assembled from trees and blobs rather than
        duplicated as a complete folder for every commit.
      </Text>

      <Heading level={2}>Commits connect snapshots</Heading>
      <Text as="p" display="block">
        A commit points to a root tree and includes metadata such as the author, committer,
        message, and parent commit(s). A normal commit has one parent; a merge commit can
        have multiple parents.
      </Text>

      <Heading level={2}>Branches are names, not copies</Heading>
      <Text as="p" display="block">
        A branch is essentially a movable reference to a commit. Creating a branch does
        not copy every file. It creates a lightweight name pointing at a commit, and a
        new commit moves the branch reference forward.
      </Text>

      <Heading level={2}>HEAD explains “where am I?”</Heading>
      <Text as="p" display="block">
        <Code>HEAD</Code> identifies the currently checked-out reference or commit. When
        you switch branches, Git updates the working tree to match that branch. A
        detached HEAD simply means HEAD points directly to a commit rather than to a
        branch name.
      </Text>

      <Heading level={2}>Useful plumbing commands</Heading>
      <CodeBlock code={`git cat-file -p HEAD
git rev-parse HEAD
git ls-tree HEAD
git log --oneline --graph --decorate --all`} language="bash" width="100%" />

      <Text as="p" display="block">
        These commands are useful because they expose the structures behind familiar
        porcelain commands. Once you understand them, operations like reset, revert,
        rebase, and merge become easier to reason about.
      </Text>

      <Heading level={2}>Reset vs revert</Heading>
      <Text as="p" display="block">
        Reset moves a reference and can change the visible history of a branch. Revert
        creates a new commit that reverses an earlier change. The distinction matters
        when working with shared branches because public history usually should not be
        rewritten casually.
      </Text>

      <Heading level={2}>Why this design is powerful</Heading>
      <Text as="p" display="block">
        Git's object model makes branching cheap, enables deduplication, and provides a
        strong relationship between history and content. You can inspect exactly which
        tree a commit points to and which objects make up that tree.
      </Text>

      <Text as="p" display="block">
        For a broader software engineering workflow, explore our
        {" "}<Link href="/courses/devops-git">
          DevOps & Git course
        </Link>{" "}
        and the deployment foundations in our
        {" "}<Link href="/blog/docker-containers-vs-vms">
          containers guide
        </Link>.
      </Text>
    </ArticleShell>
  );
}
