import { describe, expect, it } from 'vitest';
import { buildChapterOneCustomer } from '@/lib/characterFactory';
import { buildChapterOneScene, buildOpeningScene, CHAPTER_ONE_ID } from '@/lib/storyData';

describe('opening cinematic dan Chapter 1', () => {
  it('opening memiliki blocking shot sinematik dari perjalanan sampai handoff gameplay', () => {
    const scene = buildOpeningScene('Raka');

    expect(scene.id).toBe('opening-cinematic');
    expect(scene.lines).toHaveLength(7);
    expect(scene.lines[0].cinematicShot).toBe('journey');
    expect(scene.lines[2].cinematicShot).toBe('salon-wide');
    expect(scene.lines.at(-1)?.cinematicShot).toBe('gameplay-handoff');
    expect(scene.lines[4].speakerName).toBe('Raka');
    expect(scene.lines[5].choices).toHaveLength(3);
  });

  it('Chapter 1 mengenalkan mentor dan pelanggan pertama', () => {
    const scene = buildChapterOneScene('Ayu');
    const customer = buildChapterOneCustomer();

    expect(scene.id).toBe(CHAPTER_ONE_ID);
    expect(scene.lines.some((line) => line.speaker === 'mentor')).toBe(true);
    expect(scene.lines.some((line) => line.speaker === 'customer' && line.speakerName === 'Dimas')).toBe(true);
    expect(scene.lines.at(-1)?.cinematicShot).toBe('gameplay-handoff');
    expect(customer.id).toBe('chapter-1-dimas');
    expect(customer.serviceSlug).toBe('basic-haircut');
    expect(customer.state).toBe('waiting');
    expect(customer.appearance).toBeDefined();
  });
});
