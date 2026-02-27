### Hmm jak fungují dotazy a připojení hmm?
HTTP Request
    ↓
API Route (např. /api/analytics/cashflow)
    ↓
runQuery("MATCH (t:Transaction)...", { month: "2026-02" })
    ↓
getDriver() → připojení k Neo4j (bolt://localhost:7687)
    ↓
session.run(cypher, params) → Neo4j vrátí záznamy
    ↓
toNativeType() → převede Neo4j typy na plain JS
    ↓
return [{ month: "2026-02", income: 68000, ... }]
    ↓
NextResponse.json({ data: [...] })
    ↓
Frontend zobrazí data

## Takhle nějak, zjednodušeně

## Struktura databáze 
# Uzly
•	User – uživatel (Jan Novák)
•	Account – bankovní účet (Běžný účet, Revolut...)
•	Transaction – transakce (příjem, výdaj, převod)
•	Category – kategorie výdajů (Jídlo, Bydlení, Transport...)
•	Merchant – obchodník (Albert, Netflix, Bolt...)
•	Goal – finanční cíl (Dovolená Japonsko, Penzijní fond...)
•	BudgetPlan – měsíční rozpočet
# Vztahy
•	(User)-[:HAS]->(Account) – uživatel vlastní účet
•	(Transaction)-[:FROM]->(Account) – transakce patří k účtu
•	(Transaction)-[:CATEGORIZED_AS]->(Category) – transakce má kategorii
•	(Transaction)-[:SPENT_AT]->(Merchant) – transakce proběhla u obchodníka
•	(User)-[:CONTRIBUTES_TO]->(Goal) – uživatel přispívá na cíl
•	(Category)-[:PARENT_OF]->(Category) – hierarchie kategorií




## Cca struktura projektu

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

## Jak fungují endpointy???
GET /api/analytics/cashflow: Příjmy, výdaje a cashflow za daný měsíc
GET /api/analytics/cashflow-trend: Cashflow za posledních N měsíců pro graf
GET /api/analytics/spending-by-category: Výdaje dle kategorií + srovnání s minulým měsícem
GET /api/analytics/anomalies: Detekce podezřelých transakcí
GET /api/analytics/year-in-review: Roční přehled po měsících
GET /api/analytics/spending-flow: Sankey diagram toků peněz
GET /api/budgets: Seznam rozpočtů
GET /api/budgets/[id]/vs-actual: Plán vs. skutečnost pro daný rozpočet
GET /api/transactions: Seznam transakcí s filtry
GET /api/goals: Finanční cíle s progress
GET /api/goals/[id]/forecast: Prognóza dosažení cíle
GET /api/accounts: Přehled účtů a zůstatků
GET /api/recommendations/savings: Doporučení úspor (předplatná, vzory)
GET /api/recommendations/investment: Investiční doporučení

## Příklad = Komponenty na dashboardu
KpiCards (Server Component)
4 karty s příjmy, výdaji, cashflow a mírou úspor. Volá /api/analytics/cashflow.
CashflowCard + CashflowChart (Server + Client Component)
Graf cashflow za posledních 5 měsíců. CashflowChart je client komponenta (používá useEffect a useState pro fetch dat).
BudgetProgress (Server Component)
Sloupcový přehled kategorií – plán vs. skutečnost. Volá /api/budgets/budget-2026-02/vs-actual.
GoalCards (Server Component)
Progress bary finančních cílů. Volá /api/goals.
RecentTransactions (Client Component)
Posledních 6 transakcí s kategoriemi. Používá useEffect pro fetch.
AnomalyAlert (Server Component)
Varování při detekci anomálií. Volá /api/analytics/anomalies.



## Instalace a spuštění

### 1. Předpoklady

- Node.js 18+
- Neo4j 5.x

### 2. Nainstaluj Neo4j

**Možnost Docker:**
```bash
docker run \
  --name neo4j-finance \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password123 \
  -e NEO4J_PLUGINS='["apoc"]' \
  neo4j:5-community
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
### 6. Spusť aplikaci

```bash
npm run dev
```

Aplikace běží na **http://localhost:3000**