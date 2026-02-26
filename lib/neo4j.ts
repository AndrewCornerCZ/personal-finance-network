import neo4j, { Driver, Session, QueryResult, Integer, isInt, integer } from 'neo4j-driver';

let driver: Driver | null = null;

export function getDriver(): Driver {
  if (!driver) {
    const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
    const user = process.env.NEO4J_USER || 'neo4j';
    const password = process.env.NEO4J_PASSWORD || 'heslo123';

    driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
      maxConnectionPoolSize: 50,
      connectionAcquisitionTimeout: 10000,
      logging: {
        level: process.env.NODE_ENV === 'development' ? 'warn' : 'error',
        logger: (level, message) => console[level]?.(`[Neo4j] ${message}`),
      },
    });
  }
  return driver;
}

export async function closeDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

export async function runQuery<T = Record<string, unknown>>(
  cypher: string,
  params: Record<string, unknown> = {}
): Promise<T[]> {
  const d = getDriver();
  const session: Session = d.session({ defaultAccessMode: neo4j.session.READ });
  try {
    const result: QueryResult = await session.run(cypher, params);
    return result.records.map((record) => {
      const obj: Record<string, unknown> = {};
      record.keys.forEach((key) => {
        const val = record.get(key);
        obj[key as string] = toNativeType(val);
      });
      return obj as T;
    });
  } finally {
    await session.close();
  }
}

export async function runWriteQuery<T = Record<string, unknown>>(
  cypher: string,
  params: Record<string, unknown> = {}
): Promise<T[]> {
  const d = getDriver();
  const session: Session = d.session({ defaultAccessMode: neo4j.session.WRITE });
  try {
    const result: QueryResult = await session.run(cypher, params);
    return result.records.map((record) => {
      const obj: Record<string, unknown> = {};
      record.keys.forEach((key) => {
        const val = record.get(key);
        obj[key as string] = toNativeType(val);
      });
      return obj as T;
    });
  } finally {
    await session.close();
  }
}

// Convert Neo4j types to native JS types
function toNativeType(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (isInt(val as Integer)) return (val as Integer).toNumber();
  if (typeof val === 'object' && 'low' in (val as object) && 'high' in (val as object)) {
    return integer.toNumber(val as Integer);
  }
  if (Array.isArray(val)) return val.map(toNativeType);
  if (typeof val === 'object' && val !== null) {
    // Neo4j Node or Relationship
    if ('properties' in (val as Record<string, unknown>)) {
      const node = val as { properties: Record<string, unknown>; labels?: string[] };
      return {
        ...Object.fromEntries(
          Object.entries(node.properties).map(([k, v]) => [k, toNativeType(v)])
        ),
        _labels: node.labels,
      };
    }
    return Object.fromEntries(
      Object.entries(val as Record<string, unknown>).map(([k, v]) => [k, toNativeType(v)])
    );
  }
  return val;
}

export async function verifyConnectivity(): Promise<boolean> {
  try {
    const d = getDriver();
    await d.verifyConnectivity();
    return true;
  } catch {
    return false;
  }
}