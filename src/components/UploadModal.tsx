import { useRef, useState, type DragEvent } from 'react';
import { formatCapturedAt } from '../lib/dates';
import { hasValidDate, useUploadQueue, type UploadItem } from '../hooks/useUploadQueue';
import { rotateBy } from '../lib/rotation';
import { RotateLeftIcon, RotateRightIcon, UploadIcon } from './icons';
import OrientedPhoto from './OrientedPhoto';
import { Button, ErrorText, Modal, Spinner, inputClass } from './ui';

const STATUS_TEXT: Record<UploadItem['status'], string> = {
  preparing: 'Reading photo…',
  ready: 'Ready',
  uploading: 'Uploading…',
  done: 'Added',
  failed: 'Failed',
};

export default function UploadModal({ onClose }: { onClose: () => void }) {
  const { items, addFiles, patch, remove, uploadAll, retry } = useUploadQueue();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const busy = items.some((item) => item.status === 'uploading' || item.status === 'preparing');
  const ready = items.filter((item) => item.status === 'ready');
  const missingDates = ready.filter((item) => !hasValidDate(item)).length;
  const doneCount = items.filter((item) => item.status === 'done').length;
  const allDone = items.length > 0 && doneCount === items.length;

  function close() {
    if (busy && !window.confirm('Photos are still uploading. Close anyway?')) return;
    onClose();
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void addFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <Modal title="Add photos" onClose={close} wide>
      <div className="space-y-4 p-5">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition ${dragging ? 'border-accent bg-elevated' : 'border-line'}`}
        >
          <UploadIcon className="size-7 text-accent" />
          <p className="text-sm text-ink-muted">Drop photos here, or</p>
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>
            Choose photos
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) void addFiles(Array.from(event.target.files));
              event.target.value = '';
            }}
          />
          <p className="text-xs text-ink-muted">
            iPhone HEIC photos are converted automatically. Location data is removed before upload.
          </p>
        </div>

        {items.length > 0 && (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {items.map((item) => (
              <UploadRow
                key={item.id}
                item={item}
                onDate={(dateValue) => patch(item.id, { dateValue })}
                onLocation={(location) => patch(item.id, { location })}
                onRotate={(delta) => patch(item.id, { rotation: rotateBy(item.rotation, delta) })}
                onRemove={() => remove(item.id)}
                onRetry={() => void retry(item.id)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface px-5 py-3">
        <p className="mr-auto text-sm text-ink-muted" aria-live="polite">
          {allDone
            ? `All ${doneCount} added to the timeline.`
            : missingDates > 0
              ? `${missingDates} photo${missingDates === 1 ? ' needs' : 's need'} a date.`
              : items.length > 0
                ? `${doneCount} of ${items.length} added`
                : 'No photos chosen yet.'}
        </p>
        <Button onClick={close}>{allDone ? 'Done' : 'Cancel'}</Button>
        {!allDone && (
          <Button
            variant="primary"
            disabled={busy || ready.length === 0 || missingDates > 0}
            onClick={() => void uploadAll()}
          >
            {busy ? 'Working…' : `Upload ${ready.length || ''}`.trim()}
          </Button>
        )}
      </div>
    </Modal>
  );
}

function UploadRow({
  item,
  onDate,
  onLocation,
  onRotate,
  onRemove,
  onRetry,
}: {
  item: UploadItem;
  onDate: (value: string) => void;
  onLocation: (value: string) => void;
  onRotate: (delta: 90 | -90) => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const [editingDate, setEditingDate] = useState(false);
  const editable = item.status === 'ready' || (item.status === 'failed' && item.previewUrl !== null);
  const needsDate = item.status !== 'preparing' && item.exifCapturedAt === null;
  const showDateInput = editable && (needsDate || editingDate);

  return (
    <li className="flex gap-4 p-3">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-elevated">
        {item.previewUrl ? (
          <OrientedPhoto src={item.previewUrl} alt="" rotation={item.rotation} fit="cover" className="size-full" />
        ) : (
          <div className="flex size-full items-center justify-center">
            {item.status === 'preparing' && <Spinner label="" />}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{item.name}</p>
          <span
            className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs ${
              item.status === 'failed'
                ? 'bg-destructive/15 text-destructive'
                : item.status === 'done'
                  ? 'bg-accent/15 text-accent'
                  : 'bg-elevated text-ink-muted'
            }`}
          >
            {STATUS_TEXT[item.status]}
          </span>
        </div>

        {item.status !== 'preparing' && item.status !== 'done' && editable && (
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="text-sm">
              {showDateInput ? (
                <label className="block">
                  <span className={`mb-1 block text-xs ${needsDate && !item.dateValue ? 'text-accent' : 'text-ink-muted'}`}>
                    {needsDate ? 'No date in this photo. When was it taken?' : 'Taken'}
                  </span>
                  <input
                    type="datetime-local"
                    required
                    value={item.dateValue}
                    onChange={(event) => onDate(event.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              ) : (
                item.exifCapturedAt && (
                  <p className="text-xs text-ink-muted">
                    Taken <span className="tabular-nums text-ink">{formatCapturedAt(item.exifCapturedAt.toISOString())}</span>{' '}
                    <button type="button" className="text-accent hover:underline" onClick={() => setEditingDate(true)}>
                      Change
                    </button>
                  </p>
                )
              )}
            </div>
            <label className="block text-sm">
              <span className="mb-1 block text-xs text-ink-muted">Location (optional)</span>
              <input
                type="text"
                value={item.location}
                maxLength={120}
                placeholder="e.g. Central Park"
                onChange={(event) => onLocation(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>
        )}

        {item.error && <ErrorText>{item.error}</ErrorText>}

        <div className="flex gap-2">
          {editable && item.previewUrl && (
            <>
              <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => onRotate(-90)} aria-label="Rotate left">
                <RotateLeftIcon className="size-4" />
              </Button>
              <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => onRotate(90)} aria-label="Rotate right">
                <RotateRightIcon className="size-4" />
              </Button>
            </>
          )}
          {item.status === 'failed' && (
            <Button
              variant="secondary"
              className="!py-1 text-xs"
              disabled={item.previewUrl !== null && !hasValidDate(item)}
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
          {(item.status === 'ready' || item.status === 'failed') && (
            <Button variant="ghost" className="!py-1 text-xs" onClick={onRemove}>
              Remove
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
