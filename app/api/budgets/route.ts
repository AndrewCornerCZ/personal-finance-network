import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runWriteQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[r:FOLLOWS_BUDGET]->(b:BudgetPlan)
      RETURN b.id AS id, b.month AS month, b.notes AS notes, r.adherence AS adherence
      ORDER BY b.month DESC
    `);
    return NextResponse.json({ data: records });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch budgets' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { month, notes } = body;

    await runWriteQuery(`
      MERGE (b:BudgetPlan { id: $id })
      SET b.month = $month, b.notes = $notes
      WITH b
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:FOLLOWS_BUDGET { month: $month, adherence: 0.0 }]->(b)
    `, { id: `budget-${month}`, month, notes: notes || '' });

    return NextResponse.json({ data: { id: `budget-${month}` } }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create budget' }, { status: 500 });
  }
}
