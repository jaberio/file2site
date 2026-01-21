/**
 * Options for rendering HTML documents
 */
export type HtmlRenderOptions = {
  /** Document title */
  title: string;
  /** Whether to include live reload script */
  includeReload: boolean;
  /** Optional CSS content to inline instead of linking */
  themeCss?: string;
  /** Optional custom CSS content to append */
  customCss?: string;
  /** Whether to enable dark mode toggle */
  enableDarkMode?: boolean;
  /** Optional TOC HTML to inject into sidebar */
  tocHtml?: string;
};

/**
 * Renders content into a complete HTML document
 * @param content - HTML content to render
 * @param options - Rendering options
 * @returns Complete HTML document string
 */
export function renderHtmlDocument(content: string, options: HtmlRenderOptions): string {
  if (looksLikeFullDocument(content)) {
    return injectThemeAndReload(content, options);
  }

  return buildHtmlDocument(content, options);
}

/**
 * Builds a complete HTML document
 */
function buildHtmlDocument(content: string, options: HtmlRenderOptions): string {
  const bodyContent = wrapBodyContent(content, options.title, options.tocHtml);
  return `<!doctype html>
<html lang=\"en\">
  <head>
    <meta charset=\"utf-8\" />
    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
    <title>${escapeHtml(options.title)}</title>
    ${themeTag(options)}
    ${customCssTag(options)}
  </head>
  <body${options.enableDarkMode ? ' data-theme="light"' : ""}>
    ${options.enableDarkMode ? darkModeToggleButton() : ""}
    ${bodyContent}
    ${options.includeReload ? liveReloadScript() : ""}
    ${docEnhancementsScript()}
    ${searchScript()}
    ${options.enableDarkMode ? darkModeScript() : ""}
    ${mermaidScript()}
    ${katexStyles()}
  </body>
</html>`;
}

/**
 * Returns Mermaid initialization script
 */
function mermaidScript(): string {
  return `<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs';
  mermaid.initialize({ startOnLoad: true, theme: 'default' });
</script>`;
}

/**
 * Returns KaTeX styles
 */
function katexStyles(): string {
  return `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body, {
  delimiters: [
    {left: '$$', right: '$$', display: true},
    {left: '$', right: '$', display: false}
  ]
});"></script>`;
}

/**
 * Returns search functionality script
 */
function searchScript(): string {
  return `<script src="/js/search.js"></script>`;
}

/**
 * Checks if content appears to be a full HTML document
 */
function looksLikeFullDocument(content: string): boolean {
  return /<!doctype\s+html>/i.test(content) || /<html[\s>]/i.test(content) || /<body[\s>]/i.test(content);
}

/**
 * Injects theme and reload scripts into existing HTML document
 */
function injectThemeAndReload(content: string, options: HtmlRenderOptions): string {
  let output = content;
  const theme = themeTag(options);
  const customCss = customCssTag(options);

  if (/<\/head>/i.test(output)) {
    output = output.replace(
      /<\/head>/i,
      `  ${theme}\n  ${customCss}\n</head>`
    );
  } else if (/<html[\s>]/i.test(output)) {
    output = output.replace(
      /<html([\s>])/i,
      `<html$1>\n<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n  <title>${escapeHtml(options.title)}</title>\n  ${theme}\n  ${customCss}\n</head>`
    );
  } else {
    output = `<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n  <title>${escapeHtml(options.title)}</title>\n  ${theme}\n  ${customCss}\n</head>\n${output}`;
  }

  if (options.includeReload) {
    if (/<\/body>/i.test(output)) {
      output = output.replace(/<\/body>/i, `${liveReloadScript()}\n</body>`);
    } else {
      output += liveReloadScript();
    }
  }

  if (options.enableDarkMode) {
    if (/<body[\s>]/i.test(output)) {
      output = output.replace(/<body([^>]*)>/i, '<body$1 data-theme="light">');
    }
    if (/<\/body>/i.test(output)) {
      output = output.replace(/<\/body>/i, `${darkModeToggleButton()}\n${darkModeScript()}\n</body>`);
    }
  }

  return wrapBodyContent(output, options.title);
}

/**
 * Returns theme CSS tag (link or inline style)
 */
function themeTag(options: HtmlRenderOptions): string {
  if (options.themeCss) {
    return `<style>${options.themeCss}</style>`;
  }
  return `<link rel=\"stylesheet\" href=\"/theme.css\" />`;
}

/**
 * Returns custom CSS tag if provided
 */
function customCssTag(options: HtmlRenderOptions): string {
  if (options.customCss) {
    return `<style>${options.customCss}</style>`;
  }
  return "";
}

/**
 * Returns live reload script
 */
function liveReloadScript(): string {
  return `<script>
  (function() {
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 10;
    const reconnectDelay = 1000;

    function connectEventSource() {
      const source = new EventSource('/__events');
      
      source.onmessage = (event) => {
        if (event.data === 'reload') {
          window.location.reload();
        }
      };
      
      source.onerror = () => {
        source.close();
        
        // Try to reconnect
        if (reconnectAttempts < maxReconnectAttempts) {
          reconnectAttempts++;
          console.log('[File2Site] Connection lost, reconnecting in ' + reconnectDelay + 'ms...');
          setTimeout(connectEventSource, reconnectDelay * reconnectAttempts);
        }
      };

      source.onopen = () => {
        reconnectAttempts = 0;
        console.log('[File2Site] Live reload connected');
      };
    }

    connectEventSource();
  })();
</script>`;
}

/**
 * Returns dark mode toggle button HTML
 */
function darkModeToggleButton(): string {
  return `<button id="dark-mode-toggle" class="dark-mode-toggle" aria-label="Toggle dark mode" title="Toggle dark mode">
  <svg class="sun-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="12" cy="12" r="5"></circle>
    <line x1="12" y1="1" x2="12" y2="3"></line>
    <line x1="12" y1="21" x2="12" y2="23"></line>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
    <line x1="1" y1="12" x2="3" y2="12"></line>
    <line x1="21" y1="12" x2="23" y2="12"></line>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
  </svg>
  <svg class="moon-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
  </svg>
</button>`;
}

/**
 * Returns dark mode toggle script
 */
function darkModeScript(): string {
  return `<script>
  (function() {
    const toggle = document.getElementById('dark-mode-toggle');
    const body = document.body;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Load saved theme or use system preference
    const savedTheme = localStorage.getItem('file2site-theme');
    const theme = savedTheme || (prefersDark ? 'dark' : 'light');
    body.setAttribute('data-theme', theme);
    
    if (toggle) {
      toggle.addEventListener('click', () => {
        const currentTheme = body.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        body.setAttribute('data-theme', newTheme);
        localStorage.setItem('file2site-theme', newTheme);
      });
    }
  })();
</script>`;
}

/**
 * Escapes HTML special characters
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Wraps body content with appropriate structure
 */
function wrapBodyContent(content: string, title: string, tocHtml?: string): string {
  if (!/<body[\s>]/i.test(content)) {
    if (hasDocLayout(content)) {
      return content;
    }
    return hasMain(content) ? content : buildHeaderAndMain(content, title, tocHtml);
  }

  if (hasDocLayout(content) || hasMain(content)) {
    return content;
  }

  return content
    .replace(/<body([^>]*)>/i, `<body$1>\n  ${buildHeaderMarkup(content, title)}  <main class=\"content\">`)
    .replace(/<\/body>/i, "  </main>\n</body>");
}

/**
 * Checks if content has a main element
 */
function hasMain(content: string): boolean {
  return /<main[\s>]/i.test(content);
}

/**
 * Checks if content has doc-layout class
 */
function hasDocLayout(content: string): boolean {
  return /class=["'][^"']*doc-layout/i.test(content);
}

/**
 * Builds header and main wrapper for content
 */
function buildHeaderAndMain(content: string, title: string, tocHtml?: string): string {
  return `<header class="site-header">
      <div class="header-container">
        <div class="header-brand">
          <svg class="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
          </svg>
          <span class="brand-title">${escapeHtml(title)}</span>
        </div>
        <div class="header-search">
          <input type="search" id="doc-search" placeholder="Search documentation..." autocomplete="off">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
          <button class="search-clear" id="search-clear" aria-label="Clear search" style="display: none;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
    </header>
    <div class="doc-wrapper">
      <nav class="doc-toc" aria-label="Table of contents">
        ${tocHtml || '<div class="table-of-contents"><p style="color: var(--color-text-tertiary); font-size: 14px; padding: 12px;">No headings found</p></div>'}
      </nav>
      <main class="doc-content">
        <div class="breadcrumbs">
          <span>${escapeHtml(title)}</span>
        </div>
        ${content}
        <footer class="site-footer">
          <p>Generated by file2site • <a href="https://github.com/jaberio/file2site" target="_blank" rel="noopener">GitHub</a></p>
        </footer>
      </main>
    </div>`;
}

/**
 * Builds header markup if needed
 */
function buildHeaderMarkup(content: string, title: string): string {
  if (!title || /<h1[\s>]/i.test(content)) {
    return "";
  }
  return `<header class=\"page-header\"><h1>${escapeHtml(title)}</h1></header>\n  `;
}

/**
 * Returns document enhancement scripts for TOC highlighting and code copy buttons
 */
function docEnhancementsScript(): string {
  return `<script>
  // TOC active link highlighting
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

  // Code copy buttons
  document.querySelectorAll('pre > code').forEach((codeBlock) => {
    const pre = codeBlock.parentElement;
    const button = document.createElement('button');
    button.className = 'copy-code-button';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code to clipboard');
    
    button.addEventListener('click', async () => {
      const code = codeBlock.textContent || '';
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = 'Copied!';
        button.classList.add('copied');
        setTimeout(() => {
          button.textContent = 'Copy';
          button.classList.remove('copied');
        }, 2000);
      } catch (err) {
        button.textContent = 'Failed';
        setTimeout(() => {
          button.textContent = 'Copy';
        }, 2000);
      }
    });
    
    pre.style.position = 'relative';
    pre.appendChild(button);
  });

  // Heading anchor links
  document.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]').forEach((heading) => {
    const id = heading.getAttribute('id');
    if (!id) return;
    
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = \`#\${id}\`;
    anchor.innerHTML = '#';
    anchor.setAttribute('aria-label', \`Link to \${heading.textContent}\`);
    
    heading.style.position = 'relative';
    heading.appendChild(anchor);
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href && href !== '#') {
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          const headerOffset = 80;
          const elementPosition = target.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
          
          // Update URL without jumping
          history.pushState(null, '', href);
        }
      }
    });
  });

  // Document search functionality
  const searchInput = document.getElementById('doc-search');
  const searchClear = document.getElementById('search-clear');
  const mainContent = document.querySelector('.doc-content');
  
  if (searchInput && mainContent) {
    let searchTimeout;
    const MIN_SEARCH_LENGTH = 2;
    
    // Remove existing highlights
    function removeHighlights() {
      mainContent.querySelectorAll('.search-highlight').forEach(el => {
        const text = el.textContent;
        const textNode = document.createTextNode(text);
        el.parentNode.replaceChild(textNode, el);
      });
      // Normalize text nodes
      mainContent.normalize();
    }
    
    // Highlight matching text
    function highlightText(text) {
      if (!text || text.length < MIN_SEARCH_LENGTH) {
        removeHighlights();
        return 0;
      }
      
      removeHighlights();
      let matchCount = 0;
      // Escape special regex characters
      const specialChars = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\\\'];
      let escapedText = text;
      specialChars.forEach(char => {
        escapedText = escapedText.split(char).join('\\\\' + char);
      });
      const searchRegex = new RegExp('(' + escapedText + ')', 'gi');
      
      const walker = document.createTreeWalker(
        mainContent,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: (node) => {
            // Skip script, style, and already highlighted elements
            if (node.parentElement.tagName === 'SCRIPT' || 
                node.parentElement.tagName === 'STYLE' ||
                node.parentElement.classList.contains('search-highlight') ||
                node.parentElement.closest('.site-footer, .breadcrumbs, .copy-code-button')) {
              return NodeFilter.FILTER_REJECT;
            }
            return searchRegex.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          }
        }
      );
      
      const nodesToReplace = [];
      let currentNode;
      while (currentNode = walker.nextNode()) {
        nodesToReplace.push(currentNode);
      }
      
      nodesToReplace.forEach(node => {
        const parent = node.parentNode;
        const content = node.textContent;
        const fragment = document.createDocumentFragment();
        let lastIndex = 0;
        
        content.replace(searchRegex, (match, p1, offset) => {
          // Add text before match
          if (offset > lastIndex) {
            fragment.appendChild(document.createTextNode(content.slice(lastIndex, offset)));
          }
          
          // Add highlighted match
          const mark = document.createElement('mark');
          mark.className = 'search-highlight';
          mark.textContent = match;
          fragment.appendChild(mark);
          
          matchCount++;
          lastIndex = offset + match.length;
        });
        
        // Add remaining text
        if (lastIndex < content.length) {
          fragment.appendChild(document.createTextNode(content.slice(lastIndex)));
        }
        
        parent.replaceChild(fragment, node);
      });
      
      // Scroll to first match
      if (matchCount > 0) {
        const firstMatch = mainContent.querySelector('.search-highlight');
        if (firstMatch) {
          firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      
      return matchCount;
    }
    
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      
      // Show/hide clear button
      if (searchClear) {
        searchClear.style.display = query ? 'flex' : 'none';
      }
      
      // Debounce search
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        const matches = highlightText(query);
        
        // Update search input border color based on results
        if (query.length >= MIN_SEARCH_LENGTH) {
          if (matches > 0) {
            searchInput.style.borderColor = 'var(--color-success)';
          } else {
            searchInput.style.borderColor = 'var(--color-warning)';
          }
        } else {
          searchInput.style.borderColor = '';
        }
      }, 300);
    });
    
    // Clear search
    if (searchClear) {
      searchClear.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.style.borderColor = '';
        searchClear.style.display = 'none';
        removeHighlights();
        searchInput.focus();
      });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Ctrl+K or Cmd+K to focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
      }
      
      }
    });
  }
</script>`;
}
