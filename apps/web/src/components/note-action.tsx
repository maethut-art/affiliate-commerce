'use client';

import { useState } from 'react';
import { Button, Dialog, Field, Textarea } from './ui';

/** A danger button that opens a dialog asking for a required reason (reject / suspend / cancel). */
export function NoteAction({ label, title, description, placeholder = 'Reason (required)', disabled, onConfirm }: {
  label: string; title?: string; description?: string; placeholder?: string; disabled?: boolean; onConfirm: (note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  return (
    <>
      <Button variant="danger" disabled={disabled} onClick={() => setOpen(true)}>{label}…</Button>
      <Dialog open={open} title={title ?? label} onClose={() => setOpen(false)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!note.trim()) return;
            onConfirm(note.trim());
            setOpen(false);
            setNote('');
          }}
        >
          {description && <p className="text-ink-2">{description}</p>}
          <Field label="Reason" hint={`The person will see this. ${note.length} / 500`}>
            <Textarea autoFocus rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={placeholder} />
          </Field>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" size="lg" onClick={() => setOpen(false)}>Go back</Button>
            <Button type="submit" variant="primary" size="lg" className="flex-1 !bg-danger hover:!bg-danger/90" disabled={disabled || !note.trim()}>{label}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/** A button that asks “Are you sure?” before running an action that can’t be undone. */
export function ConfirmAction({ label, title, description, confirmLabel, variant = 'danger', disabled, onConfirm }: {
  label: string; title: string; description: string; confirmLabel: string; variant?: 'danger' | 'primary'; disabled?: boolean; onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size="lg" disabled={disabled} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} title={title} onClose={() => setOpen(false)}>
        <p className="text-ink-2">{description}</p>
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" size="lg" onClick={() => setOpen(false)}>Go back</Button>
          <Button
            size="lg"
            className={variant === 'danger' ? 'flex-1 !bg-danger hover:!bg-danger/90' : 'flex-1'}
            onClick={() => { onConfirm(); setOpen(false); }}
          >
            {confirmLabel}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
