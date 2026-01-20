import { describe, it, expect } from "vitest";
import { renderMarkdown } from "../src/renderer/markdown";

describe("Markdown Renderer", () => {
  describe("renderMarkdown", () => {
    it("should render basic markdown to HTML", () => {
      const source = "# Hello World\n\nThis is a test.";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain("Hello World");
      expect(result.html).toContain("This is a test");
      expect(result.title).toBe("Hello World");
    });

    it("should extract title from H1", () => {
      const source = "# My Title\n\nContent here.";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.title).toBe("My Title");
    });

    it("should use fallback title if no H1", () => {
      const source = "Just some text without headings.";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.title).toBe("fallback");
    });

    it("should render code blocks with syntax highlighting", () => {
      const source = "```javascript\nconst x = 42;\n```";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain("<pre");
      expect(result.html).toContain("hljs");
    });

    it("should render task lists", () => {
      const source = "- [ ] Task 1\n- [x] Task 2";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain("checkbox");
    });

    it("should add target=_blank to external links", () => {
      const source = "[External](https://example.com)";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain('target="_blank"');
      expect(result.html).toContain('rel="noopener noreferrer"');
    });

    it("should generate table of contents", () => {
      const source = "# Title\n## Section 1\n## Section 2";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain("table-of-contents");
    });

    it("should create anchor links for headings", () => {
      const source = "# My Heading\n\nContent";
      const result = renderMarkdown(source, "fallback");
      
      expect(result.html).toContain('id="my-heading"');
    });
  });
});
