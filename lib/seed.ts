/**
 * Database initialization script – creates constraints, indexes, and seed data
 * Run with: npx ts-node --project tsconfig.seed.json lib/seed.ts
 */

import { getDriver, runWriteQuery, closeDriver } from './neo4j';

const CONSTRAINTS = [
  'CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE',
  'CREATE CONSTRAINT account_id IF NOT EXISTS FOR (a:Account) REQUIRE a.id IS UNIQUE',
  'CREATE CONSTRAINT card_id IF NOT EXISTS FOR (c:Card) REQUIRE c.id IS UNIQUE',
  'CREATE CONSTRAINT category_id IF NOT EXISTS FOR (c:Category) REQUIRE c.id IS UNIQUE',
  'CREATE CONSTRAINT transaction_id IF NOT EXISTS FOR (t:Transaction) REQUIRE t.id IS UNIQUE',
  'CREATE CONSTRAINT merchant_id IF NOT EXISTS FOR (m:Merchant) REQUIRE m.id IS UNIQUE',
  'CREATE CONSTRAINT goal_id IF NOT EXISTS FOR (g:Goal) REQUIRE g.id IS UNIQUE',
  'CREATE CONSTRAINT budget_id IF NOT EXISTS FOR (b:BudgetPlan) REQUIRE b.id IS UNIQUE',
];

const INDEXES = [
  'CREATE INDEX transaction_date IF NOT EXISTS FOR (t:Transaction) ON (t.date)',
  'CREATE INDEX transaction_type IF NOT EXISTS FOR (t:Transaction) ON (t.type)',
  'CREATE INDEX transaction_amount IF NOT EXISTS FOR (t:Transaction) ON (t.amount)',
  'CREATE INDEX category_type IF NOT EXISTS FOR (c:Category) ON (c.type)',
];

async function initSchema(): Promise<void> {
  console.log('🔧 Initializing Neo4j schema...');
  const driver = getDriver();
  const session = driver.session();
  
  try {
    for (const constraint of CONSTRAINTS) {
      await session.run(constraint);
      console.log(`  ✅ ${constraint.substring(0, 60)}...`);
    }
    for (const index of INDEXES) {
      await session.run(index);
      console.log(`  ✅ ${index.substring(0, 60)}...`);
    }
  } finally {
    await session.close();
  }
}

async function seedData(): Promise<void> {
  console.log('\n🌱 Seeding demo data...');

  // ─── User ─────────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (u:User { id: 'user-001' })
    SET u.name = 'Jan Novák',
        u.email = 'jan.novak@example.cz',
        u.createdAt = '2023-01-01T00:00:00Z',
        u.currency = 'CZK'
    RETURN u
  `);
  console.log('  👤 User created');

  // ─── Accounts ─────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (a1:Account { id: 'acc-001' })
    SET a1.name = 'Běžný účet', a1.type = 'checking', a1.balance = 155900,
        a1.bank = 'Komerční banka', a1.createdAt = '2023-01-01T00:00:00Z'
    MERGE (a2:Account { id: 'acc-002' })
    SET a2.name = 'Spořicí účet', a2.type = 'savings', a2.balance = 280000,
        a2.bank = 'Komerční banka', a2.createdAt = '2023-01-01T00:00:00Z'
    MERGE (a3:Account { id: 'acc-003' })
    SET a3.name = 'Investiční účet', a3.type = 'investment', a3.balance = 95000,
        a3.bank = 'Fio banka', a3.createdAt = '2023-06-01T00:00:00Z'
    MERGE (a4:Account { id: 'acc-004' })
    SET a4.name = 'Revolut', a4.type = 'checking', a4.balance = 12500,
        a4.bank = 'Revolut', a4.createdAt = '2023-03-01T00:00:00Z'
  `);

  await runWriteQuery(`
    MATCH (u:User { id: 'user-001' }), (a1:Account { id: 'acc-001' }),
          (a2:Account { id: 'acc-002' }), (a3:Account { id: 'acc-003' }),
          (a4:Account { id: 'acc-004' })
    MERGE (u)-[:HAS { primaryAccount: true }]->(a1)
    MERGE (u)-[:HAS { primaryAccount: false }]->(a2)
    MERGE (u)-[:HAS { primaryAccount: false }]->(a3)
    MERGE (u)-[:HAS { primaryAccount: false }]->(a4)
  `);
  console.log('  🏦 Accounts created');

  // ─── Cards ────────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (c1:Card { id: 'card-001' })
    SET c1.name = 'KB Visa Gold', c1.type = 'credit', c1.lastDigits = '4521', c1.limit = 80000
    MERGE (c2:Card { id: 'card-002' })
    SET c2.name = 'Revolut Debit', c2.type = 'debit', c2.lastDigits = '9876'
    WITH c1, c2
    MATCH (u:User { id: 'user-001' }), (a1:Account { id: 'acc-001' }), (a4:Account { id: 'acc-004' })
    MERGE (u)-[:OWNS]->(c1)
    MERGE (u)-[:OWNS]->(c2)
    MERGE (a1)-[:LINKED_TO]->(c1)
    MERGE (a4)-[:LINKED_TO]->(c2)
  `);
  console.log('  💳 Cards created');

  // ─── Categories ───────────────────────────────────────────────────────────
  const categories = [
    // Income
    { id: 'cat-income', name: 'Příjmy', type: 'income', color: '#00d4aa' },
    { id: 'cat-salary', name: 'Plat', type: 'income', color: '#00d4aa', parentId: 'cat-income' },
    { id: 'cat-freelance', name: 'Freelance', type: 'income', color: '#10b981', parentId: 'cat-income' },
    { id: 'cat-investment-income', name: 'Investice výnosy', type: 'income', color: '#059669', parentId: 'cat-income' },
    // Expense
    { id: 'cat-housing', name: 'Bydlení', type: 'expense', color: '#6c63ff', budget: 16000 },
    { id: 'cat-rent', name: 'Nájem', type: 'expense', color: '#7c74ff', parentId: 'cat-housing', budget: 12000 },
    { id: 'cat-utilities', name: 'Energie', type: 'expense', color: '#8b83ff', parentId: 'cat-housing', budget: 4000 },
    { id: 'cat-food', name: 'Jídlo', type: 'expense', color: '#f59e0b', budget: 10000 },
    { id: 'cat-groceries', name: 'Potraviny', type: 'expense', color: '#fbbf24', parentId: 'cat-food', budget: 6000 },
    { id: 'cat-restaurants', name: 'Restaurace', type: 'expense', color: '#f97316', parentId: 'cat-food', budget: 3000 },
    { id: 'cat-coffee', name: 'Kavárny', type: 'expense', color: '#ea580c', parentId: 'cat-food', budget: 1000 },
    { id: 'cat-transport', name: 'Transport', type: 'expense', color: '#3b82f6', budget: 4000 },
    { id: 'cat-publicTransport', name: 'MHD / Vlak', type: 'expense', color: '#60a5fa', parentId: 'cat-transport' },
    { id: 'cat-car', name: 'Auto', type: 'expense', color: '#2563eb', parentId: 'cat-transport' },
    { id: 'cat-entertainment', name: 'Zábava', type: 'expense', color: '#ec4899', budget: 5000 },
    { id: 'cat-streaming', name: 'Streaming', type: 'expense', color: '#db2777', parentId: 'cat-entertainment', budget: 600 },
    { id: 'cat-games', name: 'Hry', type: 'expense', color: '#be185d', parentId: 'cat-entertainment' },
    { id: 'cat-health', name: 'Zdraví', type: 'expense', color: '#10b981', budget: 3000 },
    { id: 'cat-shopping', name: 'Nákupy', type: 'expense', color: '#8b5cf6', budget: 5000 },
    { id: 'cat-travel', name: 'Cestování', type: 'expense', color: '#06b6d4', budget: 8000 },
    { id: 'cat-education', name: 'Vzdělání', type: 'expense', color: '#0ea5e9', budget: 2000 },
  ];

  for (const cat of categories) {
    await runWriteQuery(`
      MERGE (c:Category { id: $id })
      SET c.name = $name, c.type = $type, c.color = $color,
          c.budget = $budget
      WITH c
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:HAS]->(c)
    `, { ...cat, budget: cat.budget || null });
  }

  // Set parent relationships
  for (const cat of categories.filter(c => c.parentId)) {
    await runWriteQuery(`
      MATCH (parent:Category { id: $parentId }), (child:Category { id: $childId })
      MERGE (parent)-[:PARENT_OF]->(child)
    `, { parentId: cat.parentId!, childId: cat.id });
  }
  console.log('  🏷️  Categories created');

  // ─── Merchants ────────────────────────────────────────────────────────────
  const merchants = [
    { id: 'mer-001', name: 'Albert Supermarket', category: '5411', city: 'Praha', country: 'CZ', avg: 650 },
    { id: 'mer-002', name: 'Billa', category: '5411', city: 'Praha', country: 'CZ', avg: 580 },
    { id: 'mer-003', name: 'Costa Coffee', category: '5812', city: 'Praha', country: 'CZ', avg: 120 },
    { id: 'mer-004', name: 'Starbucks', category: '5812', city: 'Praha', country: 'CZ', avg: 145 },
    { id: 'mer-005', name: 'McDonald\'s', category: '5812', city: 'Praha', country: 'CZ', avg: 180 },
    { id: 'mer-006', name: 'Bolt', category: '4111', city: 'Praha', country: 'CZ', avg: 220 },
    { id: 'mer-007', name: 'ČSAD / RegioJet', category: '4131', city: 'Praha', country: 'CZ', avg: 350 },
    { id: 'mer-008', name: 'Netflix', category: '7812', city: null, country: 'US', avg: 199 },
    { id: 'mer-009', name: 'Spotify', category: '7929', city: null, country: 'SE', avg: 149 },
    { id: 'mer-010', name: 'Disney+', category: '7812', city: null, country: 'US', avg: 150 },
    { id: 'mer-011', name: 'Alza.cz', category: '5734', city: 'Praha', country: 'CZ', avg: 2500 },
    { id: 'mer-012', name: 'Gym Pro', category: '7997', city: 'Praha', country: 'CZ', avg: 900 },
  ];

  for (const m of merchants) {
    await runWriteQuery(`
      MERGE (m:Merchant { id: $id })
      SET m.name = $name, m.category = $category,
          m.locationCity = $city, m.locationCountry = $country,
          m.avgTransactionSize = $avg
    `, m);
  }

  // Connect merchants to categories
  await runWriteQuery(`
    MATCH (m:Merchant) WHERE m.category IN ['5411'] WITH m
    MATCH (c:Category { id: 'cat-groceries' })
    MERGE (m)-[:IN_CATEGORY]->(c)
  `);
  await runWriteQuery(`
    MATCH (m:Merchant) WHERE m.category IN ['5812'] WITH m
    MATCH (c:Category { id: 'cat-restaurants' })
    MERGE (m)-[:IN_CATEGORY]->(c)
  `);
  await runWriteQuery(`
    MATCH (m:Merchant { id: 'mer-003' }) WITH m
    MATCH (c:Category { id: 'cat-coffee' })
    MERGE (m)-[:IN_CATEGORY]->(c)
    WITH m, c
    MATCH (m2:Merchant { id: 'mer-004' })
    MERGE (m2)-[:IN_CATEGORY]->(c)
  `);
  console.log('  🏪 Merchants created');

  // ─── Transactions (last 3 months) ─────────────────────────────────────────
  const txns = [
    // February 2024 income
    { id: 'tx-001', date: '2024-02-01', amount: 60000, desc: 'Plat únor 2024', type: 'income', status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-002', date: '2024-02-10', amount: 8000, desc: 'Freelance projekt', type: 'income', status: 'completed', accId: 'acc-001', catId: 'cat-freelance' },
    // February 2024 expenses
    { id: 'tx-003', date: '2024-02-01', amount: 12000, desc: 'Nájem únor', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-rent', merId: 'mer-001' },
    { id: 'tx-004', date: '2024-02-02', amount: 1850, desc: 'Albert - nákup', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-groceries', merId: 'mer-001' },
    { id: 'tx-005', date: '2024-02-05', amount: 540, desc: 'Billa potraviny', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-groceries', merId: 'mer-002' },
    { id: 'tx-006', date: '2024-02-06', amount: 120, desc: 'Costa Coffee', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-coffee', merId: 'mer-003' },
    { id: 'tx-007', date: '2024-02-07', amount: 120, desc: 'Costa Coffee', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-coffee', merId: 'mer-003' },
    { id: 'tx-008', date: '2024-02-08', amount: 199, desc: 'Netflix', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-streaming', merId: 'mer-008' },
    { id: 'tx-009', date: '2024-02-09', amount: 149, desc: 'Spotify Premium', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-streaming', merId: 'mer-009' },
    { id: 'tx-010', date: '2024-02-10', amount: 150, desc: 'Disney+', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-streaming', merId: 'mer-010' },
    { id: 'tx-011', date: '2024-02-12', amount: 220, desc: 'Bolt - taxi', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    { id: 'tx-012', date: '2024-02-14', amount: 45000, desc: 'Nákup - Neznámý obchodník', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-shopping' },
    { id: 'tx-013', date: '2024-02-15', amount: 900, desc: 'Gym Pro - členství', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-014', date: '2024-02-16', amount: 350, desc: 'RegioJet Praha-Brno', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-publicTransport', merId: 'mer-007' },
    { id: 'tx-015', date: '2024-02-18', amount: 1200, desc: 'Restaurace U Fleků', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-restaurants' },
    { id: 'tx-016', date: '2024-02-20', amount: 2800, desc: 'Alza.cz - sluchátka', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-011' },
    { id: 'tx-017', date: '2024-02-22', amount: 145, desc: 'Starbucks', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-coffee', merId: 'mer-004' },
    { id: 'tx-018', date: '2024-02-24', amount: 3200, desc: 'Energie - únor', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-utilities' },
    { id: 'tx-019', date: '2024-02-26', amount: 180, desc: 'McDonald\'s oběd', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-restaurants', merId: 'mer-005' },
    // Transfer
    { id: 'tx-020', date: '2024-02-28', amount: 10000, desc: 'Přesun na spoření', type: 'transfer', status: 'completed', accId: 'acc-001', catId: null },
    // January 2024
    { id: 'tx-021', date: '2024-01-01', amount: 60000, desc: 'Plat leden 2024', type: 'income', status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-022', date: '2024-01-01', amount: 12000, desc: 'Nájem leden', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-rent' },
    { id: 'tx-023', date: '2024-01-05', amount: 4200, desc: 'Nákupy Billa', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-groceries', merId: 'mer-002' },
    { id: 'tx-024', date: '2024-01-08', amount: 199, desc: 'Netflix', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-streaming', merId: 'mer-008' },
    { id: 'tx-025', date: '2024-01-10', amount: 149, desc: 'Spotify Premium', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-streaming', merId: 'mer-009' },
    { id: 'tx-026', date: '2024-01-15', amount: 900, desc: 'Gym Pro', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-027', date: '2024-01-20', amount: 1800, desc: 'Restaurace výlet', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-restaurants' },
    { id: 'tx-028', date: '2024-01-25', amount: 3200, desc: 'Energie leden', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-utilities' },
    // December 2023
    { id: 'tx-029', date: '2023-12-01', amount: 60000, desc: 'Plat prosinec 2023', type: 'income', status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-030', date: '2023-12-15', amount: 12000, desc: 'Vánoční nákupy', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-shopping' },
    { id: 'tx-031', date: '2023-12-20', amount: 5500, desc: 'Restaurace Vánoce', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-restaurants' },
    { id: 'tx-032', date: '2023-12-26', amount: 15000, desc: 'Lyžování - Krkonoše', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-travel' },
  ];

  for (const tx of txns) {
    await runWriteQuery(`
      MERGE (t:Transaction { id: $id })
      SET t.date = $date, t.amount = $amount, t.description = $desc,
          t.type = $type, t.status = $status
      WITH t
      MATCH (a:Account { id: $accId })
      MERGE (t)-[:FROM]->(a)
    `, tx);

    if (tx.catId) {
      await runWriteQuery(`
        MATCH (t:Transaction { id: $id }), (c:Category { id: $catId })
        MERGE (t)-[:CATEGORIZED_AS { confidence: 0.95 }]->(c)
      `, { id: tx.id, catId: tx.catId });
    }

    if (tx.merId) {
      await runWriteQuery(`
        MATCH (t:Transaction { id: $id }), (m:Merchant { id: $merId })
        MERGE (t)-[:SPENT_AT]->(m)
      `, { id: tx.id, merId: tx.merId });
    }
  }
  console.log('  💸 Transactions created');

  // ─── Goals ────────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (g1:Goal { id: 'goal-001' })
    SET g1.name = 'Dovolená Japonsko', g1.type = 'savings', g1.targetAmount = 80000,
        g1.currentAmount = 35000, g1.deadline = '2024-08-01', g1.riskProfile = 'low'
    MERGE (g2:Goal { id: 'goal-002' })
    SET g2.name = 'Nové auto', g2.type = 'savings', g2.targetAmount = 300000,
        g2.currentAmount = 95000, g2.deadline = '2026-01-01', g2.riskProfile = 'medium'
    MERGE (g3:Goal { id: 'goal-003' })
    SET g3.name = 'Penzijní fond', g3.type = 'investment', g3.targetAmount = 2000000,
        g3.currentAmount = 280000, g3.deadline = '2050-01-01', g3.riskProfile = 'high'
    WITH g1, g2, g3
    MATCH (u:User { id: 'user-001' })
    MERGE (u)-[:CONTRIBUTES_TO]->(g1)
    MERGE (u)-[:CONTRIBUTES_TO]->(g2)
    MERGE (u)-[:CONTRIBUTES_TO]->(g3)
  `);
  console.log('  🎯 Goals created');

  // ─── Budget Plan ──────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (b:BudgetPlan { id: 'budget-2024-02' })
    SET b.month = '2024-02', b.notes = 'Únorový rozpočet'
    WITH b
    MATCH (u:User { id: 'user-001' })
    MERGE (u)-[:FOLLOWS_BUDGET { month: '2024-02', adherence: 0.72 }]->(b)
  `);
  console.log('  📊 Budget plans created');

  console.log('\n✨ Seed complete!\n');
}

async function main(): Promise<void> {
  try {
    await initSchema();
    await seedData();
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
