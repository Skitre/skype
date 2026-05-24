import { describe, expect, it } from "vitest";
import {
  addRecentWorkspace,
  normalizeRecentWorkspaces
} from "../src/main/settings/recentWorkspaces";

describe("recent workspaces", () => {
  it("puts the newest workspace first and removes duplicates", () => {
    const existing = [
      { id: "a", rootName: "A", rootPath: "C:/A", openedAt: 10 },
      { id: "b", rootName: "B", rootPath: "C:/B", openedAt: 20 }
    ];

    const next = addRecentWorkspace(existing, {
      id: "a",
      rootName: "A",
      rootPath: "C:/A",
      openedAt: 30
    });

    expect(next.map((item) => item.id)).toEqual(["a", "b"]);
    expect(next[0].openedAt).toBe(30);
  });

  it("normalizes invalid values and limits the list", () => {
    const normalized = normalizeRecentWorkspaces([
      { id: "1", rootName: "One", rootPath: "C:/1", openedAt: 1 },
      { id: "", rootName: "Bad", rootPath: "", openedAt: 2 },
      { id: "2", rootName: "Two", rootPath: "C:/2", openedAt: 3 },
      { id: "3", rootName: "Three", rootPath: "C:/3", openedAt: 2 }
    ], 2);

    expect(normalized).toEqual([
      { id: "2", rootName: "Two", rootPath: "C:/2", openedAt: 3 },
      { id: "3", rootName: "Three", rootPath: "C:/3", openedAt: 2 }
    ]);
  });
});
