export function parsePages(input, count) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 2000) throw new Error('Unsupported page count.');
  if (!input.trim()) throw new Error('Enter page numbers, such as 1,3-5.');
  const pages = new Set();
  for (const part of input.split(',')) {
    const m = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
    if (!m) throw new Error('Use page numbers or ascending ranges, separated by commas.');
    const start = Number(m[1]), end = Number(m[2] ?? m[1]);
    if (start < 1 || end > count || start > end) throw new Error(`Page range must be between 1 and ${count}.`);
    for (let i = start; i <= end; i++) pages.add(i - 1);
  }
  return [...pages];
}
