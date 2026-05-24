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

describe("recent workspaces UI", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.notesApi = api;
    vi.mocked(api.getRecentWorkspaces).mockResolvedValue([
      {
        id: "recent-1",
        rootName: "Notes",
        rootPath: "C:/Notes",
        openedAt: 1
      }
    ]);
    vi.mocked(api.openRecentWorkspace).mockResolvedValue({
      id: "recent-1",
      rootName: "Notes",
      tree: []
    });
  });

  it("shows recent workspaces and opens one directly", async () => {
    render(<App />);

    await waitFor(() => expect(screen.getByRole("button", { name: "Notes C:/Notes" })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Notes C:/Notes" }));

    await waitFor(() => expect(api.openRecentWorkspace).toHaveBeenCalledWith("C:/Notes"));
    expect(screen.getByText("已打开 Notes")).toBeTruthy();
  });
});
