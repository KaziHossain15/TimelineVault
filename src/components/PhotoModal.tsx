import { useEffect, useState, type FormEvent } from 'react';
import { formatCapturedAt, fromDateTimeLocalValue, toDateTimeLocalValue } from '../lib/dates';
import { useNotes } from '../hooks/useNotes';
import { usePhotoActions, type TimelinePhoto } from '../hooks/useTimeline';
import type { Note } from '../api/notes';
import { rotateBy, type PhotoRotation } from '../lib/rotation';
import DeleteConfirmModal from './DeleteConfirmModal';
import OrientedPhoto from './OrientedPhoto';
import { PinIcon, RotateLeftIcon, RotateRightIcon } from './icons';
import { Button, ErrorText, Modal, Spinner, inputClass } from './ui';

type NameOf = (userId: string | null | undefined) => string;

export default function PhotoModal({
  photo,
  nameOf,
  onImageError,
  onClose,
}: {
  photo: TimelinePhoto;
  nameOf: NameOf;
  onImageError: () => void;
  onClose: () => void;
}) {
  const { notes } = useNotes(photo.id);
  const { hardDelete, updateMeta } = usePhotoActions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [previewRotation, setPreviewRotation] = useState<PhotoRotation>(photo.rotation);

  useEffect(() => {
    setPreviewRotation(photo.rotation);
  }, [photo.id, photo.rotation]);

  function rotate(delta: 90 | -90) {
    const next = rotateBy(previewRotation, delta);
    setPreviewRotation(next);
    updateMeta.mutate(
      { id: photo.id, update: { rotation: next } },
      { onError: () => setPreviewRotation(photo.rotation) },
    );
  }

  function confirmDelete() {
    hardDelete.mutate(
      { id: photo.id, storagePath: photo.storagePath },
      {
        onSuccess: () => {
          setConfirmingDelete(false);
          onClose();
        },
      },
    );
  }

  return (
    <Modal title={formatCapturedAt(photo.capturedAt)} onClose={onClose} wide>
      <div className="grid md:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <div className="relative flex items-center justify-center bg-black/90 md:min-h-[60vh]">
          {photo.url ? (
            <OrientedPhoto src={photo.url} alt="" rotation={previewRotation} fit="contain" onError={onImageError} />
          ) : (
            <p className="p-12 text-sm text-white/70">Image unavailable</p>
          )}
          {photo.url && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
              <Button
                variant="secondary"
                className="!px-3 bg-black/60 text-white hover:bg-black/80"
                disabled={updateMeta.isPending}
                onClick={() => rotate(-90)}
                aria-label="Rotate left"
              >
                <RotateLeftIcon />
              </Button>
              <Button
                variant="secondary"
                className="!px-3 bg-black/60 text-white hover:bg-black/80"
                disabled={updateMeta.isPending}
                onClick={() => rotate(90)}
                aria-label="Rotate right"
              >
                <RotateRightIcon />
              </Button>
            </div>
          )}
          {updateMeta.error && (
            <p className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
              {updateMeta.error.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-5 p-5">
          <MetadataPanel
            photo={photo}
            nameOf={nameOf}
            rotation={previewRotation}
            onRotationChange={setPreviewRotation}
          />
          <NotesThread photoId={photo.id} nameOf={nameOf} />
          <div className="mt-auto border-t border-line pt-4">
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                hardDelete.reset();
                setConfirmingDelete(true);
              }}
            >
              Delete forever…
            </Button>
          </div>
        </div>
      </div>

      {confirmingDelete && (
        <DeleteConfirmModal
          noteCount={notes.data?.length ?? 0}
          busy={hardDelete.isPending}
          error={hardDelete.error?.message ?? null}
          onConfirm={confirmDelete}
          onClose={() => setConfirmingDelete(false)}
        />
      )}
    </Modal>
  );
}

function MetadataPanel({
  photo,
  nameOf,
  rotation,
  onRotationChange,
}: {
  photo: TimelinePhoto;
  nameOf: NameOf;
  rotation: PhotoRotation;
  onRotationChange: (rotation: PhotoRotation) => void;
}) {
  const { updateMeta } = usePhotoActions();
  const [editing, setEditing] = useState(false);
  const [dateValue, setDateValue] = useState('');
  const [location, setLocation] = useState('');

  function startEditing() {
    setDateValue(toDateTimeLocalValue(new Date(photo.capturedAt)));
    setLocation(photo.locationLabel ?? '');
    onRotationChange(photo.rotation);
    updateMeta.reset();
    setEditing(true);
  }

  function cancelEditing() {
    onRotationChange(photo.rotation);
    setEditing(false);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const capturedAt = fromDateTimeLocalValue(dateValue);
    if (!capturedAt) return;
    updateMeta.mutate(
      { id: photo.id, update: { capturedAt, locationLabel: location, rotation } },
      { onSuccess: () => setEditing(false) },
    );
  }

  if (editing) {
    return (
      <form onSubmit={save} className="space-y-3">
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-muted">Taken</span>
          <input
            type="datetime-local"
            required
            value={dateValue}
            onChange={(event) => setDateValue(event.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-ink-muted">Location</span>
          <input
            type="text"
            maxLength={120}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className={inputClass}
          />
        </label>
        <div>
          <span className="mb-1 block text-xs text-ink-muted">Orientation</span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="!px-3"
              disabled={updateMeta.isPending}
              onClick={() => onRotationChange(rotateBy(rotation, -90))}
              aria-label="Rotate left"
            >
              <RotateLeftIcon />
            </Button>
            <Button
              variant="secondary"
              className="!px-3"
              disabled={updateMeta.isPending}
              onClick={() => onRotationChange(rotateBy(rotation, 90))}
              aria-label="Rotate right"
            >
              <RotateRightIcon />
            </Button>
          </div>
        </div>
        <ErrorText>{updateMeta.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={updateMeta.isPending || !fromDateTimeLocalValue(dateValue)}>
            {updateMeta.isPending ? 'Saving…' : 'Save'}
          </Button>
          <Button onClick={cancelEditing} disabled={updateMeta.isPending}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-1 text-sm">
      <p className="tabular-nums">{formatCapturedAt(photo.capturedAt)}</p>
      {photo.locationLabel && (
        <p className="flex items-center gap-1 text-ink-muted">
          <PinIcon className="size-4" />
          {photo.locationLabel}
        </p>
      )}
      <p className="text-xs text-ink-muted">Added by {nameOf(photo.uploadedBy)}</p>
      <button type="button" onClick={startEditing} className="text-xs text-accent hover:underline">
        Edit date, location, or orientation
      </button>
    </div>
  );
}

function NotesThread({ photoId, nameOf }: { photoId: string; nameOf: NameOf }) {
  const { notes, add } = useNotes(photoId);
  const [draft, setDraft] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    add.mutate(draft, { onSuccess: () => setDraft('') });
  }

  return (
    <section aria-label="Notes" className="space-y-3">
      <h3 className="font-display text-base">Notes</h3>
      {notes.isPending && <Spinner label="Loading notes" />}
      {notes.isError && <ErrorText>{notes.error.message}</ErrorText>}
      {notes.data && notes.data.length === 0 && (
        <p className="text-sm text-ink-muted">No notes yet. What do you remember about this day?</p>
      )}
      {notes.data && notes.data.length > 0 && (
        <ul className="space-y-2">
          {notes.data.map((note) => (
            <NoteItem key={note.id} note={note} photoId={photoId} nameOf={nameOf} />
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-2">
        <textarea
          rows={3}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a note…"
          aria-label="New note"
          className={`${inputClass} resize-y`}
        />
        <ErrorText>{add.error?.message}</ErrorText>
        <Button type="submit" variant="primary" disabled={add.isPending || !draft.trim()}>
          {add.isPending ? 'Adding…' : 'Add note'}
        </Button>
      </form>
    </section>
  );
}

function NoteItem({ note, photoId, nameOf }: { note: Note; photoId: string; nameOf: NameOf }) {
  const { update } = useNotes(photoId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);

  function save(event: FormEvent) {
    event.preventDefault();
    update.mutate({ noteId: note.id, content: draft }, { onSuccess: () => setEditing(false) });
  }

  return (
    <li className="rounded-2xl bg-elevated px-3 py-2 text-sm">
      <div className="mb-1 flex items-baseline gap-2 text-xs text-ink-muted">
        <span className="font-medium text-ink">{nameOf(note.authorId)}</span>
        <span className="tabular-nums">{formatCapturedAt(note.createdAt)}</span>
        {!editing && (
          <button
            type="button"
            className="ml-auto text-accent hover:underline"
            onClick={() => {
              setDraft(note.content);
              update.reset();
              setEditing(true);
            }}
          >
            Edit
          </button>
        )}
      </div>
      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <textarea
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Edit note"
            className={`${inputClass} resize-y bg-surface`}
          />
          <ErrorText>{update.error?.message}</ErrorText>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" className="!py-1 text-xs" disabled={update.isPending || !draft.trim()}>
              {update.isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button className="!py-1 text-xs" onClick={() => setEditing(false)} disabled={update.isPending}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="whitespace-pre-wrap text-ink">{note.content}</p>
      )}
      {note.updatedBy && note.updatedAt && !editing && (
        <p className="mt-1 text-xs text-ink-muted italic">
          edited by {nameOf(note.updatedBy)} · <span className="tabular-nums">{formatCapturedAt(note.updatedAt)}</span>
        </p>
      )}
    </li>
  );
}
