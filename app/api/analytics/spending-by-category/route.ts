import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const months = parseInt(searchParams.get('months') || '3');
    const thisMonth = searchParams.get('month') || '2026-02';

    // Vypočítej lastMonth správně ze zadaného měsíce (ne z new Date())
    const [year, month] = thisMonth.split('-').map(Number);
    const lastMonthDate = new Date(year, month - 2, 1);
    const lastMonth = lastMonthDate.toISOString().slice(0, 7);

    // startDate = N měsíců zpět od thisMonth
    const startDate = new Date(year, month - 1 - months, 1).toISOString().slice(0, 7);

    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(c:Category)
      WHERE c.type = 'expense' AND c.budget IS NOT NULL
        AND NOT (c)<-[:PARENT_OF]-(:Category)
      OPTIONAL MATCH (u)-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)-[:CATEGORIZED_AS]->(c)
      WHERE t.type = 'expense' AND t.date >= $startDate AND t.date <= $thisMonth + '-31'
      WITH c.name AS category, c.color AS color,
           sum(CASE WHEN t.date STARTS WITH $thisMonth THEN t.amount ELSE 0 END) AS thisMonthAmt,
           sum(CASE WHEN t.date STARTS WITH $lastMonth THEN t.amount ELSE 0 END) AS lastMonthAmt
      RETURN category, color, thisMonthAmt AS thisMonth, lastMonthAmt AS lastMonth,
             CASE WHEN lastMonthAmt > 0
               THEN (thisMonthAmt - lastMonthAmt) * 100.0 / lastMonthAmt
               ELSE 0
             END AS trendPercent
      ORDER BY thisMonthAmt DESC
    `, { startDate, thisMonth, lastMonth });

    const result = records.map((r) => ({
      category: r.category,
      color: r.color || '#6c63ff',
      thisMonth: r.thisMonth as number,
      lastMonth: r.lastMonth as number,
      trendPercent: Math.round((r.trendPercent as number) * 10) / 10,
      trend: (r.trendPercent as number) > 5 ? 'up' : (r.trendPercent as number) < -5 ? 'down' : 'stable',
    }));

    return NextResponse.json({ data: result });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch spending by category' }, { status: 500 });
  }
}