import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import type {
  FileNode,
  OpenDocument,
  RecentWorkspace,
  SearchResult,
  WorkspaceSummary
} from "../shared/types";
import { documentReducer, createInitialDocumentState } from "./state/documentState";
import { FileTree } from "./components/FileTree";
import { EditorPane } from "./components/EditorPane";
import { Toolbar } from "./components/Toolbar";
import { NameDialog } from "./components/NameDialog";
import { clampContextMenuPosition } from "./state/contextMenuPosition";

type CreateDialogState =
  | {
      type: "createNote";
      title: string;
      defaultValue: string;
      parentRelativePath: string;
    }
  | {
      type: "createDirectory";
      title: string;
      defaultValue: string;
      parentRelativePath: string;
    }
  | {
      type: "rename";
      title: string;
      defaultValue: string;
      relativePath: string;
    };

type ContextMenuState = {
  node: FileNode | null;
  x: number;
  y: number;
};

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [message, setMessage] = useState("选择一个本地文件夹开始");
  const [recentWorkspaces, setRecentWorkspaces] = useState<RecentWorkspace[]>([]);
  const [createDialog, setCreateDialog] = useState<CreateDialogState | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [documentState, dispatchDocument] = useReducer(
    documentReducer,
    undefined,
    createInitialDocumentState
  );

  const current = documentState.current;

  const loadRecentWorkspaces = useCallback(async () => {
    setRecentWorkspaces(await window.notesApi.getRecentWorkspaces());
  }, []);

  useEffect(() => {
    void loadRecentWorkspaces();
  }, [loadRecentWorkspaces]);

  const applyWorkspace = useCallback(
    async (chosen: WorkspaceSummary) => {
      setWorkspace(chosen);
      dispatchDocument({ type: "closed" });
      setMessage(`已打开 ${chosen.rootName}`);
      await loadRecentWorkspaces();
    },
    [loadRecentWorkspaces]
  );

  const refreshTree = useCallback(async () => {
    const tree = await window.notesApi.scanWorkspace();
    setWorkspace((existing) => (existing ? { ...existing, tree } : existing));
  }, []);

  const openWorkspace = useCallback(async () => {
    const chosen = await window.notesApi.chooseWorkspace();
    if (chosen) {
      await applyWorkspace(chosen);
    }
  }, [applyWorkspace]);

  const openRecentWorkspace = useCallback(
    async (rootPath: string) => {
      const chosen = await window.notesApi.openRecentWorkspace(rootPath);
      await applyWorkspace(chosen);
    },
    [applyWorkspace]
  );

  const saveCurrent = useCallback(async () => {
    if (!current || current.readOnly || !current.dirty) {
      return;
    }

    dispatchDocument({ type: "saveStarted" });
    const result = await window.notesApi.saveDocument({
      relativePath: current.relativePath,
      content: current.content,
      expectedMtimeMs: current.mtimeMs,
      hasBom: current.hasBom,
      lineEnding: current.lineEnding
    });

    if (result.status === "saved") {
      dispatchDocument({ type: "saveSucceeded", mtimeMs: result.mtimeMs, size: result.size });
      setMessage("已保存");
      await refreshTree();
      return;
    }

    if (result.status === "conflicted") {
      dispatchDocument({
        type: "saveConflicted",
        diskContent: result.diskContent ?? "",
        mtimeMs: result.mtimeMs,
        size: result.size
      });
      setMessage("磁盘文件已变化，请处理冲突");
      return;
    }

    if (result.status === "deletedExternally") {
      dispatchDocument({ type: "deletedExternally", message: result.message });
      setMessage(result.message);
      return;
    }

    dispatchDocument({ type: "saveFailed", message: result.message });
    setMessage(result.message);
  }, [current, refreshTree]);

  useEffect(() => {
    if (!current?.dirty || current.status === "saving" || current.status === "conflicted") {
      return;
    }

    const timer = window.setTimeout(() => {
      void saveCurrent();
    }, 700);

    return () => window.clearTimeout(timer);
  }, [current?.content, current?.dirty, current?.status, saveCurrent]);

  const openDocument = useCallback(
    async (relativePath: string) => {
      if (current?.dirty) {
        const shouldSave = window.confirm("当前文件有未保存修改。是否先保存？");
        if (shouldSave) {
          await saveCurrent();
        }
      }

      const doc = await window.notesApi.readDocument(relativePath);
      dispatchDocument({ type: "opened", document: doc });
      setMessage(`已打开 ${relativePath}`);
    },
    [current?.dirty, saveCurrent]
  );

  const createNote = useCallback(
    async (parentRelativePath = "") => {
      if (!workspace) {
        return;
      }
      setContextMenu(null);
      setCreateDialog({
        type: "createNote",
        title: "新建笔记",
        defaultValue: "未命名笔记.md",
        parentRelativePath
      });
    },
    [workspace]
  );

  const createDirectory = useCallback(async (parentRelativePath = "") => {
    if (!workspace) {
      return;
    }
    setContextMenu(null);
    setCreateDialog({
      type: "createDirectory",
      title: "新建文件夹",
      defaultValue: "新文件夹",
      parentRelativePath
    });
  }, [workspace]);

  const submitCreateDialog = useCallback(
    async (name: string) => {
      if (!createDialog) {
        return;
      }

      try {
        if (createDialog.type === "createNote") {
          const node = await window.notesApi.createFile({
            parentRelativePath: createDialog.parentRelativePath,
            name,
            kind: noteKindFromName(name)
          });
          setCreateDialog(null);
          await refreshTree();
          await openDocument(node.relativePath);
          return;
        }

        if (createDialog.type === "createDirectory") {
          await window.notesApi.createDirectory({
            parentRelativePath: createDialog.parentRelativePath,
            name
          });
          setCreateDialog(null);
          await refreshTree();
          return;
        }

        const node = await window.notesApi.renameNode({
          relativePath: createDialog.relativePath,
          newName: name
        });
        setCreateDialog(null);
        await refreshTree();
        if (current?.relativePath === createDialog.relativePath && node.type === "file") {
          const doc = await window.notesApi.readDocument(node.relativePath);
          dispatchDocument({ type: "opened", document: doc });
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "创建失败");
      }
    },
    [createDialog, current?.relativePath, refreshTree, openDocument]
  );

  const renameCurrent = useCallback(async () => {
    if (!current) {
      return;
    }
    setCreateDialog({
      type: "rename",
      title: "重命名",
      defaultValue: current.relativePath.split("/").at(-1) ?? current.relativePath,
      relativePath: current.relativePath
    });
  }, [current]);

  const renameNodeFromTree = useCallback((node: FileNode) => {
    setCreateDialog({
      type: "rename",
      title: "重命名",
      defaultValue: node.name,
      relativePath: node.relativePath
    });
    setContextMenu(null);
  }, []);

  const deletePath = useCallback(async (relativePath: string) => {
    const confirmed = window.confirm(`删除 ${relativePath}？此操作无法撤销。`);
    if (!confirmed) {
      return;
    }
    await window.notesApi.deleteNode(relativePath);
    if (current?.relativePath === relativePath) {
      dispatchDocument({ type: "closed" });
    }
    await refreshTree();
    setContextMenu(null);
    setMessage("已删除");
  }, [current, refreshTree]);

  const deleteCurrent = useCallback(async () => {
    if (!current) {
      return;
    }
    await deletePath(current.relativePath);
  }, [current, deletePath]);

  const handleTreeContextMenu = useCallback(
    (node: FileNode | null, event: React.MouseEvent) => {
      if (!workspace) {
        return;
      }
      event.preventDefault();
      const position = clampContextMenuPosition({
        x: event.clientX,
        y: event.clientY,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        menuWidth: 180,
        menuHeight: 220
      });
      setContextMenu({
        node,
        x: position.x,
        y: position.y
      });
    },
    [workspace]
  );

  const contextParentPath = contextMenu?.node?.type === "directory" ? contextMenu.node.relativePath : "";

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setResults(await window.notesApi.searchFiles(query));
    }, 120);

    return () => window.clearTimeout(timer);
  }, [query]);

  const displayedTree = useMemo(() => workspace?.tree ?? [], [workspace]);

  return (
    <div className="app-shell" onClick={() => setContextMenu(null)}>
      <Toolbar
        workspaceOpen={workspace !== null}
        workspaceName={workspace?.rootName}
        current={current}
        message={message}
        onOpenWorkspace={openWorkspace}
        onSave={() => void saveCurrent()}
        onRename={() => void renameCurrent()}
        onDelete={() => void deleteCurrent()}
      />
      {createDialog ? (
        <NameDialog
          title={createDialog.title}
          defaultValue={createDialog.defaultValue}
          submitLabel={createDialog.type === "rename" ? "重命名" : "创建"}
          onCancel={() => setCreateDialog(null)}
          onSubmit={(name) => void submitCreateDialog(name)}
        />
      ) : null}
      {contextMenu ? (
        <div
          className="context-menu"
          role="menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          {contextMenu.node?.type === "file" ? (
            <>
              <button
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  void openDocument(contextMenu.node!.relativePath);
                }}
              >
                打开
              </button>
              <button
                role="menuitem"
                disabled={current?.relativePath !== contextMenu.node.relativePath || !current?.dirty}
                onClick={() => {
                  setContextMenu(null);
                  void saveCurrent();
                }}
              >
                保存
              </button>
              <button role="menuitem" onClick={() => renameNodeFromTree(contextMenu.node!)}>
                重命名
              </button>
              <button
                role="menuitem"
                className="danger"
                onClick={() => void deletePath(contextMenu.node!.relativePath)}
              >
                删除
              </button>
            </>
          ) : (
            <>
              <button role="menuitem" onClick={() => void createNote(contextParentPath)}>
                新建笔记
              </button>
              <button role="menuitem" onClick={() => void createDirectory(contextParentPath)}>
                新建文件夹
              </button>
              {contextMenu.node ? (
                <>
                  <button role="menuitem" onClick={() => renameNodeFromTree(contextMenu.node!)}>
                    重命名
                  </button>
                  <button
                    role="menuitem"
                    className="danger"
                    onClick={() => void deletePath(contextMenu.node!.relativePath)}
                  >
                    删除
                  </button>
                </>
              ) : null}
            </>
          )}
        </div>
      ) : null}
      <main className="workspace">
        <aside
          className="sidebar"
          aria-label="文件栏"
          onContextMenu={(event) => handleTreeContextMenu(null, event)}
        >
          <div className="search-box">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索文件名"
            />
          </div>
          {query.trim() ? (
            <div className="search-results">
              {results.map((result) => (
                <button key={result.relativePath} onClick={() => void openDocument(result.relativePath)}>
                  <span>{result.title}</span>
                  <small>{result.relativePath}</small>
                </button>
              ))}
            </div>
          ) : (
            <FileTree
              nodes={displayedTree}
              activePath={current?.relativePath}
              onOpen={openDocument}
              onContextMenu={handleTreeContextMenu}
            />
          )}
        </aside>
        <EditorPane
          document={current}
          conflict={documentState.conflict}
          recentWorkspaces={recentWorkspaces}
          onChange={(content) => dispatchDocument({ type: "edited", content })}
          onOpenRecent={(rootPath) => void openRecentWorkspace(rootPath)}
        />
      </main>
    </div>
  );
}

function noteKindFromName(name: string): "markdown" | "text" {
  return name.trim().toLowerCase().endsWith(".txt") ? "text" : "markdown";
}
