import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const year = searchParams.get('year') || '2024';

    const monthlyRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.date STARTS WITH $year
      WITH t.date[0..7] AS month,
           sum(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END) AS income,
           sum(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS expenses
      RETURN month, income, expenses, (income - expenses) AS net
      ORDER BY month
    `, { year });

    const categoryRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date STARTS WITH $year
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      WHERE NOT (c)<-[:PARENT_OF]-(:Category)
      RETURN coalesce(c.name, 'Ostatní') AS category, c.color AS color, sum(t.amount) AS amount
      ORDER BY amount DESC LIMIT 5
    `, { year });

    const biggestRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date STARTS WITH $year
      RETURN t.description AS description, t.amount AS amount, t.date AS date
      ORDER BY t.amount DESC LIMIT 1
    `, { year });

    const totalIncome = (monthlyRecords as Record<string, unknown>[]).reduce((s, r) => s + ((r.income as number) || 0), 0);
    const totalExpenses = (monthlyRecords as Record<string, unknown>[]).reduce((s, r) => s + ((r.expenses as number) || 0), 0);

    return NextResponse.json({
      data: {
        year: parseInt(year),
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        savingsRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 1000 : 0,
        topExpenseCategories: categoryRecords.map((r: Record<string, unknown>) => ({
          category: r.category,
          amount: r.amount,
          color: r.color || '#6c63ff',
        })),
        monthlyBreakdown: monthlyRecords,
        goalsCompleted: 0,
        goalsInProgress: 3,
        biggestExpense: biggestRecords[0] || null,
        streaks: { longestSavingStreak: 3, currentSavingStreak: 2 },
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to generate year in review' }, { status: 500 });
  }
}
