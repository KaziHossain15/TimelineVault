export const PHOTO_ROTATIONS = [0, 90, 180, 270] as const;
export type PhotoRotation = (typeof PHOTO_ROTATIONS)[number];

export function isPhotoRotation(value: number): value is PhotoRotation {
  return (PHOTO_ROTATIONS as readonly number[]).includes(value);
}

export function normalizeRotation(value: number | null | undefined): PhotoRotation {
  if (value == null || !Number.isFinite(value)) return 0;
  const wrapped = ((Math.round(value) % 360) + 360) % 360;
  return isPhotoRotation(wrapped) ? wrapped : 0;
}

export function rotateBy(current: number, delta: 90 | -90): PhotoRotation {
  return normalizeRotation(current + delta);
}

export function isSideways(rotation: number): boolean {
  const normalized = normalizeRotation(rotation);
  return normalized === 90 || normalized === 270;
}
