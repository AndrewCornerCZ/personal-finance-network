import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const month = searchParams.get('month') || new Date().toISOString().slice(0, 7);

    // Income sources
    const incomeRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'income' AND t.date STARTS WITH $month
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      RETURN c.name AS source, sum(t.amount) AS amount, a.id AS account
      ORDER BY amount DESC
    `, { month });

    // Expense breakdown by category
    const expenseRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date STARTS WITH $month
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      WHERE NOT (c)<-[:PARENT_OF]-(:Category)  // top-level only
      RETURN coalesce(c.name, 'Ostatní') AS category, c.color AS color,
             sum(t.amount) AS amount
      ORDER BY amount DESC
    `, { month });

    // Previous month balances
    const [year, m] = month.split('-').map(Number);
    const prevDate = new Date(year, m - 2, 1).toISOString().slice(0, 7);

    const balanceRecords = await runQuery<{ totalBalance: number }>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)
      RETURN sum(a.balance) AS totalBalance
    `);

    const totalBalance = balanceRecords[0]?.totalBalance || 0;

    const totalIncome = (incomeRecords as Record<string, unknown>[]).reduce((s, r) => s + ((r.amount as number) || 0), 0);
    const totalExpenses = (expenseRecords as Record<string, unknown>[]).reduce((s, r) => s + ((r.amount as number) || 0), 0);
    const netCashflow = totalIncome - totalExpenses;

    return NextResponse.json({
      data: {
        month,
        income: incomeRecords.map((r) => ({
          source: r.source || 'Ostatní příjmy',
          amount: r.amount,
          account: r.account,
        })),
        totalIncome,
        expenses: (expenseRecords as Record<string, unknown>[]).map((r) => ({
          category: r.category,
          color: r.color || '#6c63ff',
          amount: r.amount,
          percentage: totalExpenses > 0 ? Math.round(((r.amount as number) / totalExpenses) * 1000) / 10 : 0,
        })),
        totalExpenses,
        netCashflow,
        savingsRate: totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 1000) / 1000 : 0,
        accountBalanceChange: {
          from: totalBalance - netCashflow,
          to: totalBalance,
        },
      },
    });
    console.log(NextResponse.json({
      data: {
        month,
        income: incomeRecords.map((r) => ({
          source: r.source || 'Ostatní příjmy',
          amount: r.amount,
          account: r.account,
        })),
      },
    }));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch cashflow' }, { status: 500 });
  }
}
