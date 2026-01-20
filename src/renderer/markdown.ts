import MarkdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItLinkAttributes from "markdown-it-link-attributes";
import markdownItToc from "markdown-it-table-of-contents";
import markdownItTaskLists from "markdown-it-task-lists";
import hljs from "highlight.js";
import { MARKDOWN } from "../constants.js";

const markdown = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true
});

/**
 * Custom syntax highlighting function
 */
markdown.options.highlight = (code, lang) => {
  // Handle mermaid diagrams by wrapping them in a special div
  if (lang === "mermaid") {
    return `<div class="mermaid">${markdown.utils.escapeHtml(code)}</div>`;
  }
  
  if (lang && hljs.getLanguage(lang)) {
    return `<pre class=\"hljs\"><code>${hljs.highlight(code, { language: lang }).value}</code></pre>`;
  }
  if (code.trim().length > 0) {
    return `<pre class=\"hljs\"><code>${hljs.highlightAuto(code).value}</code></pre>`;
  }
  return `<pre class=\"hljs\"><code>${markdown.utils.escapeHtml(code)}</code></pre>`;
};

// Configure markdown plugins
markdown.use(markdownItTaskLists, { enabled: true, label: true });
markdown.use(markdownItAnchor, {
  level: MARKDOWN.ANCHOR_LEVELS,
  slugify: (input: string) => slugify(input)
});
markdown.use(markdownItToc, {
  includeLevel: MARKDOWN.TOC_LEVELS,
  markerPattern: MARKDOWN.TOC_MARKER,
  listType: "ul",
  containerClass: "table-of-contents"
});
markdown.use(markdownItLinkAttributes, {
  matcher: (href: string) => /^https?:\/\//i.test(href),
  attrs: {
    target: "_blank",
    rel: "noopener noreferrer"
  }
});

/**
 * Renders Markdown content to HTML
 * @param source - The Markdown source content
 * @param fallbackTitle - Fallback title if none found in content
 * @returns Object containing rendered HTML, TOC HTML, and extracted title
 */
export function renderMarkdown(source: string, fallbackTitle: string): { html: string; toc: string; title: string } {
  const html = markdown.render(`[[toc]]\n\n${source}`);
  const title = extractTitle(source, fallbackTitle);
  
  // Extract TOC and return it separately so HTML renderer can place it correctly
  const tocMatch = html.match(/<(nav|div) class=\"table-of-contents\">[\s\S]*?<\/(nav|div)>/i);
  const tocHtml = tocMatch?.[0] ?? "";
  const content = tocMatch ? html.replace(tocMatch[0], "") : html;
  
  return { html: content, toc: tocHtml, title };
}

/**
 * Extracts the title from the first H1 heading in Markdown source
 * @param source - The Markdown source
 * @param fallback - Fallback title if no H1 found
 * @returns The extracted or fallback title
 */
function extractTitle(source: string, fallback: string): string {
  const match = source.match(/^#\s+(.+)$/m);
  if (match?.[1]) {
    return match[1].trim();
  }
  return fallback;
}

/**
 * Converts a string to a URL-friendly slug
 * @param input - The string to slugify
 * @returns URL-friendly slug
 */
function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Wraps HTML content with document layout including TOC sidebar
 * @param html - The HTML content to wrap
 * @returns HTML with document layout structure
 */
function wrapWithDocLayout(html: string): string {
  const tocMatch = html.match(/<(nav|div) class=\"table-of-contents\">[\s\S]*?<\/(nav|div)>/i);
  const tocHtml = tocMatch?.[0] ?? "";
  const content = tocMatch ? html.replace(tocMatch[0], "") : html;
  const sidebar = tocHtml
    ? `<aside class=\"doc-toc\" aria-label=\"Table of contents\">${tocHtml}</aside>`
    : "";

  return `<div class=\"doc-layout doc-layout-right\"><main class=\"doc-content\">${content}</main>${sidebar}</div>`;
}

