# KATCHY VERSE — Autonomous Sales & Inventory Agent

An AI-powered admin dashboard and Telegram chatbot for managing an online shop. Provides inventory management, order processing, AI-driven insights, end-of-day sales reports, and a conversational Telegram bot for customer interactions.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite 7 |
| UI | shadcn/ui (Radix), Tailwind CSS 4 |
| State | Zustand 5 |
| Forms | React Hook Form 7 + Zod 4 |
| Charts | Recharts 3 |
| Backend/DB | Supabase (PostgreSQL with pgvector) |
| Edge Functions | Supabase (Deno runtime) |
| AI/LLM | OpenRouter API (Google Gemini) |
| Messaging | Telegram Bot webhook |

## Project Structure

```
src/
├── components/        # Shared UI components (shadcn/ui)
│   └── ui/            # 30+ Radix-based components
├── hooks/             # Custom React hooks
├── i18n/              # EN/MM translation strings
├── lib/               # Supabase client, AI agent, prompts, utils
├── pages/             # Route-level components
│   ├── LandingPage    # Public landing page
│   ├── LoginPage      # Mock login
│   └── admin/         # Admin dashboard pages
├── store/             # Zustand store (all state + CRUD)
└── types/             # TypeScript interfaces

supabase/
├── migrations/        # DB schema & seed data
└── functions/         # Edge Functions
    ├── customer-api/       # REST API for customers
    ├── customer-chat/      # AI chat for Telegram
    └── telegram-webhook/   # Telegram bot webhook
```

## Database

Tables: `customers`, `products`, `orders`, `order_items`, `sales_reports`, `settings`, `chat_history`

- 20 seeded products (Myanmar goods, electronics, fashion, beauty)
- Full RLS policies for single-tenant access
- Auto-generated EOD reports on order delivery
- Vector search support via pgvector

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase project (configured in `.env`)

### Setup

```bash
npm install
```

Configure `.env`:

```env
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### Development

```bash
npm run dev        # Start dev server at localhost:5173
npm run typecheck  # TypeScript check only
npm run build      # Production build
npm run preview    # Preview production build
```

### Edge Functions

Deploy Supabase Edge Functions:

```bash
npx supabase functions deploy customer-api
npx supabase functions deploy customer-chat
npx supabase functions deploy telegram-webhook
```

Set function secrets in Supabase dashboard:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### AI Configuration

Configure the OpenRouter API key in the admin dashboard under **Settings**. The app supports Google Gemini models (2.5 Pro, Flash, Flash Lite) via OpenRouter. A mock AI agent is available when no API key is set.

## Features

- **Inventory Management** — CRUD for products with stock tracking and low-stock alerts
- **Order Processing** — Full order lifecycle (pending → confirmed → shipped → delivered)
- **EOD Reports** — Automatic daily sales summaries with revenue, profit, AOV, and margin
- **AI Operations Room** — Chat interface with LLM that can execute commands (add/update/delete/restock products)
- **Telegram Bot** — Customer-facing chatbot for browsing products, asking questions, and placing orders
- **Auto-Restock** — Configurable automatic restocking when products hit zero
- **Bilingual** — Full English/Myanmar translation support
- **Dark Mode** — Light/dark/system theme toggle

## Routes

| Path | Page |
|------|------|
| `/` | Landing Page |
| `/login` | Login |
| `/admin` | Dashboard (KPIs + sales chart) |
| `/admin/products` | Product Inventory |
| `/admin/orders` | Order Management |
| `/admin/reports` | EOD Reports |
| `/admin/chat` | AI Operations Room |
