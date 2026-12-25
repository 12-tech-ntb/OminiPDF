import { describe, expect, it } from 'vitest';
import {
  CoreError,
  detectImageFormatFromBytes,
  validateImageBytes,
  validateImageFileMeta,
} from '../../src';
import {
  createGifHeaderBytes,
  createHeicHeaderBytes,
  createJpegHeaderBytes,
  createPlainTextBytes,
  createSamplePngBytes,
  createWebpHeaderBytes,
} from '../fixtures/image-factory';

describe('validateImageFileMeta', () => {
  it.each([
    ['photo.jpg', 'image/jpeg'],
    ['photo.JPEG', 'image/jpeg'],
    ['photo.png', 'image/png'],
    ['photo.webp', 'image/webp'],
    ['scan.jpg', ''],
  ])('accepts supported image "%s" (%s)', (name, mime) => {
    expect(() => validateImageFileMeta(name, mime)).not.toThrow();
  });

  it.each([
    ['iphone.heic', 'image/heic'],
    ['iphone.heif', 'image/heif'],
    ['anim.gif', 'image/gif'],
  ])('rejects HEIC/HEIF/GIF "%s" with UNSUPPORTED_IMAGE_FORMAT (UC-03-E7)', (name, mime) => {
    try {
      validateImageFileMeta(name, mime);
      expect.unreachable(`Expected ${name} to throw UNSUPPORTED_IMAGE_FORMAT`);
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('UNSUPPORTED_IMAGE_FORMAT');
    }
  });

  it.each([
    ['doc.pdf', 'application/pdf'],
    ['notes.txt', 'text/plain'],
    ['image.jpg', 'text/plain'],
  ])('rejects non-image "%s" (%s) with INVALID_FORMAT', (name, mime) => {
    try {
      validateImageFileMeta(name, mime);
      expect.unreachable(`Expected ${name} to throw INVALID_FORMAT`);
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('INVALID_FORMAT');
    }
  });
});

describe('detectImageFormatFromBytes & validateImageBytes', () => {
  it('detects JPEG, PNG, and WebP magic bytes', () => {
    expect(detectImageFormatFromBytes(createJpegHeaderBytes())).toBe('jpeg');
    expect(detectImageFormatFromBytes(createSamplePngBytes(2, 2))).toBe('png');
    expect(detectImageFormatFromBytes(createWebpHeaderBytes())).toBe('webp');

    expect(validateImageBytes(createJpegHeaderBytes(), 'a.jpg')).toBe('image/jpeg');
    expect(validateImageBytes(createSamplePngBytes(2, 2), 'a.png')).toBe('image/png');
    expect(validateImageBytes(createWebpHeaderBytes(), 'a.webp')).toBe('image/webp');
  });

  it('rejects GIF magic bytes with UNSUPPORTED_IMAGE_FORMAT and detectedFormat', () => {
    expect(detectImageFormatFromBytes(createGifHeaderBytes())).toBe('gif');
    try {
      validateImageBytes(createGifHeaderBytes(), 'renamed.jpg');
      expect.unreachable('Expected GIF bytes to be rejected');
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      const coreError = error as CoreError;
      expect(coreError.code).toBe('UNSUPPORTED_IMAGE_FORMAT');
      expect(coreError.details?.detectedFormat).toBe('gif');
    }
  });

  it('rejects HEIC magic bytes with UNSUPPORTED_IMAGE_FORMAT and detectedFormat', () => {
    expect(detectImageFormatFromBytes(createHeicHeaderBytes())).toBe('heic');
    try {
      validateImageBytes(createHeicHeaderBytes(), 'renamed.png');
      expect.unreachable('Expected HEIC bytes to be rejected');
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      const coreError = error as CoreError;
      expect(coreError.code).toBe('UNSUPPORTED_IMAGE_FORMAT');
      expect(coreError.details?.detectedFormat).toBe('heic');
    }
  });

  it('rejects 0-byte input with CORRUPTED (UC-03-E2)', () => {
    expect(() => validateImageBytes(new Uint8Array(0), 'empty.png')).toThrow(CoreError);
    try {
      validateImageBytes(new Uint8Array(0), 'empty.png');
    } catch (error) {
      expect((error as CoreError).code).toBe('CORRUPTED');
    }
  });

  it('rejects arbitrary non-image bytes with INVALID_FORMAT (UC-03-E1)', () => {
    try {
      validateImageBytes(createPlainTextBytes(), 'fake.jpg');
      expect.unreachable('Expected non-image bytes to throw INVALID_FORMAT');
    } catch (error) {
      expect(error).toBeInstanceOf(CoreError);
      expect((error as CoreError).code).toBe('INVALID_FORMAT');
    }
  });
});
