import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const months = parseInt(searchParams.get('months') || '5');

    const records = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WITH substring(t.date, 0, 7) AS month,
           sum(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END) AS income,
           sum(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS expenses
      WHERE income > 0 OR expenses > 0
      RETURN month, income, expenses, (income - expenses) AS net
      ORDER BY month DESC
    `);

    const limited = records.slice(0, months).reverse();

    return NextResponse.json({
      data: limited.map((r) => ({
        month: r.month as string,
        income: r.income as number,
        expenses: r.expenses as number,
        net: r.net as number,
      })),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch cashflow trend' }, { status: 500 });
  }
}