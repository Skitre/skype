import type { RecentWorkspace } from "../../shared/types";

const DEFAULT_LIMIT = 8;

export function addRecentWorkspace(
  existing: RecentWorkspace[],
  workspace: RecentWorkspace,
  limit = DEFAULT_LIMIT
): RecentWorkspace[] {
  return normalizeRecentWorkspaces([workspace, ...existing], limit);
}

export function normalizeRecentWorkspaces(
  value: unknown,
  limit = DEFAULT_LIMIT
): RecentWorkspace[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const byId = new Map<string, RecentWorkspace>();
  for (const item of value) {
    if (!isRecentWorkspace(item)) {
      continue;
    }

    const previous = byId.get(item.id);
    if (!previous || item.openedAt > previous.openedAt) {
      byId.set(item.id, item);
    }
  }

  return [...byId.values()]
    .sort((left, right) => right.openedAt - left.openedAt)
    .slice(0, limit);
}

function isRecentWorkspace(value: unknown): value is RecentWorkspace {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<RecentWorkspace>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.trim() !== "" &&
    typeof candidate.rootName === "string" &&
    candidate.rootName.trim() !== "" &&
    typeof candidate.rootPath === "string" &&
    candidate.rootPath.trim() !== "" &&
    typeof candidate.openedAt === "number" &&
    Number.isFinite(candidate.openedAt)
  );
}
