# Pennywise Mobile 💸📖

<p align="center">
  <img src="assets/images/icon.png" alt="Pennywise piggy-bank app icon" width="132" />
</p>

**A personal finance tracker with a scrapbook-inspired experience.**

Pennywise Mobile is the mobile application of Pennywise, designed to make managing personal finances simple, organised, and enjoyable. Built with React Native and Expo, it brings the Pennywise experience to mobile devices with a warm, journal-inspired interface.

> Your money, your story, your little financial journal. ✨

<p align="center">
  <a href="https://github.com/lasandisal/pennywise-mobile/releases/download/v2.0.0-preview8/Pennywise.apk">
    <img src="https://img.shields.io/badge/Download-v2%20Android%20APK-803F46?style=for-the-badge&logo=android&logoColor=FFF9EF" alt="Download the Pennywise v2 Android APK" />
  </a>
</p>

<p align="center">
  <strong>Mobile</strong><br />
  <img src="https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Expo_Router-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo Router" />
  <img src="https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white" alt="TanStack Query" />
  <br /><br />
  <strong>Backend</strong><br />
  <img src="https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Mongoose-880000?style=flat-square&logo=mongodb&logoColor=white" alt="Mongoose" />
  <img src="https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/OpenAI-412991?style=flat-square&logo=openai&logoColor=white" alt="OpenAI" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
</p>

## 🌱 Why I built Pennywise

I was tired of keeping my money in three disconnected places — a notes app for daily spending, a spreadsheet for savings, and a shoebox of receipts. Pennywise brings all of it into one account and makes recording an entry quick enough that I actually keep up with it.

What makes it different:

- **Spending and saving live together** — the ledger covers everyday income and expenses, while the Vault tracks savings and investments: what you put in, what they are worth now, withdrawals, and archived holdings.
- **No form-filling if you don't want to** — scan a receipt or speak an entry, and Pennywise extracts the amount, merchant, category, date and note into a draft you review before saving.
- **A reminder that opens the page** — turn on one daily evening notification at a time you choose; tapping it takes you straight to a blank entry, so recording takes seconds.
- **A quick-add page on the home screen** — on Android, pin the vintage Pennywise widget from Settings. One tap on the widget opens a blank entry, even after a cold start or while the ledger is sealed.
- **A paper envelope for every category** — set a monthly limit per category and watch it fill from your cached spending. Pennywise nudges you once at 80% and once at 100%, even when you are offline.
- **A monthly letter, not a dashboard** — the top category, the biggest single expense, and savings against last month are written into a handwritten page from the entries already on your phone. No AI call, so it reads the same offline.
- **A sealed ledger** — when the app opens or returns from the background, Face ID, a fingerprint, or the phone passcode unlocks it. The vintage lock screen keeps every page covered, and the per-account preference can be turned off under Settings.
- **Your transactions keep working offline** — add, edit or delete entries with no connection; changes queue on the device and sync automatically when you reconnect.
- **Multi-currency without rewriting history** — every entry keeps its original amount and currency. Changing the display currency converts totals and charts for viewing only; the stored records never change.
- **One month across the whole app** — Today, Ledger and Charts share the same month, while the all-time net is calculated from your entire history and every change leaves an activity trail.
- **Duplicate protection** — Pennywise warns you before saving an entry that looks like one you already logged.
- **Readable numbers** — charts always pair colour with plain figures, so a takeaway never depends on telling similar shades apart.

---

## 📖 Table of Contents

- [Why I built Pennywise](#-why-i-built-pennywise)
- [Full App Workflow](#-full-app-workflow)
- [Offline & Sync Workflow](#-offline--sync-workflow)
- [How the Backend Connects to the UI](#-how-the-backend-connects-to-the-ui)
- [Ledger vs Activity — What's the Difference?](#-ledger-vs-activity---whats-the-difference)
- [Screens Overview](#-screens-overview)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [EAS Builds](#-eas-builds)
- [Design Philosophy](#-design-philosophy)
- [Storage & Authentication](#-storage--authentication)
- [Development Commands](#-development)
- [Project Status](#-project-status)

---

## 🔄 Full App Workflow

Here is the complete end-to-end flow of how a user moves through Pennywise Mobile:

### 1. App Launch & Session Restore

```
App opens → SafeAreaProvider → PersistQueryClientProvider
    → AuthProvider → AppLockProvider → CurrencyProvider → MonthProvider
    → ConnectionStatusProvider → RootNavigator
```

- Previously saved pages and any pending changes are restored from this phone's storage. The navigator waits for restoration and local session initialization before showing its screens.
- `AuthProvider` restores the saved account profile and tokens from `expo-secure-store` without requiring a network request.
- If the restored account has the ledger lock enabled and the phone has a passcode or biometric, the journal opens behind the vintage lock screen and asks the phone to verify the reader. A fresh login does not immediately re-prompt; subsequent app opens and returns from the background do. A camera, gallery, or speech prompt counts as part of the entry in progress, so it does not re-seal an already-open form (a system screen left in the background for more than five minutes still seals it on return).
- Authenticated requests refresh expired access tokens when possible. If the refresh session is invalid, queued writes stay on the device and pause until the same account signs in again; network errors do not sign the user out.
- If no saved session exists, the user is shown the **Auth screens** (Login / Register).
- While the session is being restored, a loading spinner is shown.

### 2. Authentication Flow

```
Login / Register → API request → Backend validates → Access token returned
    → Token stored in expo-secure-store → User session established
    → Redirected to Dashboard (tabs)
```

- **Login:** `POST /api/auth/login` — returns mobile tokens and the user profile.
- **Register:** `POST /api/auth/register` — creates an account and starts the email-verification flow.
- **Forgot Password:** `POST /api/auth/forgot-password` — sends a 6-digit reset code to email.
- **Verify Email:** `POST /api/auth/verify-email` — submits the 6-digit code to verify the account.
- **Reset Password:** `POST /api/auth/reset-password` — uses the code and new password to reset.

**Auth gating:** The root `Stack` uses `Stack.Protected` guards:
- `guard={!!user}` — only authenticated users can see `(tabs)`, `new`, `vault`, `budgets`, and `letter` screens.
- `guard={!user}` — only unauthenticated users can see `(auth)` screens.

If a user tries to access a tab screen while logged out, they are redirected to `/login`.  
If a logged-in user tries to access `/login` or `/register`, they are redirected to `/`.

### 3. Dashboard — "Today's Page"

The dashboard (`src/app/(tabs)/index.tsx`) is the home screen. It shows:

1. **Month selector** — `MonthStepper` lets you flip between months (previous / current / next).
2. **All-time net card** — Shows income minus expenses across every active ledger entry, converted to your display currency. It is not a bank-account balance and excludes Vault holdings.
3. **Four figure cards** (tea-stained paper slips):
   - **Left over** — Net balance for the selected month (sage if positive, rust if negative).
   - **Money in** — Total income for the month (sage).
   - **Money out** — Total expenses for the month (rust).
   - **The vault** — Current value of all active investments/holdings, independent of the selected month (dusty).
4. **Envelopes** — Up to three monthly budget envelopes with the highest usage, each showing spent against its limit and a paper progress bar. **Manage** opens the envelope drawer, where every expense category can be given a monthly limit.
5. **The monthly letter** — A sealed-letter card with a handwritten preview of the month; opens the full letter screen.
6. **Latest entries** — Up to 5 entries from the selected month, ordered by when they were recorded (newest first). Their transaction dates remain visible, including for backdated entries.
7. **Floating "+" button** — Bottom-right. Opens the **New Entry** screen to pin a new transaction.

<p align="center">
  <img src="assets/images/screenshots/today-page.jpg" alt="Today's Page showing the all-time net card, monthly totals, and vault" width="280" />
</p>
<p align="center"><sub>Evidence: Today's Page with the all-time card ("across every month"), monthly figures, vault, and entry tabs.</sub></p>

### 4. Ledger — Every Entry

The Ledger (`src/app/(tabs)/transactions.tsx`) is the transaction management screen. It shows:

- **All entries** for the selected month (or all time if "All months" is toggled).
- **Filters:** Search by category/note/currency, filter by type (all/income/expense), filter by category, toggle selected month vs all months.
- **Each entry row** shows: category stamp, income/expense label with direction (+/−), amount in your display currency, date/time, stored currency badge.
- **Actions per entry:**
  - **Correct it** — Opens the entry in the New Entry screen pre-filled with existing values for editing.
  - **Archive entry** — Removes the entry from active totals; use **Archived · Restore** to browse archived entries and restore one.
- **Undo** — Briefly available after archiving an entry.
- **Offline** — Cached entries remain available. Creates, edits, archives, restores, and undo actions update the UI immediately and are queued in order. Pending entries show a waiting-to-sync state. The first page of archived entries is prefetched for offline restore; load more while online to cache older pages.
- **Pull-to-refresh** to reload data.

<p align="center">
  <img src="assets/images/screenshots/ledger-offline.png" alt="Offline Ledger showing a waiting-to-sync entry and the offline banner" width="280" />
</p>
<p align="center"><sub>Evidence: the Ledger while offline, with the offline banner, cached entries, and a "WAITING TO SYNC" row.</sub></p>

### 5. Activity — Read-Only History

The Activity screen (`src/app/(tabs)/activity.tsx`) is a **read-only chronological timeline** of every event that has happened in your ledger:

- **Income recorded** — sage (+) — money came in.
- **Expense recorded** — rust (−) — money went out.
- **Vault deposit** — sage (+) — money pressed into a holding.
- **Vault withdrawal** — rust (−) — money taken out of a holding.
- **Vault value update** — dusty — holding value changed.
- **Transaction edited** — dusty (✎) — an entry was corrected.
- **Transaction archived** — rust (✖) — an entry left the active Ledger.
- **Transaction restored** — dusty — an archived entry was restored.
- **Holding created/edited/deleted** — investment vault events.

**Key difference from Ledger:** You cannot edit or delete anything in Activity. It is an immutable audit trail — a "chronological trail of every change in your ledger."

<p align="center">
  <img src="assets/images/screenshots/activity.png" alt="Activity timeline grouped by date, including an entry recorded while offline" width="280" />
</p>
<p align="center"><sub>Evidence: the read-only Activity timeline, grouped by date and including a queued offline entry.</sub></p>

### 6. New Entry — "Pin a new entry"

The New Entry screen (`src/app/new.tsx`) is used for both creating and correcting entries:

- **Type toggle:** "Money out" (rust) or "Money in" (sage).
- **Amount input** — typed as major units (decimals, e.g. `10.50`), converted to integer minor units (cents, e.g. `1050`) before sending to the backend.
- **Currency picker** — choose the currency this specific entry was recorded in (may differ from your display currency).
- **Category picker** — income categories (Salary, Freelance, Gift, Other) or expense categories (Food, Rent, Utilities, Transport, Entertainment, Health, Shopping, Other).
- **Date & time pickers.**
- **Optional note.**
- **Submit** → React Hook Form validates with Zod, then converts the amount to integer minor units. A transaction mutation updates cached Ledger data immediately and sends the write to the backend or queues it while offline. After sync, transaction and activity queries are refreshed.

<p align="center">
  <img src="assets/images/screenshots/new-entry.png" alt="New Entry screen showing Type it, Say it, and Scan it choices" width="280" />
</p>
<p align="center"><sub>Evidence: the New Entry screen with the Type it, Say it, and Scan it choices.</sub></p>

### 7. Charts — Scrapbook of the Month

The Charts screen (`src/app/(tabs)/charts.tsx`) shows visual summaries:

- **Where it went** — Horizontal bars of expenses by category.
- **Where it came from** — Horizontal bars of income by category.
- **How the month ran** — Daily running-balance bars.
- **The tally** — List of every expense category with its share of the month.

### 8. Settings

The Settings screen (`src/app/(tabs)/settings.tsx`) has preference and account cards:

- **Display currency** — Choose how amounts are shown across all pages (USD, EUR, GBP, LKR, INR, AUD, CAD, SGD). The choice is saved in SecureStore and stays selected until changed. Changing display currency does **not** rewrite stored amounts; entries are converted for display using the app's local reference rates.
- **Lock this ledger** — On by default when the phone can authenticate. A vintage sealed page covers the journal whenever the app opens with a restored session or returns from the background, and the phone is asked for Face ID, a fingerprint, or the device passcode. Turning the lock on confirms the check first; turning it off is immediate. **Lock the ledger now** lets you try the seal on demand. Camera, gallery, and microphone prompts are treated as part of the entry in progress, so they do not re-seal an already-open form; a system screen left in the background for more than five minutes still seals it on return. The preference is kept per account in SecureStore, and no face, fingerprint, or passcode data is ever stored by Pennywise.
- **Quick-add widget (Android)** — **Add the quick-add widget** opens the launcher's pin prompt for the vintage Pennywise page. The widget opens `/new?source=widget`; if the app is restoring a session or still sealed, the request is replayed after sign-in and unlock. If the launcher does not support pinning from inside an app, the card explains how to add it from the home-screen widget picker.
- **Evening check-in** — Optionally receive one local reminder each day. It is off by default; turning it on explains and requests notification permission, and the time can be changed (default **8:30 PM**). The selected clock time follows the phone's current time zone. Tapping the reminder opens the Type, Say, and Scan choices, even after a cold start or while the ledger is sealed; voice or receipt details remain a draft until reviewed and saved. The preference is kept per account on this phone, and its scheduled reminder is canceled when you sign out. If Android cannot create Pennywise's notification category, the reminder uses Android's default category instead.
- **The one keeping this ledger** — Shows your name and email. **"Close the ledger"** signs you out and clears local data only when no writes are pending. If writes are waiting to sync, you must stay signed in or explicitly discard those device-only changes.

<p align="center">
  <img src="assets/images/screenshots/settings-lock.png" alt="Settings showing the ledger lock control, display currency picker, and account card" width="260" />
  &nbsp;&nbsp;
  <img src="assets/images/screenshots/settings-widget-reminder.png" alt="Settings showing the Android quick-add widget and evening check-in controls" width="260" />
</p>
<p align="center"><sub>Evidence: Settings for ledger lock and display currency (left), and the Android quick-add widget and evening check-in (right).</sub></p>

### 9. Budget Envelopes — The Envelope Drawer

The Envelope Drawer (`src/app/budgets.tsx`) gives every expense category an optional monthly limit:

- **A limit per category** — Food, Rent, Utilities, Transport, Entertainment, Health, Shopping, and Other can each hold a different monthly amount. Limits are saved on this phone per account and repeat every month until changed.
- **Paper progress** — Each envelope shows spending for the selected month, how much is left, and a ruled progress bar. It turns gold at **80%** and burgundy once the envelope is full; over-spending is shown as a positive "over" figure instead of hiding the overrun.
- **Cached, offline progress** — Spending is calculated from the same month query as Today, already cached on the device. The envelopes keep filling offline, including entries that are still queued to sync.
- **Two local nudges** — If envelope alerts are allowed, Pennywise posts one local notification when a category crosses **80%** and another at **100%**. Each threshold speaks once per month; raising a limit or deleting an entry below a threshold lets a future crossing alert again.
- **A dashboard summary** — Today shows the three envelopes with the highest usage, with **Manage** opening the full drawer.
- **Currency-safe limits** — A limit is stored with the currency it was entered in, so changing the display currency converts the envelope instead of rewriting the saved limit.

### 10. Monthly Letter — A Page from Your Own Numbers

The monthly letter (`src/app/letter.tsx`) turns the selected month into a short handwritten note. It is computed entirely on the phone from the cached month entries:

- **Top category** — the category with the largest converted expense total, with its share of the month's spending.
- **Biggest page** — the single largest expense, including its note, category and date.
- **Savings versus last month** — savings here means income minus expenses for the month, not the Vault. The letter compares it with the previous month's net, and explains when last month's page is empty, still loading, or not saved on this phone.
- **Handwritten, not generated** — Caveat text and typed financial figures sit on the journal paper. No AI request is made for this screen.
- **Offline by design** — both the selected month and the previous month come from the existing month query cache. If last month's page is absent offline, the letter says so instead of failing.
- **A dashboard invitation** — Today shows a sealed-letter card with a one-line preview and opens `/letter`.

### 11. Receipt Scanning — "Read a receipt for me"

The Receipt Clip (`src/components/ReceiptClip.tsx`) lets you scan a paper receipt with your phone's camera and have it pre-fill a new entry:

- **Camera capture** — Uses `expo-camera` to take a photo of the receipt directly within the app.
- **Gallery fallback** — Uses `expo-image-picker` to choose an existing photo from your photo library.
- **Receipt parsing** — The photo is sent to the backend (`POST /api/receipts/parse`) which uses OCR/vision to extract the amount, currency, category, merchant, and date.
- **Pre-fill only** — The reading pre-fills the New Entry form but is never saved until you review it and tap "Add to the ledger."
- **Amount confidence** — If the model couldn't read the amount confidently, the amount field is left blank for you to fill in manually.

### 12. Voice Dictation — "Speak it in"

The Voice Clip (`src/components/VoiceClip.tsx`) lets you dictate a transaction using your device's microphone:

- **Speech recognition** — Uses the native `expo-speech-recognition` module to transcribe your voice in real time. Live microphone dictation requires a native build; Expo Go can still use the text-entry fallback.
- **Type or speak** — You can speak into the microphone or type your entry manually.
- **Parse to entry** — The transcript is sent to the backend (`POST /api/voice/parse`) which extracts the amount, currency, category, and date.
- **Pre-fill only** — Like receipts, the dictated draft pre-fills the form for your review before pinning.

---

## 📴 Offline & Sync Workflow

1. **Cache data while online.** TanStack Query fetches transactions, investments, and activity from the backend. Successful results and paused transaction writes are persisted in AsyncStorage without a seven-day expiry, so time offline alone does not discard unsent work. Cached reads can be stale until the server is reachable again. After login, the app prefetches three recent months of transactions, the first archived page, investments, and recent activity.
2. **Detect connectivity.** NetInfo reports device internet availability independently of the signed-in session. The app displays an offline banner only when connectivity is unavailable and a brief green banner when it returns. TanStack Query separately pauses queued writes until both connectivity and an authenticated session are available.
3. **Keep working with cached data.** The Ledger and dashboard continue to use cached transactions. Create, edit, archive, restore, and undo transaction actions update the cache optimistically and queue their server mutations while offline. Budget envelopes use the same cached month data, so their progress and 80%/100% alerts keep working offline too. The monthly letter is assembled from those cached entries as well, including the previous month when it has been saved on the phone.
4. **Replay safely.** Transaction writes share a mutation scope so they replay in order. New entries receive a UUID `clientId`; the backend uses it to make retried creates idempotent and avoid duplicates. Edits include the transaction revision they were based on. The backend applies an edit only if that revision is still current; otherwise it returns a conflict, the optimistic edit is rolled back, the latest data is refetched, and the user is told to review and reapply the change. Changes are never silently merged or overwritten.
5. **Refresh after reconnect.** Paused mutations resume only when both connectivity and an authenticated session are available. Once writes sync, transaction and activity queries refresh from the backend. A rejected queued write is rolled back and shown in a persistent in-app notice with a dismiss action; activity events are server-generated and appear after sync rather than being added optimistically.
6. **Protect pending work.** Sign out is blocked while writes are pending unless the user explicitly chooses to discard them; unresolved sync notices must also be reviewed and dismissed. If a refresh token is no longer valid, queued writes remain persisted and paused; the app asks the user to sign in again and prevents a different account from replaying those writes. Users can explicitly discard the old queue before switching accounts.
7. **Clear on completed sign out.** After there are no pending writes (or the user explicitly discards them), logout removes the persisted query cache and queue from the device. Tokens remain in SecureStore, not in the query cache.

Login, registration, email verification, password recovery, receipt parsing, and voice parsing require a backend connection. The Vault can show previously cached holdings offline, but it is read-only; investment changes and withdrawals require internet and are not queued. Budget envelopes and the monthly letter are local to the phone: limits, progress, threshold alerts, and the letter's arithmetic all continue to work without a connection.

---

## 🔗 How the Backend Connects to the UI

### API Client (`src/api/client.ts`)

A thin `fetch` wrapper that talks to the backend (Vercel serverless Express):

```
BASE_URL = EXPO_PUBLIC_API_URL || https://pennywise-backend.vercel.app/api
```

Every request automatically:
1. Reads the access token from `expo-secure-store`.
2. Sends it as `Authorization: Bearer <token>`.
3. Aborts after 18 seconds and reports network failures separately from HTTP errors.
4. Refreshes an expired mobile session when possible, then retries once.
5. Parses the JSON response and throws `ApiError` on non-OK responses.

The base URL is `EXPO_PUBLIC_API_URL` when provided; otherwise it defaults to the deployed Pennywise API. `EXPO_PUBLIC_*` values are included in the app bundle and must never contain secrets.

### Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/login` | POST | Sign in, returns access token |
| `/auth/register` | POST | Create account, returns access token |
| `/auth/logout` | POST | Sign out |
| `/auth/me` | GET | Get the authenticated user's profile |
| `/auth/forgot-password` | POST | Send reset code to email |
| `/auth/verify-email` | POST | Verify email with 6-digit code |
| `/auth/resend-verification` | POST | Resend verification code |
| `/auth/reset-password` | POST | Reset password with code |
| `/transactions` | GET | List transactions (with filters) |
| `/transactions` | POST | Create a transaction; mobile sends `clientId` for idempotent retries |
| `/transactions/:id` | PATCH | Update an existing transaction |
| `/transactions/:id` | DELETE | Archive a transaction |
| `/transactions?archived=true` | GET | List archived transactions |
| `/transactions/:id/restore` | POST | Restore an archived transaction |
| `/activity` | GET | List activity events (read-only history) |
| `/investments` | GET | List active investment holdings |
| `/investments?archived=true` | GET | List archived investment holdings |
| `/investments/:id/restore` | POST | Restore an archived holding |
| `/receipts/status` | GET | Check if OCR receipt parsing is configured |
| `/receipts/parse` | POST | Parse a receipt photo into a draft entry |
| `/voice/status` | GET | Check if voice dictation is configured |
| `/voice/parse` | POST | Parse a voice transcript into a draft entry |
| `/stickers` | GET | List scrapbook stamps |

### Data Flow (Example: Creating a Transaction)

```
User taps "+" button
    → New Entry screen opens
    → Form validates and converts amount to integer minor units
    → App generates a clientId and runs the shared create mutation
    → Optimistic transaction appears in the Ledger/dashboard immediately
    → Online: POST /api/transactions with Bearer token and clientId
      Offline: mutation pauses and is persisted with the query cache
    → Backend returns the saved transaction; client replaces the optimistic item
    → Transaction and Activity queries refresh after sync
```

### Data Flow (Example: Login)

```
User taps "Sign in"
    → AuthContext.login(email, password)
    → api.login(email, password) → POST /api/auth/login
    → Backend validates credentials, checks email verification
    → If unverified: throws 403 "Please verify your email before signing in"
        → AuthContext returns { ok: false, needsVerification: true }
        → UI auto-navigates to /verify-email with email pre-filled
    → If verified: returns { token, refreshToken, user }
    → Tokens and saved profile stored in expo-secure-store
    → User object stored in AuthContext
    → RootNavigator detects user → redirects to / (tabs dashboard)
    → Recent transactions, archived entries, investments, and activity are prefetched
```

### Token Storage Strategy

- **Access token:** Kept in memory for requests and persisted in `expo-secure-store`.
- **Refresh token and saved account profile:** Stored in `expo-secure-store`; refresh tokens rotate through the backend.
- **Budget envelopes:** Monthly limits, the alert preference, and the per-month threshold record live in AsyncStorage under the signed-in account. They never go to the backend and are not part of the transaction queue.
- **On logout:** The sign-out action removes this phone's saved pages and session only after pending changes are synced or explicitly discarded. If the session expires, pending changes stay on the phone and pause until the same account signs in again. A network error alone does not log the user out.

---

## 📊 Ledger vs Activity — What's the Difference?

This is a common point of confusion. Here is the distinction:

| | **Ledger** (`/transactions`) | **Activity** (`/activity`) |
|---|---|---|
| **Purpose** | Manage your transactions | View history of everything that happened |
| **Can edit?** | Yes — correct or delete entries | No — read-only audit trail |
| **Can delete?** | Entries can be archived and restored | No |
| **Can filter?** | Yes — by type, category, search, date | No — chronological only |
| **Can sort?** | Yes — by date (newest first) | Yes — chronological (newest first) |
| **Shows amounts?** | Yes, converted to display currency | Yes, colour-coded by direction |
| **Best for** | Fixing a wrong entry, removing a duplicate, seeing this month's spending | Seeing "what happened when" — an audit trail |

**Analogy:** The Ledger is your checkbook where you can cross things out and fix mistakes. The Activity log is the bank statement that shows every transaction in order — you can look at it, but you can't change it.

**Colour convention:**
- **Sage (green)** = money coming in (+ income, + vault deposit, + holding created)
- **Rust (red)** = money going out (− expense, − vault withdrawal, − transaction archived, − holding deleted)
- **Dusty** = neutral metadata (value updates, edits)

---

## 📱 Screens Overview

| Screen | Route | Purpose |
|--------|-------|---------|
| Login | `/(auth)/login` | Sign in with email + password |
| Register | `/(auth)/register` | Create new account |
| Verify Email | `/(auth)/verify-email` | Enter 6-digit OTP code |
| Forgot Password | `/(auth)/forgot-password` | Send reset code to email |
| Reset Password | `/(auth)/reset-password` | Set new password with code |
| **Dashboard** | `/(tabs)/index` | Month balance, figure cards, envelopes, monthly letter, recent entries, + button |
| **Ledger** | `/(tabs)/transactions` | Active and archived entries, filter, edit, restore |
| **Vault** | `/vault` | Active holdings, archived holdings, and restore |
| **Budget Envelopes** | `/budgets` | Per-category monthly limits, progress, and threshold alerts |
| **Monthly Letter** | `/letter` | Handwritten local summary of top category, biggest expense, and savings vs last month |
| **Charts** | `/(tabs)/charts` | Category bars and daily running balance |
| **Activity** | `/(tabs)/activity` | Read-only chronological event history |
| **Settings** | `/(tabs)/settings` | Display currency, ledger lock, user profile, sign out |
| **New Entry** | `/new` | Create or correct a transaction (modal) |
| **Quick-add widget** | Android home screen | Vintage 2×2 page that opens `/new` after sign-in and unlock |

---

## 🛠️ Tech Stack

Pennywise is two deployables: the **Expo / React Native app** in this repository and a separate **Express API** (`pennywise-backend`).

### 📱 Mobile app (this repository)

| Area | Technology | Use in Pennywise |
|------|------------|-------------------|
| Mobile runtime | React Native 0.88, React 19, Expo SDK 58, TypeScript | Cross-platform application and native device builds. |
| Navigation | Expo Router | File-based routes, modal and tab navigation, and auth-gated screens. |
| Server state and offline writes | TanStack Query v5, `@tanstack/react-query-persist-client` | Query caching, persisted cache, optimistic transactions, and paused mutation replay. |
| Connectivity | `@react-native-community/netinfo` | Feeds online/offline state into TanStack Query. |
| Device persistence | AsyncStorage and Expo SecureStore | AsyncStorage persists selected query data and paused writes; SecureStore holds tokens, profile, display currency, and the per-account ledger-lock preference. |
| Ledger lock | `expo-local-authentication` | The phone checks Face ID, fingerprint, or passcode whenever a restored session opens or returns from the background. The app only receives success or an error code. |
| Budget envelopes | TanStack Query month cache + AsyncStorage | Per-category monthly limits stored per account, with progress computed from already-cached transactions so it works offline. |
| Envelope alerts | `expo-notifications` | Local 80% and 100% alerts evaluated on the phone from cached spending, deduplicated once per threshold per month. |
| Monthly letter | Local aggregation of TanStack Query month data | Top category, biggest expense, and savings comparison written into a handwritten page; no AI request or backend endpoint. |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` | Validates entry and authentication forms before submitting. |
| Native features | `expo-camera`, `expo-image-picker`, `expo-speech-recognition`, `expo-notifications`, `expo-crypto`, `expo-local-authentication` | Receipt capture/gallery selection, native speech recognition, the daily evening reminder, transaction client IDs, and the device biometric/passcode check for the ledger lock. |
| Android widget | `react-native-android-widget` | A 2×2 vintage quick-add page with a native deep link to `/new`; a Settings action opens the launcher's pin prompt. |
| UI | React Native components, `StyleSheet`, `FlatList`, custom theme/components | Scrapbook presentation, lists, and custom bar visualizations. |
| App state | React Context | Authentication, the app lock, selected display currency, and selected month. |
| API client | `fetch` + typed API helpers | Authenticated requests to the Pennywise REST API, including timeout and session refresh handling. |
| Native builds | EAS Build | Cloud builds for internal Android APKs and store-ready production artifacts. |

Charts are rendered with React Native views and lists; this app does not use a third-party charting package.

### 🔐 Backend API (`pennywise-backend`)

| Area | Technology | What it does here |
|------|------------|-------------------|
| Runtime | Node.js | Runs the server. |
| Language | TypeScript (7.0.2) | Typed code, compiled with `tsc` to `dist/`. |
| Framework | Express 5.3 | REST API, routing, middleware. |
| Database | MongoDB Atlas | Cloud database. |
| ODM | Mongoose 9 | Schemas, models, indexes, validation. |
| Validation | Zod 4 | Checks request bodies (`src/validators/`). |
| Authentication | `jsonwebtoken` | Short-lived JWT access tokens (15 min by default). |
| Password security | `bcryptjs` | Password hashing. |
| Refresh tokens | Node `crypto` (`utils/crypto.ts`) | Random refresh tokens, stored only as SHA-256 hashes. |
| Email | Nodemailer (SMTP) | Sends the 6-digit verification and reset codes. |
| Security headers | Helmet | Standard HTTP security headers. |
| CORS | `cors` | One allowed browser origin from `CORS_ORIGIN`. |
| Config | `dotenv` | Reads environment variables. |
| AI features | OpenAI-compatible API or Gemini, called with plain `fetch` | Receipt and voice parsing, with fallback providers (default model `gpt-4o-mini`). |
| Dev tools | `tsx` | Runs TypeScript with auto-restart (`npm run dev`). |
| Hosting | Vercel (serverless Express), with a `railway.json` for Railway | HTTPS API for the mobile app. |

### ✉️ Reminders & message delivery

| Surface | Technology | What it does |
|---------|------------|--------------|
| Evening check-in reminder | `expo-notifications` | Schedules one local notification per day at the user's chosen time, kept per account on the device. Tapping it opens a blank entry, and the reminder is cancelled on sign-out. |
| Envelope threshold alerts | `expo-notifications` (on-device) | Posts one local notification when cached spending crosses 80% and 100% of a category's monthly limit. Each threshold is announced once per month, and tapping the alert opens the envelope drawer. |
| Verification & reset codes | Nodemailer (backend) | Sends the 6-digit email codes used to verify accounts and reset passwords. |
| AI draft capture | OpenAI-compatible API / Gemini (backend) | Turns a receipt photo or voice transcript into an editable entry draft — never saved without review. |

---

## 📁 Project Structure

```
src/
├── app/                    # Expo Router screens and layouts
│   ├── _layout.tsx         # Providers, persisted-query restore, auth-gated stack
│   ├── (auth)/             # Login, registration, email verification, password reset
│   ├── (tabs)/             # Dashboard, Ledger, Charts, Activity, Settings
│   ├── new.tsx             # Create/edit transaction modal
│   ├── vault.tsx           # Investment holdings
│   ├── budgets.tsx         # Monthly budget envelopes and threshold alerts
│   └── letter.tsx          # Local monthly letter from cached entries
├── api/                    # API client and endpoint methods
├── components/             # Shared scrapbook UI, forms, receipt and voice clips
├── context/                # Auth, app lock, currency, and selected-month state
├── hooks/                  # Connection status and local budget envelope hooks
├── offline/                # Persisted QueryClient and transaction mutation defaults
├── theme/                  # Colors, typography, and native design tokens
├── types.ts                # Shared mobile API/domain types
└── utils/                  # Money, dates, storage, statistics, budgets, alerts, letters, and app lock
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js compatible with the installed Expo SDK and npm
- An Expo account for EAS cloud builds
- Expo Go (optional; native speech recognition and iOS Face ID are not available in Expo Go)
- Android Studio (optional, for Android emulator)

### 1. Clone the repository

```bash
git clone https://github.com/lasandisal/pennywise-mobile.git
cd pennywise-mobile
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Optionally create a `.env` file in the project root to point the app at a backend:

```env
EXPO_PUBLIC_API_URL=https://your-backend-url/api
```

If unset, the client uses the deployed Pennywise API URL defined in `src/api/client.ts`. This variable is public and bundled into the app: **never put API keys, database credentials, or other secrets in `EXPO_PUBLIC_*` variables**. Provider credentials belong in the backend's environment, not this mobile project.

### 4. Start the development server

```bash
npx expo start
```

Choose your platform:

- Press `a` — Android emulator
- Press `w` — Web browser
- Scan the QR code with **Expo Go** for supported features, or install a native build to test native speech recognition.

To clear the cache:

```bash
npx expo start -c
```

## 📦 EAS Builds

### Latest APK (v2.0.0 preview, versionCode 8)

**[⬇ Download Pennywise v2 for Android →](https://github.com/lasandisal/pennywise-mobile/releases/download/v2.0.0-preview8/Pennywise.apk)**

Release page: **[v2.0.0-preview8](https://github.com/lasandisal/pennywise-mobile/releases/tag/v2.0.0-preview8)**

**Before installing:** read the quick **[Limitations — Android, iOS, and other platforms](./LIMITATIONS.md)** note. This is an internal preview APK (`versionCode 8`), not a store release.

Open the APK link on an Android device, download it, and install it. Android may ask you to allow installs from your browser or file manager. The APK is attached to the GitHub Release, so it stays available even if the Expo build page changes.

Its SHA-256 is `501342552128F1777EDBA4344BF62651A26FB8131EC6816B0AC9E1551C40284D`; you can verify the download with `Get-FileHash Pennywise.apk -Algorithm SHA256` on Windows or `shasum -a 256 Pennywise.apk` on macOS/Linux.

### Internal Android APK for device testing

The `preview` profile uses internal distribution and produces an installable APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

When the cloud build succeeds, open its Expo build link on the Android device and install the APK. Reuse the same Android signing keystore and package ID (`com.lasandisal.pennywise`) to update an existing installation without removing its local data.

### Android build for store distribution

```bash
npx eas-cli@latest build --platform android --profile production
```

The `production` profile is for store distribution and produces the Android store artifact. EAS build profiles and signing credentials are configured in `eas.json` and the Expo project. Icon, splash-screen, permission, and native dependency changes require a new native build. This repository does not currently configure EAS Update, so standalone installs do not receive JavaScript changes automatically.

---

## 🎨 Design Philosophy

Pennywise uses a **scrapbook/journal-inspired design** ("tea-stained paper") to make financial management feel personal rather than clinical.

**Visual language:**
- Parchment `#F4EBDD` and cream `#FFF9EF` paper surfaces — never pure white.
- Warm ink `#3D2B25` text on paper, `#59382F` mahogany rules — never pure black or cold grey.
- **Burgundy `#803F46`** = expense / money out.
- **Sage `#A4AA8A`** = income / money in.
- **Dusty rose `#D8A7A0`**, **coffee `#8A6853`** and **antique gold `#C5A46D`** = accents, washi tape and stamps.
- Muted washi tape on important cards and pinned notes; repeated ledger rows stay mostly plain for readability.
- Soft paper shadows, stamped category labels, ticket-like buttons, dashed rules, and hand-inked navigation.
- Slight card rotations (±1°) and parchment-toned decoration keep the scrapbook feeling warm, not crowded.
- Fonts: `Playfair Display` (headings), `DM Sans` (body and every financial figure), `Caveat` (handwritten margin notes).

---

## 🔐 Storage & Authentication

| Platform | Storage | Why |
|----------|---------|-----|
| Android / iOS | `expo-secure-store` | Encrypted native keystore/keychain |
| Web (development) | `localStorage` | Convenience only — not for production |
| Persisted query cache | AsyncStorage | Selected query results and paused transaction mutations; no time-based expiry |

**Auth strategy:** JWT access token (short-lived) + rotating refresh token. If a refresh token is reused (stolen), the backend revokes **all** sessions for that user — a stolen token cannot be used to hijack the account indefinitely.

The app persists successful transaction, investment, and activity queries plus paused transaction mutations in AsyncStorage without a time-based expiry. The persisted cache is versioned and cleared on completed sign out; access and refresh tokens, the saved account profile, display currency, and the per-account app-lock preference remain in SecureStore. Transaction creates, edits, archives, and restores are serialized and replayed after reconnecting. The backend enforces create idempotency with a unique per-user `clientId` index and uses revision checks to reject stale transaction edits.

**Ledger lock:** The app-lock preference is stored per account under `pennywise.appLock.<userId>` in SecureStore. If no choice has been saved, it is treated as on when the phone has a screen lock, fingerprint, or Face ID. The lock engages for a restored session when the app opens and on every return from the background; it does not immediately re-prompt after a fresh login. Camera, gallery, and speech prompts are treated as part of the current entry, so they do not re-seal an already-open form; if such a system screen keeps the app in the background for more than five minutes, the ledger seals on return. Verification is delegated to the operating system through `expo-local-authentication`. Pennywise never receives or stores biometric data, and the check works offline. Set a phone passcode, fingerprint, or Face ID before enabling it; the preference can be turned off under Settings → **Lock this ledger**.

Login, registration, email verification, password recovery, receipt parsing, and voice parsing require an internet connection. The Vault is read-only offline when cached holdings are available; investment writes and withdrawals require an internet connection and are never queued.

After adding a native module or changing native app configuration (such as icons, splash screen, or permissions), create a new native build. The EAS `preview` profile builds an installable Android APK with the native modules configured for this app.

---

## 🧪 Development

```bash
# Start the Expo dev server
npx expo start

# Start for web browser
npx expo start --web

# TypeScript typecheck
npx tsc --noEmit

# Lint (ESLint with Expo config)
npx expo lint

# Diagnose Expo dependency/config compatibility
npx expo-doctor

# Clear Metro cache
npx expo start -c
```

There is no test script configured in `package.json` yet.

---

## 🌱 Project Status

Pennywise Mobile is under active development and uses the Pennywise REST backend. The mobile app includes authentication, a biometric/passcode ledger lock, transaction management, offline transaction writes, activity history, display-currency settings, charts, investments, receipt drafts, and voice-entry drafts. Receipt and voice parsing depend on correctly configured backend AI providers; their results are drafts and must be reviewed before saving.

---

---

**Pennywise Mobile** — Making every little entry part of a bigger story. 💗

---

## Contact & licence

Questions, feedback or bug reports: [lasandisalwathura.me](https://lasandisalwathura.me)

© 2026 Pennywise. All rights reserved.