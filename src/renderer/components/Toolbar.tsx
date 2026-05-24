import type { OpenDocument } from "../../shared/types";

type ToolbarProps = {
  workspaceOpen: boolean;
  workspaceName?: string;
  current: OpenDocument | null;
  message: string;
  onOpenWorkspace(): void;
  onSave(): void;
  onRename(): void;
  onDelete(): void;
};

export function Toolbar({
  workspaceOpen,
  workspaceName,
  current,
  message,
  onOpenWorkspace,
  onSave,
  onRename,
  onDelete
}: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="brand">
        <strong>Local Notes</strong>
        <span>{workspaceName ?? "未打开库"}</span>
      </div>
      <div className="toolbar-actions">
        <button onClick={onOpenWorkspace}>打开库</button>
        <button onClick={onSave} disabled={!current?.dirty}>
          保存
        </button>
        <button onClick={onRename} disabled={!current}>
          重命名
        </button>
        <button className="danger" onClick={onDelete} disabled={!current}>
          删除
        </button>
      </div>
      <div className="status">
        <span>{current?.relativePath ?? "没有打开文件"}</span>
        <b data-status={current?.status ?? "idle"}>{current?.status ?? message}</b>
      </div>
    </header>
  );
}
