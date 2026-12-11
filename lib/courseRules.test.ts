import { describe, expect, it } from 'vitest';

import { checkDocumentFile, checkImageFile, isSupportedVideoUrl } from './courseRules';

describe('isSupportedVideoUrl', () => {
  it('accepts YouTube and Vimeo links', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=D1B_BkGHbqs',
      'https://youtu.be/xkZMUX_oQX4?si=abc',
      'https://www.youtube.com/shorts/D1B_BkGHbqs',
      'https://vimeo.com/123456789',
      'https://player.vimeo.com/video/123456789',
    ]) expect(isSupportedVideoUrl(url), url).toBe(true);
  });

  it('rejects other links', () => {
    for (const url of ['https://www.youtube.com/watch?v=abc', 'https://example.com/a.mp4', 'vimeo.com/123', 'javascript:alert(1)', ''])
      expect(isSupportedVideoUrl(url), url).toBe(false);
  });
});

describe('file checks', () => {
  const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type });

  it('validates images by type and size', () => {
    expect(checkImageFile(file('a.png', 'image/png', 100))).toBeNull();
    expect(checkImageFile(file('a.svg', 'image/svg+xml', 100))).toMatch(/Unsupported image type/);
    expect(checkImageFile(file('a.png', 'image/png', 3 * 1024 * 1024))).toMatch(/maximum size is 2 MB/);
  });

  it('validates documents by extension and size', () => {
    expect(checkDocumentFile(file('slides.pdf', 'application/pdf', 100))).toBeNull();
    expect(checkDocumentFile(file('virus.exe', 'application/octet-stream', 100))).toMatch(/Unsupported file type/);
    expect(checkDocumentFile(file('big.pdf', 'application/pdf', 11 * 1024 * 1024))).toMatch(/maximum size is 10 MB/);
  });
});
