import { mkdtemp, mkdir, realpath, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createPathPolicy,
  PathPolicyError
} from "../src/main/filesystem/pathPolicy";

async function makeWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "notes-policy-"));
  const realRoot = await realpath(root);
  return { root, realRoot, policy: await createPathPolicy(root) };
}

describe("path policy", () => {
  it("resolves a workspace relative path inside the real workspace root", async () => {
    const { realRoot, policy } = await makeWorkspace();
    await mkdir(join(realRoot, "folder"));
    await writeFile(join(realRoot, "folder", "note.md"), "# Note");

    const resolved = await policy.resolveExisting("folder/note.md");

    expect(resolved.absolutePath).toBe(join(realRoot, "folder", "note.md"));
    expect(resolved.relativePath).toBe("folder/note.md");
  });

  it("rejects absolute renderer paths", async () => {
    const { realRoot, policy } = await makeWorkspace();

    await expect(policy.resolveExisting(join(realRoot, "note.md"))).rejects.toBeInstanceOf(
      PathPolicyError
    );
  });

  it("rejects parent directory traversal outside the workspace", async () => {
    const { policy } = await makeWorkspace();

    await expect(policy.resolveNew("../escape.md")).rejects.toMatchObject({
      code: "PATH_OUTSIDE_WORKSPACE"
    });
  });

  it("rejects directory links that point outside the workspace", async () => {
    const { realRoot, policy } = await makeWorkspace();
    const outside = await mkdtemp(join(tmpdir(), "notes-outside-"));
    await writeFile(join(outside, "secret.md"), "secret");
    await symlink(outside, join(realRoot, "linked"), process.platform === "win32" ? "junction" : "dir");

    await expect(policy.resolveExisting("linked/secret.md")).rejects.toMatchObject({
      code: "PATH_OUTSIDE_WORKSPACE"
    });
  });

  it("rejects operations on the workspace root", async () => {
    const { policy } = await makeWorkspace();

    await expect(policy.assertMutableNode("")).rejects.toMatchObject({
      code: "CANNOT_MUTATE_WORKSPACE_ROOT"
    });
  });
});
