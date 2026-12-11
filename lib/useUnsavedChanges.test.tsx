import { describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import { UNSAVED_MESSAGE, hasUnsavedChanges, useUnsavedChanges } from './useUnsavedChanges';

function Editor() {
  const ref = useRef<HTMLFormElement>(null);
  const { dirty, markClean } = useUnsavedChanges(ref);
  return (
    <>
      <form ref={ref}>
        <input aria-label="title" />
      </form>
      <span>{dirty ? 'dirty' : 'clean'}</span>
      <button type="button" onClick={markClean}>save</button>
      <a href="/dashboard">leave</a>
    </>
  );
}

describe('useUnsavedChanges', () => {
  it('warns before leaving through a link once the form changed', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<Editor />);
    fireEvent.click(screen.getByText('leave'));
    expect(confirm).not.toHaveBeenCalled();

    fireEvent.input(screen.getByLabelText('title'), { target: { value: 'New' } });
    expect(screen.getByText('dirty')).toBeTruthy();
    expect(hasUnsavedChanges()).toBe(true);
    fireEvent.click(screen.getByText('leave'));
    expect(confirm).toHaveBeenCalledWith(UNSAVED_MESSAGE);

    fireEvent.click(screen.getByText('save'));
    expect(hasUnsavedChanges()).toBe(false);
    confirm.mockRestore();
  });

  it('blocks the tab from closing while changes are unsaved', () => {
    render(<Editor />);
    fireEvent.input(screen.getByLabelText('title'), { target: { value: 'x' } });
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
