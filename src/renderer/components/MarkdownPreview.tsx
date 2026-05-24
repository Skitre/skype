import { useMemo } from "react";
import { renderMarkdown } from "../markdown/renderMarkdown";

type MarkdownPreviewProps = {
  source: string;
};

export function MarkdownPreview({ source }: MarkdownPreviewProps) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  return (
    <article
      className="markdown-preview"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
