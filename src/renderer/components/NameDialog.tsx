import { FormEvent, useEffect, useState } from "react";

type NameDialogProps = {
  title: string;
  defaultValue: string;
  submitLabel?: string;
  onCancel(): void;
  onSubmit(name: string): void;
};

export function NameDialog({
  title,
  defaultValue,
  submitLabel = "创建",
  onCancel,
  onSubmit
}: NameDialogProps) {
  const [name, setName] = useState(defaultValue);

  useEffect(() => {
    setName(defaultValue);
  }, [defaultValue]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed) {
      onSubmit(trimmed);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <form className="name-dialog" onSubmit={handleSubmit}>
        <h2>{title}</h2>
        <label>
          名称
          <input autoFocus value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="dialog-actions">
          <button type="button" onClick={onCancel}>
            取消
          </button>
          <button type="submit" disabled={!name.trim()}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
