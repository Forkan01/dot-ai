import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DOT_AI_BENCHMARK_VERSION } from "@/lib/aiBenchmark";
import { createDotAiEvaluationReport } from "@/lib/aiEvaluationReport";

const execFileAsync = promisify(execFile);
const root = process.cwd();
const script = path.join(root, "scripts", "export-t22-report.mjs");
let temporaryDirectory = "";
let outputMessage = "";
let jsonText = "";
let markdownText = "";

async function exportTo(directory: string) {
  return execFileAsync(process.execPath, [
    script, "--output-dir", directory,
  ], {
    cwd: root,
    timeout: 60_000,
    maxBuffer: 1024 * 1024,
  });
}

describe("T22 offline report file exporter", () => {
  beforeAll(async () => {
    temporaryDirectory = await mkdtemp(path.join(tmpdir(), "dot-t22-export-"));
    const output = await exportTo(temporaryDirectory);
    outputMessage = output.stdout;
    jsonText = await readFile(
      path.join(temporaryDirectory, "dot-ai-evaluation-v1.json"), "utf8"
    );
    markdownText = await readFile(
      path.join(temporaryDirectory, "dot-ai-evaluation-v1.md"), "utf8"
    );
  }, 60_000);

  afterAll(async () => {
    if (temporaryDirectory) {
      await rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  it("creates only the expected JSON and Markdown artifacts", async () => {
    expect((await readdir(temporaryDirectory)).sort()).toEqual([
      "dot-ai-evaluation-v1.json",
      "dot-ai-evaluation-v1.md",
    ]);
    expect(outputMessage).toContain("synthetic reference");
  });

  it("exports the actual T22-C schema and expected 20 synthetic cases", () => {
    const data = JSON.parse(jsonText);
    expect(data).toEqual(createDotAiEvaluationReport());
    expect(data.benchmarkVersion).toBe(DOT_AI_BENCHMARK_VERSION);
    expect(data.provenance).toEqual({ kind: "synthetic-reference" });
    expect(data.summary).toMatchObject({
      total: 20, passed: 18, failed: 2,
    });
  });

  it("produces a useful academic Markdown summary without untrusted raw text", () => {
    expect(markdownText).toContain("# DOT AI Evaluation Report");
    expect(markdownText).toContain("synthetic reference");
    expect(markdownText).toContain("T22-V1-SEMANTIC-01");
    expect(markdownText).toContain("T22-V1-SEMANTIC-02");
    expect(markdownText).not.toContain("Reference DOT scene proposal");
    expect(markdownText).not.toContain("Place one dot at the center");
  });

  it("repeated exports are byte-for-byte identical", async () => {
    await exportTo(temporaryDirectory);
    expect(await readFile(
      path.join(temporaryDirectory, "dot-ai-evaluation-v1.json"), "utf8"
    )).toBe(jsonText);
    expect(await readFile(
      path.join(temporaryDirectory, "dot-ai-evaluation-v1.md"), "utf8"
    )).toBe(markdownText);
  }, 60_000);

  it("rejects unexpected CLI arguments rather than silently writing files", async () => {
    await expect(execFileAsync(process.execPath, [
      script, "--unexpected-option",
    ], {
      cwd: root,
      timeout: 60_000,
    })).rejects.toThrow();
  });
});
