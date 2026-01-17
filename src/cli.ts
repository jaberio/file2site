import { Command } from "commander";
import { statSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { startServer } from "./server.js";
import { renderFileToHtml } from "./server.js";
import { writeFile } from "node:fs/promises";

const program = new Command();

program
  .name("file2site")
  .description("Turn a single Markdown, HTML, JSON, YAML, or text file into a live website")
  .argument(
    "<file>",
    "Markdown (.md), HTML (.html), JSON (.json), YAML (.yaml/.yml), or text (.txt) file"
  )
  .option("--port <number>", "Use a specific port")
  .option("--no-open", "Do not open the browser")
  .option("--export", "Export a static HTML file and exit")
  .action(async (file, options) => {
    const resolvedPath = resolve(process.cwd(), file);
    const extension = extname(resolvedPath).toLowerCase();

    if (!isSupportedExtension(extension)) {
      console.error("Error: Supported files are .md, .html, .json, .yaml, .yml, and .txt.");
      process.exit(1);
    }

    try {
      const stat = statSync(resolvedPath);
      if (stat.isDirectory()) {
        console.error("Error: Input must be a file, not a folder.");
        process.exit(1);
      }
    } catch {
      console.error("Error: File not found.");
      process.exit(1);
    }

    if (options.export) {
      const outputPath = getExportPath(resolvedPath, extension);
      const html = await renderFileToHtml(resolvedPath, {
        includeReload: false,
        titleFallback: basename(resolvedPath)
      });
      await writeFile(outputPath, html, "utf8");
      console.log(`Exported: ${outputPath}`);
      return;
    }

    const port = options.port ? Number(options.port) : undefined;
    if (options.port && Number.isNaN(port)) {
      console.error("Error: --port must be a number.");
      process.exit(1);
    }

    const server = await startServer({
      filePath: resolvedPath,
      port,
      openBrowser: options.open,
      titleFallback: basename(resolvedPath)
    });

    process.on("SIGINT", async () => {
      await server.close();
      process.exit(0);
    });
  });

program.parse();

function isSupportedExtension(extension: string): boolean {
  return (
    extension === ".md" ||
    extension === ".html" ||
    extension === ".json" ||
    extension === ".yaml" ||
    extension === ".yml" ||
    extension === ".txt"
  );
}

function getExportPath(filePath: string, extension: string): string {
  if (extension === ".md") {
    return filePath.replace(/\.md$/i, ".html");
  }
  return `${filePath}.file2site.html`;
}
