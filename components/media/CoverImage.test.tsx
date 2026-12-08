import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CoverImage from './CoverImage';

describe('CoverImage', () => {
  it("affiche l'image tant qu'elle se charge", () => {
    const { container } = render(<CoverImage src="https://cdn.example.com/a.png" />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/a.png');
  });

  it("disparaît si l'image ne se charge pas (fond dégradé du parent visible)", () => {
    const { container } = render(<CoverImage src="https://images.unsplash.com/photo-supprimee" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
  });

  it('retente une nouvelle URL après un échec', () => {
    const { container, rerender } = render(<CoverImage src="https://cdn.example.com/morte.png" />);
    fireEvent.error(container.querySelector('img')!);
    rerender(<CoverImage src="https://cdn.example.com/neuve.png" />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example.com/neuve.png');
  });

  it("disparaît si l'image était déjà en échec avant l'hydratation", () => {
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'complete');
    Object.defineProperty(HTMLImageElement.prototype, 'complete', { configurable: true, get: () => true });
    try {
      const { container } = render(<CoverImage src="https://cdn.example.com/morte.png" />);
      expect(container.querySelector('img')).toBeNull();
    } finally {
      if (complete) Object.defineProperty(HTMLImageElement.prototype, 'complete', complete);
      else delete (HTMLImageElement.prototype as { complete?: boolean }).complete;
    }
  });

  it("ne rend rien sans URL", () => {
    const { container } = render(<CoverImage src={null} />);
    expect(container.firstChild).toBeNull();
  });
});
