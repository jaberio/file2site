import sanitizeHtml from "sanitize-html";

/**
 * Sanitizes HTML content to prevent XSS attacks
 * @param html - The HTML content to sanitize
 * @param options - Custom sanitization options
 * @returns Sanitized HTML string
 */
export function sanitizeHtmlContent(
  html: string,
  options?: sanitizeHtml.IOptions
): string {
  const defaultOptions: sanitizeHtml.IOptions = {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "details",
      "summary",
      "figure",
      "figcaption",
      "nav",
      "section",
      "article",
      "aside",
      "header",
      "footer",
      "main",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel", "id"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      "*": ["class", "id", "data-*"],
      code: ["class"],
      pre: ["class"],
      div: ["class", "id"],
      span: ["class"],
      input: ["type", "checked", "disabled"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel", "data"],
    allowedSchemesByTag: {
      img: ["http", "https", "data"],
    },
    allowProtocolRelative: true,
  };

  return sanitizeHtml(html, options || defaultOptions);
}

/**
 * Sanitizes user-provided HTML files more strictly
 * @param html - The HTML content to sanitize
 * @returns Sanitized HTML string
 */
export function sanitizeUserHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "details",
      "summary",
      "figure",
      "figcaption",
      "nav",
      "section",
      "article",
      "aside",
      "header",
      "footer",
      "main",
      "style",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      "*": ["class", "id"],
      code: ["class"],
      pre: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto", "data"],
    allowedSchemesByTag: {
      img: ["http", "https", "data"],
    },
    // Do not allow script tags or event handlers
    disallowedTagsMode: "discard",
    allowProtocolRelative: false,
  });
}
