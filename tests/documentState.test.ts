import { describe, expect, it } from "vitest";
import {
  createInitialDocumentState,
  documentReducer
} from "../src/renderer/state/documentState";

describe("document state", () => {
  it("transitions from loaded to dirty to saving to loaded", () => {
    const initial = createInitialDocumentState();
    const opened = documentReducer(initial, {
      type: "opened",
      document: {
        relativePath: "note.md",
        extension: ".md",
        content: "A",
        mode: "markdown-source",
        status: "loaded",
        mtimeMs: 1,
        size: 1,
        encoding: "utf-8",
        hasBom: false,
        lineEnding: "lf",
        dirty: false
      }
    });
    const dirty = documentReducer(opened, { type: "edited", content: "B" });
    const saving = documentReducer(dirty, { type: "saveStarted" });
    const saved = documentReducer(saving, { type: "saveSucceeded", mtimeMs: 2, size: 1 });

    expect(saved.current?.content).toBe("B");
    expect(saved.current?.status).toBe("loaded");
    expect(saved.current?.dirty).toBe(false);
    expect(saved.current?.mtimeMs).toBe(2);
  });

  it("keeps edited content on save failure", () => {
    const initial = createInitialDocumentState();
    const opened = documentReducer(initial, {
      type: "opened",
      document: {
        relativePath: "note.md",
        extension: ".md",
        content: "A",
        mode: "markdown-source",
        status: "loaded",
        mtimeMs: 1,
        size: 1,
        encoding: "utf-8",
        hasBom: false,
        lineEnding: "lf",
        dirty: false
      }
    });
    const dirty = documentReducer(opened, { type: "edited", content: "Unsaved" });
    const failed = documentReducer(dirty, { type: "saveFailed", message: "disk full" });

    expect(failed.current?.content).toBe("Unsaved");
    expect(failed.current?.status).toBe("saveFailed");
    expect(failed.current?.dirty).toBe(true);
    expect(failed.current?.lastError).toBe("disk full");
  });

  it("keeps current edits when a conflict is reported", () => {
    const initial = createInitialDocumentState();
    const opened = documentReducer(initial, {
      type: "opened",
      document: {
        relativePath: "note.md",
        extension: ".md",
        content: "A",
        mode: "markdown-source",
        status: "loaded",
        mtimeMs: 1,
        size: 1,
        encoding: "utf-8",
        hasBom: false,
        lineEnding: "lf",
        dirty: false
      }
    });
    const dirty = documentReducer(opened, { type: "edited", content: "Mine" });
    const conflicted = documentReducer(dirty, {
      type: "saveConflicted",
      diskContent: "Theirs",
      mtimeMs: 2,
      size: 6
    });

    expect(conflicted.current?.content).toBe("Mine");
    expect(conflicted.current?.status).toBe("conflicted");
    expect(conflicted.conflict?.diskContent).toBe("Theirs");
  });
});
