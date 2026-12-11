# Pennywise Mobile 💸📖

<p align="center">
  <img src="assets/images/icon.png" alt="Pennywise piggy-bank app icon" width="132" />
</p>

**A personal finance tracker with a scrapbook-inspired experience.**

Pennywise Mobile is the mobile application of Pennywise, designed to make managing personal finances simple, organised, and enjoyable. Built with React Native and Expo, it brings the Pennywise experience to mobile devices with a warm, journal-inspired interface.

> Your money, your story, your little financial journal. ✨

---

## 📖 Table of Contents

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
    → AuthProvider → CurrencyProvider → MonthProvider
    → ConnectionStatusProvider → RootNavigator
```

- Previously saved pages and any pending changes are restored from this phone's storage. The navigator waits for restoration and local session initialization before showing its screens.
- `AuthProvider` restores the saved account profile and tokens from `expo-secure-store` without requiring a network request.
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
- `guard={!!user}` — only authenticated users can see `(tabs)` and `new` screens.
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
4. **Latest entries** — Up to 5 entries most recently added within the selected month, ordered by when they were recorded. Their transaction dates remain visible, including for backdated entries.
5. **Floating "+" button** — Bottom-right. Opens the **New Entry** screen to pin a new transaction.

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

### 6. New Entry — "Pin a new entry"

The New Entry screen (`src/app/new.tsx`) is used for both creating and correcting entries:

- **Type toggle:** "Money out" (rust) or "Money in" (sage).
- **Amount input** — typed as major units (decimals, e.g. `10.50`), converted to integer minor units (cents, e.g. `1050`) before sending to the backend.
- **Currency picker** — choose the currency this specific entry was recorded in (may differ from your display currency).
- **Category picker** — income categories (Salary, Freelance, Gift, Other) or expense categories (Food, Rent, Utilities, Transport, Entertainment, Health, Shopping, Other).
- **Date & time pickers.**
- **Optional note.**
- **Submit** → React Hook Form validates with Zod, then converts the amount to integer minor units. A transaction mutation updates cached Ledger data immediately and sends the write to the backend or queues it while offline. After sync, transaction and activity queries are refreshed.

### 7. Charts — Scrapbook of the Month

The Charts screen (`src/app/(tabs)/charts.tsx`) shows visual summaries:

- **Where it went** — Horizontal bars of expenses by category.
- **Where it came from** — Horizontal bars of income by category.
- **How the month ran** — Daily running-balance bars.
- **The tally** — List of every expense category with its share of the month.

### 8. Settings

The Settings screen (`src/app/(tabs)/settings.tsx`) has preference and account cards:

- **Display currency** — Choose how amounts are shown across all pages (USD, EUR, GBP, LKR, INR, AUD, CAD, SGD). The choice is saved in SecureStore and stays selected until changed. Changing display currency does **not** rewrite stored amounts; entries are converted for display using the app's local reference rates.
- **Evening check-in** — Optionally receive one local reminder each day. It is off by default; turning it on explains and requests notification permission, and the time can be changed (default **8:30 PM**). The selected clock time follows the phone's current time zone. Tapping the reminder opens the Type, Say, and Scan choices; voice or receipt details remain a draft until reviewed and saved. The preference is kept per account on this phone, and its scheduled reminder is canceled when you sign out. If Android cannot create Pennywise's notification category, the reminder uses Android's default category instead.
- **The one keeping this ledger** — Shows your name and email. **"Close the ledger"** signs you out and clears local data only when no writes are pending. If writes are waiting to sync, you must stay signed in or explicitly discard those device-only changes.

### 9. Receipt Scanning — "Read a receipt for me"

The Receipt Clip (`src/components/ReceiptClip.tsx`) lets you scan a paper receipt with your phone's camera and have it pre-fill a new entry:

- **Camera capture** — Uses `expo-camera` to take a photo of the receipt directly within the app.
- **Gallery fallback** — Uses `expo-image-picker` to choose an existing photo from your photo library.
- **Receipt parsing** — The photo is sent to the backend (`POST /api/receipts/parse`) which uses OCR/vision to extract the amount, currency, category, merchant, and date.
- **Pre-fill only** — The reading pre-fills the New Entry form but is never saved until you review it and tap "Add to the ledger."
- **Amount confidence** — If the model couldn't read the amount confidently, the amount field is left blank for you to fill in manually.

### 10. Voice Dictation — "Speak it in"

The Voice Clip (`src/components/VoiceClip.tsx`) lets you dictate a transaction using your device's microphone:

- **Speech recognition** — Uses the native `expo-speech-recognition` module to transcribe your voice in real time. Live microphone dictation requires a native build; Expo Go can still use the text-entry fallback.
- **Type or speak** — You can speak into the microphone or type your entry manually.
- **Parse to entry** — The transcript is sent to the backend (`POST /api/voice/parse`) which extracts the amount, currency, category, and date.
- **Pre-fill only** — Like receipts, the dictated draft pre-fills the form for your review before pinning.

---

## 📴 Offline & Sync Workflow

1. **Cache data while online.** TanStack Query fetches transactions, investments, and activity from the backend. Successful results and paused transaction writes are persisted in AsyncStorage without a seven-day expiry, so time offline alone does not discard unsent work. Cached reads can be stale until the server is reachable again. After login, the app prefetches three recent months of transactions, the first archived page, investments, and recent activity.
2. **Detect connectivity.** NetInfo reports device internet availability independently of the signed-in session. The app displays an offline banner only when connectivity is unavailable and a brief green banner when it returns. TanStack Query separately pauses queued writes until both connectivity and an authenticated session are available.
3. **Keep working with cached data.** The Ledger and dashboard continue to use cached transactions. Create, edit, archive, restore, and undo transaction actions update the cache optimistically and queue their server mutations while offline.
4. **Replay safely.** Transaction writes share a mutation scope so they replay in order. New entries receive a UUID `clientId`; the backend uses it to make retried creates idempotent and avoid duplicates. Edits include the transaction revision they were based on. The backend applies an edit only if that revision is still current; otherwise it returns a conflict, the optimistic edit is rolled back, the latest data is refetched, and the user is told to review and reapply the change. Changes are never silently merged or overwritten.
5. **Refresh after reconnect.** Paused mutations resume only when both connectivity and an authenticated session are available. Once writes sync, transaction and activity queries refresh from the backend. A rejected queued write is rolled back and shown in a persistent in-app notice with a dismiss action; activity events are server-generated and appear after sync rather than being added optimistically.
6. **Protect pending work.** Sign out is blocked while writes are pending unless the user explicitly chooses to discard them; unresolved sync notices must also be reviewed and dismissed. If a refresh token is no longer valid, queued writes remain persisted and paused; the app asks the user to sign in again and prevents a different account from replaying those writes. Users can explicitly discard the old queue before switching accounts.
7. **Clear on completed sign out.** After there are no pending writes (or the user explicitly discards them), logout removes the persisted query cache and queue from the device. Tokens remain in SecureStore, not in the query cache.

Login, registration, email verification, password recovery, receipt parsing, and voice parsing require a backend connection. The Vault can show previously cached holdings offline, but it is read-only; investment changes and withdrawals require internet and are not queued.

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
| **Dashboard** | `/(tabs)/index` | Month balance, figure cards, recent entries, + button |
| **Ledger** | `/(tabs)/transactions` | Active and archived entries, filter, edit, restore |
| **Vault** | `/vault` | Active holdings, archived holdings, and restore |
| **Charts** | `/(tabs)/charts` | Category bars and daily running balance |
| **Activity** | `/(tabs)/activity` | Read-only chronological event history |
| **Settings** | `/(tabs)/settings` | Display currency, user profile, sign out |
| **New Entry** | `/new` | Create or correct a transaction (modal) |

---

## 🛠️ Tech Stack

| Area | Technology | Use in Pennywise |
|------|------------|-------------------|
| Mobile runtime | React Native 0.88, React 19, Expo SDK 58, TypeScript | Cross-platform application and native device builds. |
| Navigation | Expo Router | File-based routes, modal and tab navigation, and auth-gated screens. |
| Server state and offline writes | TanStack Query v5, `@tanstack/react-query-persist-client` | Query caching, persisted cache, optimistic transactions, and paused mutation replay. |
| Connectivity | `@react-native-community/netinfo` | Feeds online/offline state into TanStack Query. |
| Device persistence | AsyncStorage and Expo SecureStore | AsyncStorage persists selected query data and paused writes; SecureStore holds tokens, profile, and display currency. |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` | Validates entry and authentication forms before submitting. |
| Native features | `expo-camera`, `expo-image-picker`, `expo-speech-recognition`, `expo-crypto` | Receipt capture/gallery selection, native speech recognition, and transaction client IDs. |
| UI | React Native components, `StyleSheet`, `FlatList`, custom theme/components | Scrapbook presentation, lists, and custom bar visualizations. |
| App state | React Context | Authentication, selected display currency, and selected month. |
| API client | `fetch` + typed API helpers | Authenticated requests to the Pennywise REST API, including timeout and session refresh handling. |
| Backend (separate service) | Express, Mongoose, MongoDB Atlas, JWT | Authentication, finance data, activity history, and receipt/voice parsing endpoints. |
| Backend hosting | Vercel | Hosts the API consumed by the mobile app. |
| Native builds | EAS Build | Cloud builds for internal Android APKs and store-ready production artifacts. |

Charts are rendered with React Native views and lists; this app does not use a third-party charting package.

---

## 📁 Project Structure

```
src/
├── app/                    # Expo Router screens and layouts
│   ├── _layout.tsx         # Providers, persisted-query restore, auth-gated stack
│   ├── (auth)/             # Login, registration, email verification, password reset
│   ├── (tabs)/             # Dashboard, Ledger, Charts, Activity, Settings
│   ├── new.tsx             # Create/edit transaction modal
│   └── vault.tsx           # Investment holdings
├── api/                    # API client and endpoint methods
├── components/             # Shared scrapbook UI, forms, receipt and voice clips
├── context/                # Auth, currency, and selected-month state
├── hooks/                  # Online and connection status hooks
├── offline/                # Persisted QueryClient and transaction mutation defaults
├── theme/                  # Colors, typography, and native design tokens
├── types.ts                # Shared mobile API/domain types
└── utils/                  # Money, date, secure storage, and statistics helpers
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js compatible with the installed Expo SDK and npm
- An Expo account for EAS cloud builds
- Expo Go (optional; native speech recognition is not available in Expo Go)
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

### Latest build

Install the newest Android build from EAS:

**[Pennywise — latest Android build →](https://expo.dev/accounts/lasandisal/projects/pennywise/builds/3f3fb48a-b877-471d-bf79-a5db3467b106)**

Open the link on an Android device, download the APK, and install it. The project already has `eas.json` profiles; do not run `build:configure` again.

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

The app persists successful transaction, investment, and activity queries plus paused transaction mutations in AsyncStorage without a time-based expiry. The persisted cache is versioned and cleared on completed sign out; access and refresh tokens, the saved account profile, and display currency remain in SecureStore. Transaction creates, edits, archives, and restores are serialized and replayed after reconnecting. The backend enforces create idempotency with a unique per-user `clientId` index and uses revision checks to reject stale transaction edits.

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

Pennywise Mobile is under active development and uses the Pennywise REST backend. The mobile app includes authentication, transaction management, offline transaction writes, activity history, display-currency settings, charts, investments, receipt drafts, and voice-entry drafts. Receipt and voice parsing depend on correctly configured backend AI providers; their results are drafts and must be reviewed before saving.

---

---

**Pennywise Mobile** — Making every little entry part of a bigger story. 💗

---

## Contact & licence

Questions, feedback or bug reports: [lasandisalwathura.me](https://lasandisalwathura.me)

© 2026 Pennywise. All rights reserved.