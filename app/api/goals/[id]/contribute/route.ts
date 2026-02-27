import { NextRequest, NextResponse } from 'next/server';
import { runWriteQuery } from '@/lib/neo4j';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { amount } = await req.json();

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json({ error: 'Neplatná částka' }, { status: 400 });
    }

    const records = await runWriteQuery<{ currentAmount: number; targetAmount: number }>(`
      MATCH (g:Goal { id: $id })
      SET g.currentAmount = g.currentAmount + $amount
      RETURN g.currentAmount AS currentAmount, g.targetAmount AS targetAmount
    `, { id: params.id, amount: parseFloat(amount) });

    if (!records[0]) {
      return NextResponse.json({ error: 'Cíl nenalezen' }, { status: 404 });
    }

    const { currentAmount, targetAmount } = records[0];

    return NextResponse.json({
      data: {
        id: params.id,
        currentAmount,
        targetAmount,
        progressPercentage: Math.min(100, Math.round((currentAmount / targetAmount) * 100)),
        completed: currentAmount >= targetAmount,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update goal' }, { status: 500 });
  }
}