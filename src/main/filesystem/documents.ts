import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { OpenDocument, SaveDocumentInput, SaveDocumentResult } from "../../shared/types";
import type { PathPolicy } from "./pathPolicy";

const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);

export async function readDocument(
  policy: PathPolicy,
  relativePath: string
): Promise<OpenDocument> {
  const resolved = await policy.resolveExisting(relativePath);
  const extension = path.extname(resolved.relativePath).toLowerCase();
  if (extension !== ".md" && extension !== ".txt") {
    throw new Error(`Unsupported document extension: ${extension}`);
  }

  const bytes = await readFile(resolved.absolutePath);
  const metadata = await stat(resolved.absolutePath);
  const hasBom = bytes.subarray(0, 3).equals(UTF8_BOM);
  const contentBytes = hasBom ? bytes.subarray(3) : bytes;
  const content = contentBytes.toString("utf8");

  return {
    relativePath: resolved.relativePath,
    extension,
    content,
    mode: extension === ".md" ? "markdown-source" : "plaintext",
    status: "loaded",
    mtimeMs: metadata.mtimeMs,
    size: metadata.size,
    encoding: "utf-8",
    hasBom,
    lineEnding: detectLineEnding(content),
    dirty: false
  };
}

export async function saveDocument(
  policy: PathPolicy,
  input: SaveDocumentInput
): Promise<SaveDocumentResult> {
  let resolved;
  try {
    resolved = await policy.resolveExisting(input.relativePath);
  } catch {
    return {
      status: "deletedExternally",
      message: "The file no longer exists on disk."
    };
  }

  const current = await stat(resolved.absolutePath);
  if (!sameMtime(current.mtimeMs, input.expectedMtimeMs)) {
    const disk = await readDocument(policy, input.relativePath);
    return {
      status: "conflicted",
      message: "The file changed on disk after it was opened.",
      diskContent: disk.content,
      mtimeMs: disk.mtimeMs,
      size: disk.size
    };
  }

  const normalizedContent = normalizeLineEndings(input.content, input.lineEnding);
  const bytes = input.hasBom
    ? Buffer.concat([UTF8_BOM, Buffer.from(normalizedContent, "utf8")])
    : Buffer.from(normalizedContent, "utf8");

  try {
    await writeFile(resolved.absolutePath, bytes);
    const updated = await stat(resolved.absolutePath);
    return {
      status: "saved",
      mtimeMs: updated.mtimeMs,
      size: updated.size
    };
  } catch (error) {
    return {
      status: "saveFailed",
      message: error instanceof Error ? error.message : "Failed to save document."
    };
  }
}

function detectLineEnding(content: string): "lf" | "crlf" {
  return content.includes("\r\n") ? "crlf" : "lf";
}

function normalizeLineEndings(content: string, lineEnding: "lf" | "crlf"): string {
  const lf = content.replace(/\r\n/g, "\n");
  return lineEnding === "crlf" ? lf.replace(/\n/g, "\r\n") : lf;
}

function sameMtime(left: number, right: number): boolean {
  return Math.abs(left - right) < 1;
}
