export type HtmlRenderOptions = {
  title: string;
  includeReload: boolean;
  themeCss?: string;
};

export function renderHtmlDocument(content: string, options: HtmlRenderOptions) {
  if (looksLikeFullDocument(content)) {
    return injectThemeAndReload(content, options);
  }

  return buildHtmlDocument(content, options);
}

function buildHtmlDocument(content: string, options: HtmlRenderOptions) {
  const bodyContent = wrapBodyContent(content, options.title);
  return `<!doctype html>
<html lang=\"en\">
  <head>
    <meta charset=\"utf-8\" />
    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
    <title>${escapeHtml(options.title)}</title>
    ${themeTag(options)}
  </head>
  <body>
    ${bodyContent}
    ${options.includeReload ? liveReloadScript() : ""}
    ${docEnhancementsScript()}
  </body>
</html>`;
}

function looksLikeFullDocument(content: string) {
  return /<!doctype\s+html>/i.test(content) || /<html[\s>]/i.test(content) || /<body[\s>]/i.test(content);
}

function injectThemeAndReload(content: string, options: HtmlRenderOptions) {
  let output = content;
  const theme = themeTag(options);

  if (/<\/head>/i.test(output)) {
    output = output.replace(
      /<\/head>/i,
      `  ${theme}\n</head>`
    );
  } else if (/<html[\s>]/i.test(output)) {
    output = output.replace(
      /<html([\s>])/i,
      `<html$1>\n<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n  <title>${escapeHtml(options.title)}</title>\n  ${theme}\n</head>`
    );
  } else {
    output = `<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n  <title>${escapeHtml(options.title)}</title>\n  ${theme}\n</head>\n${output}`;
  }

  if (options.includeReload) {
    if (/<\/body>/i.test(output)) {
      output = output.replace(/<\/body>/i, `${liveReloadScript()}\n</body>`);
    } else {
      output += liveReloadScript();
    }
  }

  return wrapBodyContent(output, options.title);
}

function themeTag(options: HtmlRenderOptions) {
  if (options.themeCss) {
    return `<style>${options.themeCss}</style>`;
  }
  return `<link rel=\"stylesheet\" href=\"/theme.css\" />`;
}

function liveReloadScript() {
  return `<script>
  const source = new EventSource('/__events');
  source.onmessage = (event) => {
    if (event.data === 'reload') {
      window.location.reload();
    }
  };
  source.onerror = () => {
    source.close();
  };
</script>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapBodyContent(content: string, title: string) {
  if (!/<body[\s>]/i.test(content)) {
    if (hasDocLayout(content)) {
      return content;
    }
    return hasMain(content) ? content : buildHeaderAndMain(content, title);
  }

  if (hasDocLayout(content) || hasMain(content)) {
    return content;
  }

  return content
    .replace(/<body([^>]*)>/i, `<body$1>\n  ${buildHeaderMarkup(content, title)}  <main class=\"content\">`)
    .replace(/<\/body>/i, "  </main>\n</body>");
}

function hasMain(content: string) {
  return /<main[\s>]/i.test(content);
}

function hasDocLayout(content: string) {
  return /class=["'][^"']*doc-layout/i.test(content);
}

function buildHeaderAndMain(content: string, title: string) {
  return `${buildHeaderMarkup(content, title)}<main class=\"content\">${content}</main>`;
}

function buildHeaderMarkup(content: string, title: string) {
  if (!title || /<h1[\s>]/i.test(content)) {
    return "";
  }
  return `<header class=\"page-header\"><h1>${escapeHtml(title)}</h1></header>\n  `;
}

function docEnhancementsScript() {
  return `<script>
  const tocLinks = document.querySelectorAll('.doc-toc a[href^="#"]');
  const headings = Array.from(document.querySelectorAll('h1[id], h2[id], h3[id], h4[id]'));
  if (tocLinks.length && headings.length) {
    const linkById = new Map();
    tocLinks.forEach((link) => {
      const id = link.getAttribute('href')?.slice(1);
      if (id) linkById.set(id, link);
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          if (!id) return;
          tocLinks.forEach((link) => link.classList.remove('active'));
          const current = linkById.get(id);
          if (current) current.classList.add('active');
        }
      });
    }, { rootMargin: '0px 0px -70% 0px', threshold: 0.1 });

    headings.forEach((heading) => observer.observe(heading));
  }
</script>`;
}
