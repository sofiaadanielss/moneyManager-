# Money Manager

The React and TypeScript dashboard runs with Vite and uses Supabase Auth and PostgreSQL. Email and password identify the account. The username is a display name in Auth metadata and need not be unique. The browser retains the theme and Supabase session. Old prototype entries in mm.entries are left untouched and never assigned to an account automatically. The architecture options below document the original comparison.

## Connect Supabase

1. In a dedicated Supabase project, run [the migration](supabase/migrations/202612160001_ledger.sql) once in SQL Editor. It creates money_entries, grants signed-in users only read and insert access to their own rows, and limits opening savings to one entry per account.
2. Copy frontend/.env.example to frontend/.env.local if needed. Fill VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from Connect. Never use a secret or service-role key in Vite.
3. Enable email and password authentication. Add http://localhost:5173/ to Authentication > URL Configuration > Redirect URLs. Use the actual Vite port and add your production origin when deploying.
4. Restart npm run dev in frontend. Sign up, confirm your email if required, choose a currency and enter opening savings. The opening row marks completed onboarding. It contributes to the balance only.
5. Check that a reload and a fresh login preserve the balance. Test another account in a separate browser profile and verify independent onboarding and transaction history. Verify another user's rows cannot be queried or inserted using the first account.

## Do I need a backend?

For a website that lets you sign in from different devices and keeps each person's spending private, yes. A backend verifies credentials, enforces access and stores data. You can use a managed service or run your own application.

For one browser on one device, a local app can store entries in IndexedDB. Clearing site data can erase the ledger. A login screen alone cannot protect those records from someone with access to the browser profile.

## Architecture options

These common approaches overlap. For example, a single application can use layers internally and run on a serverless host.

| Approach | Example | When it fits |
| --- | --- | --- |
| Local only | HTML, JavaScript and IndexedDB | One device, manual exports, no online account |
| Local first with sync | Progressive web app with IndexedDB and a sync API | Offline entry across devices, with extra work to reconcile edits |
| Server-rendered monolith | Django templates, built-in authentication and SQLite | Simple username login and forms in one codebase. Use persistent storage |
| Full-stack JavaScript | Next.js with server routes and PostgreSQL | React and custom backend logic in one project |
| Single-page app with a managed backend | React, Vite and Supabase | Hosted login and sync with little server maintenance |
| Separate frontend and API | React with Express or FastAPI and PostgreSQL | Custom workflows or a future mobile client sharing the API |
| Serverless functions | Static frontend, Cloudflare Workers and D1 | Small custom endpoints deployed on demand |
| Microservices | Separate identity, ledger and reporting services | Independently operated teams. Excessive complexity for personal use |

Inside a custom backend, start with one application split into accounts, transactions and reports. MVC or layered design keeps views separate from calculations and storage. Ports and adapters can help if you later support multiple data providers. Event sourcing and CQRS are options for historical replay and separate reporting models, with extra implementation cost.

## Which stack to choose

**For username and password exactly as requested**, start with [Django authentication](https://docs.djangoproject.com/en/stable/topics/auth/default/), templates and SQLite on your own computer. Django handles password hashing and sessions. This runs locally for free. Online deployment needs a suitable host with durable storage.

**For a hosted app with email login**, use [React with Vite and TypeScript](https://react.dev/learn/build-a-react-app-from-scratch), Supabase and Cloudflare Pages. Keep the username as a display name. [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords) uses email or phone as the identifier. This changes the original sign-in requirement. React is useful for interactive filters and dashboards, but ordinary forms and tables work well with Django templates.

## First version

1. Register an email, display username and password. Let the authentication system assign a stable user ID and manage credentials. Never put a password in the profile or ledger.
2. After sign-in, ask “How much do you have saved right now?” Show the currency and accept zero. Save one opening entry per user, enforced by a database constraint. Resume this step if signup was interrupted.
3. Record income and expenses with a date, category and optional note. Show the balance and monthly spending by category. Exclude the opening entry from income reports.

| Record | Fields |
| --- | --- |
| User | Generated ID, email, display username, authentication managed by Supabase |
| Ledger entry | ID, owner ID, opening flag, signed amount in hundredths of the account currency, date, name |

The currency code is stored in Supabase user metadata. Existing accounts default to USD until edited. Changing currency relabels all values without conversion. The picker supports two-decimal currencies. The insert-only ledger records opening corrections as signed differences with the reserved description `Opening balance adjustment`. The dashboard folds these into the original opening row before calculating totals. Currency and amount changes are separate writes.

Start with one currency per user. For a currency with cents, store 12.50 as 1250. Calculate the balance by summing all signed entries. Opening savings of 500, an expense of 35 and income of 100 give a balance of 565. Editing the expense to 30 should update the balance to 570.

## Privacy and reliability checks

- For personal use, close registration after creating your account. Require authentication for all ledger access.
- In Django, scope every query to the signed-in user and assign ownership on the server. In Supabase, enable [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) on every exposed table and enforce ownership on reads, inserts, updates and deletes. Keep privileged keys off the frontend.
- Test with two accounts. One must never be able to read, change or delete the other's data, even by supplying a known entry ID.
- Test duplicate signup submissions, zero savings and exact cent arithmetic. Keep private backups and verify a restore before relying on the app.

## Free resources

Terms checked 2026-12-16. Verify limits again before deployment.

- [Django tutorial](https://docs.djangoproject.com/en/stable/intro/tutorial01/) covers building a database-backed website. [React Learn](https://react.dev/learn) covers components, forms and state.
- [Supabase Free](https://supabase.com/pricing) includes a 500 MB database and 50,000 monthly active users. Free projects pause after one week of inactivity. [Default authentication email](https://supabase.com/docs/guides/auth/auth-smtp) only reaches project team addresses. Configure a mail provider for other recipients.
- [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) includes 500 builds per month for the frontend. The managed backend is separate.

See the [change log](CHANGELOG.md) for project history.
