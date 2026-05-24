import { lstat, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import type { FileNode } from "../../shared/types";
import type { PathPolicy } from "./pathPolicy";

const IGNORED_NAMES = new Set([".git", "node_modules", ".DS_Store", "Thumbs.db"]);
const SUPPORTED_EXTENSIONS = new Set([".md", ".txt"]);

export async function scanWorkspace(policy: PathPolicy): Promise<FileNode[]> {
  return scanDirectory(policy, "");
}

async function scanDirectory(policy: PathPolicy, relativePath: string): Promise<FileNode[]> {
  const basePath =
    relativePath === "" ? policy.realRootPath : (await policy.resolveExisting(relativePath)).absolutePath;
  const entries = await readdir(basePath, { withFileTypes: true });
  const nodes: FileNode[] = [];

  for (const entry of entries) {
    if (shouldIgnore(entry.name)) {
      continue;
    }

    const childRelativePath = joinRelative(relativePath, entry.name);
    const absolutePath = path.join(basePath, entry.name);
    const linkNode = await blockedLinkNodeIfNeeded(policy, childRelativePath, absolutePath);
    if (linkNode) {
      nodes.push(linkNode);
      continue;
    }

    if (entry.isDirectory()) {
      const entryStat = await stat(absolutePath);
      nodes.push({
        id: `dir:${childRelativePath}`,
        name: entry.name,
        relativePath: childRelativePath,
        type: "directory",
        mtimeMs: entryStat.mtimeMs,
        size: entryStat.size,
        children: await scanDirectory(policy, childRelativePath)
      });
      continue;
    }

    if (entry.isFile()) {
      const extension = path.extname(entry.name).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(extension)) {
        continue;
      }

      const entryStat = await stat(absolutePath);
      nodes.push({
        id: `file:${childRelativePath}`,
        name: entry.name,
        relativePath: childRelativePath,
        type: "file",
        extension,
        mtimeMs: entryStat.mtimeMs,
        size: entryStat.size
      });
    }
  }

  return nodes.sort(compareNodes);
}

async function blockedLinkNodeIfNeeded(
  policy: PathPolicy,
  relativePath: string,
  absolutePath: string
): Promise<FileNode | null> {
  const linkStat = await lstat(absolutePath);
  if (!linkStat.isSymbolicLink()) {
    return null;
  }

  const targetRealPath = await realpath(absolutePath);
  if (isInside(policy.realRootPath, targetRealPath)) {
    return null;
  }

  const targetStat = await stat(absolutePath);
  const name = path.basename(relativePath);
  return {
    id: `${targetStat.isDirectory() ? "dir" : "file"}:${relativePath}`,
    name,
    relativePath,
    type: targetStat.isDirectory() ? "directory" : "file",
    extension: targetStat.isFile() ? path.extname(name).toLowerCase() : undefined,
    mtimeMs: linkStat.mtimeMs,
    size: linkStat.size,
    children: targetStat.isDirectory() ? [] : undefined,
    blockedReason: "unsupported-symlink"
  };
}

function shouldIgnore(name: string): boolean {
  return IGNORED_NAMES.has(name) || name.endsWith("~") || name.endsWith(".tmp");
}

function joinRelative(parent: string, child: string): string {
  return parent === "" ? child : `${parent}/${child}`;
}

function compareNodes(left: FileNode, right: FileNode): number {
  if (left.type !== right.type) {
    return left.type === "directory" ? -1 : 1;
  }

  return left.name.localeCompare(right.name, undefined, { sensitivity: "base" });
}

function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  const comparable = process.platform === "win32" ? relative.toLowerCase() : relative;
  return comparable === "" || (!comparable.startsWith("..") && !path.isAbsolute(comparable));
}
