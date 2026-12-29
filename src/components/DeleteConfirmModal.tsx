import { useState } from 'react';
import { Button, ErrorText, Modal } from './ui';

export default function DeleteConfirmModal({
  noteCount,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  noteCount: number;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [understood, setUnderstood] = useState(false);

  return (
    <Modal title="Delete this photo forever?" onClose={busy ? () => undefined : onClose}>
      <div className="space-y-4 p-5 text-sm">
        <p className="text-ink-muted">
          The photo file and {noteCount === 0 ? 'its record' : `all ${noteCount} note${noteCount === 1 ? '' : 's'}`} will be
          permanently removed for both of us. There is no undo.
        </p>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={understood}
            onChange={(event) => setUnderstood(event.target.checked)}
            className="size-4 accent-[var(--destructive)]"
          />
          I understand this can’t be undone
        </label>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={busy}>
            Keep it
          </Button>
          <Button variant="danger" disabled={!understood || busy} onClick={onConfirm}>
            {busy ? 'Deleting…' : error ? 'Try again' : 'Delete forever'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
