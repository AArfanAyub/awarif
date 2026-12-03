import { describe, expect, it } from 'vitest';
import { generateReference } from '../src/lib/reference';

describe('reference generation', () => {
  it('matches the AWARIF-YYYYMMDD-XXXXX shape', () => {
    const ref = generateReference(new Date('2026-12-01T10:00:00Z'));
    expect(ref).toMatch(/^AWARIF-20261201-[A-Z0-9]{5}$/);
  });

  it('rolls over at UTC+8', () => {
    const ref = generateReference(new Date('2026-12-01T16:30:00Z'));
    expect(ref).toContain('AWARIF-20261202-');
  });

  it('produces a wide suffix space (5000 draws, >=4990 unique)', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 5000; i++) {
      seen.add(generateReference(new Date('2026-12-01T10:00:00Z')));
    }
    expect(seen.size).toBeGreaterThanOrEqual(4990);
  });
});
