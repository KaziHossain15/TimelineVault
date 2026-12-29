import { formatDay } from '../lib/dates';
import type { TimelinePhoto } from '../hooks/useTimeline';
import OrientedPhoto from './OrientedPhoto';
import { PinIcon } from './icons';

export default function PhotoCard({
  photo,
  onOpen,
  onImageError,
}: {
  photo: TimelinePhoto;
  onOpen: () => void;
  onImageError: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-square overflow-hidden bg-elevated">
        {photo.url ? (
          <OrientedPhoto
            src={photo.url}
            alt={`Photo from ${formatDay(photo.capturedAt)}`}
            rotation={photo.rotation}
            fit="cover"
            loading="lazy"
            onError={onImageError}
            className="size-full transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-xs text-ink-muted">Image unavailable</div>
        )}
      </div>
      <div className="flex items-center gap-2 px-3 py-2 text-xs">
        <span className="tabular-nums text-ink">{formatDay(photo.capturedAt)}</span>
        {photo.locationLabel && (
          <span className="ml-auto flex min-w-0 items-center gap-1 text-ink-muted">
            <PinIcon className="size-3.5 shrink-0" />
            <span className="truncate">{photo.locationLabel}</span>
          </span>
        )}
      </div>
    </button>
  );
}
