#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const skillRoot = path.join(root, ".archify", "archify");
const archifyCli = path.join(skillRoot, "bin", "archify.mjs");
const archiveUrl = "https://github.com/tt-a1i/archify/raw/main/archify.zip";
const tempRoot = path.join(os.tmpdir(), "stackshade-archify-dsa");
const courseSource = path.join(root, "src", "lib", "courses-data.ts");
const outputRoot = path.join(root, "public", "diagrams", "dsa-patterns");
const cacheVersion = "dsa-archify-v1";

function run(command, args, cwd = root) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 32 * 1024 * 1024,
  });
}

function ensureArchify() {
  if (fs.existsSync(archifyCli)) return;

  const zipPath = path.join(root, ".archify", "archify.zip");
  fs.mkdirSync(path.dirname(zipPath), { recursive: true });

  run("curl", [
    "-L",
    "--fail",
    "--silent",
    "--show-error",
    archiveUrl,
    "-o",
    zipPath,
  ]);

  fs.rmSync(skillRoot, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(skillRoot), { recursive: true });
  run("unzip", ["-q", zipPath, "-d", path.join(root, ".archify")]);
  fs.rmSync(zipPath, { force: true });

  if (!fs.existsSync(archifyCli)) {
    throw new Error("Archify installation completed without bin/archify.mjs.");
  }
}

function decodeQuoted(value) {
  return JSON.parse('"' + value.replace(/"/g, '\\"') + '"');
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function readDsaLessons() {
  const source = fs.readFileSync(courseSource, "utf8");
  const start = source.indexOf('slug: "dsa-patterns"');
  const end = source.indexOf('slug: "computer-networks"', start);

  if (start < 0 || end < 0) {
    throw new Error("Could not isolate the DSA Patterns course in courses-data.ts.");
  }

  const block = source.slice(start, end);
  const lines = block.split("\n");
  const modules = [];
  let currentModule = null;
  let readingLessons = false;
  let lessonBuffer = [];

  for (const line of lines) {
    const moduleTitle = line.match(/^ {8}title: "((?:\\.|[^"\\])*)"[, ]*$/);
    if (moduleTitle) {
      currentModule = {
        title: decodeQuoted(moduleTitle[1]),
        lessons: [],
      };
      modules.push(currentModule);
      readingLessons = false;
      continue;
    }

    if (/^ {8}lessons: \[$/.test(line)) {
      if (!currentModule) continue;
      readingLessons = true;
      lessonBuffer = [];
      continue;
    }

    if (readingLessons && /^ {8}\],?$/.test(line)) {
      const lessonPattern = /^\s*(?:V|A|I|P|PJ)\("((?:\\.|[^"\\])*)"/;
      for (const candidate of lessonBuffer) {
        const match = candidate.match(lessonPattern);
        if (!match) continue;
        const title = decodeQuoted(match[1]);
        if (!currentModule) continue;
        currentModule.lessons.push(title);
      }
      readingLessons = false;
      lessonBuffer = [];
      continue;
    }

    if (readingLessons) lessonBuffer.push(line);
  }

  const flattened = [];
  modules.forEach((module, moduleIndex) => {
    module.lessons.forEach((title, lessonIndex) => {
      flattened.push({
        moduleTitle: module.title,
        moduleIndex,
        lessonIndex,
        title,
        slug: "m" + (moduleIndex + 1) + "-l" + (lessonIndex + 1) + "-" + slugify(title),
      });
    });
  });

  if (flattened.length < 10) {
    throw new Error("DSA lesson parser found unexpectedly few lessons: " + flattened.length);
  }

  return flattened;
}

const MODULE_HINTS = [
  ["constraints", "Array / Hash Map", "Lookup or count state", "Answer invariant"],
  ["ordered pair", "Left + Right", "Pointer positions", "Eliminated range"],
  ["window", "Left + Right", "Window state", "Validity constraint"],
  ["stack", "Incoming item", "Monotonic stack", "Resolved item"],
  ["search", "Low + High", "Midpoint", "Feasibility"],
  ["pointer", "Node chain", "Pointer state", "Rewired list"],
  ["tree", "Root / node", "DFS or BFS state", "Subtree answer"],
  ["prefix", "Characters", "Trie path", "Prefix match"],
  ["heap", "Candidate stream", "Priority queue", "Best candidate"],
  ["choose", "Decision point", "Backtracking path", "Valid solution"],
  ["graph", "Vertices / edges", "Visited state", "Reachability"],
  ["dynamic", "State", "DP table", "Best subproblem result"],
  ["greedy", "Candidates", "Best-so-far state", "Global progress"],
  ["mock", "Problem statement", "Interview reasoning", "Validated solution"],
];

function compactTitle(value, max = 26) {
  if (value.length <= max) return value;
  return value.slice(0, max - 1).trimEnd() + "…";
}

function hintFor(moduleTitle) {
  const lower = moduleTitle.toLowerCase();
  const hit = MODULE_HINTS.find(([needle]) => lower.includes(needle));
  return hit
    ? { source: hit[1], state: hit[2], result: hit[3] }
    : { source: "Problem signal", state: "Working state", result: "Validated answer" };
}

function architectureSpec(lesson) {
  const hint = hintFor(lesson.moduleTitle);
  return {
    schema_version: 1,
    diagram_type: "architecture",
    meta: {
      title: lesson.title + " — pattern architecture",
      output: "architecture.html",
      quality_profile: "showcase",
      viewBox: [1080, 620],
    },
    components: [
      {
        id: "signal",
        type: "external",
        label: "Problem signal",
        sublabel: "DSA input",
        pos: [40, 276],
        size: [150, 72],
      },
      {
        id: "pattern",
        type: "backend",
        label: compactTitle(lesson.title),
        sublabel: "pattern / technique",
        pos: [280, 268],
        size: [180, 88],
      },
      {
        id: "state",
        type: "frontend",
        label: "Working state",
        sublabel: hint.state,
        pos: [560, 268],
        size: [180, 88],
      },
      {
        id: "result",
        type: "cloud",
        label: "Answer path",
        sublabel: hint.result,
        pos: [840, 276],
        size: [170, 72],
      },
    ],
    boundaries: [
      {
        kind: "region",
        label: lesson.moduleTitle,
        wraps: ["pattern", "state"],
        pad: 24,
      },
    ],
    connections: [
      {
        id: "signal-pattern",
        from: "signal",
        to: "pattern",
        label: "spot clue",
        variant: "emphasis",
      },
      {
        id: "pattern-state",
        from: "pattern",
        to: "state",
        label: "apply template",
      },
      {
        id: "state-result",
        from: "state",
        to: "result",
        label: "verify rule",
      },
    ],
  };
}

function dataflowSpec(lesson) {
  const hint = hintFor(lesson.moduleTitle);
  return {
    schema_version: 1,
    diagram_type: "dataflow",
    meta: {
      title: lesson.title + " — algorithm dataflow",
      output: "dataflow.html",
      animation: "trace",
      quality_profile: "showcase",
      viewBox: [1200, 700],
    },
    stages: [
      { label: "Signal" },
      { label: "State" },
      { label: "Decision" },
      { label: "Result" },
    ],
    nodes: [
      {
        id: "input",
        type: "external",
        label: "Input",
        sublabel: hint.source,
        stage: 0,
        row: 0,
      },
      {
        id: "state",
        type: "backend",
        label: "Track state",
        sublabel: hint.state,
        stage: 1,
        row: 0,
      },
      {
        id: "decision",
        type: "frontend",
        label: "Apply invariant",
        sublabel: "What remains true?",
        stage: 2,
        row: 0,
      },
      {
        id: "output",
        type: "cloud",
        label: "Output",
        sublabel: hint.result,
        stage: 3,
        row: 0,
      },
    ],
    flows: [
      { from: "input", to: "state", label: "read", labelDy: 53, classification: "topic input" },
      { from: "state", to: "decision", label: "update", labelDy: 53, classification: "state transition" },
      { from: "decision", to: "output", label: "verify", labelDy: 53, classification: "validated result" },
    ],
    cards: [
      {
        dot: "cyan",
        title: "Reconstruction",
        items: [
          "Input enters the " + lesson.moduleTitle + " pattern.",
          "Track " + hint.state + " while preserving the invariant.",
          "Use the decision rule to produce the answer path.",
        ],
      },
    ],
  };
}

function renderSvg(spec, type, slug, tempDir) {
  const specPath = path.join(tempDir, slug + "." + type + ".json");
  const htmlPath = path.join(tempDir, slug + "." + type + ".html");
  fs.writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");

  const args = [
    "deliver",
    type,
    specPath,
    htmlPath,
    "--quality",
    "showcase",
  ];
  const output = run("node", [archifyCli, ...args]);

  if (!fs.existsSync(htmlPath)) {
    throw new Error("Archify did not create " + htmlPath + "\n" + output);
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  const start = html.indexOf("<svg");
  const end = html.indexOf("</svg>", start);

  if (start < 0 || end < 0) {
    throw new Error("Archify artifact did not contain an inline SVG for " + slug + " (" + type + ").");
  }

  const svg = html.slice(start, end + "</svg>".length);
  const standaloneSvg = svg.includes("xmlns=")
    ? svg
    : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return standaloneSvg;
}

function writeLessonVisuals(lesson, tempDir) {
  const target = path.join(outputRoot, lesson.slug);
  const architecturePath = path.join(target, "architecture.svg");
  const dataflowPath = path.join(target, "dataflow.svg");

  if (
    fs.existsSync(architecturePath) &&
    fs.existsSync(dataflowPath) &&
    fs.existsSync(path.join(target, ".version"))
  ) {
    const version = fs.readFileSync(path.join(target, ".version"), "utf8").trim();
    if (version === cacheVersion) return false;
  }

  fs.mkdirSync(target, { recursive: true });

  const architectureSvg = renderSvg(
    architectureSpec(lesson),
    "architecture",
    lesson.slug,
    tempDir,
  );
  const dataflowSvg = renderSvg(
    dataflowSpec(lesson),
    "dataflow",
    lesson.slug,
    tempDir,
  );

  fs.writeFileSync(architecturePath, architectureSvg);
  fs.writeFileSync(dataflowPath, dataflowSvg);
  fs.writeFileSync(path.join(target, ".version"), cacheVersion + "\n");

  return true;
}

ensureArchify();

const lessons = readDsaLessons();
fs.mkdirSync(outputRoot, { recursive: true });
fs.mkdirSync(tempRoot, { recursive: true });

let generated = 0;
for (const lesson of lessons) {
  if (writeLessonVisuals(lesson, tempRoot)) generated += 1;
}

const manifest = {
  version: cacheVersion,
  generator: "tt-a1i/archify",
  lessons: lessons.map((lesson) => ({
    title: lesson.title,
    module: lesson.moduleTitle,
    slug: lesson.slug,
    visuals: [
      "diagrams/dsa-patterns/" + lesson.slug + "/architecture.svg",
      "diagrams/dsa-patterns/" + lesson.slug + "/dataflow.svg",
    ],
  })),
};

fs.writeFileSync(
  path.join(outputRoot, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);

fs.rmSync(tempRoot, { recursive: true, force: true });

console.log(
  "Archify DSA visuals ready: " +
    lessons.length +
    " topics, " +
    lessons.length * 2 +
    " visuals (" +
    generated +
    " topic sets generated in this build).",
);
