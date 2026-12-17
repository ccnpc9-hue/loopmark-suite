function makePlan(start, end, mode) {
  if (![start,end].every(n => Number.isInteger(n) && n >= 1 && n <= 2000))
    throw Error('Enter two whole stitch counts from 1 to 2,000.');
  if (end >= start) throw Error('Finish with fewer stitches than you start with.');
  if (end * 2 < start) throw Error('Each K2tog needs two stitches. Finish with at least ' + Math.ceil(start / 2) + ' in one pass.');
  const d = start - end, plain = start - 2*d;
  // Cumulative rounding spaces longer gaps throughout the round.
  const gaps = Array.from({length:d}, (_,i) =>
    Math.round((i+1)*plain/d) - Math.round(i*plain/d));
  let tail = 0;
  if (mode === 'flat') {
    // Split a longest gap across the edges to center the shaping.
    const pivot = gaps.indexOf(Math.max(...gaps));
    gaps.push(...gaps.splice(0,pivot));
    tail = Math.ceil(gaps[0]/2);
    gaps[0] -= tail;
  }
  const steps = gaps.map(k => ({k, dec:1}));
  if (tail) steps.push({k:tail,dec:0});
  return steps;
}
if (typeof module !== 'undefined') module.exports = makePlan;
