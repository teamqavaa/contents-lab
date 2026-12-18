import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ apiCall: vi.fn() }));
vi.mock('@/lib/manageApi', async (original) => ({ ...(await original<typeof import('@/lib/manageApi')>()), ...api }));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { saveCourseAction } from './manageCourses';

function courseForm(slug: string): FormData {
  const form = new FormData();
  const values = {
    slug, title: 'Python', subtitle: 'Basics', description: 'Learn Python.', prerequisites: 'None',
    target_audience: 'Beginners', category: 'cat-1', level: 'beginner', language: 'english', pricing: 'paid',
    price: '20', discount_price: '0', status: 'draft', thumbnail: '',
    promo_video_url: 'https://www.youtube.com/watch?v=abcdefghijk',
  };
  Object.entries(values).forEach(([key, value]) => form.append(key, value));
  return form;
}

describe('saveCourseAction without a thumbnail', () => {
  beforeEach(() => {
    api.apiCall.mockReset();
  });

  it('clears the thumbnail of an existing course', async () => {
    api.apiCall.mockResolvedValue({ ok: true, status: 200, data: { slug: 'python', thumbnail: null } });
    const result = await saveCourseAction(null, courseForm('python'));
    expect(result).toMatchObject({ ok: true, thumbnail: null });
    expect(JSON.parse(api.apiCall.mock.calls[0][1].body).thumbnail).toBeNull();
  });

  it('refuses to create a course', async () => {
    const result = await saveCourseAction(null, courseForm(''));
    expect(result.ok).toBe(false);
    expect(result.errors?.thumbnail).toMatch(/Add a thumbnail/);
    expect(api.apiCall).not.toHaveBeenCalled();
  });
});
