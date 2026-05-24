import type {
  CreateDirectoryInput,
  CreateFileInput,
  FileNode,
  OpenDocument,
  RenameNodeInput,
  RecentWorkspace,
  SaveDocumentInput,
  SaveDocumentResult,
  SearchResult,
  WorkspaceSummary
} from "./types";

export type NotesApi = {
  chooseWorkspace(): Promise<WorkspaceSummary | null>;
  getRecentWorkspaces(): Promise<RecentWorkspace[]>;
  openRecentWorkspace(rootPath: string): Promise<WorkspaceSummary>;
  scanWorkspace(): Promise<FileNode[]>;
  readDocument(relativePath: string): Promise<OpenDocument>;
  saveDocument(input: SaveDocumentInput): Promise<SaveDocumentResult>;
  createFile(input: CreateFileInput): Promise<FileNode>;
  createDirectory(input: CreateDirectoryInput): Promise<FileNode>;
  renameNode(input: RenameNodeInput): Promise<FileNode>;
  deleteNode(relativePath: string): Promise<void>;
  searchFiles(query: string): Promise<SearchResult[]>;
};
