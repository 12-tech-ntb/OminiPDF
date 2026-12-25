export type SortDirection = 'asc' | 'desc';

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

export function compareNaturalFileNames(a: string, b: string): number {
  return naturalCollator.compare(a, b);
}

export function sortImagesByName<T extends { name: string }>(
  items: readonly T[],
  direction: SortDirection = 'asc',
): T[] {
  const multiplier = direction === 'desc' ? -1 : 1;
  return [...items].sort(
    (left, right) => compareNaturalFileNames(left.name, right.name) * multiplier,
  );
}

export function sortImagesByLastModified<
  T extends { name: string; lastModified?: number },
>(items: readonly T[], direction: SortDirection = 'asc'): T[] {
  const multiplier = direction === 'desc' ? -1 : 1;
  return [...items].sort((left, right) => {
    const timeDiff = (left.lastModified ?? 0) - (right.lastModified ?? 0);
    if (timeDiff !== 0) {
      return timeDiff * multiplier;
    }
    return compareNaturalFileNames(left.name, right.name);
  });
}
