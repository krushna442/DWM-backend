# Daily Report Backend

Node.js + Express + MySQL backend for the Daily Report Management System.

---

## Quick Start

### 1. Scaffold project (run once)
```bash
bash setup.sh
```

Or manually:
```bash
mkdir -p daily-report-backend/src/{config,models,controllers,routes,utils,middleware} daily-report-backend/scripts
cd daily-report-backend && npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials
```

### 3. Create tables & seed master data
```bash
npm run bootstrap
```

### 4. Start development server
```bash
npm run dev
```

---

## Database Design

### Table 1: `daily_report`

One row per calendar day. Every one of the 33 metric fields is a **JSON column**, allowing flexible single or multi-entry storage.

| Column | Type | Notes |
|--------|------|-------|
| `id` | CHAR(36) | UUID primary key |
| `report_date` | DATE | Unique — one row per day |
| `month_key` | VARCHAR(7) | `YYYY-MM` — indexed for fast month queries |
| `submitted_by` | TEXT | Name of submitter |
| `submitted_at` | TIMESTAMP | First submission time |
| `updated_at` | TIMESTAMP | Auto-updated on change |
| `f01_accident` … `f33_other_critical_issue` | JSON | All 33 fields |

### Table 2: `master_data`

All dynamic reference lists in one table. Each row = one named list.

| Column | Type | Notes |
|--------|------|-------|
| `id` | INT UNSIGNED | Auto-increment PK |
| `list_key` | VARCHAR(64) | Unique key for the list |
| `items` | JSON | Array of strings or objects |
| `updated_at` | TIMESTAMP | Auto-updated |

**Available list_keys:**

| list_key | items shape | Description |
|----------|------------|-------------|
| `part_types` | `["Front", "Rear", "I/A"]` | Production part types |
| `customers` | `["TML", "ALW", "PNR", ...]` | Customer names |
| `suppliers` | `["Supplier A", ...]` | Supplier names |
| `machines` | `["WELDING LF", ...]` | Machine names |
| `departments` | `["WELDING MANUAL", ...]` | 23 departments |
| `field_owners` | `[{ field, owner_name, owner_email }]` | Owner per field |

---

## API Reference

**Base URL:** `http://localhost:3000`

### Health
```
GET /health
```

---

### Daily Reports

#### Upsert (create or update) a full daily report
```
POST /api/reports
```
Body — send `report_date` plus any fields you want to save:
```json
{
  "report_date": "2025-04-15",
  "submitted_by": "Ravi Kumar",
  "f01_accident": {
    "owner_name": "Arun",
    "owner_email": "arun@plant.com",
    "target": 0,
    "entries": [
      {
        "type": "machine",
        "machine_name": "WELDING LF",
        "probable_cause": "Wire slip",
        "action": "Replaced wire",
        "responsible": "Maintenance",
        "target_date": "2025-04-16"
      }
    ]
  },
  "f03_production": {
    "owner_name": "Suresh",
    "owner_email": "suresh@plant.com",
    "parts": [
      { "part_type": "Front", "target": 120, "actual": 115 },
      { "part_type": "Rear",  "target": 100, "actual": 98  },
      { "part_type": "I/A",   "target": 50,  "actual": 50  }
    ],
    "total_target": 270,
    "total_actual": 263
  }
}
```

#### List reports (paginated)
```
GET /api/reports?page=1&limit=30
```

#### Get report by date
```
GET /api/reports/2025-04-15
```

#### Update a single field
```
PATCH /api/reports/2025-04-15/fields/f03_production
```
Body: the new JSON value for that field only.

#### Delete a report
```
DELETE /api/reports/2025-04-15
```

---

### Analytics

All analytics responses include a `daily_trend` array (one entry per date in the range) so you can render line/bar charts directly.

#### Full monthly analytics — all 33 fields
```
GET /api/analytics/2025-04
```
Returns an `analytics` array with one object per field.

#### Single field analytics for a month
```
GET /api/analytics/2025-04/f01_accident
GET /api/analytics/2025-04/f03_production
GET /api/analytics/2025-04/f15_machine_breakdown
... (any of the 33 field names)
```

#### Custom date range analytics — all 33 fields
```
GET /api/analytics/range?from=2025-04-01&to=2025-04-15
```

**Example response — f01_accident:**
```json
{
  "field": "f01_accident",
  "label": "Accident / Incident / Near Miss",
  "total_incidents": 3,
  "by_machine": [
    { "machine": "WELDING LF", "count": 2 },
    { "machine": "PRESS SHOP", "count": 1 }
  ],
  "by_type": [
    { "type": "machine", "count": 3 },
    { "type": "others",  "count": 0 }
  ],
  "daily_trend": [
    { "date": "2025-04-01", "count": 0 },
    { "date": "2025-04-02", "count": 1 },
    { "date": "2025-04-03", "count": 2 }
  ]
}
```

**Example response — f15_machine_breakdown:**
```json
{
  "field": "f15_machine_breakdown",
  "label": "Machine Breakdown",
  "target_minutes": 30,
  "total_breakdown_minutes": 185,
  "by_machine": [
    { "machine": "WELDING LF",  "count": 3, "total_minutes": 120 },
    { "machine": "PRESS SHOP",  "count": 1, "total_minutes": 65  }
  ],
  "daily_trend": [
    { "date": "2025-04-01", "total_minutes": 0  },
    { "date": "2025-04-02", "total_minutes": 65 }
  ]
}
```

**Analytics summary per field:**

| Field | Key analytics returned |
|-------|----------------------|
| f01 Accident | by_machine counts, by_type, daily trend |
| f02 Customer Rejection | by_customer PPM, daily PPM trend |
| f03 Production | by_part_type target vs actual, cumulative totals |
| f04 Cycle Time | avg front/rear, daily avg vs target |
| f05 Per Man Per Day | daily target vs actual, average actual |
| f06 OT Hours | by_department total hours, daily total |
| f07 OT Cumulative | running total, daily cumulative |
| f08 Dispatch | by_customer (front/rear/ia), daily totals |
| f09 Prod Plan Adherence | avg %, days below target |
| f10 OTIF Adherence | avg %, missed days count |
| f11 Prod Hours Loss | total hours lost, daily trend |
| f12 Line Quality Issue | total issues, daily trend |
| f13 Poor Incoming Material | total qty, daily trend |
| f14 Absenteeism | total person-days, avg per day |
| f15 Machine Breakdown | by_machine (count + minutes), total minutes |
| f16 Unit Consumption | total KVAH, avg daily, daily trend |
| f17 Unit Consumption YTD | running cumulative KVAH |
| f18 Diesel Last Day | total LTR, daily vs target |
| f19 Diesel YTD | running cumulative LTR |
| f20 Power Factor | avg %, days below 99% target |
| f21 Sales | total month lakhs, running cumulative |
| f22 Training Hours | total minutes, days below target |
| f23 Training YTD | running cumulative minutes |
| f24 1st Pass OK | avg %, days below target |
| f25 1st Pass PDI | avg %, days below target |
| f26 Supplier Rejection | by_supplier qty, daily trend |
| f27 PDI Issue | total issues, daily trend |
| f28 Field Complaints | total complaints, daily trend |
| f29 SOP Non-adherence | days with issues, total issue count |
| f30 Fixture Issue | days with issues |
| f31 Pallet/Trolley Issue | days with issues |
| f32 Material Shortage | days with shortage, total description count |
| f33 Other Critical Issue | days with issues, total description count |

---

### Master Data

#### Get all lists
```
GET /api/master
```

#### Get one list
```
GET /api/master/customers
GET /api/master/suppliers
GET /api/master/machines
GET /api/master/departments
GET /api/master/part_types
GET /api/master/field_owners
```

#### Replace entire list
```
PUT /api/master/customers
Body: { "items": ["TML", "ALW", "PNR", "HONDA"] }
```

#### Add one item
```
POST /api/master/customers/items
Body: { "item": "HONDA" }

# For field_owners:
POST /api/master/field_owners/items
Body: { "item": { "field": "f01_accident", "owner_name": "Arun S", "owner_email": "arun@plant.com" } }
```

#### Remove one item
```
DELETE /api/master/customers/items
Body: { "item": "HONDA" }

# For field_owners, pass the field key:
DELETE /api/master/field_owners/items
Body: { "item": "f01_accident" }
```

---

## Project Structure

```
daily-report-backend/
├── scripts/
│   └── bootstrap.js               ← DB creation + table setup + seed data
├── src/
│   ├── config/
│   │   └── db.js                  ← MySQL connection pool
│   ├── controllers/
│   │   ├── dailyReport.controller.js   ← CRUD + analytics handlers
│   │   └── masterData.controller.js    ← Master list handlers
│   ├── middleware/
│   │   └── errorHandler.js        ← Global error + 404 handler
│   ├── models/
│   │   ├── dailyReport.model.js   ← DB queries for daily_report table
│   │   └── masterData.model.js    ← DB queries for master_data table
│   ├── routes/
│   │   ├── analytics.routes.js
│   │   ├── dailyReport.routes.js
│   │   └── masterData.routes.js
│   ├── utils/
│   │   ├── analyticsEngine.js     ← All 33 field analytics functions
│   │   └── response.js            ← ok / error / notFound helpers
│   └── app.js                     ← Express app bootstrap
├── .env.example
├── package.json
├── README.md
└── setup.sh                       ← One-command scaffold script
```
