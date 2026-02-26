import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runWriteQuery } from '@/lib/neo4j';
import { Account } from '@/types';
import { randomUUID } from 'crypto';

export async function GET() {
  try {
    const records = await runQuery<{ a: Account; primaryAccount: boolean }>(`
      MATCH (u:User { id: 'user-001' })-[r:HAS]->(a:Account)
      RETURN a { .id, .name, .type, .balance, .bank, .createdAt } AS a,
             r.primaryAccount AS primaryAccount
      ORDER BY r.primaryAccount DESC, a.balance DESC
    `);

    const accounts = records.map((r) => ({
      ...(r.a as unknown as Account),
      primaryAccount: r.primaryAccount,
    }));

    return NextResponse.json({ data: accounts });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch accounts' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, balance, bank } = body;
    const id = `acc-${randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();

    await runWriteQuery(`
      CREATE (a:Account { id: $id, name: $name, type: $type, balance: $balance,
                          bank: $bank, createdAt: $createdAt })
      WITH a
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:HAS { primaryAccount: false }]->(a)
      RETURN a
    `, { id, name, type, balance: parseFloat(balance), bank, createdAt });

    return NextResponse.json({ data: { id, name, type, balance, bank, createdAt } }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}
