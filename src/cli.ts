import { Command } from "commander";
import { statSync, existsSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { startServer } from "./server.js";
import { renderFileToHtml } from "./server.js";
import { writeFile, readFile } from "node:fs/promises";
import { exportToPdf } from "./utils/pdfExport.js";
import { Logger } from "./utils/logger.js";
import { LogLevel, SUPPORTED_EXTENSIONS, EXPORT } from "./constants.js";
import { 
  FileNotFoundError, 
  IsDirectoryError, 
  UnsupportedExtensionError,
  InvalidPortError,
  InvalidCssFileError
} from "./errors.js";
// @ts-ignore - no types available
import qrcode from "qrcode-terminal";

const program = new Command();

program
  .name("file2site")
  .version("0.2.0")
  .description("Turn a single Markdown, HTML, JSON, YAML, or text file into a live website")
  .argument(
    "<file>",
    "Markdown (.md), HTML (.html), JSON (.json), YAML (.yaml/.yml), or text (.txt) file"
  )
  .option("--port <number>", "Use a specific port (will find alternative if taken)")
  .option("--no-open", "Do not open the browser")
  .option("--export", "Export a static HTML file and exit")
  .option("--export-pdf", "Export a PDF file and exit (requires --port)")
  .option("--css <file>", "Path to custom CSS file")
  .option("--dark-mode", "Enable dark mode toggle button")
  .option("--debounce <ms>", "File watch debounce delay in milliseconds (default: 80)")
  .option("--verbose", "Enable verbose logging")
  .option("--qr", "Show QR code for easy mobile access")
  .action(async (file, options) => {
    // Set up logging
    if (options.verbose) {
      Logger.setLevel(LogLevel.VERBOSE);
    }

    try {
      const resolvedPath = resolve(process.cwd(), file);
      const extension = extname(resolvedPath).toLowerCase();

      Logger.verbose(`Resolved path: ${resolvedPath}`);
      Logger.verbose(`Extension: ${extension}`);

      // Validate file extension
      if (!isSupportedExtension(extension)) {
        throw new UnsupportedExtensionError(extension, [...SUPPORTED_EXTENSIONS]);
      }

      // Validate file exists and is not a directory
      try {
        const stat = statSync(resolvedPath);
        if (stat.isDirectory()) {
          throw new IsDirectoryError(resolvedPath);
        }
        Logger.verbose(`File size: ${stat.size} bytes`);
      } catch (error) {
        if (error instanceof IsDirectoryError) {
          throw error;
        }
        throw new FileNotFoundError(resolvedPath);
      }

      // Validate custom CSS if provided
      let customCssPath: string | undefined;
      if (options.css) {
        customCssPath = resolve(process.cwd(), options.css);
        if (!existsSync(customCssPath)) {
          throw new InvalidCssFileError(customCssPath);
        }
        Logger.verbose(`Custom CSS: ${customCssPath}`);
      }

      // Validate port if provided
      const port = options.port ? Number(options.port) : undefined;
      if (options.port && Number.isNaN(port)) {
        throw new InvalidPortError(options.port);
      }

      // Validate debounce delay
      const debounceDelay = options.debounce ? Number(options.debounce) : undefined;
      if (debounceDelay !== undefined && (Number.isNaN(debounceDelay) || debounceDelay < 0)) {
        Logger.error("Error: --debounce must be a positive number.");
        process.exit(1);
      }

      // Load custom CSS content for export
      let customCss: string | undefined;
      if (customCssPath) {
        customCss = await readFile(customCssPath, "utf8");
      }

      // Handle PDF export
      if (options.exportPdf) {
        if (!port) {
          Logger.error("Error: --export-pdf requires --port to be specified.");
          process.exit(1);
        }

        Logger.info("Starting temporary server for PDF export...");
        const server = await startServer({
          filePath: resolvedPath,
          port,
          openBrowser: false,
          titleFallback: basename(resolvedPath),
          customCssPath,
          enableDarkMode: options.darkMode,
        });

        const outputPath = getExportPath(resolvedPath, extension, ".pdf");
        const urlForPdf = Array.isArray(server.urls) ? server.urls[0] : server.url;
        try {
          await exportToPdf({
            url: urlForPdf,
            outputPath,
            waitForNetwork: true,
          });
        } finally {
          await server.close();
        }
        return;
      }

      // Handle HTML export
      if (options.export) {
        const outputPath = getExportPath(resolvedPath, extension);
        Logger.info(`Exporting to ${outputPath}...`);
        
        const html = await renderFileToHtml(resolvedPath, {
          includeReload: false,
          titleFallback: basename(resolvedPath),
          customCss,
          enableDarkMode: options.darkMode,
        });
        
        await writeFile(outputPath, html, "utf8");
        Logger.success(`Exported: ${outputPath}`);
        return;
      }

      // Start development server
      Logger.verbose("Starting development server...");
      const server = await startServer({
        filePath: resolvedPath,
        port,
        openBrowser: options.open,
        titleFallback: basename(resolvedPath),
        customCssPath,
        enableDarkMode: options.darkMode,
        debounceDelay,
      });

      // Show QR code if requested
      if (options.qr) {
        const urlForQr = Array.isArray(server.urls) ? server.urls[0] : server.url;
        console.log("\nScan to open on mobile:");
        qrcode.generate(urlForQr, { small: true });
      }

      // Handle graceful shutdown
      process.on("SIGINT", async () => {
        Logger.info("\nShutting down...");
        await server.close();
        process.exit(0);
      });

      process.on("SIGTERM", async () => {
        Logger.info("\nShutting down...");
        await server.close();
        process.exit(0);
      });

    } catch (error) {
      if (error instanceof FileNotFoundError ||
          error instanceof IsDirectoryError ||
          error instanceof UnsupportedExtensionError ||
          error instanceof InvalidPortError ||
          error instanceof InvalidCssFileError) {
        Logger.error(error.message);
      } else if (error instanceof Error) {
        Logger.error(`Error: ${error.message}`);
        if (options.verbose) {
          console.error(error.stack);
        }
      } else {
        Logger.error(`Unknown error: ${String(error)}`);
      }
      process.exit(1);
    }
  });

program.parse();

/**
 * Checks if a file extension is supported
 */
function isSupportedExtension(extension: string): boolean {
  return SUPPORTED_EXTENSIONS.includes(extension as typeof SUPPORTED_EXTENSIONS[number]);
}

/**
 * Gets the export path for a file
 */
function getExportPath(filePath: string, extension: string, customExtension?: string): string {
  if (customExtension) {
    return filePath.replace(new RegExp(`${extension}$`, "i"), customExtension);
  }
  
  if (extension === ".md") {
    return filePath.replace(/\.md$/i, EXPORT.HTML_EXTENSION);
  }
  return `${filePath}${EXPORT.HTML_SUFFIX}`;
}
