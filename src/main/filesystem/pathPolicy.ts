import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

export type PathPolicyErrorCode =
  | "INVALID_RELATIVE_PATH"
  | "PATH_OUTSIDE_WORKSPACE"
  | "PATH_NOT_FOUND"
  | "CANNOT_MUTATE_WORKSPACE_ROOT";

export class PathPolicyError extends Error {
  constructor(
    public readonly code: PathPolicyErrorCode,
    message: string
  ) {
    super(message);
    this.name = "PathPolicyError";
  }
}

export type ResolvedWorkspacePath = {
  absolutePath: string;
  relativePath: string;
};

export type PathPolicy = {
  readonly rootPath: string;
  readonly realRootPath: string;
  resolveExisting(relativePath: string): Promise<ResolvedWorkspacePath>;
  resolveNew(relativePath: string): Promise<ResolvedWorkspacePath>;
  assertMutableNode(relativePath: string): Promise<void>;
};

export async function createPathPolicy(rootPath: string): Promise<PathPolicy> {
  const realRootPath = await realpath(rootPath);

  function normalizeRelative(input: string): string {
    const trimmed = input.trim();
    const normalizedSeparators = trimmed.replace(/\\/g, "/");

    if (
      path.isAbsolute(trimmed) ||
      path.win32.isAbsolute(trimmed) ||
      normalizedSeparators.startsWith("/") ||
      normalizedSeparators === "." ||
      normalizedSeparators.includes("\0")
    ) {
      throw new PathPolicyError("INVALID_RELATIVE_PATH", "Path must be workspace-relative.");
    }

    const normalized = path.posix.normalize(normalizedSeparators);
    if (normalized === "." || normalized.startsWith("../") || normalized === "..") {
      throw new PathPolicyError("PATH_OUTSIDE_WORKSPACE", "Path escapes the workspace.");
    }

    return normalized;
  }

  function isInsideRoot(candidate: string): boolean {
    const relative = path.relative(realRootPath, candidate);
    const comparable = process.platform === "win32" ? relative.toLowerCase() : relative;
    return comparable === "" || (!comparable.startsWith("..") && !path.isAbsolute(comparable));
  }

  function assertInsideRoot(candidate: string): void {
    if (!isInsideRoot(candidate)) {
      throw new PathPolicyError("PATH_OUTSIDE_WORKSPACE", "Path escapes the workspace.");
    }
  }

  function candidateFor(relativePath: string): ResolvedWorkspacePath {
    const normalized = normalizeRelative(relativePath);
    const absolutePath = path.resolve(realRootPath, normalized);
    assertInsideRoot(absolutePath);
    return { absolutePath, relativePath: normalized };
  }

  const policy: PathPolicy = {
    rootPath,
    realRootPath,

    async resolveExisting(relativePath: string) {
      const candidate = candidateFor(relativePath);
      try {
        const targetRealPath = await realpath(candidate.absolutePath);
        assertInsideRoot(targetRealPath);
        return { ...candidate, absolutePath: targetRealPath };
      } catch (error) {
        if (error instanceof PathPolicyError) {
          throw error;
        }
        throw new PathPolicyError("PATH_NOT_FOUND", "Path does not exist.");
      }
    },

    async resolveNew(relativePath: string) {
      const candidate = candidateFor(relativePath);
      const parent = path.dirname(candidate.absolutePath);
      try {
        const parentRealPath = await realpath(parent);
        assertInsideRoot(parentRealPath);
      } catch (error) {
        if (error instanceof PathPolicyError) {
          throw error;
        }
        throw new PathPolicyError("PATH_NOT_FOUND", "Parent path does not exist.");
      }

      return candidate;
    },

    async assertMutableNode(relativePath: string) {
      if (relativePath.trim() === "") {
        throw new PathPolicyError(
          "CANNOT_MUTATE_WORKSPACE_ROOT",
          "Cannot mutate the workspace root."
        );
      }

      const resolved = await policy.resolveExisting(relativePath);
      const stat = await lstat(resolved.absolutePath);
      if (stat.isSymbolicLink()) {
        const targetRealPath = await realpath(resolved.absolutePath);
        assertInsideRoot(targetRealPath);
      }
    }
  };

  return policy;
}
