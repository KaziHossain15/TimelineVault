import { describe, expect, it } from 'vitest';
import { isSideways, normalizeRotation, rotateBy } from './rotation';

describe('normalizeRotation', () => {
  it('keeps the four legal angles', () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(90)).toBe(90);
    expect(normalizeRotation(180)).toBe(180);
    expect(normalizeRotation(270)).toBe(270);
  });

  it('wraps overflow and missing values', () => {
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(null)).toBe(0);
    expect(normalizeRotation(45)).toBe(0);
  });
});

describe('rotateBy', () => {
  it('steps clockwise and counter-clockwise', () => {
    expect(rotateBy(0, 90)).toBe(90);
    expect(rotateBy(270, 90)).toBe(0);
    expect(rotateBy(0, -90)).toBe(270);
    expect(rotateBy(90, -90)).toBe(0);
  });
});

describe('isSideways', () => {
  it('is true only for quarter turns', () => {
    expect(isSideways(90)).toBe(true);
    expect(isSideways(270)).toBe(true);
    expect(isSideways(0)).toBe(false);
    expect(isSideways(180)).toBe(false);
  });
});
