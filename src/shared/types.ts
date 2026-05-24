export type NodeType = "file" | "directory";

export type DocumentMode = "markdown-source" | "plaintext";

export type DocumentStatus =
  | "loaded"
  | "dirty"
  | "saving"
  | "saveFailed"
  | "conflicted"
  | "deletedExternally";

export type FileNode = {
  id: string;
  name: string;
  relativePath: string;
  type: NodeType;
  extension?: string;
  mtimeMs?: number;
  size?: number;
  children?: FileNode[];
  blockedReason?: "unsupported-symlink";
};

export type WorkspaceSummary = {
  id: string;
  rootName: string;
  tree: FileNode[];
};

export type RecentWorkspace = {
  id: string;
  rootName: string;
  rootPath: string;
  openedAt: number;
};

export type OpenDocument = {
  relativePath: string;
  extension: ".md" | ".txt";
  content: string;
  mode: DocumentMode;
  status: DocumentStatus;
  mtimeMs: number;
  size: number;
  encoding: "utf-8";
  hasBom: boolean;
  lineEnding: "lf" | "crlf";
  dirty: boolean;
  readOnly?: boolean;
  lastError?: string;
};

export type SearchResult = {
  relativePath: string;
  title: string;
  matchType: "filename";
  score: number;
};

export type SaveDocumentInput = {
  relativePath: string;
  content: string;
  expectedMtimeMs: number;
  hasBom: boolean;
  lineEnding: "lf" | "crlf";
};

export type SaveDocumentResult =
  | {
      status: "saved";
      mtimeMs: number;
      size: number;
    }
  | {
      status: "conflicted" | "deletedExternally" | "saveFailed";
      message: string;
      diskContent?: string;
      mtimeMs?: number;
      size?: number;
    };

export type CreateFileInput = {
  parentRelativePath: string;
  name: string;
  kind: "markdown" | "text";
};

export type CreateDirectoryInput = {
  parentRelativePath: string;
  name: string;
};

export type RenameNodeInput = {
  relativePath: string;
  newName: string;
};
