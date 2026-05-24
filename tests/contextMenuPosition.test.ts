import { describe, expect, it } from "vitest";
import { clampContextMenuPosition } from "../src/renderer/state/contextMenuPosition";

describe("clampContextMenuPosition", () => {
  it("keeps context menu inside viewport", () => {
    expect(
      clampContextMenuPosition({
        x: 490,
        y: 390,
        viewportWidth: 500,
        viewportHeight: 400,
        menuWidth: 180,
        menuHeight: 220
      })
    ).toEqual({ x: 312, y: 172 });
  });

  it("keeps normal positions unchanged", () => {
    expect(
      clampContextMenuPosition({
        x: 80,
        y: 90,
        viewportWidth: 500,
        viewportHeight: 400,
        menuWidth: 180,
        menuHeight: 220
      })
    ).toEqual({ x: 80, y: 90 });
  });
});
