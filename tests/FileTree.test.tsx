/* @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FileTree } from "../src/renderer/components/FileTree";

describe("FileTree", () => {
  it("starts folders collapsed and toggles them open", () => {
    render(
      <FileTree
        nodes={[
          {
            id: "dir:folder",
            name: "folder",
            relativePath: "folder",
            type: "directory",
            children: [
              {
                id: "file:folder/note.md",
                name: "note.md",
                relativePath: "folder/note.md",
                type: "file",
                extension: ".md"
              }
            ]
          }
        ]}
        onOpen={vi.fn()}
        onContextMenu={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: "note.md" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "folder" }));

    expect(screen.getByRole("button", { name: "note.md" })).toBeTruthy();
  });

  it("shows an empty folder hint when expanded", () => {
    render(
      <FileTree
        nodes={[
          {
            id: "dir:empty",
            name: "empty",
            relativePath: "empty",
            type: "directory",
            children: []
          }
        ]}
        onOpen={vi.fn()}
        onContextMenu={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "empty" }));

    expect(screen.getByText("空文件夹")).toBeTruthy();
  });
});
