# 💸 Personal Finance Network

Full-stack aplikace pro správu osobních financí s Neo4j grafovou databází.

## 🏗️ Tech Stack

| Vrstva | Technologie |
|--------|-------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | Next.js API Routes (REST) |
| Databáze | **Neo4j** (grafová DB) |
| Grafy | Recharts |
| Ikony | Lucide React |
| UI | Radix UI primitives |

## 📁 Struktura projektu

```
personal-finance-network/
├── app/
│   ├── api/                    # REST API endpoints
│   │   ├── accounts/           # GET, POST /api/accounts
│   │   ├── cards/              # GET, POST /api/cards
│   │   ├── transactions/       # GET, POST /api/transactions
│   │   ├── goals/              # GET, POST + /[id]/forecast
│   │   ├── budgets/            # GET, POST + /[id]/vs-actual
│   │   ├── analytics/
│   │   │   ├── cashflow/       # Měsíční cashflow
│   │   │   ├── anomalies/      # Detekce podezřelých transakcí
│   │   │   ├── spending-by-category/
│   │   │   ├── spending-flow/  # Sankey/síťová analýza
│   │   │   └── year-in-review/
│   │   └── recommendations/
│   │       ├── savings/        # Doporučení úspor
│   │       └── investment/     # Investiční doporučení
│   ├── (pages)/
│   │   ├── page.tsx            # Dashboard (/)
│   │   ├── transactions/       # Transakce s filtry
│   │   ├── analytics/          # Analýzy + anomálie
│   │   ├── budget/             # Rozpočet vs. skutečnost
│   │   ├── goals/              # Cíle s forecast
│   │   └── recommendations/    # Doporučení (úspory + investice)
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── layout/Sidebar.tsx
│   ├── charts/
│   │   ├── CashflowChart.tsx
│   │   └── CashflowCard.tsx
│   └── ui/
│       ├── KpiCards.tsx
│       ├── BudgetProgress.tsx
│       ├── GoalCards.tsx
│       ├── RecentTransactions.tsx
│       └── AnomalyAlert.tsx
├── lib/
│   ├── neo4j.ts                # Neo4j driver + helper funkce
│   ├── seed.ts                 # Seed script s demo daty
│   └── utils.ts                # Formátovací utility
└── types/index.ts              # TypeScript typy
```

## 🚀 Instalace a spuštění

### 1. Předpoklady

- Node.js 18+
- Neo4j 5.x (lokálně nebo Neo4j Aura cloud)

### 2. Nainstaluj Neo4j

**Možnost A – Neo4j Desktop (doporučeno pro vývoj):**
```bash
# Stáhni z https://neo4j.com/download/
# Vytvoř nový projekt a databázi
# Nastav heslo
```

**Možnost B – Docker:**
```bash
docker run \
  --name neo4j-finance \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password123 \
  -e NEO4J_PLUGINS='["apoc"]' \
  neo4j:5-community
```

**Možnost C – Neo4j Aura (cloud, zdarma):**
```
https://console.neo4j.io → Create free instance
```

### 3. Nastav environment variables

```bash
cp .env.example .env.local
```

Edituj `.env.local`:
```env
# Lokální Neo4j
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password123

# Nebo Neo4j Aura
NEO4J_URI=neo4j+s://xxxxxxxx.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_aura_password
```

### 4. Instaluj závislosti

```bash
npm install
```

### 5. Seedni databázi demo daty

```bash
npm run seed
```

Toto vytvoří:
- 1 uživatele (Jan Novák)
- 4 účty (KB Běžný, KB Spořicí, Fio Investiční, Revolut)
- 2 karty (KB Visa Gold, Revolut Debit)
- ~20 kategorií s hierarchií
- 12 obchodníků (Albert, Costa Coffee, Netflix, ...)
- 32 transakcí (Říjen 2023 – Únor 2026)
- 3 cíle (Japonsko, Auto, Penzijní fond)
- 1 rozpočtový plán

### 6. Spusť aplikaci

```bash
npm run dev
```

Aplikace běží na **http://localhost:3000**

---

## 🗄️ Neo4j datový model

### Grafy entit

```
(User)-[:HAS]->(Account)
(User)-[:OWNS]->(Card)
(Account)-[:LINKED_TO]->(Card)
(User)-[:HAS]->(Category)
(Transaction)-[:FROM]->(Account)
(Transaction)-[:TO]->(Account)          # transfer
(Transaction)-[:SPENT_AT]->(Merchant)
(Transaction)-[:CATEGORIZED_AS]->(Category)  # confidence 0-1
(User)-[:CONTRIBUTES_TO]->(Goal)
(Transaction)-[:CONTRIBUTES_TO]->(Goal)
(User)-[:FOLLOWS_BUDGET]->(BudgetPlan)
(Category)-[:PARENT_OF]->(Category)     # hierarchie
(Merchant)-[:IN_CATEGORY]->(Category)  # pro auto-klasifikaci
```

### Ukázkové Cypher dotazy

**Měsíční cashflow:**
```cypher
MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
WHERE t.date STARTS WITH '2026-02'
OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
RETURN c.name AS category, t.type AS type, sum(t.amount) AS total
ORDER BY total DESC
```

**Anomálie – výdaje nad průměr kategorie:**
```cypher
MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)<-[:FROM]-(t:Transaction)
WHERE t.type = 'expense'
MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
WITH c.name AS cat, avg(t.amount) AS avgAmt, stdev(t.amount) AS stdAmt
MATCH (t2:Transaction)-[:CATEGORIZED_AS]->(c2:Category { name: cat })
WHERE t2.amount > avgAmt + 2 * stdAmt
RETURN t2.id, t2.amount, t2.description, cat, avgAmt
```

**Tok peněz (Sankey):**
```cypher
MATCH (u:User { id: 'user-001' })-[:HAS]->(a:Account)
MATCH (t:Transaction)-[:FROM]->(a)
WHERE t.date STARTS WITH '2026-02'
OPTIONAL MATCH (t)-[:CATEGORIZED_AS]->(c:Category)
OPTIONAL MATCH (t)-[:SPENT_AT]->(m:Merchant)
RETURN a.name AS account, c.name AS category, m.name AS merchant,
       sum(t.amount) AS flow, t.type AS type
```

**Hierarchie kategorií:**
```cypher
MATCH path = (parent:Category)-[:PARENT_OF*]->(child:Category)
WHERE NOT ()-[:PARENT_OF]->(parent)
RETURN parent, child, length(path) AS depth
ORDER BY depth
```

---

## 📡 REST API Reference

### Účty
- `GET /api/accounts` – seznam účtů
- `POST /api/accounts` – vytvořit účet

### Karty
- `GET /api/cards` – seznam karet
- `POST /api/cards` – přidat kartu

### Transakce
- `GET /api/transactions` – seznam s filtry (`?startDate=&endDate=&category=&type=`)
- `POST /api/transactions` – přidat transakci

### Cíle
- `GET /api/goals` – seznam cílů
- `POST /api/goals` – vytvořit cíl
- `GET /api/goals/:id/forecast` – prognóza dosažení cíle

### Rozpočet
- `GET /api/budgets` – seznam rozpočtů
- `POST /api/budgets` – vytvořit rozpočet
- `GET /api/budgets/:id/vs-actual` – plán vs. skutečnost

### Analytika
- `GET /api/analytics/cashflow?month=2026-02` – měsíční cashflow
- `GET /api/analytics/anomalies?threshold=0.7` – podezřelé transakce
- `GET /api/analytics/spending-by-category?months=3` – výdaje dle kategorie
- `GET /api/analytics/spending-flow?month=2026-02` – síťový tok peněz
- `GET /api/analytics/year-in-review?year=2026` – roční přehled

### Doporučení
- `GET /api/recommendations/savings` – doporučení úspor
- `GET /api/recommendations/investment` – investiční doporučení

---

## 🎨 Design systém

Aplikace používá vlastní dark design s:
- Barvy: `#0a0a0f` (bg), `#6c63ff` (accent), `#00d4aa` (success)
- Fonty: Syne (display), DM Sans (body), DM Mono (numbers)
- CSS Variables pro snadnou úpravu tématu

---

## 📊 Příklady API odpovědí

### Cashflow
```json
{
  "month": "2026-02",
  "income": [{ "source": "Plat", "amount": 60000 }],
  "totalIncome": 68000,
  "expenses": [{ "category": "Bydlení", "amount": 15200, "percentage": 47.4 }],
  "totalExpenses": 32100,
  "netCashflow": 35900,
  "savingsRate": 0.528
}
```

### Anomálie
```json
{
  "anomalies": [{
    "transactionId": "tx-012",
    "amount": 45000,
    "anomalyScore": 0.95,
    "reason": "Částka je 3.5x vyšší než průměr v kategorii",
    "recommendation": "Ověř u své banky – může jít o podvod"
  }]
}
```
