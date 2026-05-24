import path from "node:path";
import type { FileNode, SearchResult } from "../../shared/types";

type IndexedFile = {
  relativePath: string;
  title: string;
  normalizedTitle: string;
};

export class FileNameSearchProvider {
  private files = new Map<string, IndexedFile>();

  async indexWorkspace(tree: FileNode[]): Promise<void> {
    this.files.clear();
    for (const file of flattenFiles(tree)) {
      this.files.set(file.relativePath, {
        relativePath: file.relativePath,
        title: file.name,
        normalizedTitle: normalize(file.name)
      });
    }
  }

  async updateFile(relativePath: string, _content?: string): Promise<void> {
    const title = path.posix.basename(relativePath.replace(/\\/g, "/"));
    this.files.set(relativePath, {
      relativePath,
      title,
      normalizedTitle: normalize(title)
    });
  }

  async removeFile(relativePath: string): Promise<void> {
    this.files.delete(relativePath);
  }

  async search(query: string): Promise<SearchResult[]> {
    const normalizedQuery = normalize(query);
    if (normalizedQuery === "") {
      return [];
    }

    return [...this.files.values()]
      .filter((file) => file.normalizedTitle.includes(normalizedQuery))
      .map((file) => ({
        relativePath: file.relativePath,
        title: file.title,
        matchType: "filename" as const,
        score: file.normalizedTitle === normalizedQuery ? 2 : 1
      }))
      .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title));
  }
}

function flattenFiles(nodes: FileNode[]): FileNode[] {
  const files: FileNode[] = [];
  for (const node of nodes) {
    if (node.type === "file") {
      files.push(node);
      continue;
    }

    if (node.children) {
      files.push(...flattenFiles(node.children));
    }
  }

  return files;
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}
