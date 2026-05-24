import { app, dialog, ipcMain } from "electron";
import path from "node:path";
import type {
  CreateDirectoryInput,
  CreateFileInput,
  FileNode,
  RenameNodeInput,
  SaveDocumentInput,
  WorkspaceSummary
} from "../shared/types";
import { readDocument, saveDocument } from "./filesystem/documents";
import {
  createDirectory,
  createFile,
  deleteNode,
  renameNode
} from "./filesystem/mutations";
import { createPathPolicy, type PathPolicy } from "./filesystem/pathPolicy";
import { scanWorkspace } from "./filesystem/scan";
import { RecentWorkspaceStore } from "./settings/recentWorkspaceStore";
import { FileNameSearchProvider } from "./search/fileNameSearch";

let currentPolicy: PathPolicy | null = null;
let currentTree: FileNode[] = [];
const searchProvider = new FileNameSearchProvider();
const recentStore = new RecentWorkspaceStore(path.join(app.getPath("userData"), "recent-workspaces.json"));

export function registerIpcHandlers(): void {
  ipcMain.handle("workspace:choose", async (): Promise<WorkspaceSummary | null> => {
    const result = await dialog.showOpenDialog({
      title: "选择笔记库文件夹",
      properties: ["openDirectory", "createDirectory"]
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return openWorkspacePath(result.filePaths[0]);
  });

  ipcMain.handle("workspace:recent", async () => {
    return recentStore.list();
  });

  ipcMain.handle("workspace:openRecent", async (_event, rootPath: string): Promise<WorkspaceSummary> => {
    return openWorkspacePath(rootPath);
  });

  ipcMain.handle("workspace:scan", async (): Promise<FileNode[]> => {
    currentTree = await scanWorkspace(requirePolicy());
    await searchProvider.indexWorkspace(currentTree);
    return currentTree;
  });

  ipcMain.handle("document:read", async (_event, relativePath: string) => {
    return readDocument(requirePolicy(), relativePath);
  });

  ipcMain.handle("document:save", async (_event, input: SaveDocumentInput) => {
    const result = await saveDocument(requirePolicy(), input);
    if (result.status === "saved") {
      await searchProvider.updateFile(input.relativePath, input.content);
    }
    return result;
  });

  ipcMain.handle("file:create", async (_event, input: CreateFileInput) => {
    const node = await createFile(requirePolicy(), input);
    await refreshSearch();
    return node;
  });

  ipcMain.handle("directory:create", async (_event, input: CreateDirectoryInput) => {
    const node = await createDirectory(requirePolicy(), input);
    await refreshSearch();
    return node;
  });

  ipcMain.handle("node:rename", async (_event, input: RenameNodeInput) => {
    const node = await renameNode(requirePolicy(), input);
    await refreshSearch();
    return node;
  });

  ipcMain.handle("node:delete", async (_event, relativePath: string) => {
    await deleteNode(requirePolicy(), relativePath);
    await refreshSearch();
  });

  ipcMain.handle("search:files", async (_event, query: string) => {
    return searchProvider.search(query);
  });
}

async function openWorkspacePath(rootPath: string): Promise<WorkspaceSummary> {
  currentPolicy = await createPathPolicy(rootPath);
  currentTree = await scanWorkspace(currentPolicy);
  await searchProvider.indexWorkspace(currentTree);

  const workspace = {
    id: currentPolicy.realRootPath,
    rootName: path.basename(currentPolicy.realRootPath) || currentPolicy.realRootPath,
    tree: currentTree
  };

  await recentStore.add({
    id: workspace.id,
    rootName: workspace.rootName,
    rootPath: currentPolicy.realRootPath,
    openedAt: Date.now()
  });

  return workspace;
}

function requirePolicy(): PathPolicy {
  if (!currentPolicy) {
    throw new Error("No workspace is open.");
  }
  return currentPolicy;
}

async function refreshSearch(): Promise<void> {
  currentTree = await scanWorkspace(requirePolicy());
  await searchProvider.indexWorkspace(currentTree);
}
