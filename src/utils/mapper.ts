function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function camelToSnake(str: string): string {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

export function mapRecordToEntity<T extends Record<string, unknown>>(record: Record<string, unknown>): T {
  const entity: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    entity[snakeToCamel(key)] = value;
  }
  return entity as T;
}

export function mapEntityToRecord<T extends Record<string, unknown>>(entity: Record<string, unknown>): T {
  const record: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entity)) {
    record[camelToSnake(key)] = value;
  }
  return record as T;
}

export function mapRecordsToEntities<T extends Record<string, unknown>>(records: Record<string, unknown>[]): T[] {
  return records.map(mapRecordToEntity<T>);
}

export type FieldMapping = {
  [camelKey: string]: string;
};

export function createFieldMapper<T extends Record<string, unknown>, R extends Record<string, unknown>>(
  fieldMapping: FieldMapping,
  booleanFields: string[] = []
) {
  function fromRecord(record: R): T {
    const entity: Record<string, unknown> = {};
    for (const [camelKey, snakeKey] of Object.entries(fieldMapping)) {
      let value = record[snakeKey];
      if (booleanFields.includes(camelKey)) {
        value = Boolean(value);
      }
      entity[camelKey] = value;
    }
    return entity as T;
  }

  function toRecord(entity: Partial<T>, includeDefaults: boolean = true): Partial<R> {
    const record: Record<string, unknown> = {};
    for (const [camelKey, snakeKey] of Object.entries(fieldMapping)) {
      if (entity[camelKey as keyof T] === undefined && !includeDefaults) {
        continue;
      }
      let value = entity[camelKey as keyof T];
      if (booleanFields.includes(camelKey)) {
        value = value ? 1 : 0;
      }
      record[snakeKey] = value;
    }
    return record as Partial<R>;
  }

  function fromRecords(records: R[]): T[] {
    return records.map(fromRecord);
  }

  return { fromRecord, toRecord, fromRecords };
}
