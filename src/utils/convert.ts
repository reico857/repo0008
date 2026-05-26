export function snakeToCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
}

export function camelToSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (char) => `_${char.toLowerCase()}`);
}

export function convertSnakeToCamelObject(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = snakeToCamelCase(key);
    // 处理 confirmed 字段，0/1 转换为 boolean
    if (camelKey === 'confirmed' && (value === 0 || value === 1)) {
      result[camelKey] = value === 1;
    } else if (camelKey === 'isPrimaryKey' && (value === 0 || value === 1)) {
      result[camelKey] = value === 1;
    } else {
      result[camelKey] = value;
    }
  }
  return result;
}

export function convertCamelToSnakeObject(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = camelToSnakeCase(key);
    result[snakeKey] = value;
  }
  return result;
}
