# Finance App

A personal finance tracker that connects to your bank accounts (Chase, Wells Fargo, etc.) via Plaid and consolidates all your spending into one dashboard with automatic categorization and recurring expense detection.

## Features

- 🏦 **Bank Connection** - Securely connect Chase, Wells Fargo, and 12,000+ other institutions via Plaid
- 📊 **Spending Dashboard** - View all your transactions in one place
- 🏷️ **Auto-Categorization** - Transactions are automatically categorized (Food, Shopping, Bills, etc.)
- 🔄 **Recurring Detection** - Automatically identifies subscriptions and recurring expenses
- 📈 **Analytics** - Visualize spending patterns with charts and breakdowns

## Tech Stack

- **Backend**: Python + FastAPI + SQLite
- **Frontend**: Next.js 14 + React + Tailwind CSS
- **Bank Integration**: Plaid API

## Prerequisites

- Python 3.9+
- Node.js 18+
- Plaid account (free sandbox at https://dashboard.plaid.com)

## Setup

### 1. Clone and Setup Backend

```bash
cd finance-app/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << EOF
DATABASE_URL=sqlite+aiosqlite:///./finance.db
SECRET_KEY=$(openssl rand -hex 32)
PLAID_CLIENT_ID=your_plaid_client_id
PLAID_SECRET=your_plaid_sandbox_secret
PLAID_ENV=sandbox
EOF
```

### 2. Get Plaid Credentials

1. Go to https://dashboard.plaid.com/developers/keys
2. Copy your **Client ID** and **Sandbox Secret**
3. Paste them into the `.env` file

### 3. Start Backend

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000

### 4. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at http://localhost:3000

## Usage

1. Open http://localhost:3000
2. Create an account (email + password)
3. Click "Connect Bank Account"
4. In Plaid Link (sandbox mode), use these test credentials:
   - Username: `user_good`
   - Password: `pass_good`
5. Your transactions will sync automatically!

## Plaid Sandbox Test Credentials

| Institution | Username | Password |
|-------------|----------|----------|
| Any bank | `user_good` | `pass_good` |

The sandbox provides realistic test data with sample transactions.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create new user |
| POST | `/auth/login` | Login and get token |
| GET | `/auth/me` | Get current user |
| POST | `/plaid/link-token` | Get Plaid Link token |
| POST | `/plaid/exchange-token` | Exchange public token |
| POST | `/plaid/sync` | Sync all accounts |
| GET | `/accounts` | List connected accounts |
| GET | `/transactions` | List transactions (with filters) |
| GET | `/transactions/recurring` | List recurring transactions |
| GET | `/categories` | List categories |
| GET | `/categories/spending` | Get spending by category |

## Project Structure

```
finance-app/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app
│   │   ├── config.py            # Settings
│   │   ├── database.py          # Database setup
│   │   ├── models/              # SQLAlchemy models
│   │   ├── schemas/             # Pydantic schemas
│   │   ├── routers/             # API routes
│   │   └── services/            # Business logic
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages
│   │   ├── components/          # React components
│   │   └── lib/                 # Utilities
│   └── package.json
│
└── README.md
```

## License

MIT

