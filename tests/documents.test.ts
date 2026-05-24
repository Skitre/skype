import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createPathPolicy } from "../src/main/filesystem/pathPolicy";
import { readDocument, saveDocument } from "../src/main/filesystem/documents";

async function makeWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "notes-docs-"));
  const policy = await createPathPolicy(root);
  return { root, policy };
}

describe("documents", () => {
  it("reads markdown metadata and preserves CRLF line endings", async () => {
    const { root, policy } = await makeWorkspace();
    await writeFile(join(root, "note.md"), "# Title\r\nBody\r\n", "utf8");

    const doc = await readDocument(policy, "note.md");

    expect(doc).toMatchObject({
      relativePath: "note.md",
      extension: ".md",
      content: "# Title\r\nBody\r\n",
      mode: "markdown-source",
      status: "loaded",
      lineEnding: "crlf",
      hasBom: false,
      encoding: "utf-8"
    });
    expect(doc.mtimeMs).toBeGreaterThan(0);
    expect(doc.size).toBeGreaterThan(0);
  });

  it("preserves UTF-8 BOM and original line ending on save", async () => {
    const { root, policy } = await makeWorkspace();
    const bom = Buffer.from([0xef, 0xbb, 0xbf]);
    await writeFile(join(root, "note.txt"), Buffer.concat([bom, Buffer.from("A\r\nB\r\n")]));
    const doc = await readDocument(policy, "note.txt");

    const result = await saveDocument(policy, {
      relativePath: "note.txt",
      content: "C\r\nD\r\n",
      expectedMtimeMs: doc.mtimeMs,
      hasBom: doc.hasBom,
      lineEnding: doc.lineEnding
    });

    expect(result.status).toBe("saved");
    const bytes = await readFile(join(root, "note.txt"));
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.toString("utf8")).toBe("\uFEFFC\r\nD\r\n");
  });

  it("returns conflicted when disk mtime changed after read", async () => {
    const { root, policy } = await makeWorkspace();
    await writeFile(join(root, "note.md"), "before");
    const doc = await readDocument(policy, "note.md");
    await new Promise((resolve) => setTimeout(resolve, 20));
    await writeFile(join(root, "note.md"), "outside");

    const result = await saveDocument(policy, {
      relativePath: "note.md",
      content: "inside",
      expectedMtimeMs: doc.mtimeMs,
      hasBom: doc.hasBom,
      lineEnding: doc.lineEnding
    });

    expect(result).toMatchObject({
      status: "conflicted",
      diskContent: "outside"
    });
  });

  it("returns deletedExternally when saving a removed file", async () => {
    const { root, policy } = await makeWorkspace();
    await mkdir(join(root, "folder"));
    await writeFile(join(root, "folder", "note.md"), "before");
    const doc = await readDocument(policy, "folder/note.md");
    await rm(join(root, "folder", "note.md"));

    const result = await saveDocument(policy, {
      relativePath: "folder/note.md",
      content: "after",
      expectedMtimeMs: doc.mtimeMs,
      hasBom: doc.hasBom,
      lineEnding: doc.lineEnding
    });

    expect(result.status).toBe("deletedExternally");
    await expect(stat(join(root, "folder", "note.md"))).rejects.toThrow();
  });
});
