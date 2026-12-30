<div align="center">

<img src="frontend/public/finora_logo.png" alt="Finora Logo" width="120" />

# Finora

**Manage your money, simply.**

A modern personal finance tracker to record income and expenses flexibly across all accounts, organize universal categories and sub-categories, plan upcoming months on a calendar, move money between accounts, share wallets with other people, manage it all by chatting with an AI assistant, and review your month on a calendar or as a growing Finance Tree. Available in English and Indonesian, with cross-device synced settings and profile photos. Installable as an app on your phone.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-finora--qy.vercel.app-059669?style=for-the-badge&logo=vercel&logoColor=white)](https://finora-qy.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-AI%20Assistant-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![Version](https://img.shields.io/badge/version-2.3.0-059669?style=flat-square)

[Live Demo](https://finora-qy.vercel.app) · [Features](#features) · [AI Assistant](#ai-assistant) · [Tech Stack](#tech-stack) · [Getting Started](#getting-started) · [Install as App](#install-as-an-app) · [Changelog](#changelog)

</div>

---

## 📖 About Finora

**Finora** is a personal finance tracker that helps you understand where your money comes from and where it goes. Instead of juggling notes and spreadsheets, you can log every transaction, split your income across categories, move money between them (for example from your wallet to your bank), and see each category's balance update automatically. You can also just tell the built-in AI assistant what happened ("lunch 25k from Food") and confirm the result.

Finora is built as a responsive web app and can be installed on your phone like a native app, with its own icon and splash screen.

> 🌐 **Try it now:** [https://finora-qy.vercel.app](https://finora-qy.vercel.app)

<a id="features"></a>

## ✨ Features

- **Flexible multi-account tracking**: pick any account (BRI, BCA, Cash, etc.) for each transaction without locking categories to a single bank.
- **Categories & sub-categories**: create universal categories and optional sub-categories (with separate **Add Category** and **Add Sub-Category** buttons). Search transactions by title, category, or sub-category.
- **Cross-device profile photo & settings**: profile photos, language preference, and hide-amounts setting are synced through the backend database across mobile and desktop.
- **Monthly Planning**: plan income and expenses for next month and future months on an interactive calendar, with AI chat integration to add plans cleanly.
- **Transaction pagination**: browse transaction history cleanly with 15 items per page.
- **Monthly balance summary**: view net balance, income, expenses, and category expense overview for All Time or any of the last 5 months right from the Dashboard.
- **Monthly calendar**: see income and expenses for every day of the month, with monthly totals and a donut chart showing the distribution by category. Tap a date to see its transactions.
- **Multi-language**: use the app in **English** or **Bahasa Indonesia**. Switch from the Profile page, or with the ID | EN toggle on the sign-in and sign-up pages. Sign-in error messages are translated too.
- **Income & expense tracking**: record transactions with a title, amount, date, category, and description.
- **Category balances**: in Allocation mode, every category keeps its own running balance that updates with each transaction.
- **Income allocation**: split one income across multiple categories in a single entry.
- **Move Money**: transfer funds from one category to another, across accounts or within the same account (for example wallet to bank). The source balance decreases and the destination increases in a single database transaction.
- **Move history**: moves appear in the transaction history alongside income and expenses, with their own **Move** badge and color. Filter by the **Move** type, category, date range, or search by note, category, or account name. Recent moves also show up on the dashboard.
- **Edit & delete moves**: update or remove a move at any time. Finora reverses the old balance effect and applies the new one automatically.
- **Balance protection**: in Allocation mode, expenses, moves, and any edit or deletion that would reverse funds that were already used are rejected when a category does not have enough balance. In Flexible mode, account balances are allowed to go negative.
- **Safe edit & delete**: editing or deleting a transaction or a move automatically reverses its old balance effect, inside a database transaction (all or nothing).
- **AI assistant**: chat in plain language to record income and expenses, move money, or create categories. It can also list your transactions, judge whether your income versus spending is healthy, and give recommendations. Powered by Google Gemini, and every action is shown for your confirmation before anything is saved. See [AI Assistant](#ai-assistant).
- **Secure authentication**: email and password sign-in with email verification, plus Google sign-in, powered by Firebase.
- **PIN lock**: optionally protect the app with a PIN that is required before opening any page.
- **Profile management**: edit your name, username, and phone number, and upload or remove your profile photo.
- **Dark mode**: light, dark, or follow-system theme.
- **Installable PWA**: add Finora to your home screen with a custom icon and an animated splash screen.
- **Responsive design**: a collapsible sidebar on desktop (click the Finora logo to switch between full and icon-only, and your choice is remembered) and a grouped bottom navigation with tabs on mobile, including iOS safe-area support. Quick action buttons show icons only on small screens and icons with labels on desktop.
- **Shared Wallets**: create a wallet and share it with other Finora users so you can track money together, such as household or trip expenses.
- **Finance Tree**: your financial health shown as a tree for the selected month, year, or all time. It grows a flower for every income, a fruit for every Rp 1,000,000 of income, and a falling leaf for every expense. The tree's health (Thriving, Healthy, Fair, At Risk, Wilting) depends on how much of your income is left.
- **Redesigned interface**: a refreshed look across the app. On mobile, related pages are grouped into a five-slot bottom navigation (Home, Transactions, Wallets, Categories, Profile) with tabs inside each group (Transactions | Calendar, Accounts | Shared Wallet, Categories | Tree). On desktop, every page stays separate in the sidebar.

<a id="ai-assistant"></a>

## 🤖 AI Assistant

Tap the floating ✨ button to open **Finora Assistant** and describe what happened in plain language. The assistant turns your message into one or more actions, shows them to you, and only saves them after you press **Save**.

| You type | Finora prepares |
| --- | --- |
| `lunch 25k from Food` | Expense Rp 25.000 · Lunch · Food |
| `got salary 5m into Savings yesterday` | Income Rp 5.000.000 · Salary · Savings · yesterday's date |
| `move 100k from Wallet to Bank` | Move Rp 100.000 · Wallet → Bank |
| `create category Coffee` | Create category "Coffee" |
| `show my food transactions this month` | A point-style list with the total (text only, nothing is saved) |
| `income 5m, expense 4m, is that healthy?` | Savings rate 20%, status Fair, plus tips to reach Healthy |

**What it can do:** record income, record expenses, move money between categories, create categories and accounts, and edit or delete existing records. Shorthand such as `25k` or `25rb` and relative dates such as "yesterday" are understood. If something is unclear (a missing amount, a category that does not exist, or which account to use in Flexible mode), the assistant asks instead of guessing.

**Questions, health checks, and tips:** ask to see or total your transactions (by date, category, title, or amount) and the assistant answers from your latest 200 transactions. Tell it an income and an expense (or ask about this month) and it calculates your savings rate and rates it using the same tiers as the Finance Tree: Thriving (50%+), Healthy (30%+), Fair (10%+), At Risk (0%+), or Wilting (expenses above income). It gives 2-3 concrete recommendations, with Rupiah amounts, when you ask or when the status is Fair or worse. These answers are text only and nothing is saved.

**Multi-language and personality:** the assistant replies in the language you write in, can explain what Finora is, and has a casual, witty tone. It may playfully tease you about unusually large expenses, but it always still carries out your request.

**Chat input:** on desktop, **Enter** sends and **Shift + Enter** adds a new line. On touch devices, **Enter** always adds a new line and you send with the button.

**How it works**

1. `POST /chat` sends your message, the last few chat messages, and a text summary of your finances to the Gemini API using function calling. Nothing is saved at this step.
2. The proposed actions appear as a confirmation card.
3. When you press **Save**, `POST /chat/execute` runs each action through the same services as the rest of the app, so the same validation applies (for example, balance protection).

**Safety notes**

- The Gemini API key lives only on the backend and is never sent to the browser.
- Every action needs your confirmation. Each request is limited to 1000 characters and 10 actions.
- To answer questions about your money, Gemini receives your message, recent chat history, category and account names, current account and category balances, monthly income and expense totals for the last 12 months, your top spending categories, and your latest 200 transactions (type, title, amount, category, and date). This is sent only when you chat with the assistant. Nothing else from your profile is shared.
- If the primary model is slow or unavailable, the backend automatically retries with a fallback model.
- The Gemini free tier has rate limits per model. You can check your usage in [Google AI Studio](https://aistudio.google.com/).
<!--
## 📸 Screenshots

Add your screenshots to docs/screenshots/ and uncomment this section.

| Dashboard | Transactions | Profile |
| :-------: | :----------: | :-----: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Transactions](docs/screenshots/transactions.png) | ![Profile](docs/screenshots/profile.png) |
-->

<a id="tech-stack"></a>

## 🛠 Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | [Next.js](https://nextjs.org/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Lucide Icons](https://lucide.dev/) |
| Authentication | [Firebase Authentication](https://firebase.google.com/docs/auth) |
| Backend | [Node.js](https://nodejs.org/) |
| Database | [PostgreSQL](https://www.postgresql.org/) |
| AI assistant | [Google Gemini API](https://ai.google.dev/gemini-api/docs) via [`@google/genai`](https://www.npmjs.com/package/@google/genai) (function calling) |
| Deployment | [Vercel](https://vercel.com/) |

## 📁 Project Structure

```
finora/
├── frontend/                 # Next.js web app
│   ├── app/                  # Routes, layouts, and pages
│   ├── components/           # UI components (layout, auth, dashboard, transactions, chat ...)
│   ├── lib/                  # API client, Firebase setup, and helpers
│   │   └── locales/          # Translations: id.ts, en.ts, and index.ts
│   ├── middleware.ts         # PIN protection
│   └── public/               # Logo, icons, and manifest.json
├── backend/                  # Node.js API
│   └── src/
│       ├── config/           # Database connection
│       ├── Transactions/     # Transaction route, controller, service, and repository
│       ├── Transfer/         # Move Money route, controller, service, and repository
│       ├── Categories/       # Category service and repository
│       ├── Calendars/        # Monthly calendar route, controller, service, and repository
│       ├── Chat/             # AI assistant route, controller, service, and tool definitions
│       └── Dashboard/        # Dashboard summary route, controller, service, and repository
└── package.json              # Root scripts to run frontend and backend together
```

<a id="getting-started"></a>

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) **v20 or newer**
- [npm](https://www.npmjs.com/)
- [PostgreSQL](https://www.postgresql.org/) (local or hosted)
- A [Firebase](https://console.firebase.google.com/) project with **Authentication** enabled (Email/Password and Google)
- *(Optional)* A [Gemini API key](https://aistudio.google.com/) for the AI assistant

### 1. Clone the repository

```bash
git clone https://github.com/syifadwikyb/finora.git
cd finora
```

### 2. Install dependencies

Install the root, frontend, and backend dependencies:

```bash
npm install
npm install --prefix frontend
npm install --prefix backend
```

### 3. Configure environment variables

**Frontend**: create `frontend/.env.local`:

```env
# Firebase (Project settings → General → Your apps)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:5000
```

**Backend**: create `backend/.env`:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/finora

# AI assistant (optional)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
APP_TIME_ZONE=Asia/Jakarta
```

> ⚠️ Never commit `.env` files. Make sure they are listed in `.gitignore`.
>
> 🔑 Keep `GEMINI_API_KEY` on the backend only and never prefix it with `NEXT_PUBLIC_`. Without a key, the rest of the app works normally and only the assistant reports an error.

### 4. Set up the database

Create a PostgreSQL database and run the schema or migration for your tables (users, workspaces, categories, accounts, transactions, transfers, and shared wallets):

```bash
createdb finora
```

Version 2.0.1 adds one column to `transactions`. If you are upgrading an existing database, run this (safe to run more than once):

```sql
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS balance_mode TEXT NOT NULL DEFAULT 'envelope';

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON transactions (user_id, transaction_date);
```

Existing transactions are marked as `envelope`, so their behavior does not change. Run the migration **before** deploying the new backend.

### 5. Run the app

From the project root, start the frontend and backend together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run start:frontend   # http://localhost:3000
npm run start:backend    # http://localhost:5000
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

<a id="install-as-an-app"></a>

## 📱 Install as an App (PWA)

Finora can be installed on your phone or computer without an app store.

**Android (Chrome)**
1. Open [finora-qy.vercel.app](https://finora-qy.vercel.app).
2. Tap the **⋮** menu → **Install app** (or **Add to Home screen**).

**iPhone (Safari)**
1. Open [finora-qy.vercel.app](https://finora-qy.vercel.app).
2. Tap **Share** → **Add to Home Screen**.

**Desktop (Chrome / Edge)**
1. Click the install icon in the address bar, then choose **Install**.

> The app must be served over HTTPS (or `localhost`) to be installable.

## 🌐 Deployment

The frontend is deployed on [Vercel](https://vercel.com/):

1. Import the repository in Vercel.
2. Set the **Root Directory** to `frontend`.
3. Add the same environment variables from `frontend/.env.local`.
4. Deploy.

The backend needs its own environment variables on its host, including `DATABASE_URL` and, for the AI assistant, `GEMINI_API_KEY`.

<a id="changelog"></a>

## 📝 Changelog

### 2.0.3

- **New:** collapsible desktop sidebar. Click the Finora logo to switch between full and icon-only, and your choice is remembered.
- **New:** sign-in and sign-up pages in English and Indonesian, with an ID | EN toggle. Firebase error messages (wrong password, email already in use, and so on) are translated too.
- **Improved:** the AI assistant can now see your latest 200 transactions, your 12-month history, and your top categories for the year, so it can list, search, and total your transactions.
- **Improved:** the AI assistant checks whether your income versus spending is healthy (using the Finance Tree tiers) and gives concrete recommendations with Rupiah amounts.
- **Improved:** AI answers are clearer, using short intros and one point per line, scaled to the question.
- **Improved:** chat input is now an auto-growing text box. On desktop, Enter sends and Shift + Enter adds a new line. On mobile, Enter adds a new line. The input area and send button were restyled.
- **Changed:** the AI assistant now sends your recent transactions to Gemini (see the safety notes). The AI timeout is 20 seconds and replies are capped at 800 tokens.
- **Changed:** translations moved from one large file into `lib/locales/id.ts` and `lib/locales/en.ts`. TypeScript now flags any key missing in one language.

### 2.0.1

- **New:** Shared Wallets, to share a wallet with other users.
- **New:** Finance Tree page showing your financial health as a tree, with month, year, and all-time views.
- **Redesigned:** new interface across the app, with a five-slot bottom navigation on mobile and tabs that group related pages (Transactions | Calendar, Accounts | Shared Wallet, Categories | Tree). Desktop keeps separate pages.
- **Improved:** bottom navigation and toasts no longer overlap page content on small screens, and iOS safe areas are respected.
- **Database:** adds the tables or columns needed for Shared Wallets.
- **New:** two app modes, **Allocation (Envelope)** and **Flexible**, selectable from the Profile page. Flexible mode lets you choose the account for every transaction and allows negative balances.
- **New:** monthly calendar with daily income and expense totals, a monthly summary, and a donut chart of the distribution by category.
- **New:** English and Indonesian language support across the app.
- **Improved:** the AI assistant works in both modes, replies in your language, can explain Finora, and has a lighter, more casual personality.
- **Improved:** the transaction form's split-allocation rows are wider and easier to use on small screens.
- **Database:** adds the `balance_mode` column to `transactions` (see [Set up the database](#getting-started)).

### 1.4.0

- **New:** AI assistant to record income and expenses, move money, and create categories by chatting, with a confirmation step before saving.
- **New:** Move Money, with history shown alongside transactions, plus edit and delete for moves.
- **Improved:** quick action buttons show icons only on small screens and labels on desktop.
- **Changed:** email verification now uses Firebase's built-in email only.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome.

1. Fork the project
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m "Add amazing feature"`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

Distributed under the ISC License.

## 👤 Author

Built by **[Syifa Dwiky Basamala](https://github.com/syifadwikyb)**.

---

<div align="center">

If you find Finora useful, please consider giving it a ⭐

</div>