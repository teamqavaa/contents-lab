import { describe, expect, it } from 'vitest';

import { returnPathFromReferer, safeInternalPath } from './sso';

const headers = (values: Record<string, string>) => new Headers(values);

describe('returnPathFromReferer', () => {
  it('returns the page the user came from on the same site', () => {
    expect(returnPathFromReferer(headers({
      host: 'learn2ignite.com', referer: 'https://learn2ignite.com/courses/python-basics?tab=reviews',
    }))).toBe('/courses/python-basics?tab=reviews');
    // Derrière Cloud Run : x-forwarded-host fait foi
    expect(returnPathFromReferer(headers({
      host: '0.0.0.0:8080', 'x-forwarded-host': 'learn2ignite.com', referer: 'https://learn2ignite.com/career-tracks',
    }))).toBe('/career-tracks');
  });

  it('ignores other sites, API routes and missing headers', () => {
    expect(returnPathFromReferer(headers({ host: 'learn2ignite.com', referer: 'https://evil.example/courses' }))).toBeNull();
    expect(returnPathFromReferer(headers({ host: 'learn2ignite.com', referer: 'https://learn2ignite.com/api/auth/logout' })))
      .toBeNull();
    expect(returnPathFromReferer(headers({ host: 'learn2ignite.com' }))).toBeNull();
    expect(returnPathFromReferer(headers({ referer: 'https://learn2ignite.com/courses' }))).toBeNull();
    expect(returnPathFromReferer(headers({ host: 'learn2ignite.com', referer: 'not a url' }))).toBeNull();
  });
});

describe('safeInternalPath', () => {
  it('keeps internal paths and rejects external ones', () => {
    expect(safeInternalPath('/courses')).toBe('/courses');
    expect(safeInternalPath('//evil.example')).toBe('/dashboard');
    expect(safeInternalPath(null)).toBe('/dashboard');
  });
});
