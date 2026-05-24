import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { CreateDirectoryInput, CreateFileInput, FileNode, RenameNodeInput } from "../../shared/types";
import type { PathPolicy } from "./pathPolicy";

export async function createFile(policy: PathPolicy, input: CreateFileInput): Promise<FileNode> {
  const fileName = withExtension(safeName(input.name), input.kind === "markdown" ? ".md" : ".txt");
  const relativePath = joinRelative(input.parentRelativePath, fileName);
  const resolved = await policy.resolveNew(relativePath);
  await writeFile(resolved.absolutePath, "", { flag: "wx" });
  return fileNode(resolved.relativePath, fileName, resolved.absolutePath);
}

export async function createDirectory(
  policy: PathPolicy,
  input: CreateDirectoryInput
): Promise<FileNode> {
  const directoryName = safeName(input.name);
  const relativePath = joinRelative(input.parentRelativePath, directoryName);
  const resolved = await policy.resolveNew(relativePath);
  await mkdir(resolved.absolutePath);
  return directoryNode(resolved.relativePath, directoryName, resolved.absolutePath, []);
}

export async function renameNode(policy: PathPolicy, input: RenameNodeInput): Promise<FileNode> {
  await policy.assertMutableNode(input.relativePath);
  const existing = await policy.resolveExisting(input.relativePath);
  const oldName = path.posix.basename(existing.relativePath);
  const newName = preserveExtension(oldName, safeName(input.newName));
  const parent = path.posix.dirname(existing.relativePath);
  const targetRelativePath = joinRelative(parent === "." ? "" : parent, newName);
  const target = await policy.resolveNew(targetRelativePath);

  await rename(existing.absolutePath, target.absolutePath);
  const metadata = await stat(target.absolutePath);
  if (metadata.isDirectory()) {
    return directoryNode(target.relativePath, newName, target.absolutePath, []);
  }

  return fileNode(target.relativePath, newName, target.absolutePath);
}

export async function deleteNode(policy: PathPolicy, relativePath: string): Promise<void> {
  await policy.assertMutableNode(relativePath);
  const resolved = await policy.resolveExisting(relativePath);
  await rm(resolved.absolutePath, { recursive: true, force: false });
}

function safeName(name: string): string {
  const trimmed = name.trim();
  if (
    trimmed === "" ||
    trimmed === "." ||
    trimmed === ".." ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("\0")
  ) {
    throw new Error("Invalid file name.");
  }

  return trimmed;
}

function withExtension(name: string, extension: ".md" | ".txt"): string {
  return path.extname(name) === "" ? `${name}${extension}` : name;
}

function preserveExtension(oldName: string, newName: string): string {
  if (path.extname(newName) !== "") {
    return newName;
  }

  const oldExtension = path.extname(oldName);
  return oldExtension === "" ? newName : `${newName}${oldExtension}`;
}

function joinRelative(parent: string, child: string): string {
  return parent.trim() === "" ? child : `${parent.replace(/\\/g, "/")}/${child}`;
}

async function fileNode(relativePath: string, name: string, absolutePath: string): Promise<FileNode> {
  const metadata = await stat(absolutePath);
  return {
    id: `file:${relativePath}`,
    name,
    relativePath,
    type: "file",
    extension: path.extname(name).toLowerCase(),
    mtimeMs: metadata.mtimeMs,
    size: metadata.size
  };
}

async function directoryNode(
  relativePath: string,
  name: string,
  absolutePath: string,
  children: FileNode[]
): Promise<FileNode> {
  const metadata = await stat(absolutePath);
  return {
    id: `dir:${relativePath}`,
    name,
    relativePath,
    type: "directory",
    mtimeMs: metadata.mtimeMs,
    size: metadata.size,
    children
  };
}
