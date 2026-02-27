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

async function clearData(): Promise<void> {
  console.log('\n🗑️  Clearing existing data...');
  const driver = getDriver();
  const session = driver.session();
  try {
    await session.run('MATCH (n) DETACH DELETE n');
    console.log('  ✅ All nodes and relationships deleted');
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
        u.createdAt = '2025-01-01T00:00:00Z',
        u.currency = 'CZK'
  `);
  console.log('  👤 User created');

  // ─── Accounts ─────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (a1:Account { id: 'acc-001' })
    SET a1.name = 'Běžný účet', a1.type = 'checking', a1.balance = 155900,
        a1.bank = 'Komerční banka', a1.createdAt = '2025-01-01T00:00:00Z'
    MERGE (a2:Account { id: 'acc-002' })
    SET a2.name = 'Spořicí účet', a2.type = 'savings', a2.balance = 280000,
        a2.bank = 'Komerční banka', a2.createdAt = '2025-01-01T00:00:00Z'
    MERGE (a3:Account { id: 'acc-003' })
    SET a3.name = 'Investiční účet', a3.type = 'investment', a3.balance = 95000,
        a3.bank = 'Fio banka', a3.createdAt = '2025-06-01T00:00:00Z'
    MERGE (a4:Account { id: 'acc-004' })
    SET a4.name = 'Revolut', a4.type = 'checking', a4.balance = 12500,
        a4.bank = 'Revolut', a4.createdAt = '2025-03-01T00:00:00Z'
  `);
  await runWriteQuery(`
    MATCH (u:User { id: 'user-001' }),
          (a1:Account { id: 'acc-001' }), (a2:Account { id: 'acc-002' }),
          (a3:Account { id: 'acc-003' }), (a4:Account { id: 'acc-004' })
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
    MATCH (u:User { id: 'user-001' }),
          (a1:Account { id: 'acc-001' }), (a4:Account { id: 'acc-004' })
    MERGE (u)-[:OWNS]->(c1)
    MERGE (u)-[:OWNS]->(c2)
    MERGE (a1)-[:LINKED_TO]->(c1)
    MERGE (a4)-[:LINKED_TO]->(c2)
  `);
  console.log('  💳 Cards created');

  // ─── Categories ───────────────────────────────────────────────────────────
  const categories = [
    { id: 'cat-income',            name: 'Příjmy',           type: 'income',  color: '#00d4aa', budget: null, parentId: null },
    { id: 'cat-salary',            name: 'Plat',             type: 'income',  color: '#00d4aa', budget: null, parentId: 'cat-income' },
    { id: 'cat-freelance',         name: 'Freelance',        type: 'income',  color: '#10b981', budget: null, parentId: 'cat-income' },
    { id: 'cat-investment-income', name: 'Investice výnosy', type: 'income',  color: '#059669', budget: null, parentId: 'cat-income' },
    { id: 'cat-housing',           name: 'Bydlení',          type: 'expense', color: '#6c63ff', budget: 16000, parentId: null },
    { id: 'cat-food',              name: 'Jídlo',            type: 'expense', color: '#f59e0b', budget: 10000, parentId: null },
    { id: 'cat-transport',         name: 'Transport',        type: 'expense', color: '#3b82f6', budget: 4000,  parentId: null },
    { id: 'cat-entertainment',     name: 'Zábava',           type: 'expense', color: '#ec4899', budget: 5000,  parentId: null },
    { id: 'cat-health',            name: 'Zdraví',           type: 'expense', color: '#10b981', budget: 3000,  parentId: null },
    { id: 'cat-shopping',          name: 'Nákupy',           type: 'expense', color: '#8b5cf6', budget: 5000,  parentId: null },
    { id: 'cat-travel',            name: 'Cestování',        type: 'expense', color: '#06b6d4', budget: 8000,  parentId: null },
    { id: 'cat-education',         name: 'Vzdělání',         type: 'expense', color: '#0ea5e9', budget: 2000,  parentId: null },
    { id: 'cat-rent',              name: 'Nájem',            type: 'expense', color: '#7c74ff', budget: null, parentId: 'cat-housing' },
    { id: 'cat-utilities',         name: 'Energie',          type: 'expense', color: '#8b83ff', budget: null, parentId: 'cat-housing' },
    { id: 'cat-groceries',         name: 'Potraviny',        type: 'expense', color: '#fbbf24', budget: null, parentId: 'cat-food' },
    { id: 'cat-restaurants',       name: 'Restaurace',       type: 'expense', color: '#f97316', budget: null, parentId: 'cat-food' },
    { id: 'cat-coffee',            name: 'Kavárny',          type: 'expense', color: '#ea580c', budget: null, parentId: 'cat-food' },
    { id: 'cat-publicTransport',   name: 'MHD / Vlak',       type: 'expense', color: '#60a5fa', budget: null, parentId: 'cat-transport' },
    { id: 'cat-car',               name: 'Auto',             type: 'expense', color: '#2563eb', budget: null, parentId: 'cat-transport' },
    { id: 'cat-streaming',         name: 'Streaming',        type: 'expense', color: '#db2777', budget: null, parentId: 'cat-entertainment' },
    { id: 'cat-games',             name: 'Hry',              type: 'expense', color: '#be185d', budget: null, parentId: 'cat-entertainment' },
  ];

  for (const cat of categories) {
    await runWriteQuery(`
      MERGE (c:Category { id: $id })
      SET c.name = $name, c.type = $type, c.color = $color, c.budget = $budget
      WITH c
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:HAS]->(c)
    `, { id: cat.id, name: cat.name, type: cat.type, color: cat.color, budget: cat.budget });
  }
  for (const cat of categories.filter(c => c.parentId)) {
    await runWriteQuery(`
      MATCH (parent:Category { id: $parentId }), (child:Category { id: $childId })
      MERGE (parent)-[:PARENT_OF]->(child)
    `, { parentId: cat.parentId!, childId: cat.id });
  }
  console.log('  🏷️  Categories created');

  // ─── Merchants ────────────────────────────────────────────────────────────
  const merchants = [
    { id: 'mer-001', name: 'Albert Supermarket', category: '5411', city: 'Praha', country: 'CZ', avg: 650  },
    { id: 'mer-002', name: 'Billa',              category: '5411', city: 'Praha', country: 'CZ', avg: 580  },
    { id: 'mer-003', name: 'Costa Coffee',       category: '5812', city: 'Praha', country: 'CZ', avg: 120  },
    { id: 'mer-004', name: 'Starbucks',          category: '5812', city: 'Praha', country: 'CZ', avg: 145  },
    { id: 'mer-005', name: "McDonald's",         category: '5812', city: 'Praha', country: 'CZ', avg: 180  },
    { id: 'mer-006', name: 'Bolt',               category: '4111', city: 'Praha', country: 'CZ', avg: 220  },
    { id: 'mer-007', name: 'ČSAD / RegioJet',   category: '4131', city: 'Praha', country: 'CZ', avg: 350  },
    { id: 'mer-008', name: 'Netflix',            category: '7812', city: null,    country: 'US', avg: 199  },
    { id: 'mer-009', name: 'Spotify',            category: '7929', city: null,    country: 'SE', avg: 149  },
    { id: 'mer-010', name: 'Disney+',            category: '7812', city: null,    country: 'US', avg: 150  },
    { id: 'mer-011', name: 'Alza.cz',            category: '5734', city: 'Praha', country: 'CZ', avg: 2500 },
    { id: 'mer-012', name: 'Gym Pro',            category: '7997', city: 'Praha', country: 'CZ', avg: 900  },
    { id: 'mer-013', name: 'Tesco',              category: '5411', city: 'Praha', country: 'CZ', avg: 720  },
    { id: 'mer-014', name: 'Kaufland',           category: '5411', city: 'Praha', country: 'CZ', avg: 890  },
    { id: 'mer-015', name: 'DPP Praha',          category: '4111', city: 'Praha', country: 'CZ', avg: 310  },
    { id: 'mer-016', name: 'Lékárna Dr.Max',     category: '5912', city: 'Praha', country: 'CZ', avg: 450  },
    { id: 'mer-017', name: 'Datart',             category: '5734', city: 'Praha', country: 'CZ', avg: 3200 },
    { id: 'mer-018', name: 'H&M',                category: '5651', city: 'Praha', country: 'CZ', avg: 1200 },
    { id: 'mer-019', name: 'Knihy Dobrovský',    category: '5942', city: 'Praha', country: 'CZ', avg: 350  },
    { id: 'mer-020', name: 'Udemy',              category: '8299', city: null,    country: 'US', avg: 399  },
  ];

  for (const m of merchants) {
    await runWriteQuery(`
      MERGE (m:Merchant { id: $id })
      SET m.name = $name, m.category = $category,
          m.locationCity = $city, m.locationCountry = $country,
          m.avgTransactionSize = $avg
    `, m);
  }

  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-001','mer-002','mer-013','mer-014'] WITH m MATCH (c:Category { id: 'cat-groceries' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-005'] WITH m MATCH (c:Category { id: 'cat-restaurants' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-003','mer-004'] WITH m MATCH (c:Category { id: 'cat-coffee' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-006','mer-015'] WITH m MATCH (c:Category { id: 'cat-transport' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant { id: 'mer-007' }) WITH m MATCH (c:Category { id: 'cat-publicTransport' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-008','mer-009','mer-010'] WITH m MATCH (c:Category { id: 'cat-streaming' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-011','mer-017','mer-018'] WITH m MATCH (c:Category { id: 'cat-shopping' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant { id: 'mer-012' }) WITH m MATCH (c:Category { id: 'cat-health' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant { id: 'mer-016' }) WITH m MATCH (c:Category { id: 'cat-health' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  await runWriteQuery(`MATCH (m:Merchant) WHERE m.id IN ['mer-019','mer-020'] WITH m MATCH (c:Category { id: 'cat-education' }) MERGE (m)-[:IN_CATEGORY]->(c)`);
  console.log('  🏪 Merchants created');

  // ─── Transactions – 6 měsíců (2025-09 → 2026-02) ─────────────────────────
  type Tx = {
    id: string; date: string; amount: number; desc: string;
    type: string; status: string; accId: string;
    catId: string | null; merId?: string;
  };

  const txns: Tx[] = [

    // ════════════════════════════════════════════════════════════
    // ÚNOR 2026 – aktuální měsíc
    // ════════════════════════════════════════════════════════════
    { id: 'tx-001', date: '2026-02-01', amount: 60000, desc: 'Plat únor 2026',          type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-002', date: '2026-02-10', amount: 8000,  desc: 'Freelance projekt',        type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-freelance' },
    // Bydlení
    { id: 'tx-003', date: '2026-02-01', amount: 12000, desc: 'Nájem únor',               type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-004', date: '2026-02-24', amount: 3200,  desc: 'Energie únor',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-005', date: '2026-02-02', amount: 1850,  desc: 'Albert - týdenní nákup',   type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-006', date: '2026-02-05', amount: 940,   desc: 'Billa potraviny',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-002' },
    { id: 'tx-007', date: '2026-02-09', amount: 1200,  desc: 'Kaufland velký nákup',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-014' },
    { id: 'tx-008', date: '2026-02-06', amount: 120,   desc: 'Costa Coffee pondělí',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-003' },
    { id: 'tx-009', date: '2026-02-13', amount: 120,   desc: 'Costa Coffee pondělí',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-003' },
    { id: 'tx-010', date: '2026-02-17', amount: 145,   desc: 'Starbucks s kolegy',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-004' },
    { id: 'tx-011', date: '2026-02-18', amount: 1200,  desc: 'Restaurace U Fleků',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    { id: 'tx-012', date: '2026-02-19', amount: 180,   desc: "McDonald's oběd",          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-005' },
    // Transport
    { id: 'tx-013', date: '2026-02-03', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-014', date: '2026-02-12', amount: 220,   desc: 'Bolt - taxi centrum',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    { id: 'tx-015', date: '2026-02-16', amount: 350,   desc: 'RegioJet Praha-Brno',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-007' },
    // Zábava
    { id: 'tx-016', date: '2026-02-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-017', date: '2026-02-09', amount: 149,   desc: 'Spotify Premium',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-018', date: '2026-02-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-019', date: '2026-02-21', amount: 890,   desc: 'Kino + večeře',            type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-020', date: '2026-02-15', amount: 900,   desc: 'Gym Pro - členství',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-021', date: '2026-02-20', amount: 450,   desc: 'Lékárna - vitamíny',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-016' },
    // Nákupy
    { id: 'tx-022', date: '2026-02-14', amount: 45000, desc: 'Nákup - neznámý',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping' },
    { id: 'tx-023', date: '2026-02-20', amount: 2800,  desc: 'Alza.cz - sluchátka',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-011' },
    { id: 'tx-024', date: '2026-02-22', amount: 1400,  desc: 'H&M - jarní oblečení',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-018' },
    // Vzdělání
    { id: 'tx-025', date: '2026-02-11', amount: 399,   desc: 'Udemy - Next.js kurz',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-020' },
    { id: 'tx-026', date: '2026-02-23', amount: 350,   desc: 'Knihy - programování',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-019' },
    // Transfer
    { id: 'tx-027', date: '2026-02-28', amount: 10000, desc: 'Přesun na spoření',        type: 'transfer', status: 'completed', accId: 'acc-001', catId: null },

    // ════════════════════════════════════════════════════════════
    // LEDEN 2026
    // ════════════════════════════════════════════════════════════
    { id: 'tx-028', date: '2026-01-01', amount: 60000, desc: 'Plat leden 2026',          type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-029', date: '2026-01-15', amount: 5000,  desc: 'Freelance logo design',    type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-freelance' },
    // Bydlení
    { id: 'tx-030', date: '2026-01-01', amount: 12000, desc: 'Nájem leden',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-031', date: '2026-01-25', amount: 3200,  desc: 'Energie leden',            type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-032', date: '2026-01-03', amount: 1650,  desc: 'Albert potraviny',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-033', date: '2026-01-10', amount: 1100,  desc: 'Billa velký nákup',        type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-002' },
    { id: 'tx-034', date: '2026-01-17', amount: 980,   desc: 'Tesco nákup',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-013' },
    { id: 'tx-035', date: '2026-01-07', amount: 120,   desc: 'Costa Coffee',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-003' },
    { id: 'tx-036', date: '2026-01-20', amount: 1800,  desc: 'Restaurace výlet',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    { id: 'tx-037', date: '2026-01-28', amount: 320,   desc: 'Oběd v centru',            type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-005' },
    // Transport
    { id: 'tx-038', date: '2026-01-02', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-039', date: '2026-01-14', amount: 440,   desc: 'Bolt - taxi letiště',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    // Zábava
    { id: 'tx-040', date: '2026-01-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-041', date: '2026-01-09', amount: 149,   desc: 'Spotify',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-042', date: '2026-01-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-043', date: '2026-01-25', amount: 650,   desc: 'Steam - hry výprodej',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-044', date: '2026-01-15', amount: 900,   desc: 'Gym Pro',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-045', date: '2026-01-22', amount: 1200,  desc: 'Zubař - kontrola',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health' },
    // Nákupy
    { id: 'tx-046', date: '2026-01-18', amount: 3200,  desc: 'Datart - monitor',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-017' },
    { id: 'tx-047', date: '2026-01-26', amount: 1200,  desc: 'H&M oblečení',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-018' },
    // Vzdělání
    { id: 'tx-048', date: '2026-01-12', amount: 399,   desc: 'Udemy - TypeScript',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-020' },

    // ════════════════════════════════════════════════════════════
    // PROSINEC 2025
    // ════════════════════════════════════════════════════════════
    { id: 'tx-049', date: '2025-12-01', amount: 60000, desc: 'Plat prosinec 2025',       type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-050', date: '2025-12-20', amount: 12000, desc: 'Vánoční bonus',             type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    // Bydlení
    { id: 'tx-051', date: '2025-12-01', amount: 12000, desc: 'Nájem prosinec',           type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-052', date: '2025-12-20', amount: 3800,  desc: 'Energie prosinec',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-053', date: '2025-12-03', amount: 2100,  desc: 'Kaufland vánoční nákup',   type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-014' },
    { id: 'tx-054', date: '2025-12-10', amount: 1400,  desc: 'Albert potraviny',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-055', date: '2025-12-24', amount: 3500,  desc: 'Štědrovečerní večeře',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    { id: 'tx-056', date: '2025-12-26', amount: 1800,  desc: 'Sváteční obědy',           type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    // Transport
    { id: 'tx-057', date: '2025-12-02', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-058', date: '2025-12-23', amount: 680,   desc: 'Bolt - taxi Vánoce',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    // Zábava
    { id: 'tx-059', date: '2025-12-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-060', date: '2025-12-09', amount: 149,   desc: 'Spotify',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-061', date: '2025-12-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-062', date: '2025-12-27', amount: 1200,  desc: 'Vánoční koncert',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-063', date: '2025-12-15', amount: 900,   desc: 'Gym Pro',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    // Nákupy
    { id: 'tx-064', date: '2025-12-12', amount: 8500,  desc: 'Alza - vánoční dárky',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-011' },
    { id: 'tx-065', date: '2025-12-15', amount: 3200,  desc: 'H&M dárky',                type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-018' },
    // Cestování
    { id: 'tx-066', date: '2025-12-27', amount: 15000, desc: 'Lyžování - Krkonoše',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-travel' },
    { id: 'tx-067', date: '2025-12-28', amount: 2800,  desc: 'Hotel Krkonoše',           type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-travel' },

    // ════════════════════════════════════════════════════════════
    // LISTOPAD 2025
    // ════════════════════════════════════════════════════════════
    { id: 'tx-068', date: '2025-11-01', amount: 60000, desc: 'Plat listopad 2025',       type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    // Bydlení
    { id: 'tx-069', date: '2025-11-01', amount: 12000, desc: 'Nájem listopad',           type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-070', date: '2025-11-25', amount: 3200,  desc: 'Energie listopad',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-071', date: '2025-11-04', amount: 1750,  desc: 'Albert potraviny',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-072', date: '2025-11-11', amount: 920,   desc: 'Billa nákup',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-002' },
    { id: 'tx-073', date: '2025-11-18', amount: 1100,  desc: 'Kaufland potraviny',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-014' },
    { id: 'tx-074', date: '2025-11-08', amount: 120,   desc: 'Costa Coffee',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-003' },
    { id: 'tx-075', date: '2025-11-22', amount: 950,   desc: 'Restaurace narozeniny',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    // Transport
    { id: 'tx-076', date: '2025-11-03', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-077', date: '2025-11-19', amount: 350,   desc: 'RegioJet - Brno',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-007' },
    // Zábava
    { id: 'tx-078', date: '2025-11-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-079', date: '2025-11-09', amount: 149,   desc: 'Spotify',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-080', date: '2025-11-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-081', date: '2025-11-29', amount: 480,   desc: 'Divadlo',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-082', date: '2025-11-15', amount: 900,   desc: 'Gym Pro',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-083', date: '2025-11-20', amount: 680,   desc: 'Lékař - specialista',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health' },
    // Nákupy
    { id: 'tx-084', date: '2025-11-11', amount: 2500,  desc: 'Alza - klávesnice myš',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-011' },
    { id: 'tx-085', date: '2025-11-28', amount: 3400,  desc: 'Black Friday - Datart',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-017' },
    // Vzdělání
    { id: 'tx-086', date: '2025-11-05', amount: 680,   desc: 'Knihy - architektura SW',  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-019' },

    // ════════════════════════════════════════════════════════════
    // ŘÍJEN 2025
    // ════════════════════════════════════════════════════════════
    { id: 'tx-087', date: '2025-10-01', amount: 60000, desc: 'Plat říjen 2025',          type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-088', date: '2025-10-20', amount: 15000, desc: 'Freelance web projekt',    type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-freelance' },
    // Bydlení
    { id: 'tx-089', date: '2025-10-01', amount: 12000, desc: 'Nájem říjen',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-090', date: '2025-10-22', amount: 2900,  desc: 'Energie říjen',            type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-091', date: '2025-10-15', amount: 1800,  desc: 'Oprava pračky',            type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-092', date: '2025-10-02', amount: 1600,  desc: 'Albert potraviny',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-093', date: '2025-10-09', amount: 880,   desc: 'Billa nákup',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-002' },
    { id: 'tx-094', date: '2025-10-16', amount: 1300,  desc: 'Kaufland potraviny',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-014' },
    { id: 'tx-095', date: '2025-10-06', amount: 120,   desc: 'Costa Coffee',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-003' },
    { id: 'tx-096', date: '2025-10-24', amount: 2200,  desc: 'Narozeninová večeře',      type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    // Transport
    { id: 'tx-097', date: '2025-10-01', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-098', date: '2025-10-10', amount: 260,   desc: 'Bolt taxi',                type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    // Zábava
    { id: 'tx-099', date: '2025-10-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-100', date: '2025-10-09', amount: 149,   desc: 'Spotify',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-101', date: '2025-10-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-102', date: '2025-10-18', amount: 1500,  desc: 'Sportovní událost lístky', type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-103', date: '2025-10-15', amount: 900,   desc: 'Gym Pro',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-104', date: '2025-10-28', amount: 320,   desc: 'Lékárna',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-016' },
    // Nákupy
    { id: 'tx-105', date: '2025-10-05', amount: 1500,  desc: 'H&M podzimní oblečení',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-018' },
    // Cestování
    { id: 'tx-106', date: '2025-10-11', amount: 8500,  desc: 'Víkend Vídeň - hotel',     type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-travel' },
    { id: 'tx-107', date: '2025-10-12', amount: 2200,  desc: 'Vídeň - výdaje',           type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-travel' },

    // ════════════════════════════════════════════════════════════
    // ZÁŘÍ 2025
    // ════════════════════════════════════════════════════════════
    { id: 'tx-108', date: '2025-09-01', amount: 60000, desc: 'Plat září 2025',           type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-salary' },
    { id: 'tx-109', date: '2025-09-10', amount: 8000,  desc: 'Freelance - landing page', type: 'income',   status: 'completed', accId: 'acc-001', catId: 'cat-freelance' },
    // Bydlení
    { id: 'tx-110', date: '2025-09-01', amount: 12000, desc: 'Nájem září',               type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    { id: 'tx-111', date: '2025-09-20', amount: 2600,  desc: 'Energie září',             type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-housing' },
    // Jídlo
    { id: 'tx-112', date: '2025-09-03', amount: 1500,  desc: 'Albert potraviny',         type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-001' },
    { id: 'tx-113', date: '2025-09-11', amount: 860,   desc: 'Billa nákup',              type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-002' },
    { id: 'tx-114', date: '2025-09-18', amount: 1050,  desc: 'Tesco potraviny',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-013' },
    { id: 'tx-115', date: '2025-09-05', amount: 145,   desc: 'Starbucks',                type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food', merId: 'mer-004' },
    { id: 'tx-116', date: '2025-09-15', amount: 1400,  desc: 'Restaurace oběd + večeře', type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-food' },
    // Transport
    { id: 'tx-117', date: '2025-09-01', amount: 310,   desc: 'DPP - měsíční lístek',    type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-015' },
    { id: 'tx-118', date: '2025-09-22', amount: 180,   desc: 'Bolt taxi',                type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-transport', merId: 'mer-006' },
    // Zábava
    { id: 'tx-119', date: '2025-09-08', amount: 199,   desc: 'Netflix',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-008' },
    { id: 'tx-120', date: '2025-09-09', amount: 149,   desc: 'Spotify',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-009' },
    { id: 'tx-121', date: '2025-09-10', amount: 150,   desc: 'Disney+',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment', merId: 'mer-010' },
    { id: 'tx-122', date: '2025-09-20', amount: 760,   desc: 'Festival lístky',          type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-entertainment' },
    // Zdraví
    { id: 'tx-123', date: '2025-09-15', amount: 900,   desc: 'Gym Pro',                  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-012' },
    { id: 'tx-124', date: '2025-09-25', amount: 550,   desc: 'Lékárna - doplňky',        type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-health', merId: 'mer-016' },
    // Nákupy
    { id: 'tx-125', date: '2025-09-08', amount: 4200,  desc: 'Alza - telefon příslušenství', type: 'expense', status: 'completed', accId: 'acc-001', catId: 'cat-shopping', merId: 'mer-011' },
    // Vzdělání
    { id: 'tx-126', date: '2025-09-03', amount: 399,   desc: 'Udemy - React kurz',       type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-020' },
    { id: 'tx-127', date: '2025-09-14', amount: 450,   desc: 'Knihy - design patterns',  type: 'expense',  status: 'completed', accId: 'acc-001', catId: 'cat-education', merId: 'mer-019' },
  ];

  for (const tx of txns) {
    await runWriteQuery(`
      MERGE (t:Transaction { id: $id })
      SET t.date = $date, t.amount = $amount, t.description = $desc,
          t.type = $type, t.status = $status
      WITH t
      MATCH (a:Account { id: $accId })
      MERGE (t)-[:FROM]->(a)
    `, { id: tx.id, date: tx.date, amount: tx.amount, desc: tx.desc, type: tx.type, status: tx.status, accId: tx.accId });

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
  console.log(`  💸 Transactions created (${txns.length} transactions, 6 months)`);

  // ─── Goals ────────────────────────────────────────────────────────────────
  await runWriteQuery(`
    MERGE (g1:Goal { id: 'goal-001' })
    SET g1.name = 'Dovolená Japonsko', g1.type = 'savings',
        g1.targetAmount = 80000, g1.currentAmount = 35000,
        g1.deadline = '2026-08-01', g1.riskProfile = 'low'
    MERGE (g2:Goal { id: 'goal-002' })
    SET g2.name = 'Nové auto', g2.type = 'savings',
        g2.targetAmount = 300000, g2.currentAmount = 95000,
        g2.deadline = '2027-01-01', g2.riskProfile = 'medium'
    MERGE (g3:Goal { id: 'goal-003' })
    SET g3.name = 'Penzijní fond', g3.type = 'investment',
        g3.targetAmount = 2000000, g3.currentAmount = 280000,
        g3.deadline = '2050-01-01', g3.riskProfile = 'high'
    WITH g1, g2, g3
    MATCH (u:User { id: 'user-001' })
    MERGE (u)-[:CONTRIBUTES_TO]->(g1)
    MERGE (u)-[:CONTRIBUTES_TO]->(g2)
    MERGE (u)-[:CONTRIBUTES_TO]->(g3)
  `);

  await runWriteQuery(`
    MATCH (t:Transaction) WHERE t.id IN ['tx-027']
    MATCH (g:Goal { id: 'goal-001' })
    MERGE (t)-[:CONTRIBUTES_TO]->(g)
  `);
  console.log('  🎯 Goals created');

  // ─── Budget Plans ─────────────────────────────────────────────────────────
  const budgetMonths = ['2026-02', '2026-01', '2025-12', '2025-11', '2025-10', '2025-09'];
  for (const month of budgetMonths) {
    await runWriteQuery(`
      MERGE (b:BudgetPlan { id: $id })
      SET b.month = $month, b.notes = $notes
      WITH b
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:FOLLOWS_BUDGET { month: $month, adherence: $adherence }]->(b)
    `, {
      id: `budget-${month}`,
      month,
      notes: `Rozpočet ${month}`,
      adherence: month === '2026-02' ? 0.72 : 0.85,
    });
  }
  console.log('  📊 Budget plans created (6 months)');

  // ─── Recommendations ──────────────────────────────────────────────────────
  // Savings recommendations
  const savingsRecs = [
    {
      id: 'rec-001',
      type: 'savings',
      category: 'streaming',
      title: 'Streaming služby',
      suggestion: 'Máš 3 streaming služby (Netflix, Spotify, Disney+). Zvažuj zrušení jedné nebo více.',
      potentialSavings: 200,
      priority: 'high',
      icon: '📺',
      currentSpending: 498,
    },
    {
      id: 'rec-002',
      type: 'savings',
      category: 'food',
      title: 'Kavárny',
      suggestion: 'Nákup kávovaru za 5 000 Kč se vrátí za 4 měsíce při současném utrácení v kavárnách.',
      potentialSavings: 230,
      priority: 'medium',
      icon: '☕',
      currentSpending: 385,
    },
    {
      id: 'rec-003',
      type: 'savings',
      category: 'shopping',
      title: 'Nákupy',
      suggestion: 'Průměrně utrácíš o 12 800 Kč více za nákupy než je tvůj rozpočet (5 000 Kč). Zkus nastavit týdenní limit.',
      potentialSavings: 8960,
      priority: 'high',
      icon: '🛍️',
      currentSpending: 17800,
    },
    {
      id: 'rec-004',
      type: 'savings',
      category: 'transport',
      title: 'Transport',
      suggestion: 'Bolt taxi tvoří velkou část transportních výdajů. Kombinace MHD + občasný Bolt ušetří cca 500 Kč měsíčně.',
      potentialSavings: 500,
      priority: 'low',
      icon: '🚌',
      currentSpending: 1050,
    },
  ];

  for (const rec of savingsRecs) {
    await runWriteQuery(`
      MERGE (r:Recommendation { id: $id })
      SET r.type = $type,
          r.category = $category,
          r.title = $title,
          r.suggestion = $suggestion,
          r.potentialSavings = $potentialSavings,
          r.priority = $priority,
          r.icon = $icon,
          r.currentSpending = $currentSpending,
          r.updatedAt = '2026-02-01'
      WITH r
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:HAS_RECOMMENDATION]->(r)
    `, rec);
  }

  // Investment recommendations
  const investmentRecs = [
    {
      id: 'rec-inv-001',
      type: 'investment',
      asset: 'Indexový fond S&P 500',
      expectedReturn: 0.10,
      risk: 'medium',
      reason: 'Diverzifikovaná expozice na 500 největších US společností. Průměrný roční výnos ~10% za posledních 30 let.',
      minimumAmount: 1000,
      timeHorizon: '5–20 let',
      icon: '📈',
    },
    {
      id: 'rec-inv-002',
      type: 'investment',
      asset: 'ETF – Emerging Markets',
      expectedReturn: 0.13,
      risk: 'high',
      reason: 'Vysoký potenciál v rozvíjejících se trzích Asie a Latinské Ameriky. Vhodné pro odvážnější investory.',
      minimumAmount: 500,
      timeHorizon: '7+ let',
      icon: '🌏',
    },
    {
      id: 'rec-inv-003',
      type: 'investment',
      asset: 'Státní dluhopisy ČR',
      expectedReturn: 0.055,
      risk: 'low',
      reason: 'Bezpečná konzervativní investice garantovaná státem. Vhodná pro krátkodobé úspory.',
      minimumAmount: 5000,
      timeHorizon: '1–3 roky',
      icon: '🏛️',
    },
    {
      id: 'rec-inv-004',
      type: 'investment',
      asset: 'Penzijní připojištění (III. pilíř)',
      expectedReturn: 0.04,
      risk: 'low',
      reason: 'Státní příspěvek 340 Kč/měsíc + daňové úlevy až 48 000 Kč ročně. Povinné pro maximální využití.',
      minimumAmount: 300,
      timeHorizon: '20+ let',
      icon: '🏦',
    },
  ];

  for (const rec of investmentRecs) {
    await runWriteQuery(`
      MERGE (r:Recommendation { id: $id })
      SET r.type = $type,
          r.asset = $asset,
          r.expectedReturn = $expectedReturn,
          r.risk = $risk,
          r.reason = $reason,
          r.minimumAmount = $minimumAmount,
          r.timeHorizon = $timeHorizon,
          r.icon = $icon,
          r.updatedAt = '2026-02-01'
      WITH r
      MATCH (u:User { id: 'user-001' })
      MERGE (u)-[:HAS_RECOMMENDATION]->(r)
    `, rec);
  }
  console.log('  💡 Recommendations created (4 savings + 4 investment)');

  console.log('\n✨ Seed complete!\n');
  console.log('📋 Summary:');
  console.log('   • 1 user, 4 accounts, 2 cards');
  console.log('   • 21 categories (8 top-level with budgets)');
  console.log('   • 20 merchants');
  console.log(`  • ${txns.length} transactions across 6 months (2025-09 → 2026-02)`);
  console.log('   • 3 goals');
  console.log('   • 8 recommendations (4 savings + 4 investment)');
  console.log('   • 6 budget plans');
  console.log('\n💡 Make sure app/page.tsx has: const DATA_MONTH = \'2026-02\'');
}

async function main(): Promise<void> {
  try {
    await initSchema();
    await clearData();
    await seedData();
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();