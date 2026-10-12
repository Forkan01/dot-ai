#!/usr/bin/env node
/**
 * T22 offline reference-report exporter.
 *
 * Uses the Vite already installed by Vitest to load the same TS modules as
 * the tests. No AI provider is invoked. Raw model responses are never saved.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);

function outputDirectory() {
  if (args.length === 0) {
    return path.join(root, "reports", "t22");
  }
  if (args.length === 2 && args[0] === "--output-dir" &&
      args[1].trim() !== "") {
    return path.resolve(process.cwd(), args[1]);
  }
  throw new Error("Usage: npm run report:t22 -- [--output-dir <directory>]");
}

async function main() {
  const destination = outputDirectory();
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    appType: "custom",
    resolve: { alias: { "@": root } },
    server: { middlewareMode: true, hmr: false },
  });

  let json;
  let markdown;
  try {
    const evaluation = await server.ssrLoadModule("/lib/aiEvaluationReport.ts");
    const report = evaluation.createDotAiEvaluationReport();
    json = evaluation.serializeDotAiEvaluationJson(report);
    markdown = evaluation.formatDotAiEvaluationMarkdown(report);
  } finally {
    await server.close();
  }

  // Only bounded, sanitized T22-C report material is written, never prompts,
  // server credentials, model scripts, or particle positions.
  await mkdir(destination, { recursive: true });
  const jsonPath = path.join(destination, "dot-ai-evaluation-v1.json");
  const mdPath = path.join(destination, "dot-ai-evaluation-v1.md");
  await writeFile(jsonPath, json, "utf8");
  await writeFile(mdPath, markdown, "utf8");
  process.stdout.write("DOT T22 synthetic reference reports generated:\n");
  process.stdout.write(jsonPath + "\n");
  process.stdout.write(mdPath + "\n");
}

main().catch(() => {
  // Do not echo arbitrary upstream errors or contents in terminal logs.
  process.stderr.write(
    "Could not export T22 reports. Check dependencies and output directory.\n"
  );
  process.exitCode = 1;
});
