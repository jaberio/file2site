import open from "open";

export async function openBrowser(url: string) {
  try {
    await open(url, { wait: false });
  } catch {
    // Ignore if the system cannot open a browser.
  }
}
