import MarkdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItLinkAttributes from "markdown-it-link-attributes";
import markdownItToc from "markdown-it-table-of-contents";
import markdownItTaskLists from "markdown-it-task-lists";
import hljs from "highlight.js";

const markdown = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true
});

markdown.options.highlight = (code, lang) => {
  if (lang && hljs.getLanguage(lang)) {
    return `<pre class=\"hljs\"><code>${hljs.highlight(code, { language: lang }).value}</code></pre>`;
  }
  if (code.trim().length > 0) {
    return `<pre class=\"hljs\"><code>${hljs.highlightAuto(code).value}</code></pre>`;
  }
  return `<pre class=\"hljs\"><code>${markdown.utils.escapeHtml(code)}</code></pre>`;
};

markdown.use(markdownItTaskLists, { enabled: true, label: true });
markdown.use(markdownItAnchor, {
  level: [1, 2, 3, 4, 5, 6],
  slugify: (input) => slugify(input)
});
markdown.use(markdownItToc, {
  includeLevel: [1, 2, 3],
  markerPattern: /^(\[toc\]|\[\[toc\]\])$/im,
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

export function renderMarkdown(source: string, fallbackTitle: string) {
  const html = markdown.render(`[[toc]]\n\n${source}`);
  const layout = wrapWithDocLayout(html);
  const title = extractTitle(source, fallbackTitle);
  return { html: layout, title };
}

function extractTitle(source: string, fallback: string): string {
  const match = source.match(/^#\s+(.+)$/m);
  if (match?.[1]) {
    return match[1].trim();
  }
  return fallback;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function wrapWithDocLayout(html: string): string {
  const tocMatch = html.match(/<(nav|div) class=\"table-of-contents\">[\s\S]*?<\/(nav|div)>/i);
  const tocHtml = tocMatch?.[0] ?? "";
  const content = tocMatch ? html.replace(tocMatch[0], "") : html;
  const sidebar = tocHtml
    ? `<aside class=\"doc-toc\" aria-label=\"Table of contents\">${tocHtml}</aside>`
    : "";

  return `<div class=\"doc-layout doc-layout-right\"><main class=\"doc-content\">${content}</main>${sidebar}</div>`;
}

