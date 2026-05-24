import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";

type MarkdownEditorProps = {
  value: string;
  readOnly?: boolean;
  onChange(value: string): void;
};

export function MarkdownEditor({ value, readOnly, onChange }: MarkdownEditorProps) {
  return (
    <div className="editor-panel">
      <CodeMirror
        value={value}
        height="100%"
        extensions={[markdown()]}
        editable={!readOnly}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          autocompletion: true
        }}
        onChange={onChange}
      />
    </div>
  );
}
