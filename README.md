# MyBudget 📊✨

MyBudget is an iOS-inspired personal-finance Progressive Web App (PWA). It helps you record income and expenses, organize money across accounts, plan budgets, build savings habits, track bills and loans, and review your financial position from a responsive interface.

The frontend is built with HTML, CSS, and vanilla JavaScript. Financial records and preferences are stored in the browser on the device using `localStorage`. Optional AI features send the relevant prompt and financial context to the configured AI proxy; see [Privacy and data](#-privacy-and-data) before enabling them.

## ✨ Features

### 1. Accounts and transactions

- Create and manage multiple accounts or wallets, such as cash, GCash, and bank accounts.
- Record income, expenses, and transfers, with descriptions, categories, dates, and account associations.
- Review transaction history and use the available editing and deletion controls.
- Create custom categories and quick transaction templates.
- Export transaction records to CSV.

### 2. Budgets and spending insights

- Set monthly spending limits by category.
- Review budget progress and actual spending in the Smart Budget section.
- Switch between monthly and weekly budget views.
- View budget charts and suggested limits based on recorded spending history.
- Apply suggested budgets or request an AI-generated budget based on the financial context supplied to the assistant.
- Enable the unused-budget rollover setting.
- Receive in-app budget notices when a category reaches the 50%, 80%, and 100% thresholds.

### 3. Savings goals and savings challenge

- Create savings goals, set target amounts, and monitor progress.
- Use the savings challenge to build a daily saving habit. Its suggested daily amount and duration are calculated from the selected goal.
- Challenge deposits are recorded against the linked account and savings goal. Completing a challenge day checks the linked account balance before recording the deposit.
- Undoing a recorded challenge day reverses the linked deposit. Deleting a linked challenge transaction also synchronizes the challenge and goal balances.

### 4. Bills, recurring payments, and money calendar

- Add bills with due dates and mark them as paid. Paying a bill records an expense against the default account.
- Manage recurring transactions.
- Track scheduled calendar events alongside bills, recurring transactions, and savings dates.
- Review scheduled items by month in the Money Calendar.
- Get in-app reminders for unpaid bills and active subscription renewals due within the next three days. Device notifications are available when notification permission is enabled and granted.

### 5. Emergency fund and subscriptions

- Set an emergency-fund target of 3 to 6 months of essential expenses.
- Enter essential monthly expenses and current emergency savings to view the target, remaining amount, and expense-month coverage.
- Track subscriptions with monthly or yearly billing cycles and renewal dates.
- View active subscription totals as a monthly equivalent and annual cost, and pause, resume, or delete subscription entries.

### 6. Loans and financial overview

- Track money borrowed and money lent, including partial payment progress.
- Link loans to accounts so recorded payments and repayments update the associated account balance.
- Review the financial health score and financial overview.
- Explore income, expenses, category spending, and net-worth history through charts.

### 7. AI-powered tools

AI functionality is provided through the configured AI endpoint and may include:

- **Smart Add:** Parse a natural-language transaction description into transaction fields.
- **Receipt scanning:** Extract transaction details from a receipt image using the vision-capable provider.
- **Category assistance:** Suggest a category and create a new category when an existing one does not fit.
- **Bulk categorization:** Help categorize transactions currently assigned to the general “Other” category.
- **AI budget generation:** Suggest monthly category limits using the financial context supplied by the app.
- **Finance coach:** Review the supplied financial context and return spending observations and savings suggestions.
- **AI chat assistant:** Ask questions about the financial information supplied with the request and, where supported by the chat workflow, add a transaction using natural language.
- **Financial digest and forecasting:** Use the available AI and calculated financial context to summarize activity and estimate cash-flow indicators.

AI responses depend on provider availability and the quality and completeness of the records entered. They are informational and should be checked against your actual accounts.

### 8. Backup, restore, and device experience

- Export a JSON backup containing the app's supported financial records and settings (backup format version 3).
- Restore a compatible backup after validation. The app creates a recovery snapshot of current data before applying a restore.
- Older compatible backups can be restored; fields not present in an older backup are retained where supported by the restore logic.
- The app is installable as a PWA and its service worker caches app resources for offline access.
- Includes light and dark themes, responsive layouts, and a four-digit app PIN lock with inactivity auto-lock.

> **Important:** Keep regular backups. Browser storage can be cleared by the user, the browser, or the operating system. A backup file is the way to move or recover your local finance records.

## 🧰 Technology

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Charts | Chart.js (loaded from CDN) |
| PWA | Web App Manifest and Service Worker |
| Local data | Browser `localStorage` |
| AI proxy | Node.js, Express, CORS, dotenv |
| AI providers | Google Gemini, with Groq fallback for text requests |

## 🏗️ Project structure

```text
MyBudget-Finance/
├── index.html             # App layout and screens
├── app.js                 # Finance logic, rendering, storage, and interactions
├── style.css              # Themes, responsive layout, and component styles
├── ai-service.js          # Frontend calls to the AI proxy
├── manifest.json          # PWA metadata
├── service-worker.js      # Offline asset caching
├── icon-192.png           # PWA icon
├── icon-512.png           # PWA icon
└── mybudget-proxy/
    ├── api/
    │   └── index.js       # Express AI endpoint
    ├── package.json
    └── vercel.json        # Vercel routing configuration
```

## 🚀 Getting started

### Requirements

- A modern browser with JavaScript enabled.
- Node.js 18 or newer for running the AI proxy locally.
- Gemini and/or Groq API credentials if you want to run your own AI proxy deployment.

### Run the frontend

The frontend is a static PWA; it does not require a frontend build step.

1. Serve the project directory using a local static web server (for example, the VS Code Live Server extension or another static HTTP server).
2. Open the local URL provided by that server in a modern browser.
3. For installation, open the app in a supported browser and use its **Install** or **Add to Home Screen** option.

Use an HTTP server rather than opening `index.html` directly with a `file://` URL so that service-worker and PWA features can work correctly.

### Configure and run the AI proxy

The proxy keeps provider API keys on the server rather than in frontend JavaScript.

1. Open a terminal in the proxy directory:

   ```bash
   cd mybudget-proxy
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in `mybudget-proxy/` and add the provider keys you have:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GROQ_API_KEY=your_groq_api_key
   ```

4. Start the proxy:

   ```bash
   node api/index.js
   ```

   The local server listens on port `3001` by default (or the port supplied through `PORT`) and exposes `POST /api/ai`.

5. If you are using the local proxy, update `AI_PROXY_URL` in the root `ai-service.js` to point to your local endpoint, for example:

   ```js
   const AI_PROXY_URL = 'http://localhost:3001/api/ai';
   ```

   The checked-in frontend currently points to the project's configured hosted AI endpoint. Change it only when you intend to use a different proxy URL.

### Deploy the AI proxy to Vercel

The `mybudget-proxy` folder includes an API entry point and Vercel routing configuration.

1. Import the repository into Vercel and configure the project so the `mybudget-proxy` directory is the deployment root.
2. Add `GEMINI_API_KEY` and/or `GROQ_API_KEY` as Vercel environment variables.
3. Deploy the project.
4. Set `AI_PROXY_URL` in `ai-service.js` to the deployed `/api/ai` endpoint if it differs from the currently configured endpoint.

Never commit `.env` files or expose provider API keys in frontend code.

## 🔐 Privacy and data

- Finance records and app preferences are stored in the browser's `localStorage` for the active browser origin and device profile.
- Local storage is not an encrypted cloud backup. Anyone with access to the unlocked browser profile or device may be able to access its data.
- When an AI feature is used, the app sends the prompt and the financial context needed for that feature to the configured AI proxy. Receipt scanning also sends the selected receipt image to the AI endpoint.
- The proxy forwards text requests to Gemini and can fall back to Groq. Image requests use Gemini in the current proxy implementation.
- Review the privacy and data-retention terms of the AI providers and hosting service you choose. Do not send information you do not want processed by those services.
- The app PIN is an additional in-app access barrier; it should not be treated as device-level encryption.

## 🧪 Testing notes

The project does not currently define an automated test suite in `mybudget-proxy/package.json`. After making changes, test the app in a browser and verify the main workflows manually:

1. Add an account, income, and expense; confirm balances and transaction history.
2. Create a budget and check the progress, chart, and threshold notices.
3. Create a savings goal and test a challenge deposit and undo.
4. Add a bill, calendar event, and subscription; verify the dates and reminders.
5. Update emergency-fund settings and check the displayed coverage.
6. Export a backup, then test restore with a copy of the backup.
7. Switch light/dark mode and check the app at mobile and desktop widths.
8. Test AI tools only after confirming that the configured proxy and provider credentials are available.

## 📄 License

See the [`licence`](licence) file in the repository.
