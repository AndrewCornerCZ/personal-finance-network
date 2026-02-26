import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);

    // Income → Account flows
    const incomeFlows = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'income' AND t.date STARTS WITH $month
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      RETURN 'source-' + coalesce(c.id, 'other') AS fromId,
             coalesce(c.name, 'Příjmy') AS fromLabel,
             a.id AS toId, a.name AS toLabel, sum(t.amount) AS amount
    `, { month });

    // Account → Category flows
    const expenseFlows = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date STARTS WITH $month
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      RETURN a.id AS fromId, a.name AS fromLabel,
             'cat-' + coalesce(c.id, 'other') AS toId,
             coalesce(c.name, 'Ostatní') AS toLabel,
             coalesce(c.color, '#6c63ff') AS color,
             sum(t.amount) AS amount
    `, { month });

    // Build nodes and edges
    const nodesMap = new Map<string, { id: string; type: string; label: string; amount?: number }>();
    const edges: { from: string; to: string; amount: number }[] = [];

    for (const r of incomeFlows as Record<string, unknown>[]) {
      nodesMap.set(r.fromId as string, { id: r.fromId as string, type: 'income', label: r.fromLabel as string });
      nodesMap.set(r.toId as string, { id: r.toId as string, type: 'account', label: r.toLabel as string, amount: r.amount as number });
      edges.push({ from: r.fromId as string, to: r.toId as string, amount: r.amount as number });
    }

    for (const r of expenseFlows as Record<string, unknown>[]) {
      nodesMap.set(r.fromId as string, { id: r.fromId as string, type: 'account', label: r.fromLabel as string });
      nodesMap.set(r.toId as string, { id: r.toId as string, type: 'category', label: r.toLabel as string, amount: r.amount as number });
      edges.push({ from: r.fromId as string, to: r.toId as string, amount: r.amount as number });
    }

    return NextResponse.json({
      data: {
        month,
        nodes: Array.from(nodesMap.values()),
        edges,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch spending flow' }, { status: 500 });
  }
}
