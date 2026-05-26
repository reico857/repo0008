export function toCamelCase<T>(row: Record<string, unknown> | undefined, booleanKeys: string[] = []): T | undefined {
  if (!row) {
    return undefined;
  }

  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(row)) {
    const camelKey = key.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());

    if (booleanKeys.includes(camelKey) && typeof value === 'number') {
      result[camelKey] = value === 1;
      continue;
    }

    result[camelKey] = value;
  }

  return result as T;
}

export function toCamelCaseList<T>(rows: Record<string, unknown>[], booleanKeys: string[] = []): T[] {
  return rows.map(row => toCamelCase<T>(row, booleanKeys)!);
}
