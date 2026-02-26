import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const months = parseInt(searchParams.get('months') || '3');
    const now = new Date();
    const thisMonth = searchParams.get('month') || now.toISOString().slice(0, 7);
    const lastMonthDate = new Date(Number(thisMonth.slice(0, 4)), Number(thisMonth.slice(5, 7)) - 2, 1);
    const lastMonth = lastMonthDate.toISOString().slice(0, 7);
    const startDate = new Date(now.getFullYear(), now.getMonth() - months, 1).toISOString().slice(0, 7);

    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date >= $startDate
      MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      WHERE NOT (c)<-[:PARENT_OF]-(:Category)
      WITH c, t.date[0..7] AS month, sum(t.amount) AS monthAmount
      WITH c.name AS category, c.color AS color,
           sum(CASE WHEN month = $thisMonth THEN monthAmount ELSE 0 END) AS thisMonth,
           sum(CASE WHEN month = $lastMonth THEN monthAmount ELSE 0 END) AS lastMonth
      RETURN category, color, thisMonth, lastMonth,
             CASE WHEN lastMonth > 0 THEN (thisMonth - lastMonth) * 100.0 / lastMonth ELSE 0 END AS trendPercent
      ORDER BY thisMonth DESC
    `, { startDate, thisMonth, lastMonth });

    const result = (records as Record<string, unknown>[]).map((r) => ({
      category: r.category,
      color: r.color || '#6c63ff',
      thisMonth: r.thisMonth,
      lastMonth: r.lastMonth,
      trendPercent: Math.round((r.trendPercent as number) * 10) / 10,
      trend: (r.trendPercent as number) > 5 ? 'up' : (r.trendPercent as number) < -5 ? 'down' : 'stable',
    }));

    return NextResponse.json({ data: result });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch spending by category' }, { status: 500 });
  }
}
