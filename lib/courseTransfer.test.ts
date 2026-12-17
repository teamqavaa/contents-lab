import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiCall: vi.fn() }));
vi.mock('@/lib/manageApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/manageApi')>()),
  apiCall: api.apiCall,
}));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));

import { importWorkbook } from './courseTransfer';

type Call = [string, RequestInit | undefined];

/** courses-api simulée : aucun cours existant, une catégorie, publication refusée (cours sans module). */
function fakeApi(publish: { ok: boolean; data: unknown }) {
  api.apiCall.mockImplementation(async (path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (method === 'GET' && path === '/api/categories/') return { ok: true, status: 200, data: [{ id: 'cat-1', slug: 'web', name: 'Web' }] };
    if (method === 'GET') return { ok: true, status: 200, data: [] };
    if (path === '/api/courses/') return { ok: true, status: 201, data: { id: 'id-1', slug: 'intro-course' } };
    if (path.endsWith('/status/')) return { status: publish.ok ? 200 : 400, ...publish };
    return { ok: true, status: 200, data: {} };
  });
}

const workbook = (status: string) => ({
  courses: {
    columns: new Set(['title', 'category', 'price', 'status']),
    rows: [{ line: 2, values: { title: 'Intro course', category: 'Web', price: '10', status, slug: '' } }],
  },
});

beforeEach(() => api.apiCall.mockReset());

describe('importWorkbook: publishing', () => {
  it('creates a "published" course without its status, then publishes it once the import is done', async () => {
    fakeApi({ ok: true, data: {} });
    const report = await importWorkbook(workbook('published'));

    const calls = api.apiCall.mock.calls as Call[];
    const create = calls.find(([path, init]) => path === '/api/courses/' && init?.method === 'POST')!;
    expect(JSON.parse(String(create[1]!.body))).not.toHaveProperty('status');
    const publish = calls.find(([path]) => path === '/api/courses/intro-course/status/')!;
    expect(JSON.parse(String(publish[1]!.body))).toEqual({ status: 'published' });
    expect(calls.indexOf(publish)).toBeGreaterThan(calls.indexOf(create));
    expect(report.failures).toEqual([]);
  });

  it('reports the API refusal (course without modules) on the course line', async () => {
    fakeApi({ ok: false, data: { detail: 'A course needs at least one module with at least one lesson before it can be published.' } });
    const report = await importWorkbook(workbook('published'));

    expect(report.failures).toEqual([{
      table: 'courses', line: 2, label: 'Intro course',
      message: 'Saved, but not published: A course needs at least one module with at least one lesson before it can be published.',
    }]);
  });

  it('keeps other statuses in the course request', async () => {
    fakeApi({ ok: true, data: {} });
    await importWorkbook(workbook('draft'));

    const calls = api.apiCall.mock.calls as Call[];
    const create = calls.find(([path, init]) => path === '/api/courses/' && init?.method === 'POST')!;
    expect(JSON.parse(String(create[1]!.body)).status).toBe('draft');
    expect(calls.some(([path]) => path.endsWith('/status/'))).toBe(false);
  });
});
