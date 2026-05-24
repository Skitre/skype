type TextEditorProps = {
  value: string;
  readOnly?: boolean;
  onChange(value: string): void;
};

export function TextEditor({ value, readOnly, onChange }: TextEditorProps) {
  return (
    <textarea
      className="text-editor"
      value={value}
      readOnly={readOnly}
      spellCheck={false}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
