import { useEffect, useMemo, useRef, useState } from 'react';
import { groupByMonth } from '../lib/dates';
import { useTimeline } from '../hooks/useTimeline';
import PhotoCard from './PhotoCard';
import PhotoModal from './PhotoModal';
import { HeartIcon } from './icons';
import { Button, ErrorText, Spinner } from './ui';

export default function TimelineFeed({
  nameOf,
  onUpload,
}: {
  nameOf: (userId: string | null | undefined) => string;
  onUpload: () => void;
}) {
  const timeline = useTimeline();
  const { photos, hasNextPage, isFetchingNextPage, fetchNextPage } = timeline;
  const [openId, setOpenId] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => groupByMonth(photos, (photo) => photo.capturedAt), [photos]);
  const openPhoto = photos.find((photo) => photo.id === openId) ?? null;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: '600px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (timeline.isPending) {
    return (
      <div className="flex justify-center py-24">
        <Spinner label="Loading our timeline" />
      </div>
    );
  }

  if (timeline.isError) {
    return (
      <div className="mx-auto max-w-md space-y-3 px-6 py-24 text-center">
        <ErrorText>{timeline.error.message}</ErrorText>
        <Button variant="primary" onClick={() => void timeline.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-24 text-center">
        <HeartIcon className="size-10 text-accent" />
        <h2 className="font-display text-2xl">Our story starts here</h2>
        <p className="text-sm text-ink-muted">Add the first photos and they’ll land on the timeline by the day they were taken.</p>
        <Button variant="primary" onClick={onUpload}>
          Add photos
        </Button>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      {sections.map((section) => (
        <section key={section.key} aria-labelledby={`month-${section.key}`}>
          <h2
            id={`month-${section.key}`}
            className="sticky top-[4.25rem] z-20 -mx-4 bg-canvas/90 px-4 py-3 font-display text-lg backdrop-blur sm:-mx-6 sm:px-6"
          >
            {section.label}
            <span className="ml-2 text-sm font-normal text-ink-muted tabular-nums">{section.items.length}</span>
          </h2>
          <div className="grid grid-cols-2 gap-3 pb-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {section.items.map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                onOpen={() => setOpenId(photo.id)}
                onImageError={timeline.onImageError}
              />
            ))}
          </div>
        </section>
      ))}

      <div ref={sentinelRef} className="flex justify-center py-8">
        {isFetchingNextPage && <Spinner label="Loading more" />}
        {!hasNextPage && photos.length > 0 && <p className="text-xs text-ink-muted">That’s the very beginning.</p>}
      </div>

      {openPhoto && (
        <PhotoModal
          photo={openPhoto}
          nameOf={nameOf}
          onImageError={timeline.onImageError}
          onClose={() => setOpenId(null)}
        />
      )}
    </main>
  );
}
