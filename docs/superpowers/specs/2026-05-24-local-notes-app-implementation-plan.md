# 个人本地笔记软件实现计划

日期：2026-05-24

## 目标

根据已确认的设计文档，实现一个 Electron + React + TypeScript 桌面笔记软件 MVP：

- 打开本地文件夹作为笔记库。
- 显示 `.md`、`.txt` 和文件夹树。
- 在应用内新建、读取、编辑、重命名、删除文件和文件夹。
- Markdown 使用源码编辑 + 实时预览。
- `.txt` 使用纯文本编辑。
- 自动保存和手动保存。
- 文件名搜索。
- 主进程负责文件系统安全边界。

## 推荐包选择

### 桌面与构建

- `electron`
- `vite`
- `typescript`
- `react`
- `react-dom`
- `@vitejs/plugin-react`
- `electron-builder` 或 `electron-forge`：打包阶段再接入，MVP 开发期可以先不配置完整安装包。

### 编辑器与预览

- `@codemirror/state`
- `@codemirror/view`
- `@codemirror/lang-markdown`
- `@uiw/react-codemirror` 或自建 CodeMirror React wrapper
- `markdown-it`
- `dompurify`

选择 CodeMirror 6 而不是 Monaco 的理由：

- Markdown 编辑场景更轻。
- 包体积较小。
- 插件化能力足够。
- 后续增加快捷键、语法高亮和编辑增强更直接。

### 测试

- `vitest`
- `@testing-library/react`
- `@testing-library/jest-dom`
- `jsdom`

第一版优先测试纯函数和主进程文件系统模块。完整 Electron E2E 可以放到后续阶段。

## 项目结构

```text
.
├── docs/
│   └── superpowers/
│       └── specs/
├── src/
│   ├── main/
│   │   ├── index.ts
│   │   ├── window.ts
│   │   ├── ipc.ts
│   │   ├── filesystem/
│   │   │   ├── workspace.ts
│   │   │   ├── pathPolicy.ts
│   │   │   ├── scan.ts
│   │   │   ├── documents.ts
│   │   │   └── mutations.ts
│   │   └── search/
│   │       └── fileNameSearch.ts
│   ├── preload/
│   │   └── index.ts
│   ├── renderer/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── styles.css
│   │   ├── components/
│   │   │   ├── AppShell.tsx
│   │   │   ├── FileTree.tsx
│   │   │   ├── EditorPane.tsx
│   │   │   ├── MarkdownEditor.tsx
│   │   │   ├── TextEditor.tsx
│   │   │   ├── MarkdownPreview.tsx
│   │   │   └── Toolbar.tsx
│   │   └── state/
│   │       ├── workspaceStore.ts
│   │       └── documentStore.ts
│   └── shared/
│       ├── api.ts
│       └── types.ts
├── tests/
│   ├── pathPolicy.test.ts
│   ├── filesystem.test.ts
│   ├── search.test.ts
│   └── documentState.test.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── task_plan.md
```

## IPC API

Renderer 通过 `window.notesApi` 调用主进程：

```ts
type NotesApi = {
  chooseWorkspace(): Promise<WorkspaceSummary | null>;
  scanWorkspace(): Promise<FileNode[]>;
  readDocument(relativePath: string): Promise<OpenDocument>;
  saveDocument(input: SaveDocumentInput): Promise<SaveDocumentResult>;
  createFile(input: CreateFileInput): Promise<FileNode>;
  createDirectory(input: CreateDirectoryInput): Promise<FileNode>;
  renameNode(input: RenameNodeInput): Promise<FileNode>;
  deleteNode(relativePath: string): Promise<void>;
  searchFiles(query: string): Promise<SearchResult[]>;
};
```

所有 IPC 输入只允许使用 `relativePath`。主进程内部通过当前 workspace 解析真实路径。

## 实现阶段

### 1. Scaffold

- 初始化 package 和 TypeScript 配置。
- 配置 Electron main、preload、renderer 三个入口。
- 配置 Vite 渲染进程构建。
- 显示一个空应用窗口。

验收：

- `npm run dev` 可以启动桌面窗口。
- renderer 无 Node.js 直接访问能力，只能通过 preload API。

### 2. Shared Types and Path Policy

- 定义 `WorkspaceSummary`、`FileNode`、`OpenDocument`、`SearchResult` 等共享类型。
- 实现 `pathPolicy.ts`：
  - relative path 校验。
  - root realpath 缓存。
  - existing path validation。
  - new path parent validation。
  - Windows case-insensitive comparison。
  - symlink/junction 拒绝策略。

验收：

- 路径越界单元测试通过。
- 绝对路径输入被拒绝。
- `..` 越界被拒绝。
- 库外 symlink/junction 被拒绝。

### 3. Workspace Scan and CRUD

- 实现选择 workspace。
- 扫描文件树。
- 忽略 `.git`、`node_modules`、系统文件和临时文件。
- 只展示 `.md`、`.txt` 和目录。
- 实现创建文件、创建目录、重命名、删除。

验收：

- 可以打开一个本地目录并显示文件树。
- CRUD 操作只影响当前 workspace 内文件。
- 删除和重命名前有 UI 确认。

### 4. Document Read/Write

- 实现 `.md` 和 `.txt` 读取。
- 记录 `mtimeMs`、`size`、`encoding`、`hasBom`、`lineEnding`。
- 保存前检查 `mtimeMs` 冲突。
- 保存时保留 BOM 和换行符。
- 非 UTF-8 文件只读打开并提示。

验收：

- `.md` 和 `.txt` 能打开、编辑、保存。
- CRLF/LF 保存后保持。
- 外部修改后保存进入冲突处理。

### 5. Renderer UI

- 实现三段式主界面。
- 左侧文件树。
- 顶部工具栏。
- 中间编辑区。
- Markdown 源码编辑器。
- Markdown 实时预览。
- `.txt` 纯文本编辑。
- 保存状态展示。

验收：

- 打开 `.md` 时能编辑源码并看到实时预览。
- 打开 `.txt` 时只有纯文本编辑。
- 自动保存状态清晰显示。

### 6. Search and State Machine

- 实现文件名搜索。
- 实现 OpenDocument 生命周期：
  - `loaded`
  - `dirty`
  - `saving`
  - `saveFailed`
  - `conflicted`
  - `deletedExternally`
- 切换文件和关闭窗口前处理未保存状态。

验收：

- 搜索可以按文件名定位笔记。
- 保存失败不丢编辑内容。
- 未保存内容不会在切换文件时静默丢失。

### 7. Verification

- 运行 Vitest。
- 手动运行桌面应用。
- 验证核心流程：
  - 选择目录。
  - 新建 `.md`。
  - 编辑并自动保存。
  - 查看预览。
  - 新建 `.txt`。
  - 重命名。
  - 删除。
  - 搜索。
  - 模拟外部修改冲突。

## 里程碑

### MVP

完成阶段 1-7。

### 1.1

可考虑：

- 最近打开的库。
- 移动文件和目录。
- 文件系统监听。
- 系统回收站删除。
- 图片附件。
- 更强 Markdown 编辑快捷键。

### 1.2+

可考虑：

- 全文搜索。
- 标签。
- 命令面板。
- 多标签页。
- WYSIWYG Markdown 编辑。
- 主题系统。

## 当前建议

先从 Scaffold、Path Policy、Workspace Scan 三块开始。文件系统安全边界是后续所有功能的基础，应该在 UI 完整之前先用单元测试压住。
