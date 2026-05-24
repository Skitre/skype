import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createPathPolicy } from "../src/main/filesystem/pathPolicy";
import { scanWorkspace } from "../src/main/filesystem/scan";

async function scanTempWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "notes-scan-"));
  const policy = await createPathPolicy(root);
  return { root, policy };
}

function names(nodes: Array<{ name: string }>) {
  return nodes.map((node) => node.name).sort();
}

describe("workspace scan", () => {
  it("returns directories plus supported markdown and text files", async () => {
    const { root, policy } = await scanTempWorkspace();
    await mkdir(join(root, "folder"));
    await writeFile(join(root, "folder", "nested.md"), "# Nested");
    await writeFile(join(root, "note.md"), "# Note");
    await writeFile(join(root, "plain.txt"), "Plain");
    await writeFile(join(root, "image.png"), "not shown");

    const tree = await scanWorkspace(policy);

    expect(names(tree)).toEqual(["folder", "note.md", "plain.txt"]);
    const folder = tree.find((node) => node.name === "folder");
    expect(folder?.children?.map((node) => node.relativePath)).toEqual(["folder/nested.md"]);
  });

  it("ignores git, node_modules, and temporary files", async () => {
    const { root, policy } = await scanTempWorkspace();
    await mkdir(join(root, ".git"));
    await mkdir(join(root, "node_modules"));
    await writeFile(join(root, ".git", "hidden.md"), "# Hidden");
    await writeFile(join(root, "node_modules", "package.md"), "# Package");
    await writeFile(join(root, "draft.md~"), "temporary");
    await writeFile(join(root, "visible.md"), "# Visible");

    const tree = await scanWorkspace(policy);

    expect(names(tree)).toEqual(["visible.md"]);
  });

  it("marks directory links that leave the workspace as blocked", async () => {
    const { root, policy } = await scanTempWorkspace();
    const outside = await mkdtemp(join(tmpdir(), "notes-scan-outside-"));
    await writeFile(join(outside, "secret.md"), "secret");
    await symlink(outside, join(root, "linked"), process.platform === "win32" ? "junction" : "dir");

    const tree = await scanWorkspace(policy);

    expect(tree).toEqual([
      expect.objectContaining({
        name: "linked",
        relativePath: "linked",
        type: "directory",
        blockedReason: "unsupported-symlink",
        children: []
      })
    ]);
  });
});
