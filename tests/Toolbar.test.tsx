/* @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toolbar } from "../src/renderer/components/Toolbar";

const noop = vi.fn();

describe("Toolbar", () => {
  it("does not render top-level create actions", () => {
    render(
      <Toolbar
        workspaceOpen={true}
        workspaceName=""
        current={null}
        message="ready"
        onOpenWorkspace={noop}
        onSave={noop}
        onRename={noop}
        onDelete={noop}
      />
    );

    expect(screen.queryByRole("button", { name: "新建 MD" })).toBeNull();
    expect(screen.queryByRole("button", { name: "新建 TXT" })).toBeNull();
    expect(screen.queryByRole("button", { name: "新建文件夹" })).toBeNull();
  });
});
