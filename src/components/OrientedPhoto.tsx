import { isSideways, normalizeRotation } from '../lib/rotation';

export default function OrientedPhoto({
  src,
  alt,
  rotation,
  fit,
  className = '',
  onError,
  loading,
}: {
  src: string;
  alt: string;
  rotation: number;
  fit: 'cover' | 'contain';
  className?: string;
  onError?: () => void;
  loading?: 'lazy' | 'eager';
}) {
  const angle = normalizeRotation(rotation);
  const sideways = isSideways(angle);

  if (fit === 'cover') {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={onError}
        className={`size-full object-cover ${className}`}
        style={{ transform: `rotate(${angle}deg)` }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      decoding="async"
      onError={onError}
      className={`object-contain ${sideways ? 'max-h-[min(70vw,60vh)] max-w-[75vh]' : 'max-h-[75vh] w-full'} ${className}`}
      style={{ transform: `rotate(${angle}deg)` }}
    />
  );
}
