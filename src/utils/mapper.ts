export function mapKeysToCamelCase<T>(obj: any): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => mapKeysToCamelCase(item)) as any;
  }
  const result: any = {};
  for (const key of Object.keys(obj)) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    let value = obj[key];
    
    // Convert known boolean fields from 0/1 to boolean
    if ((camelKey === 'isPrimaryKey' || camelKey === 'confirmed') && typeof value === 'number') {
      value = value === 1;
    }
    
    result[camelKey] = value;
  }
  return result as T;
}
