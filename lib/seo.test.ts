import { describe, expect, it } from 'vitest';
import { DEFAULT_DESCRIPTION, PAGE_DESCRIPTIONS, courseDescription, metaDescription, trackDescription } from './seo';

describe('descriptions SEO', () => {
  it('chaque page publique a sa propre description, entre 70 et 160 caractères', () => {
    const all = [DEFAULT_DESCRIPTION, ...Object.values(PAGE_DESCRIPTIONS)];
    expect(new Set(all).size).toBe(all.length);
    for (const d of all) {
      expect(d.length).toBeGreaterThanOrEqual(70);
      expect(d.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('metaDescription', () => {
  it('prend le premier texte non vide et normalise les espaces', () => {
    expect(metaDescription('', '  Learn   Django\nfast ')).toBe('Learn Django fast');
  });

  it('coupe un texte long sur un mot, sans dépasser 160 caractères', () => {
    const long = 'word '.repeat(60);
    const d = metaDescription(long)!;
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d.endsWith('word…')).toBe(true);
  });

  it('renvoie undefined sans texte', () => {
    expect(metaDescription(null, undefined, '  ')).toBeUndefined();
  });
});

describe('descriptions des pages de cours et de parcours', () => {
  const totals = { modules: 2, lessons: 5 };
  const pauvre = { title: 'Introduction to python programming', subtitle: '', description: 'Introduction to python programming', level: 'beginner' };

  it('ignore une description qui répète le titre et construit une phrase', () => {
    expect(courseDescription(pauvre, totals)).toBe(
      'Introduction to python programming: a beginner course on Ignite with 5 lessons and hands-on practice. Preview the curriculum and enrol today.',
    );
  });

  it('la page du parcours et celle du cours ont des descriptions différentes', () => {
    const riche = { ...pauvre, subtitle: 'Write your first Python programs: variables, loops, functions and files.' };
    expect(courseDescription(riche, totals)).toBe(riche.subtitle);
    const track = trackDescription(riche, totals);
    expect(track.startsWith('Follow the Introduction to python programming learning path on Ignite step by step: 2 modules, 5 lessons. Write your first Python')).toBe(true);
    expect(track.length).toBeLessThanOrEqual(160);
    expect(trackDescription(pauvre, totals)).not.toBe(courseDescription(pauvre, totals));
  });

  it('reste sous 160 caractères', () => {
    const long = { ...pauvre, title: 'A'.repeat(40), description: 'word '.repeat(80) };
    expect(courseDescription(long, totals).length).toBeLessThanOrEqual(160);
    expect(trackDescription(long, totals).length).toBeLessThanOrEqual(160);
  });
});
