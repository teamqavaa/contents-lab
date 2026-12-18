import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/actions/manageCourses', () => ({
  deleteCourseAction: vi.fn(async () => ({ ok: true, message: 'Course deleted.' })),
  setCourseStatusAction: vi.fn(async () => ({ ok: true, message: 'Status updated.' })),
}));

import CourseActions from './CourseActions';

const LIST = '/dashboard/manage-courses';

describe('CourseActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    window.history.replaceState(null, '', `${LIST}/python?created=1`);
  });
  afterEach(cleanup);

  it('goes back to the list after deleting a course that was just created', async () => {
    render(<CourseActions slug="python" title="Python" status="draft" isAdmin redirectAfterDelete={LIST} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('removes ?created=1 from the URL after a status change', async () => {
    render(<CourseActions slug="python" title="Python" status="draft" isAdmin />);
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(`${LIST}/python`));
  });
});
