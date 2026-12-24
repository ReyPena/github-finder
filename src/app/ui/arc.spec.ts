import { arcPath } from './arc';

describe('arcPath', () => {
  it('draws a quarter slice from the top', () => {
    expect(arcPath(0, 100, 0, 90)).toBe('M 0 -100 A 100 100 0 0 1 100 0 L 0 0 Z');
  });

  it('uses the long way round past half a circle', () => {
    expect(arcPath(0, 100, 0, 270)).toContain('A 100 100 0 1 1 -100 0');
  });

  it('draws a ring segment with an inner edge', () => {
    expect(arcPath(50, 100, -90, 90)).toBe(
      'M -100 0 A 100 100 0 0 1 100 0 L 50 0 A 50 50 0 0 0 -50 0 Z',
    );
  });

  it('draws a single language as a full circle', () => {
    expect(arcPath(0, 100, 0, 360).match(/A /g)?.length).toBe(2);
  });
});
