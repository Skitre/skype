import { contextBridge, ipcRenderer } from "electron";
import type { NotesApi } from "../shared/api";

const notesApi: NotesApi = {
  chooseWorkspace: () => ipcRenderer.invoke("workspace:choose"),
  getRecentWorkspaces: () => ipcRenderer.invoke("workspace:recent"),
  openRecentWorkspace: (rootPath) => ipcRenderer.invoke("workspace:openRecent", rootPath),
  scanWorkspace: () => ipcRenderer.invoke("workspace:scan"),
  readDocument: (relativePath) => ipcRenderer.invoke("document:read", relativePath),
  saveDocument: (input) => ipcRenderer.invoke("document:save", input),
  createFile: (input) => ipcRenderer.invoke("file:create", input),
  createDirectory: (input) => ipcRenderer.invoke("directory:create", input),
  renameNode: (input) => ipcRenderer.invoke("node:rename", input),
  deleteNode: (relativePath) => ipcRenderer.invoke("node:delete", relativePath),
  searchFiles: (query) => ipcRenderer.invoke("search:files", query)
};

contextBridge.exposeInMainWorld("notesApi", notesApi);
