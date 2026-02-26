import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = req.nextUrl;
    const budgetId = params.id;

    // Get month from budget
    const budgetRecords = await runQuery<{ month: string }>(`
      MATCH (b:BudgetPlan { id: $id }) RETURN b.month AS month
    `, { id: budgetId });

    const month = budgetRecords[0]?.month || new Date().toISOString().slice(0, 7);

    // Category budgets vs actuals
    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(c:Category)
      WHERE c.type = 'expense' AND c.budget IS NOT NULL
        AND NOT (c)<-[:PARENT_OF]-(:Category)
      OPTIONAL MATCH (u)-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date STARTS WITH $month
      WITH c, t
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c)
      RETURN c.name AS category, c.color AS color,
             c.budget AS planned,
             coalesce(sum(CASE WHEN t IS NOT NULL THEN t.amount ELSE 0 END), 0) AS actual
      ORDER BY planned DESC
    `, { month });

    const result = (records as Record<string, unknown>[]).map((r) => {
      const planned = r.planned as number;
      const actual = r.actual as number;
      return {
        category: r.category,
        color: r.color || '#6c63ff',
        planned,
        actual,
        remaining: Math.max(0, planned - actual),
        percentageUsed: planned > 0 ? Math.round((actual / planned) * 100) : 0,
      };
    });

    return NextResponse.json({ data: result });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch budget vs actual' }, { status: 500 });
  }
}
