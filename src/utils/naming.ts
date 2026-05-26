/**
 * 工具函数：在 snake_case 和 camelCase 之间进行转换
 */

export function snakeToCamel(s: string): string {
  return s.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
}

export function camelToSnake(s: string): string {
  return s.replace(/([A-Z])/g, '_$1').toLowerCase();
}

export function mapSnakeToCamel<T extends Record<string, any>>(obj: Record<string, any>): T {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    result[snakeToCamel(key)] = value;
  }
  return result as T;
}

export function mapCamelToSnake(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    result[camelToSnake(key)] = value;
  }
  return result;
}

export function mapRowToEntity<T>(row: Record<string, any>): T {
  const entity = mapSnakeToCamel(row);
  // 特殊处理布尔值和日期等转换
  for (const key in entity) {
    const value = entity[key];
    // 处理 SQLite 中的 INTEGER 类型的布尔值
    if (typeof value === 'number' && (value === 0 || value === 1)) {
      if (key.includes('confirmed') || key.includes('primaryKey') || key.includes('is_')) {
        entity[key] = value === 1;
      }
    }
  }
  return entity as T;
}
