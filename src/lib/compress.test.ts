import { describe, expect, it } from 'vitest';
import { compressionOptions, maxLongestSide } from './compress';

describe('maxLongestSide', () => {
  it('limits landscape photos to 1600px wide', () => {
    expect(maxLongestSide(4032, 3024)).toBe(1600);
  });

  it('limits portrait photos by width, not height', () => {
    // 3024x4032 portrait -> 1600 wide means ~2133 tall.
    expect(maxLongestSide(3024, 4032)).toBe(2133);
  });

  it('never upscales small images', () => {
    expect(maxLongestSide(800, 600)).toBe(800);
    expect(maxLongestSide(600, 1200)).toBe(1200);
  });
});

describe('compressionOptions', () => {
  it('re-encodes as JPEG ~0.8 without EXIF and without a CDN worker', () => {
    expect(compressionOptions(4032, 3024)).toMatchObject({
      maxWidthOrHeight: 1600,
      initialQuality: 0.8,
      fileType: 'image/jpeg',
      preserveExif: false,
      useWebWorker: false,
    });
  });
});
