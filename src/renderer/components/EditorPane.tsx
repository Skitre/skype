import type { OpenDocument, RecentWorkspace } from "../../shared/types";
import { MarkdownEditor } from "./MarkdownEditor";
import { MarkdownPreview } from "./MarkdownPreview";
import { TextEditor } from "./TextEditor";

type EditorPaneProps = {
  document: OpenDocument | null;
  conflict: { diskContent: string } | null;
  recentWorkspaces: RecentWorkspace[];
  onChange(content: string): void;
  onOpenRecent(rootPath: string): void;
};

export function EditorPane({
  document,
  conflict,
  recentWorkspaces,
  onChange,
  onOpenRecent
}: EditorPaneProps) {
  if (!document) {
    return (
      <section className="editor-empty">
        <h1>打开一个文件夹，开始编辑本地笔记</h1>
        <p>Markdown 会以源码编辑并实时预览，保存内容不会经过富文本转换。</p>
        {recentWorkspaces.length ? (
          <div className="recent-workspaces">
            <h2>最近打开</h2>
            {recentWorkspaces.map((workspace) => (
              <button
                key={workspace.id}
                aria-label={`${workspace.rootName} ${workspace.rootPath}`}
                onClick={() => onOpenRecent(workspace.rootPath)}
              >
                <span>{workspace.rootName}</span>
                <small>{workspace.rootPath}</small>
              </button>
            ))}
          </div>
        ) : null}
      </section>
    );
  }

  if (document.mode === "plaintext") {
    return (
      <section className="editor-surface single">
        <TextEditor value={document.content} onChange={onChange} readOnly={document.readOnly} />
      </section>
    );
  }

  return (
    <section className="editor-surface">
      {conflict ? (
        <div className="conflict-banner">
          磁盘文件已变化。当前编辑内容仍保留，请手动复制需要保留的内容后重新加载或另存。
        </div>
      ) : null}
      <MarkdownEditor value={document.content} onChange={onChange} readOnly={document.readOnly} />
      <MarkdownPreview source={document.content} />
    </section>
  );
}
