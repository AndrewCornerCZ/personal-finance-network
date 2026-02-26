import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const goalRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:CONTRIBUTES_TO]->(g:Goal { id: $id })
      RETURN g { .id, .name, .targetAmount, .currentAmount, .deadline } AS g
    `, { id: params.id });

    if (!goalRecords.length) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const g = goalRecords[0].g as Record<string, unknown>;
    const target = g.targetAmount as number;
    const current = g.currentAmount as number;
    const remaining = target - current;

    // Get average monthly savings over last 3 months
    const savingsRecords = await runQuery<{ monthlySavings: number }>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'income' AND t.date >= '2023-11-01'
      WITH t.date[0..7] AS month, sum(t.amount) AS income
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t2:Transaction)
      WHERE t2.type = 'expense' AND t2.date[0..7] = month
      WITH month, income, sum(t2.amount) AS expenses
      RETURN avg(income - expenses) AS monthlySavings
    `);

    const monthlySavings = savingsRecords[0]?.monthlySavings || 10000;
    const monthsNeeded = remaining > 0 ? Math.ceil(remaining / monthlySavings) : 0;
    const estimatedDate = new Date();
    estimatedDate.setMonth(estimatedDate.getMonth() + monthsNeeded);

    const deadline = new Date(g.deadline as string);
    const monthsToDeadline = Math.ceil((deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30));
    const requiredMonthlyAmount = monthsToDeadline > 0 ? Math.ceil(remaining / monthsToDeadline) : remaining;
    const onTrack = monthlySavings >= requiredMonthlyAmount;

    return NextResponse.json({
      data: {
        goalId: params.id,
        goalName: g.name,
        currentAmount: current,
        targetAmount: target,
        deadline: g.deadline,
        currentMonthlySavings: Math.round(monthlySavings),
        estimatedCompletionDate: estimatedDate.toISOString().slice(0, 10),
        onTrack,
        requiredMonthlyAmount,
        shortfall: onTrack ? 0 : requiredMonthlyAmount - monthlySavings,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to generate forecast' }, { status: 500 });
  }
}
