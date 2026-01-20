import puppeteer from "puppeteer";
import { EXPORT } from "../constants.js";
import { ExportError } from "../errors.js";
import { Logger } from "./logger.js";

/**
 * Export options for PDF generation
 */
export interface PdfExportOptions {
  /** URL to export */
  url: string;
  /** Output file path */
  outputPath: string;
  /** Timeout in milliseconds */
  timeout?: number;
  /** Wait for network idle */
  waitForNetwork?: boolean;
}

/**
 * Exports a URL to PDF using Puppeteer
 * @param options - PDF export options
 * @throws ExportError if export fails
 */
export async function exportToPdf(options: PdfExportOptions): Promise<void> {
  const timeout = options.timeout || EXPORT.PDF_TIMEOUT;
  let browser;

  try {
    Logger.verbose("Launching browser for PDF export...");
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    
    Logger.verbose(`Navigating to ${options.url}...`);
    await page.goto(options.url, {
      waitUntil: options.waitForNetwork ? "networkidle0" : "domcontentloaded",
      timeout,
    });

    Logger.verbose("Generating PDF...");
    await page.pdf({
      path: options.outputPath,
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        right: "15mm",
        bottom: "20mm",
        left: "15mm",
      },
    });

    Logger.success(`PDF exported to ${options.outputPath}`);
  } catch (error) {
    throw new ExportError(
      options.outputPath,
      error instanceof Error ? error : new Error(String(error))
    );
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
