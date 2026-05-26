export function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function mapToCamelCase<T>(obj: any): T {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(mapToCamelCase) as any;
  const result: any = {};
  for (const key of Object.keys(obj)) {
    let value = obj[key];
    const camelKey = toCamelCase(key);
    if (camelKey === 'confirmed' || camelKey === 'isPrimaryKey') {
      value = value === 1;
    }
    result[camelKey] = value;
  }
  return result as T;
}

export function mapToSnakeCase<T>(obj: any): T {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(mapToSnakeCase) as any;
  const result: any = {};
  for (const key of Object.keys(obj)) {
    result[toSnakeCase(key)] = obj[key];
  }
  return result as T;
}
