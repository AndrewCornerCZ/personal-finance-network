import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    // Načti savings recommendations přímo z DB
    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS_RECOMMENDATION]->(r:Recommendation)
      WHERE r.type = 'savings'
      RETURN r.id AS id,
             r.title AS title,
             r.suggestion AS suggestion,
             r.potentialSavings AS potentialSavings,
             r.priority AS priority,
             r.icon AS icon,
             r.currentSpending AS currentSpending,
             r.category AS category
      ORDER BY r.potentialSavings DESC
    `);

    // Pro streaming doporučení dynamicky načti aktuální služby z transakcí
    const streamingRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense'
      MATCH (t)-[:CATEGORIZED_AS]->(c:Category { id: 'cat-entertainment' })
      MATCH (t)-[:SPENT_AT]->(m:Merchant)
      WHERE m.id IN ['mer-008', 'mer-009', 'mer-010']
      WITH m.name AS service, sum(t.amount) AS total, count(t) AS months
      RETURN service, round(total / months) AS monthlyAmount
      ORDER BY monthlyAmount DESC
    `);

    const recommendations = records.map((r) => {
      const rec: Record<string, unknown> = {
        id: r.id,
        title: r.title,
        suggestion: r.suggestion,
        potentialSavings: r.potentialSavings,
        priority: r.priority,
        icon: r.icon,
        currentSpending: r.currentSpending,
        category: r.category,
      };

      // Pro streaming přidej dynamický seznam služeb
      if (r.category === 'streaming' && streamingRecords.length > 0) {
        rec.services = streamingRecords.map((s) => ({
          name: s.service,
          amount: s.monthlyAmount,
        }));
      }

      return rec;
    });

    const totalPotentialSavings = recommendations.reduce(
      (s, r) => s + ((r.potentialSavings as number) || 0),
      0
    );

    return NextResponse.json({ data: { recommendations, totalPotentialSavings } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch recommendations' }, { status: 500 });
  }
}