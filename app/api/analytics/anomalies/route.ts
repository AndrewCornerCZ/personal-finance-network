import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const threshold = parseFloat(searchParams.get('threshold') || '0.7');

    // Fetch all expense transactions; category stats are computed in JS below
    const txRecords = await runQuery<Record<string, unknown>>(`
      MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
      WHERE t.type = 'expense'
      OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
      OPTIONAL MATCH (t)-[:SPENT_AT]->(m:Merchant)
      RETURN t.id AS id, t.date AS date, t.amount AS amount, t.description AS description,
             c.name AS category, c.id AS catId, m.name AS merchant, m.locationCountry AS country
      ORDER BY t.date DESC
    `);

    // Compute stats per category
    const catStats: Record<string, { amounts: number[] }> = {};
    for (const r of txRecords) {
      const catId = (r.catId as string) || 'uncategorized';
      if (!catStats[catId]) catStats[catId] = { amounts: [] };
      catStats[catId].amounts.push(r.amount as number);
    }

    // Compute mean and stdev
    const catMeanStdev: Record<string, { mean: number; stdev: number }> = {};
    for (const [catId, stats] of Object.entries(catStats)) {
      const mean = stats.amounts.reduce((a, b) => a + b, 0) / stats.amounts.length;
      const stdev = Math.sqrt(
        stats.amounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / stats.amounts.length
      );
      catMeanStdev[catId] = { mean, stdev };
    }

    // Score anomalies
    const anomalies = [];
    for (const r of txRecords) {
      const catId = (r.catId as string) || 'uncategorized';
      const { mean, stdev } = catMeanStdev[catId] || { mean: r.amount as number, stdev: 0 };
      const amount = r.amount as number;

      let anomalyScore = 0;
      const reasons: string[] = [];

      // Z-score anomaly
      if (stdev > 0) {
        const zScore = Math.abs((amount - mean) / stdev);
        if (zScore > 2) {
          anomalyScore = Math.min(0.99, 0.5 + zScore * 0.1);
          const multiplier = (amount / mean).toFixed(1);
          reasons.push(`Částka je ${multiplier}x vyšší než průměr v kategorii (normálně ${Math.round(mean).toLocaleString('cs-CZ')} Kč)`);
        }
      }

      // Large absolute amount (over 20000 CZK)
      if (amount > 20000) {
        anomalyScore = Math.max(anomalyScore, 0.75);
        reasons.push(`Neobvykle vysoká částka (${amount.toLocaleString('cs-CZ')} Kč)`);
      }

      // Foreign transaction
      if (r.country && r.country !== 'CZ') {
        anomalyScore = Math.max(anomalyScore, 0.6);
        reasons.push(`Zahraniční transakce (${r.country})`);
      }

      // Unknown merchant
      if (!r.merchant) {
        anomalyScore = Math.max(anomalyScore, 0.5);
        reasons.push('Neznámý obchodník');
      }

      if (anomalyScore >= threshold) {
        anomalies.push({
          transactionId: r.id,
          date: r.date,
          amount,
          merchant: r.merchant || 'Neznámý obchodník',
          category: r.category || 'Ostatní',
          anomalyScore: Math.round(anomalyScore * 100) / 100,
          reason: reasons[0] || 'Neobvyklá transakce',
          location: r.country ? `${r.country}` : undefined,
          recommendation: anomalyScore > 0.9
            ? 'Ověř u své banky – může jít o podvod'
            : 'Zkontroluj, zda jde o legitimní transakci',
        });
      }
    }

    anomalies.sort((a, b) => b.anomalyScore - a.anomalyScore);

    return NextResponse.json({ data: { anomalies } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to detect anomalies' }, { status: 500 });
  }
}
