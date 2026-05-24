import { describe, expect, it } from "vitest";
import type { FileNode } from "../src/shared/types";
import { FileNameSearchProvider } from "../src/main/search/fileNameSearch";

describe("file name search", () => {
  it("finds files by case-insensitive filename and ignores directories", async () => {
    const provider = new FileNameSearchProvider();
    const tree: FileNode[] = [
      {
        id: "dir:Projects",
        name: "Projects",
        relativePath: "Projects",
        type: "directory",
        children: [
          {
            id: "file:Projects/Meeting Notes.md",
            name: "Meeting Notes.md",
            relativePath: "Projects/Meeting Notes.md",
            type: "file",
            extension: ".md"
          }
        ]
      },
      {
        id: "file:daily.txt",
        name: "daily.txt",
        relativePath: "daily.txt",
        type: "file",
        extension: ".txt"
      }
    ];

    await provider.indexWorkspace(tree);

    await expect(provider.search("meeting")).resolves.toEqual([
      {
        relativePath: "Projects/Meeting Notes.md",
        title: "Meeting Notes.md",
        matchType: "filename",
        score: 1
      }
    ]);
  });

  it("updates and removes indexed files", async () => {
    const provider = new FileNameSearchProvider();
    await provider.indexWorkspace([]);
    await provider.updateFile("drafts/Idea.md", "");
    await provider.updateFile("archive/Old Idea.md", "");
    await provider.removeFile("archive/Old Idea.md");

    const results = await provider.search("idea");

    expect(results.map((result) => result.relativePath)).toEqual(["drafts/Idea.md"]);
  });
});
