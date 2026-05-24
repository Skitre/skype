import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RecentWorkspace } from "../../shared/types";
import { addRecentWorkspace, normalizeRecentWorkspaces } from "./recentWorkspaces";

export class RecentWorkspaceStore {
  constructor(private readonly filePath: string) {}

  async list(): Promise<RecentWorkspace[]> {
    try {
      const raw = await readFile(this.filePath, "utf8");
      return normalizeRecentWorkspaces(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  async add(workspace: RecentWorkspace): Promise<RecentWorkspace[]> {
    const next = addRecentWorkspace(await this.list(), workspace);
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(next, null, 2), "utf8");
    return next;
  }
}
