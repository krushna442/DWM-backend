#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# setup.sh — Run this ONE TIME to scaffold the entire project
# Usage: bash setup.sh
# ─────────────────────────────────────────────────────────────────────────────

PROJECT="daily-report-backend"

echo ""
echo "📁 Creating folder structure for $PROJECT ..."
echo ""

mkdir -p $PROJECT/src/config
mkdir -p $PROJECT/src/models
mkdir -p $PROJECT/src/controllers
mkdir -p $PROJECT/src/routes
mkdir -p $PROJECT/src/utils
mkdir -p $PROJECT/src/middleware
mkdir -p $PROJECT/scripts

echo "✅ Folders created:"
echo ""
echo "$PROJECT/"
echo "├── scripts/"
echo "│   └── bootstrap.js          ← DB setup + seed"
echo "├── src/"
echo "│   ├── config/"
echo "│   │   └── db.js              ← MySQL connection pool"
echo "│   ├── controllers/"
echo "│   │   ├── dailyReport.controller.js"
echo "│   │   └── masterData.controller.js"
echo "│   ├── middleware/"
echo "│   │   └── errorHandler.js"
echo "│   ├── models/"
echo "│   │   ├── dailyReport.model.js"
echo "│   │   └── masterData.model.js"
echo "│   ├── routes/"
echo "│   │   ├── analytics.routes.js"
echo "│   │   ├── dailyReport.routes.js"
echo "│   │   └── masterData.routes.js"
echo "│   ├── utils/"
echo "│   │   ├── analyticsEngine.js ← All 33-field analytics"
echo "│   │   └── response.js        ← Unified JSON response helpers"
echo "│   └── app.js                 ← Express entry point"
echo "├── .env.example"
echo "└── package.json"
echo ""

cd $PROJECT

echo "📦 Initializing npm and installing dependencies..."
npm install

echo ""
echo "✅ Dependencies installed."
echo ""
echo "──────────────────────────────────────────────────────"
echo "  NEXT STEPS:"
echo "──────────────────────────────────────────────────────"
echo "  1. cp .env.example .env"
echo "  2. Edit .env with your MySQL credentials"
echo "  3. npm run bootstrap    ← creates tables + seeds data"
echo "  4. npm run dev          ← start dev server"
echo ""
echo "  API will be available at: http://localhost:3000"
echo "──────────────────────────────────────────────────────"
