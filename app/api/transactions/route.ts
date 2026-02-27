import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runWriteQuery } from '@/lib/neo4j';
import { randomUUID } from 'crypto';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const category = searchParams.get('category');
    const account = searchParams.get('account');
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    let where = `WHERE (u)-[:HAS]->(a)<-[:FROM]-(t)`;
    const params: Record<string, unknown> = { skip, limit };

    if (startDate) { where += ` AND t.date >= $startDate`; params.startDate = startDate; }
    if (endDate) { where += ` AND t.date <= $endDate`; params.endDate = endDate; }
    if (type) { where += ` AND t.type = $type`; params.type = type; }
    if (search) { where += ` AND toLower(t.description) CONTAINS toLower($search)`; params.search = search; }
    if (account) { where += ` AND a.id = $account`; params.account = account; }

    let catJoin = '';
    if (category) {
      catJoin = `MATCH (t)-[:CATEGORIZED_AS]->(cat:Category { id: $category })`;
      params.category = category;
    } else {
      catJoin = `OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(cat:Category)`;
    }

    const records = await runQuery(`
      MATCH (u:User { id: 'user-001' }), (a:Account)<-[:FROM]-(t:Transaction)
      ${where}
      ${catJoin}
      OPTIONAL MATCH (t)-[:SPENT_AT]->(m:Merchant)
      RETURN t { .id, .date, .amount, .description, .type, .status } AS t,
             cat.id AS categoryId, cat.name AS categoryName, cat.color AS categoryColor,
             m.name AS merchantName, a.id AS accountId, a.name AS accountName
      ORDER BY t.date DESC
      SKIP toInteger($skip) LIMIT toInteger($limit)
    `, params);

    const countRecords = await runQuery<{ total: number }>(`
      MATCH (u:User { id: 'user-001' }), (a:Account)<-[:FROM]-(t:Transaction)
      ${where}
      RETURN count(t) AS total
    `, params);

    const total = countRecords[0]?.total || 0;

    const transactions = records.map((r: Record<string, unknown>) => ({
      ...(r.t as Record<string, unknown>),
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      categoryColor: r.categoryColor,
      merchantName: r.merchantName,
      accountId: r.accountId,
      accountName: r.accountName,
    }));

    return NextResponse.json({
      data: transactions,
      meta: { total, page, limit, pages: Math.ceil((total as number) / limit) },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      date, amount, description, type,
      status = 'completed', accountId,
      categoryId, merchantId, goalId,
    } = body;
    const id = `tx-${randomUUID().slice(0, 8)}`;

    await runWriteQuery(`
      CREATE (t:Transaction { id: $id, date: $date, amount: $amount,
              description: $description, type: $type, status: $status })
      WITH t
      MATCH (a:Account { id: $accountId })
      MERGE (t)-[:FROM]->(a)
      RETURN t
    `, { id, date, amount: parseFloat(amount), description, type, status, accountId });

    if (categoryId) {
      await runWriteQuery(`
        MATCH (t:Transaction { id: $id }), (c:Category { id: $categoryId })
        MERGE (t)-[:CATEGORIZED_AS { confidence: 1.0 }]->(c)
      `, { id, categoryId });
    }

    if (merchantId) {
      await runWriteQuery(`
        MATCH (t:Transaction { id: $id }), (m:Merchant { id: $merchantId })
        MERGE (t)-[:SPENT_AT]->(m)
      `, { id, merchantId });
    }

    // Napoj transakci na finanční cíl pokud byl zadán
    if (goalId) {
      await runWriteQuery(`
        MATCH (t:Transaction { id: $id }), (g:Goal { id: $goalId })
        MERGE (t)-[:CONTRIBUTES_TO]->(g)
      `, { id, goalId });
    }

    return NextResponse.json({ data: { id } }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}