import { describe, it, expect } from "vitest";
import {
  FileNotFoundError,
  IsDirectoryError,
  UnsupportedExtensionError,
  InvalidPortError,
  PortInUseError,
  RenderError,
  PathTraversalError,
} from "../src/errors";

describe("Custom Errors", () => {
  it("should create FileNotFoundError with file path", () => {
    const error = new FileNotFoundError("/path/to/file.md");
    
    expect(error.message).toContain("/path/to/file.md");
    expect(error.filePath).toBe("/path/to/file.md");
    expect(error.name).toBe("FileNotFoundError");
  });

  it("should create IsDirectoryError with path", () => {
    const error = new IsDirectoryError("/path/to/dir");
    
    expect(error.message).toContain("/path/to/dir");
    expect(error.filePath).toBe("/path/to/dir");
  });

  it("should create UnsupportedExtensionError with extension and supported list", () => {
    const error = new UnsupportedExtensionError(".xyz", [".md", ".html"]);
    
    expect(error.message).toContain(".xyz");
    expect(error.message).toContain(".md");
    expect(error.message).toContain(".html");
    expect(error.extension).toBe(".xyz");
  });

  it("should create InvalidPortError with port", () => {
    const error = new InvalidPortError(99999);
    
    expect(error.message).toContain("99999");
    expect(error.port).toBe(99999);
  });

  it("should create PortInUseError with port", () => {
    const error = new PortInUseError(3000);
    
    expect(error.message).toContain("3000");
    expect(error.port).toBe(3000);
  });

  it("should create RenderError with file path and original error", () => {
    const originalError = new Error("Parse failed");
    const error = new RenderError("/path/to/file.md", originalError);
    
    expect(error.message).toContain("/path/to/file.md");
    expect(error.message).toContain("Parse failed");
    expect(error.filePath).toBe("/path/to/file.md");
    expect(error.originalError).toBe(originalError);
  });

  it("should create PathTraversalError with attempted path", () => {
    const error = new PathTraversalError("../../etc/passwd");
    
    expect(error.message).toContain("../../etc/passwd");
    expect(error.attemptedPath).toBe("../../etc/passwd");
  });

  it("should have proper error stack traces", () => {
    const error = new FileNotFoundError("/test.md");
    
    expect(error.stack).toBeDefined();
    expect(error.stack).toContain("FileNotFoundError");
  });
});
