import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    // Načti investment recommendations přímo z DB
    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS_RECOMMENDATION]->(r:Recommendation)
      WHERE r.type = 'investment'
      RETURN r.id AS id,
             r.asset AS asset,
             r.expectedReturn AS expectedReturn,
             r.risk AS risk,
             r.reason AS reason,
             r.minimumAmount AS minimumAmount,
             r.timeHorizon AS timeHorizon,
             r.icon AS icon
      ORDER BY r.expectedReturn DESC
    `);

    const recommendations = records.map((r) => ({
      id: r.id,
      asset: r.asset,
      expectedReturn: r.expectedReturn,
      risk: r.risk,
      reason: r.reason,
      minimumAmount: r.minimumAmount,
      timeHorizon: r.timeHorizon,
      icon: r.icon,
    }));

    return NextResponse.json({ data: { recommendations } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch investment recommendations' }, { status: 500 });
  }
}