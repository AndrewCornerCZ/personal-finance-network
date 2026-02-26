import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    // Fetch user data
    const userRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })
      RETURN u.id AS id, u.name AS name, u.email AS email,
             u.createdAt AS createdAt, u.currency AS currency
    `);

    if (!userRecords.length) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const user = userRecords[0];

    // Fetch accounts summary (banks, total balance)
    const accountRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[r:HAS]->(a:Account)
      RETURN a.bank AS bank, a.balance AS balance, r.primaryAccount AS primaryAccount
      ORDER BY r.primaryAccount DESC, a.balance DESC
    `);

    const totalBalance = accountRecords.reduce((s, r) => s + ((r.balance as number) || 0), 0);
    const banks = Array.from(new Set(accountRecords.map(r => r.bank as string)));

    // Get current month cashflow for monthly change
    const currentMonth = new Date().toISOString().slice(0, 7);
    const cashflowRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.date STARTS WITH $month
      RETURN sum(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END) AS totalIncome,
             sum(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END) AS totalExpenses
    `, { month: currentMonth });

    const monthlyIncome = (cashflowRecords[0]?.totalIncome as number) || 0;
    const monthlyExpenses = (cashflowRecords[0]?.totalExpenses as number) || 0;
    const monthlyChange = monthlyIncome - monthlyExpenses;

    return NextResponse.json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        currency: user.currency,
        totalBalance,
        banks,
        monthlyChange,
        currentMonth,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch user data' }, { status: 500 });
  }
}
