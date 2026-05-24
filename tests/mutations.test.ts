import { mkdtemp, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createPathPolicy } from "../src/main/filesystem/pathPolicy";
import {
  createDirectory,
  createFile,
  deleteNode,
  renameNode
} from "../src/main/filesystem/mutations";

async function makeWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "notes-mutations-"));
  const policy = await createPathPolicy(root);
  return { root, policy };
}

describe("filesystem mutations", () => {
  it("creates markdown and text files with safe names", async () => {
    const { root, policy } = await makeWorkspace();

    const md = await createFile(policy, {
      parentRelativePath: "",
      name: "note",
      kind: "markdown"
    });
    const txt = await createFile(policy, {
      parentRelativePath: "",
      name: "plain.txt",
      kind: "text"
    });

    expect(md.relativePath).toBe("note.md");
    expect(txt.relativePath).toBe("plain.txt");
    expect(await readFile(join(root, "note.md"), "utf8")).toBe("");
    expect(await readFile(join(root, "plain.txt"), "utf8")).toBe("");
  });

  it("creates directories, renames nodes, and deletes nodes inside the workspace", async () => {
    const { root, policy } = await makeWorkspace();
    const folder = await createDirectory(policy, { parentRelativePath: "", name: "drafts" });
    await createFile(policy, {
      parentRelativePath: folder.relativePath,
      name: "idea.md",
      kind: "markdown"
    });

    const renamed = await renameNode(policy, {
      relativePath: "drafts/idea.md",
      newName: "final.md"
    });
    await deleteNode(policy, "drafts/final.md");

    expect(renamed.relativePath).toBe("drafts/final.md");
    await expect(stat(join(root, "drafts", "idea.md"))).rejects.toThrow();
    await expect(stat(join(root, "drafts", "final.md"))).rejects.toThrow();
  });

  it("rejects creating files outside the workspace", async () => {
    const { policy } = await makeWorkspace();

    await expect(
      createFile(policy, {
        parentRelativePath: "..",
        name: "escape.md",
        kind: "markdown"
      })
    ).rejects.toMatchObject({ code: "PATH_OUTSIDE_WORKSPACE" });
  });
});
