import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runWriteQuery } from '@/lib/neo4j';
import { randomUUID } from 'crypto';

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (u:User { id: 'user-001' })-[:OWNS]->(c:Card)
      OPTIONAL MATCH (a:Account)-[:LINKED_TO]->(c)
      RETURN c { .id, .name, .type, .lastDigits, .limit } AS c,
             a.id AS linkedAccountId, a.name AS linkedAccountName
      ORDER BY c.name
    `);
    return NextResponse.json({ data: records });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch cards' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, lastDigits, limit, linkedAccountId } = body;
    const id = `card-${randomUUID().slice(0, 8)}`;

    await runWriteQuery(`
      CREATE (c:Card { id: $id, name: $name, type: $type, lastDigits: $lastDigits, limit: $limit })
      WITH c
      MATCH (u:User { id: 'user-001' }), (a:Account { id: $linkedAccountId })
      MERGE (u)-[:OWNS]->(c)
      MERGE (a)-[:LINKED_TO]->(c)
    `, { id, name, type, lastDigits, limit: limit ? parseFloat(limit) : null, linkedAccountId });

    return NextResponse.json({ data: { id } }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create card' }, { status: 500 });
  }
}
