import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCourseStatusCode } from './courseService';

describe('getCourseStatusCode', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the status of the course page from courses-api', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 404 });
    vi.stubGlobal('fetch', fetchMock);
    expect(await getCourseStatusCode('python basics')).toBe(404);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/courses\/python%20basics\/$/);
  });

  it('returns 0 when courses-api cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    expect(await getCourseStatusCode('python')).toBe(0);
  });
});
