import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET() {
  try {
    // Streaming services
    const streamingRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense'
      MATCH (t)-[:CATEGORIZED_AS]->(c:Category { id: 'cat-streaming' })
      OPTIONAL MATCH (t)-[:SPENT_AT]->(m:Merchant)
      WITH m.name AS service, sum(t.amount) AS amount, count(t) AS freq
      WHERE amount > 0
      RETURN service, amount, freq
      ORDER BY amount DESC
    `);

    // Coffee spending
    const coffeeRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense'
      MATCH (t)-[:CATEGORIZED_AS]->(c:Category { id: 'cat-coffee' })
      RETURN sum(t.amount) AS total, count(t) AS frequency,
             avg(t.amount) AS avgAmount
    `);

    // Category spending averages
    const categoryRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense' AND t.date >= '2023-11-01'
      MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      WHERE NOT (c)<-[:PARENT_OF]-(:Category)
      WITH c.name AS category, c.budget AS budget,
           avg(t.amount * 1.0) AS avgTx, sum(t.amount) AS total,
           count(t) AS cnt
      WITH category, budget, total / 3.0 AS monthlyAvg, cnt
      WHERE budget IS NOT NULL AND (total / 3.0) > budget * 1.1
      RETURN category, budget, monthlyAvg, cnt
      ORDER BY (monthlyAvg - budget) DESC
      LIMIT 5
    `);

    const recommendations = [];

    // Streaming analysis
    const streamingServices = streamingRecords as Record<string, unknown>[];
    if (streamingServices.length > 1) {
      const totalStreaming = streamingServices.reduce((s, r) => s + ((r.amount as number) || 0), 0);
      recommendations.push({
        title: 'Streaming služby',
        currentSpending: Math.round(totalStreaming / 3), // monthly
        services: streamingServices.map(r => ({ name: r.service || 'Neznámá', amount: Math.round((r.amount as number) / 3) })),
        suggestion: `Máš ${streamingServices.length} streaming služby. Zvažuj zrušení jedné nebo více.`,
        potentialSavings: Math.round((totalStreaming / 3) * 0.4),
        priority: streamingServices.length >= 3 ? 'high' : 'medium',
      });
    }

    // Coffee analysis
    const coffee = coffeeRecords[0] as Record<string, unknown>;
    if (coffee && (coffee.total as number) > 500) {
      const monthly = Math.round((coffee.total as number) / 3);
      const coffeemakerPayback = Math.ceil(5000 / (monthly * 0.6));
      recommendations.push({
        title: 'Kavárny',
        currentSpending: monthly,
        frequency: `${coffee.frequency} návštěv`,
        averagePrice: Math.round(coffee.avgAmount as number),
        suggestion: `Nákup kávovaru za 5 000 Kč se vrátí za ${coffeemakerPayback} měsíce.`,
        potentialSavings: Math.round(monthly * 0.6),
        priority: monthly > 1000 ? 'high' : 'medium',
      });
    }

    // Over-budget categories
    for (const r of categoryRecords as Record<string, unknown>[]) {
      const overage = Math.round((r.monthlyAvg as number) - (r.budget as number));
      recommendations.push({
        title: r.category as string,
        currentSpending: Math.round(r.monthlyAvg as number),
        suggestion: `Průměrně utrácíš o ${overage.toLocaleString('cs-CZ')} Kč více než je tvůj rozpočet (${Math.round(r.budget as number).toLocaleString('cs-CZ')} Kč).`,
        potentialSavings: Math.round(overage * 0.7),
        priority: overage > 2000 ? 'high' : overage > 500 ? 'medium' : 'low',
      });
    }

    const totalPotentialSavings = recommendations.reduce((s, r) => s + r.potentialSavings, 0);

    return NextResponse.json({
      data: { recommendations, totalPotentialSavings },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to generate recommendations' }, { status: 500 });
  }
}
