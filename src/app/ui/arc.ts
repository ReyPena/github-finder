/** A point on a circle around 0,0. Angles are in degrees, clockwise from the top. */
function point(radius: number, angle: number): string {
  const radians = (angle * Math.PI) / 180;
  const round = (n: number) => Math.round(n * 1000) / 1000 || 0;
  return `${round(radius * Math.sin(radians))} ${round(-radius * Math.cos(radians))}`;
}

/** SVG path for a pie slice, or a ring segment when inner is above 0. */
export function arcPath(inner: number, outer: number, start: number, end: number): string {
  // An SVG arc cannot start and end at the same point, so draw a full circle as two halves.
  if (end - start >= 359.999) {
    const middle = start + 180;
    return `${arcPath(inner, outer, start, middle)} ${arcPath(inner, outer, middle, start + 359.99)}`;
  }
  const large = end - start > 180 ? 1 : 0;
  const edge = `M ${point(outer, start)} A ${outer} ${outer} 0 ${large} 1 ${point(outer, end)}`;
  return inner > 0
    ? `${edge} L ${point(inner, end)} A ${inner} ${inner} 0 ${large} 0 ${point(inner, start)} Z`
    : `${edge} L 0 0 Z`;
}
