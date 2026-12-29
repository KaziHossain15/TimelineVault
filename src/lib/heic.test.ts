import { describe, expect, it } from 'vitest';
import { isHeic } from './heic';

function file(name: string, type: string): File {
  return new File([new Uint8Array(1)], name, { type });
}

describe('isHeic', () => {
  it('detects HEIC/HEIF by MIME type or extension', () => {
    expect(isHeic(file('IMG_0001.HEIC', ''))).toBe(true);
    expect(isHeic(file('photo.heif', ''))).toBe(true);
    expect(isHeic(file('photo', 'image/heic'))).toBe(true);
  });

  it('ignores other images', () => {
    expect(isHeic(file('photo.jpg', 'image/jpeg'))).toBe(false);
    expect(isHeic(file('screenshot.png', 'image/png'))).toBe(false);
  });
});
