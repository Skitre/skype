# Task Plan: Personal Local Notes Desktop App

## Goal

Build a reliable Electron desktop notes app MVP that opens a local folder as a notes library, edits `.md` and `.txt` files, supports safe in-app CRUD, and renders Markdown previews without losing source text.

## Current Phase

Phase 7: Verification & Polish

## Phases

### Phase 1: Requirements & Design

- [x] Confirm desktop local app direction.
- [x] Confirm local folder as the notes library model.
- [x] Confirm MVP scope.
- [x] Write and review design document.
- **Status:** complete

### Phase 2: Implementation Planning

- [x] Translate the approved design into implementation tasks.
- [x] Define project structure and package choices.
- [x] Define testing and verification order.
- [x] Identify setup constraints before coding.
- **Status:** complete

### Phase 3: Project Scaffold

- [x] Create Electron + React + TypeScript project structure.
- [x] Configure Vite build targets for main, preload, and renderer.
- [x] Add lint/test scripts if feasible.
- [x] Start the app locally and verify the shell loads.
- **Status:** complete

### Phase 4: Core File System Layer

- [x] Implement workspace selection API.
- [x] Implement safe path policy based on `relativePath`.
- [x] Implement scan, read, save, create, rename, delete.
- [x] Add focused tests for path traversal and CRUD behavior.
- **Status:** complete

### Phase 5: Renderer MVP UI

- [x] Implement app shell and three-region layout.
- [x] Implement file tree and file selection.
- [x] Implement Markdown source editor with preview.
- [x] Implement plaintext editor mode.
- [x] Implement save status and error states.
- **Status:** complete

### Phase 6: Search & Document State

- [x] Implement file name search provider.
- [x] Implement OpenDocument lifecycle state transitions.
- [x] Implement conflict checks based on file metadata before saving.
- [x] Add tests for save states and search.
- **Status:** complete

### Phase 7: Verification & Polish

- [x] Run automated tests.
- [x] Run the desktop app manually.
- [ ] Verify common user workflows.
- [x] Fix defects found during verification.
- [x] Document how to run the app.
- **Status:** in_progress

## Key Decisions

- MVP uses Markdown source editing plus realtime preview, not WYSIWYG editing.
- WYSIWYG Markdown is a 1.1 feature candidate and must keep source mode as a fallback.
- Renderer passes only `relativePath`; the Electron main process owns `rootPath`.
- Absolute-path and realpath validation happen in the main process.
- First version does not require move operations, file watching, or system recycle bin deletion.

## Errors Encountered

| Error | Attempt | Resolution |
|-------|---------|------------|
| Windows sandbox spawn setup refresh | PowerShell reads of skill files and directory listings | Used Node REPL for local reads and `apply_patch` for writes. |
