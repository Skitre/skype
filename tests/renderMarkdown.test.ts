import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../src/renderer/markdown/renderMarkdown";

describe("renderMarkdown", () => {
  it("renders markdown and strips unsafe script content", () => {
    const html = renderMarkdown("# Title\n\n<script>alert('x')</script>\n\n[site](https://example.com)");

    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("alert");
  });
});
