import { describe, expect, it } from 'vitest';
import { safeImageUrl } from './media';

describe('safeImageUrl', () => {
  it('garde une URL https', () => {
    expect(safeImageUrl('https://images.unsplash.com/x')).toBe('https://images.unsplash.com/x');
  });
  it('passe http:// et // en https', () => {
    expect(safeImageUrl('http://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(safeImageUrl('//cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
  });
  it('laisse localhost en http (pile locale)', () => {
    expect(safeImageUrl('http://localhost:8000/media/a.png')).toBe('http://localhost:8000/media/a.png');
  });
  it('ignore les chemins relatifs de courses-api et les valeurs vides', () => {
    expect(safeImageUrl('/courses/thumbnails/Make.com%20Day%201.png')).toBeNull();
    expect(safeImageUrl('string')).toBeNull();
    expect(safeImageUrl('')).toBeNull();
    expect(safeImageUrl(null)).toBeNull();
  });
});
