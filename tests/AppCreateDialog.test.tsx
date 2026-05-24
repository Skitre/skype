/* @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/renderer/App";
import type { NotesApi } from "../src/shared/api";

const api: NotesApi = {
  chooseWorkspace: vi.fn(),
  getRecentWorkspaces: vi.fn(),
  openRecentWorkspace: vi.fn(),
  scanWorkspace: vi.fn(),
  readDocument: vi.fn(),
  saveDocument: vi.fn(),
  createFile: vi.fn(),
  createDirectory: vi.fn(),
  renameNode: vi.fn(),
  deleteNode: vi.fn(),
  searchFiles: vi.fn()
};

describe("App create dialog", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.notesApi = api;
    vi.mocked(api.chooseWorkspace).mockResolvedValue({
      id: "empty-workspace",
      rootName: "empty",
      tree: []
    });
    vi.mocked(api.getRecentWorkspaces).mockResolvedValue([]);
    vi.mocked(api.openRecentWorkspace).mockResolvedValue({
      id: "empty-workspace",
      rootName: "empty",
      tree: []
    });
    vi.mocked(api.scanWorkspace).mockResolvedValue([]);
    vi.mocked(api.createFile).mockResolvedValue({
      id: "file:hello.md",
      name: "hello.md",
      relativePath: "hello.md",
      type: "file",
      extension: ".md"
    });
    vi.mocked(api.readDocument).mockResolvedValue({
      relativePath: "hello.md",
      extension: ".md",
      content: "",
      mode: "markdown-source",
      status: "loaded",
      mtimeMs: 1,
      size: 0,
      encoding: "utf-8",
      hasBom: false,
      lineEnding: "lf",
      dirty: false
    });
  });

  it("opens a sidebar context menu and creates a note in an empty workspace", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "打开库" }));
    await waitFor(() => expect(screen.getByText("empty")).toBeTruthy());

    expect(screen.queryByRole("button", { name: "新建 MD" })).toBeNull();
    expect(screen.queryByRole("button", { name: "新建 TXT" })).toBeNull();

    fireEvent.contextMenu(screen.getByRole("complementary", { name: "文件栏" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "新建笔记" }));
    fireEvent.change(screen.getByLabelText("名称"), { target: { value: "hello.md" } });
    fireEvent.click(screen.getByRole("button", { name: "创建" }));

    await waitFor(() =>
      expect(api.createFile).toHaveBeenCalledWith({
        parentRelativePath: "",
        name: "hello.md",
        kind: "markdown"
      })
    );
  });

  it("creates a text note inside a folder from the file tree context menu based on extension", async () => {
    vi.mocked(api.chooseWorkspace).mockResolvedValue({
      id: "workspace",
      rootName: "workspace",
      tree: [
        {
          id: "dir:folder",
          name: "folder",
          relativePath: "folder",
          type: "directory",
          children: []
        }
      ]
    });
    vi.mocked(api.createFile).mockResolvedValue({
      id: "file:folder/inside.md",
      name: "inside.md",
      relativePath: "folder/inside.md",
      type: "file",
      extension: ".md"
    });
    vi.mocked(api.readDocument).mockResolvedValue({
      relativePath: "folder/inside.md",
      extension: ".md",
      content: "",
      mode: "markdown-source",
      status: "loaded",
      mtimeMs: 1,
      size: 0,
      encoding: "utf-8",
      hasBom: false,
      lineEnding: "lf",
      dirty: false
    });

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "打开库" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "folder" })).toBeTruthy());

    fireEvent.contextMenu(screen.getByRole("button", { name: "folder" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "新建笔记" }));
    fireEvent.change(screen.getByLabelText("名称"), { target: { value: "inside.txt" } });
    fireEvent.click(screen.getByRole("button", { name: "创建" }));

    await waitFor(() =>
      expect(api.createFile).toHaveBeenCalledWith({
        parentRelativePath: "folder",
        name: "inside.txt",
        kind: "text"
      })
    );
  });

  it("deletes a file from the file tree context menu", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(api.chooseWorkspace).mockResolvedValue({
      id: "workspace",
      rootName: "workspace",
      tree: [
        {
          id: "file:old.md",
          name: "old.md",
          relativePath: "old.md",
          type: "file",
          extension: ".md"
        }
      ]
    });

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "打开库" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "old.md" })).toBeTruthy());

    fireEvent.contextMenu(screen.getByRole("button", { name: "old.md" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "删除" }));

    await waitFor(() => expect(api.deleteNode).toHaveBeenCalledWith("old.md"));
  });
});
