'use client';

import { useState } from 'react';
import { Button, Input } from './ui';

/** A button that asks for a reason inline before confirming (reject / suspend). */
export function NoteAction({ label, placeholder = 'Reason (required)', disabled, onConfirm }: { label: string; placeholder?: string; disabled?: boolean; onConfirm: (note: string) => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  if (!open) {
    return <Button variant="danger" disabled={disabled} onClick={() => setOpen(true)}>{label}</Button>;
  }
  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (note.trim()) onConfirm(note.trim());
      }}
    >
      <Input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={placeholder} className="w-44 py-1.5" />
      <Button type="submit" variant="danger" disabled={disabled || !note.trim()}>Confirm</Button>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}
