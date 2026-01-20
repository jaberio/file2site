import { describe, it, expect } from "vitest";
import { renderHtmlDocument } from "../src/renderer/html";

describe("HTML Renderer", () => {
  describe("renderHtmlDocument", () => {
    it("should create a complete HTML document", () => {
      const content = "<p>Hello World</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: false,
      });
      
      expect(result).toContain("<!doctype html>");
      expect(result).toContain("<title>Test</title>");
      expect(result).toContain("<p>Hello World</p>");
    });

    it("should include live reload script when requested", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: true,
      });
      
      expect(result).toContain("EventSource");
      expect(result).toContain("__events");
    });

    it("should not include live reload script when not requested", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: false,
      });
      
      expect(result).not.toContain("EventSource");
    });

    it("should inline theme CSS when provided", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: false,
        themeCss: "body { color: red; }",
      });
      
      expect(result).toContain("<style>body { color: red; }</style>");
      expect(result).not.toContain('<link rel="stylesheet"');
    });

    it("should include custom CSS when provided", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: false,
        customCss: ".custom { color: blue; }",
      });
      
      expect(result).toContain("<style>.custom { color: blue; }</style>");
    });

    it("should add dark mode toggle when enabled", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: false,
        enableDarkMode: true,
      });
      
      expect(result).toContain("dark-mode-toggle");
      expect(result).toContain('data-theme="light"');
      expect(result).toContain("localStorage");
    });

    it("should escape HTML in title", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "<script>alert('xss')</script>",
        includeReload: false,
      });
      
      expect(result).toContain("&lt;script&gt;");
      expect(result).not.toContain("<script>alert");
    });

    it("should include reconnection logic in live reload", () => {
      const content = "<p>Content</p>";
      const result = renderHtmlDocument(content, {
        title: "Test",
        includeReload: true,
      });
      
      expect(result).toContain("reconnect");
      expect(result).toContain("onerror");
    });
  });
});
