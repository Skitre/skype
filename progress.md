# Progress Log

## Session: 2026-05-24

### Phase 1: Requirements & Design

- **Status:** complete
- Actions taken:
  - Confirmed desktop local application direction.
  - Confirmed opening a local folder as the notes library.
  - Confirmed in-app CRUD over local files.
  - Initially drafted design around WYSIWYG Markdown.
  - Incorporated review feedback and revised MVP to Markdown source editing plus realtime preview.
  - Added path safety, OpenDocument lifecycle, data structure, encoding, large-directory, and test acceptance details.
- Files created/modified:
  - `docs/superpowers/specs/2026-05-24-local-notes-app-design.md`

### Phase 2: Implementation Planning

- **Status:** complete
- Actions taken:
  - Created persistent planning files for implementation.
  - Captured approved requirements and technical decisions.
  - Wrote detailed implementation plan with project structure, IPC API, package choices, milestones, and verification order.
- Files created/modified:
  - `task_plan.md`
  - `findings.md`
  - `progress.md`
  - `docs/superpowers/specs/2026-05-24-local-notes-app-implementation-plan.md`

## Test Results

| Date | Test | Expected | Actual |
|------|------|----------|--------|
| 2026-05-24 | Design consistency self-review | No old WYSIWYG-as-MVP or recently-opened-library acceptance conflict remains | Passed by targeted text scan |

## Open Items

- Decide final editor package: CodeMirror 6 or Monaco.
- Decide whether recently opened libraries enter MVP or 1.1.
- Scaffold project after implementation plan is accepted.

### Phase 3: Project Scaffold

- **Status:** in_progress
- Actions taken:
  - Started implementation after user approval.
  - Read TDD and frontend design skill instructions.
  - Added project package/config scaffold.
  - Added shared API and type definitions.
  - Implemented path policy, workspace scan, document read/write, file mutations, file-name search, and document state reducer through TDD.
  - Verified `npm test` passes with 6 test files and 20 tests.
  - Added Electron main/preload IPC and React renderer UI.
  - Added Markdown preview renderer with safety test.
  - Verified `npm test` passes with 7 test files and 21 tests.
  - Verified `npm run typecheck` passes.
  - Verified `npm run build` passes.
- Files created/modified:
  - `task_plan.md`
  - `progress.md`
  - `package.json`
  - `tsconfig.json`
  - `electron.vite.config.ts`
  - `vitest.config.ts`
  - `src/shared/types.ts`
  - `src/shared/api.ts`
  - `src/main/filesystem/pathPolicy.ts`
  - `src/main/filesystem/scan.ts`
  - `src/main/filesystem/documents.ts`
  - `src/main/filesystem/mutations.ts`
  - `src/main/search/fileNameSearch.ts`
  - `src/renderer/state/documentState.ts`
  - `src/main/index.ts`
  - `src/main/ipc.ts`
  - `src/main/window.ts`
  - `src/preload/index.ts`
  - `src/renderer/App.tsx`
  - `src/renderer/main.tsx`
  - `src/renderer/styles.css`
  - `src/renderer/components/Toolbar.tsx`
  - `src/renderer/components/FileTree.tsx`
  - `src/renderer/components/EditorPane.tsx`
  - `src/renderer/components/MarkdownEditor.tsx`
  - `src/renderer/components/TextEditor.tsx`
  - `src/renderer/components/MarkdownPreview.tsx`
  - `src/renderer/markdown/renderMarkdown.ts`
  - `tests/pathPolicy.test.ts`
  - `tests/scan.test.ts`
  - `tests/documents.test.ts`
  - `tests/mutations.test.ts`
  - `tests/search.test.ts`
  - `tests/documentState.test.ts`
  - `tests/renderMarkdown.test.ts`

### Phase 7: Verification & Polish

- **Status:** in_progress
- Actions taken:
  - Verified `npm test` passes with 7 test files and 21 tests.
  - Verified `npm run typecheck` passes.
  - Verified `npm run build` passes.
  - Started `npm run dev` long enough to confirm main/preload build, renderer dev server, and Electron launch sequence begin without immediate errors.
  - Checked for leftover project Electron/Vite processes after stopping the dev job; none were found.
  - `git status --short` failed because this directory is not a Git repository.
- Files created/modified:
  - `task_plan.md`
  - `progress.md`

## Latest Verification

| Date | Test | Result |
|------|------|--------|
| 2026-05-24 | `npm test` | Passed, 7 files / 21 tests |
| 2026-05-24 | `npm run typecheck` | Passed |
| 2026-05-24 | `npm run build` | Passed |
| 2026-05-24 | `npm run dev` smoke start | Passed startup sequence |

## Remaining Manual Check

- Open a real notes folder from the Electron window.
- Create `.md` and `.txt` files.
- Edit and verify autosave.
- Search by file name.
- Rename and delete a file after confirmation.

## Session: 2026-05-25

### Bugfix: Create actions disabled after opening workspace

- **Status:** complete
- Problem:
  - User reported 新建 MD、新建 TXT、新建文件夹 were unavailable.
  - Toolbar enabled create actions based on `workspaceName`, which conflated display name truthiness with actual workspace-open state.
- Fix:
  - Added explicit `workspaceOpen` prop to `Toolbar`.
  - `App` now passes `workspace !== null`.
  - Create buttons now use `workspaceOpen` instead of `workspaceName`.
- Regression test:
  - Added `tests/Toolbar.test.tsx`.
  - Test first failed because create buttons stayed disabled when `workspaceOpen=true` but `workspaceName=""`.
  - Test passes after the fix.
- Verification:
  - `npm test -- tests/Toolbar.test.tsx` passed.
  - `npm run typecheck` passed.
  - `npm test` passed, 8 files / 22 tests.
  - `npm run build` passed.
- Files modified:
  - `src/renderer/components/Toolbar.tsx`
  - `src/renderer/App.tsx`
  - `tests/Toolbar.test.tsx`
  - `progress.md`

### Bugfix: Create actions did nothing in empty workspace

- **Status:** complete
- Problem:
  - User reported create actions still did not work, especially after opening an empty folder.
  - Empty folders are valid workspaces; the real issue was create flows using `window.prompt()`.
  - Test reproduction showed `Not implemented: Window's prompt() method`, so clicking create could stop before calling the create API.
- Fix:
  - Replaced `window.prompt()` for create file/folder with an in-app `NameDialog`.
  - New Markdown, new text, and new folder now open a controlled dialog.
  - Submitting the dialog calls the existing `notesApi.createFile` or `notesApi.createDirectory`.
- Regression test:
  - Added `tests/AppCreateDialog.test.tsx`.
  - Covers opening an empty workspace, clicking 新建 MD, entering a name, and calling `createFile`.
- Verification:
  - `npm test -- tests/AppCreateDialog.test.tsx` passed.
  - `npm run typecheck` passed.
  - `npm test` passed, 9 files / 23 tests.
  - `npm run build` passed.
- Files modified:
  - `src/renderer/App.tsx`
  - `src/renderer/components/NameDialog.tsx`
  - `src/renderer/styles.css`
  - `tests/AppCreateDialog.test.tsx`
  - `progress.md`

### Feature/Fix: File tree context menu and folder interactivity

- **Status:** complete
- Problem:
  - Newly created folders were rendered as disabled tree buttons, so they could not be interacted with.
  - User requested New MD, New TXT, New Folder, Save, and Delete actions in the left file tree right-click menu.
- Fix:
  - Directory tree nodes are no longer disabled; they can receive context menu events.
  - Added file tree context menu for root/blank area, folders, and files.
  - Root or folder context menu supports New MD, New TXT, and New Folder.
  - File context menu supports Open, Save, Rename, and Delete.
  - Folder context menu supports New MD, New TXT, New Folder, Rename, and Delete.
  - New files/folders are created under the right-clicked folder; blank area creates under workspace root.
  - Rename now uses the in-app name dialog instead of `window.prompt()`.
- Regression tests:
  - Extended `tests/AppCreateDialog.test.tsx`.
  - Covered creating Markdown inside a folder from the file tree context menu.
  - Covered deleting a file from the file tree context menu.
- Verification:
  - `npm test -- tests/AppCreateDialog.test.tsx` passed.
  - `npm run typecheck` passed.
  - `npm test` passed, 9 files / 25 tests.
  - `npm run build` passed.
- Files modified:
  - `src/renderer/App.tsx`
  - `src/renderer/components/FileTree.tsx`
  - `src/renderer/styles.css`
  - `tests/AppCreateDialog.test.tsx`
  - `progress.md`

### Interaction update: Sidebar context menu and unified note creation

- **Status:** complete
- Requested changes:
  - Right-clicking the left file pane had no visible effect in some areas.
  - Remove top toolbar New MD/New TXT/New Folder buttons.
  - Do not split note creation by Markdown/Text; create a single "note" and infer type from suffix.
- Fix:
  - Added `aria-label="文件栏"` and right-click handling directly on the sidebar.
  - Removed top-level New MD, New TXT, and New Folder buttons from `Toolbar`.
  - Replaced context menu New MD/New TXT with one "新建笔记" action.
  - New note kind is inferred from suffix: `.txt` creates a text note; everything else defaults to Markdown and still benefits from existing `.md` extension fallback in the filesystem layer.
  - Context menu still offers "新建文件夹" separately.
- Regression tests:
  - Updated `tests/AppCreateDialog.test.tsx` to right-click the sidebar empty area.
  - Updated folder context menu test to create `inside.txt` through "新建笔记" and assert `kind: "text"`.
  - Updated `tests/Toolbar.test.tsx` to assert top-level create buttons are removed.
- Verification:
  - `npm test -- tests/AppCreateDialog.test.tsx tests/Toolbar.test.tsx` passed.
  - `npm run typecheck` passed.
  - `npm test` passed, 9 files / 25 tests.
  - `npm run build` passed.
- Files modified:
  - `src/renderer/App.tsx`
  - `src/renderer/components/Toolbar.tsx`
  - `tests/AppCreateDialog.test.tsx`
  - `tests/Toolbar.test.tsx`
  - `progress.md`

### Feature: Recent workspaces and file tree polish

- **Status:** complete
- Requested items:
  - Add recently opened workspaces.
  - Improve file tree experience.
- Recent workspace implementation:
  - Added `RecentWorkspace` shared type.
  - Added `RecentWorkspaceStore` backed by a JSON file under Electron `userData`.
  - Added recent workspace normalization: dedupe by id, newest first, limited list.
  - `workspace:choose` and `workspace:openRecent` now both record the opened workspace.
  - Added `workspace:recent` and `workspace:openRecent` IPC/preload APIs.
  - Empty editor state now shows recent workspaces; clicking one reopens it directly.
- File tree polish:
  - Folders start collapsed.
  - Clicking a folder toggles expand/collapse.
  - Empty expanded folders show `空文件夹`.
  - Active file highlighting remains.
  - Context menu position is clamped inside the viewport to avoid off-screen menus.
- Tests added:
  - `tests/recentWorkspaces.test.ts`
  - `tests/FileTree.test.tsx`
  - `tests/AppRecentWorkspaces.test.tsx`
  - `tests/contextMenuPosition.test.ts`
- Verification:
  - `npm test` passed, 13 files / 32 tests.
  - `npm run typecheck` passed.
  - `npm run build` passed.
- Files modified:
  - `src/main/ipc.ts`
  - `src/main/settings/recentWorkspaces.ts`
  - `src/main/settings/recentWorkspaceStore.ts`
  - `src/preload/index.ts`
  - `src/shared/api.ts`
  - `src/shared/types.ts`
  - `src/renderer/App.tsx`
  - `src/renderer/components/EditorPane.tsx`
  - `src/renderer/components/FileTree.tsx`
  - `src/renderer/state/contextMenuPosition.ts`
  - `src/renderer/styles.css`
  - `tests/recentWorkspaces.test.ts`
  - `tests/FileTree.test.tsx`
  - `tests/AppRecentWorkspaces.test.tsx`
  - `tests/contextMenuPosition.test.ts`
  - `progress.md`
