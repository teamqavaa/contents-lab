import { describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));

import { readErrors } from './manageApi';

describe('readErrors', () => {
  it('uses a readable field label and keeps field errors', () => {
    const result = readErrors({ title: ['A lab with this title already exists. Choose another title.'] });
    expect(result.message).toBe('Title: A lab with this title already exists. Choose another title.');
    expect(result.errors).toEqual({ title: 'A lab with this title already exists. Choose another title.' });
  });

  it('reads nested errors and non-field errors', () => {
    expect(readErrors({ objectives: [{}, { title: ['This field is required.'] }] }).message)
      .toBe('Objectives: This field is required.');
    expect(readErrors({ non_field_errors: ['Invalid pair.'] }).message).toBe('Invalid pair.');
    expect(readErrors({ detail: 'Not allowed.' }).message).toBe('Not allowed.');
  });
});
