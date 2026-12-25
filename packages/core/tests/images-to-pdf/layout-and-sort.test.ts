import { describe, expect, it } from 'vitest';
import {
  computePagePlacement,
  formatPartFileName,
  MARGIN_POINTS,
  PAGE_SIZE_A4,
  PAGE_SIZE_LETTER,
  sortImagesByLastModified,
  sortImagesByName,
} from '../../src';

describe('natural sort helpers (UC-03-A2)', () => {
  it('sorts filenames naturally (img2 before img10) without mutating input', () => {
    const items = [
      { id: '1', name: 'img10.jpg', lastModified: 100 },
      { id: '2', name: 'img2.jpg', lastModified: 200 },
      { id: '3', name: 'img1.jpg', lastModified: 300 },
      { id: '4', name: 'Page 20.png', lastModified: 50 },
      { id: '5', name: 'Page 3.png', lastModified: 50 },
    ];
    const snapshot = items.map((item) => item.id);

    const asc = sortImagesByName(items, 'asc');
    expect(asc.map((item) => item.name)).toEqual([
      'img1.jpg',
      'img2.jpg',
      'img10.jpg',
      'Page 3.png',
      'Page 20.png',
    ]);
    expect(items.map((item) => item.id)).toEqual(snapshot);

    const desc = sortImagesByName(items, 'desc');
    expect(desc.map((item) => item.name)).toEqual([
      'Page 20.png',
      'Page 3.png',
      'img10.jpg',
      'img2.jpg',
      'img1.jpg',
    ]);
  });

  it('sorts by lastModified with natural filename tie-breaker', () => {
    const items = [
      { id: 'a', name: 'img10.jpg', lastModified: 200 },
      { id: 'b', name: 'img2.jpg', lastModified: 200 },
      { id: 'c', name: 'early.jpg', lastModified: 100 },
      { id: 'd', name: 'late.jpg', lastModified: 300 },
    ];

    expect(sortImagesByLastModified(items, 'asc').map((item) => item.name)).toEqual([
      'early.jpg',
      'img2.jpg',
      'img10.jpg',
      'late.jpg',
    ]);
    expect(sortImagesByLastModified(items, 'desc').map((item) => item.name)).toEqual([
      'late.jpg',
      'img2.jpg',
      'img10.jpg',
      'early.jpg',
    ]);
  });
});

describe('computePagePlacement (UC-03 BR-01 & BR-02)', () => {
  it('uses exact image size in fit mode with no margin', () => {
    const placement = computePagePlacement(1200, 800, {
      pageSize: 'fit',
      orientation: 'auto',
      margin: 'none',
    });

    expect(placement).toEqual({
      pageWidth: 1200,
      pageHeight: 800,
      x: 0,
      y: 0,
      width: 1200,
      height: 800,
    });
  });

  it('adds symmetric margins in fit mode and centers the image', () => {
    const margin = MARGIN_POINTS.small;
    const placement = computePagePlacement(600, 400, {
      pageSize: 'fit',
      orientation: 'auto',
      margin: 'small',
    });

    expect(placement).toEqual({
      pageWidth: 600 + margin * 2,
      pageHeight: 400 + margin * 2,
      x: margin,
      y: margin,
      width: 600,
      height: 400,
    });
  });

  it('uses A4 dimensions (595.28 × 841.89 pt) and chooses landscape automatically for wide images', () => {
    const portrait = computePagePlacement(1000, 2000, {
      pageSize: 'a4',
      orientation: 'auto',
      margin: 'none',
    });
    expect(portrait.pageWidth).toBeCloseTo(PAGE_SIZE_A4.width, 2);
    expect(portrait.pageHeight).toBeCloseTo(PAGE_SIZE_A4.height, 2);

    const landscape = computePagePlacement(2000, 1000, {
      pageSize: 'a4',
      orientation: 'auto',
      margin: 'none',
    });
    expect(landscape.pageWidth).toBeCloseTo(PAGE_SIZE_A4.height, 2);
    expect(landscape.pageHeight).toBeCloseTo(PAGE_SIZE_A4.width, 2);
  });

  it('respects explicit portrait/landscape orientation on Letter (612 × 792 pt)', () => {
    const forcedPortrait = computePagePlacement(2000, 1000, {
      pageSize: 'letter',
      orientation: 'portrait',
      margin: 'large',
    });
    expect(forcedPortrait.pageWidth).toBe(PAGE_SIZE_LETTER.width);
    expect(forcedPortrait.pageHeight).toBe(PAGE_SIZE_LETTER.height);

    const forcedLandscape = computePagePlacement(1000, 2000, {
      pageSize: 'letter',
      orientation: 'landscape',
      margin: 'large',
    });
    expect(forcedLandscape.pageWidth).toBe(PAGE_SIZE_LETTER.height);
    expect(forcedLandscape.pageHeight).toBe(PAGE_SIZE_LETTER.width);
  });

  it('preserves aspect ratio and centers image within inner margin box (BR-02)', () => {
    const imgW = 1600;
    const imgH = 900;
    const placement = computePagePlacement(imgW, imgH, {
      pageSize: 'a4',
      orientation: 'portrait',
      margin: 'small',
    });
    const margin = MARGIN_POINTS.small;

    expect(placement.width / placement.height).toBeCloseTo(imgW / imgH, 4);
    expect(placement.width).toBeLessThanOrEqual(placement.pageWidth - margin * 2 + 0.001);
    expect(placement.height).toBeLessThanOrEqual(placement.pageHeight - margin * 2 + 0.001);
    expect(placement.x).toBeCloseTo((placement.pageWidth - placement.width) / 2, 4);
    expect(placement.y).toBeCloseTo((placement.pageHeight - placement.height) / 2, 4);
  });
});

describe('formatPartFileName', () => {
  it('formats zero-padded part PDF filenames', () => {
    expect(formatPartFileName(1)).toBe('part-01.pdf');
    expect(formatPartFileName(2)).toBe('part-02.pdf');
    expect(formatPartFileName(10, 100)).toBe('part-010.pdf');
  });
});
