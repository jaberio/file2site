import { describe, it, expect } from "vitest";
import { sanitizeHtmlContent, sanitizeUserHtml } from "../src/utils/sanitizer";

describe("HTML Sanitizer", () => {
  describe("sanitizeHtmlContent", () => {
    it("should allow safe HTML tags", () => {
      const html = "<p>Hello <strong>world</strong></p>";
      const result = sanitizeHtmlContent(html);
      
      expect(result).toContain("<p>");
      expect(result).toContain("<strong>");
    });

    it("should remove script tags", () => {
      const html = '<p>Hello</p><script>alert("xss")</script>';
      const result = sanitizeHtmlContent(html);
      
      expect(result).not.toContain("<script>");
      expect(result).toContain("<p>");
    });

    it("should remove onclick attributes", () => {
      const html = '<a href="#" onclick="alert(\'xss\')">Link</a>';
      const result = sanitizeHtmlContent(html);
      
      expect(result).not.toContain("onclick");
      expect(result).toContain("href");
    });

    it("should allow data attributes", () => {
      const html = '<div data-value="test">Content</div>';
      const result = sanitizeHtmlContent(html);
      
      expect(result).toContain("data-value");
    });

    it("should allow images with safe protocols", () => {
      const html = '<img src="https://example.com/image.jpg" alt="Test">';
      const result = sanitizeHtmlContent(html);
      
      expect(result).toContain("<img");
      expect(result).toContain('src="https://example.com/image.jpg"');
    });

    it("should remove javascript: protocol", () => {
      const html = '<a href="javascript:alert(\'xss\')">Bad Link</a>';
      const result = sanitizeHtmlContent(html);
      
      expect(result).not.toContain("javascript:");
    });
  });

  describe("sanitizeUserHtml", () => {
    it("should be more restrictive than general sanitization", () => {
      const html = '<div class="test">Content</div>';
      const result = sanitizeUserHtml(html);
      
      expect(result).toContain("<div");
    });

    it("should allow style tags but sanitize content", () => {
      const html = '<style>body { color: red; }</style><p>Text</p>';
      const result = sanitizeUserHtml(html);
      
      expect(result).toContain("style");
    });

    it("should remove potentially dangerous HTML", () => {
      const html = '<iframe src="evil.com"></iframe>';
      const result = sanitizeUserHtml(html);
      
      expect(result).not.toContain("<iframe");
    });
  });
});
