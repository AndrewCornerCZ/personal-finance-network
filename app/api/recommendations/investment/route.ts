import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    // Get user goals and risk profile
    const goalRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:CONTRIBUTES_TO]->(g:Goal)
      WHERE g.type = 'investment'
      RETURN g.riskProfile AS riskProfile, g.name AS goalName,
             g.targetAmount - g.currentAmount AS remaining, g.deadline AS deadline
    `);

    // Average risk profile
    const riskProfiles = (goalRecords as Record<string, unknown>[]).map(r => r.riskProfile);
    const hasHigh = riskProfiles.includes('high');
    const hasLow = riskProfiles.includes('low');

    const recommendations = [
      {
        asset: 'Indexový fond S&P 500',
        expectedReturn: 0.10,
        risk: 'medium',
        reason: 'Diverzifikovaná expozice na 500 největších US společností. Průměrný roční výnos ~10% za posledních 30 let.',
        minimumAmount: 1000,
        timeHorizon: '5–20 let',
      },
      ...(hasHigh ? [{
        asset: 'ETF – Emerging Markets',
        expectedReturn: 0.13,
        risk: 'high',
        reason: 'Vysoký potenciál v rozvíjejících se trzích Asie a Latinské Ameriky. Vhodné pro odvážnější investory.',
        minimumAmount: 500,
        timeHorizon: '7+ let',
      }] : []),
      {
        asset: 'Státní dluhopisy ČR',
        expectedReturn: 0.055,
        risk: 'low',
        reason: 'Bezpečná konzervativní investice garantovaná státem. Vhodná pro krátkodobé úspory.',
        minimumAmount: 5000,
        timeHorizon: '1–3 roky',
      },
      {
        asset: 'Penzijní připojištění (III. pilíř)',
        expectedReturn: 0.04,
        risk: 'low',
        reason: 'Státní příspěvek 340 Kč/měsíc + daňové úlevy. Povinné pro maximální využití.',
        minimumAmount: 300,
        timeHorizon: '20+ let',
      },
    ];

    return NextResponse.json({ data: { recommendations } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to generate investment recommendations' }, { status: 500 });
  }
}
