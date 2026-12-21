# Money Manager change log

Add a dated comment for each change, newest first. Describe what changed and why. Keep credentials and personal amounts out of this file.

## 2026-12-20

- Verified that changing from USD to MXN and correcting opening savings persisted through logout and login without adding income or expenses.

- Added account currency selection and editable opening savings. Corrections update the total while leaving monthly income and expenses unchanged.

## 2026-12-17

- Added password visibility controls, a confirmation screen and clearer email-limit feedback. Authenticated sessions return to the home page for savings setup or the dashboard.

- Corrected the local Supabase variable names from Next.js to Vite so login and signup can use the configured project. Verified the Auth settings endpoint.

## 2026-12-16

- Added themed Supabase signup, login, logout and first-login savings. Moved new entries to an owner-restricted database ledger so accounts have separate balances. Preserved existing browser entries without importing them.

- Replaced the Vite demo with a responsive spending dashboard, week navigation and local transaction entry. Added a persistent moon and sun switch for light and dark themes.

- Documented architecture options, login choices, opening savings, balance calculations and free resources in [ARCHITECTURE.md](ARCHITECTURE.md).
- Added repository instructions for recording future changes.
