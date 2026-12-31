import { describe, expect, it } from 'vitest';
import {
  generateHistoryId,
  sortHistoryNewestFirst,
  type HistoryItem,
} from '../historyDb';

describe('sortHistoryNewestFirst', () => {
  it('sorts history items descending by timestamp without mutating input', () => {
    const items: HistoryItem[] = [
      {
        id: '1',
        thumbnailDataUrl: '',
        label: 'Organik',
        isUncertain: false,
        confidence: 0.8,
        timestamp: 1000,
      },
      {
        id: '2',
        thumbnailDataUrl: '',
        label: 'Anorganik',
        isUncertain: false,
        confidence: 0.9,
        timestamp: 3000,
      },
      {
        id: '3',
        thumbnailDataUrl: '',
        label: 'Tidak Yakin',
        isUncertain: true,
        confidence: 0.51,
        timestamp: 2000,
      },
    ];

    const sorted = sortHistoryNewestFirst(items);
    expect(sorted.map((x) => x.id)).toEqual(['2', '3', '1']);
    expect(items.map((x) => x.id)).toEqual(['1', '2', '3']);
  });
});

describe('generateHistoryId', () => {
  it('generates non-empty unique identifiers', () => {
    const a = generateHistoryId();
    const b = generateHistoryId();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
