import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runWriteQuery } from '@/lib/neo4j';
import { randomUUID } from 'crypto';

export async function GET() {
  try {
    const records = await runQuery(`
      MATCH (u:User { id: 'user-001' })-[:CONTRIBUTES_TO]->(g:Goal)
      RETURN g { .id, .name, .type, .targetAmount, .currentAmount, .deadline, .riskProfile } AS g
      ORDER BY g.deadline ASC
    `);

    const goals = records.map((r: Record<string, unknown>) => {
      const g = r.g as Record<string, unknown>;
      return {
        ...g,
        progressPercentage: Math.min(100, ((g.currentAmount as number) / (g.targetAmount as number)) * 100),
      };
    });

    return NextResponse.json({ data: goals });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, type, targetAmount, currentAmount = 0, deadline, riskProfile = 'medium' } = body;
    const id = `goal-${randomUUID().slice(0, 8)}`;

    await runWriteQuery(`
      CREATE (g:Goal { id: $id, name: $name, type: $type, targetAmount: $targetAmount,
              currentAmount: $currentAmount, deadline: $deadline, riskProfile: $riskProfile })
      WITH g
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:CONTRIBUTES_TO]->(g)
      RETURN g
    `, { id, name, type, targetAmount: parseFloat(targetAmount), currentAmount: parseFloat(currentAmount), deadline, riskProfile });

    return NextResponse.json({ data: { id } }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 500 });
  }
}
