# Findings & Decisions

## Requirements

- Build a personal desktop local notes system similar in spirit to Obsidian.
- User opens a local folder as the notes library.
- The app provides in-app CRUD for notes and folders.
- Support `.md` and `.txt` in the MVP.
- `.md` must have source editing and realtime Markdown preview in the MVP.
- `.txt` uses plaintext editing.
- File name search is in MVP.
- Full-text search is not implemented in MVP, but the architecture should expose a replaceable search provider.
- Double links, backlinks, graph view, plugin system, file watching, move operations, and WYSIWYG editing are not MVP requirements.

## Design Document

- Approved design file: `docs/superpowers/specs/2026-05-24-local-notes-app-design.md`.
- The design was revised after review to reduce MVP risk and strengthen safety rules.

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Electron + React + TypeScript | Fastest path for desktop local file access and later feature iteration. |
| Markdown source editor + realtime preview for MVP | Avoids Markdown round-trip loss from early WYSIWYG implementation. |
| CodeMirror 6 or Monaco for editor | Mature source editing with syntax support and good React integration options. |
| Markdown renderer via markdown-it/remark/unified | Keeps preview separate from source persistence. |
| Main process owns `rootPath` | Prevents renderer from directly manipulating absolute filesystem paths. |
| Renderer uses `relativePath` only | Reduces misuse risk and centralizes path safety checks. |
| SearchProvider abstraction | Allows MVP file-name search to be replaced later with full-text indexing. |

## Safety Requirements

- IPC must not accept absolute file paths from the renderer.
- Main process must resolve and validate all paths against the selected workspace root.
- Existing paths use `realpath` validation.
- New paths validate the nearest existing parent directory.
- Windows path comparison must handle case-insensitivity and drive letter differences.
- Symlink and junction nodes that point outside the library are not followed in MVP.
- Delete and rename cannot operate on the workspace root.

## MVP Validation Focus

- File path boundary tests.
- CRUD tests.
- Markdown source preservation tests.
- Markdown preview rendering tests.
- Encoding and line ending behavior.
- Save state transitions and conflict handling.
