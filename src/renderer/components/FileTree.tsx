import { useState } from "react";
import type { FileNode } from "../../shared/types";

type FileTreeProps = {
  nodes: FileNode[];
  activePath?: string;
  onOpen(relativePath: string): void;
  onContextMenu(node: FileNode | null, event: React.MouseEvent): void;
};

export function FileTree({ nodes, activePath, onOpen, onContextMenu }: FileTreeProps) {
  if (nodes.length === 0) {
    return (
      <div className="empty-tree" onContextMenu={(event) => onContextMenu(null, event)}>
        没有可显示的笔记
      </div>
    );
  }

  return (
    <div className="file-tree" onContextMenu={(event) => onContextMenu(null, event)}>
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          activePath={activePath}
          onOpen={onOpen}
          onContextMenu={onContextMenu}
          depth={0}
        />
      ))}
    </div>
  );
}

type TreeNodeProps = {
  node: FileNode;
  activePath?: string;
  onOpen(relativePath: string): void;
  onContextMenu(node: FileNode, event: React.MouseEvent): void;
  depth: number;
};

function TreeNode({ node, activePath, onOpen, onContextMenu, depth }: TreeNodeProps) {
  const isFile = node.type === "file";
  const blocked = node.blockedReason === "unsupported-symlink";
  const [expanded, setExpanded] = useState(false);
  return (
    <div>
      <button
        className={`tree-node ${activePath === node.relativePath ? "active" : ""}`}
        style={{ paddingLeft: 12 + depth * 14 }}
        aria-label={node.name}
        disabled={blocked}
        onClick={() => {
          if (isFile) {
            onOpen(node.relativePath);
            return;
          }

          setExpanded((value) => !value);
        }}
        onContextMenu={(event) => {
          event.stopPropagation();
          onContextMenu(node, event);
        }}
      >
        <span className="node-icon">{node.type === "directory" ? (expanded ? "▾" : "▸") : "•"}</span>
        <span>{node.name}</span>
        {blocked ? <small>链接已阻止</small> : null}
      </button>
      {node.type === "directory" && expanded && node.children?.length ? (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              activePath={activePath}
              onOpen={onOpen}
              onContextMenu={onContextMenu}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
      {node.type === "directory" && expanded && !node.children?.length ? (
        <div className="empty-folder" style={{ paddingLeft: 32 + depth * 14 }}>
          空文件夹
        </div>
      ) : null}
    </div>
  );
}
