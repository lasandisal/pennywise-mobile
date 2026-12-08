# Pennywise Mobile 💸📖

**A personal finance tracker with a scrapbook-inspired experience.**

Pennywise Mobile is the mobile application of Pennywise, designed to make managing personal finances simple, organised, and enjoyable. Built with React Native and Expo, it brings the Pennywise experience to mobile devices with a warm, journal-inspired interface.

> Your money, your story, your little financial journal. ✨

---

## 📖 Table of Contents

- [Full App Workflow](#-full-app-workflow)
- [How the Backend Connects to the UI](#-how-the-backend-connects-to-the-ui)
- [Ledger vs Activity — What's the Difference?](#-ledger-vs-activity---whats-the-difference)
- [Screens Overview](#-screens-overview)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Design Philosophy](#-design-philosophy)
- [Storage & Authentication](#-storage--authentication)
- [Development Commands](#-development)
- [Project Status](#-project-status)

---

## 🔄 Full App Workflow

Here is the complete end-to-end flow of how a user moves through Pennywise Mobile:

### 1. App Launch & Session Restore

```
App opens → RootLayout → SafeAreaProvider → QueryClientProvider
    → AuthProvider → CurrencyProvider → MonthProvider → RootNavigator
```

- `AuthProvider` restores the saved account profile and tokens from `expo-secure-store` without requiring a network request.
- Authenticated requests refresh expired access tokens when possible. A rejected/invalid session clears the account and returns to Login; network errors do not sign the user out.
- If no saved session exists, the user is shown the **Auth screens** (Login / Register).
- While the session is being restored, a loading spinner is shown.

### 2. Authentication Flow

```
Login / Register → API request → Backend validates → Access token returned
    → Token stored in expo-secure-store → User session established
    → Redirected to Dashboard (tabs)
```

**Login:** `POST /api/auth/login` — returns access token + user profile.  
**Register:** `POST /api/auth/register` — creates account, triggers email verification OTP, returns access token if auto-verified.  
**Forgot Password:** `POST /api/auth/forgot-password` — sends a 6-digit reset code to email.  
**Verify Email:** `POST /api/auth/verify-email` — submits the 6-digit code to verify the account.  
**Reset Password:** `POST /api/auth/reset-password` — uses the code + new password to reset.

**Auth gating:** The root `Stack` uses `Stack.Protected` guards:
- `guard={!!user}` — only authenticated users can see `(tabs)` and `new` screens.
- `guard={!user}` — only unauthenticated users can see `(auth)` screens.

If a user tries to access a tab screen while logged out, they are redirected to `/login`.  
If a logged-in user tries to access `/login` or `/register`, they are redirected to `/`.

### 3. Dashboard — "Today's Page"

The dashboard (`src/app/(tabs)/index.tsx`) is the home screen. It shows:

1. **Month selector** — `MonthStepper` lets you flip between months (previous / current / next).
2. **Month balance card** — Shows the net balance for the selected month (income − expense), converted to your display currency.
3. **Four figure cards** (tea-stained paper slips):
   - **Left over** — Net balance for the month (sage if positive, rust if negative).
   - **Money in** — Total income for the month (sage).
   - **Money out** — Total expenses for the month (rust).
   - **The vault** — Current value of all investments/holdings (dusty).
4. **Recently pinned** — The 5 most recent entries for the selected month, each shown as a paper slip with category stamp, amount (sage = income, rust = expense), and date.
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
- **Offline** — Cached entries remain available; creates, edits, archives, restores, and undo actions are queued in order and marked while waiting to sync. The first page of archived entries is prefetched for offline restore; load more while online to cache older pages.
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
- **Submit** → `POST /api/transactions` (new) or `PATCH /api/transactions/:id` (edit) → invalidates transactions + activity queries → returns to previous screen.

### 7. Charts — Scrapbook of the Month

The Charts screen (`src/app/(tabs)/charts.tsx`) shows visual summaries:

- **Where it went** — Pie chart of expenses by category.
- **Where it came from** — Bar chart of income by category.
- **How the month ran** — Bar chart of running daily balance.
- **The tally** — List of every expense category with its share of the month.

### 8. Settings

The Settings screen (`src/app/(tabs)/settings.tsx`) has two cards:

- **Display currency** — Choose how amounts are shown across all pages (USD, EUR, GBP, LKR, INR, AUD, CAD, SGD). The choice is saved on the device and stays selected until changed. Changing display currency does **not** rewrite stored amounts — entries are converted on-the-fly for display only. Shows base currency and exchange rate.
- **The one keeping this ledger** — Shows your name and email. **"Close the ledger"** button signs you out, clears the stored token, but your entries remain in the database.

### 9. Receipt Scanning — "Read a receipt for me"

The Receipt Clip (`src/components/ReceiptClip.tsx`) lets you scan a paper receipt with your phone's camera and have it pre-fill a new entry:

- **Camera capture** — Uses `expo-camera` to take a photo of the receipt directly within the app.
- **Gallery fallback** — Uses `expo-image-picker` to choose an existing photo from your photo library.
- **Receipt parsing** — The photo is sent to the backend (`POST /api/receipts/parse`) which uses OCR/vision to extract the amount, currency, category, merchant, and date.
- **Pre-fill only** — The reading pre-fills the New Entry form but is never saved until you review it and tap "Add to the ledger."
- **Amount confidence** — If the model couldn't read the amount confidently, the amount field is left blank for you to fill in manually.

### 10. Voice Dictation — "Speak it in"

The Voice Clip (`src/components/VoiceClip.tsx`) lets you dictate a transaction using your device's microphone:

- **Speech recognition** — Uses `expo-speech-recognition` (native Web Speech API on mobile) to transcribe your voice in real time.
- **Type or speak** — You can speak into the microphone or type your entry manually.
- **Parse to entry** — The transcript is sent to the backend (`POST /api/voice/parse`) which extracts the amount, currency, category, and date.
- **Pre-fill only** — Like receipts, the dictated draft pre-fills the form for your review before pinning.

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
3. Parses the JSON response.
4. Throws `ApiError` on non-OK responses.

### Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/login` | POST | Sign in, returns access token |
| `/auth/register` | POST | Create account, returns access token |
| `/auth/logout` | POST | Sign out |
| `/auth/me` | GET | Restore session from token |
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
    → User fills: type=expense, amount=10.50, currency=USD, category=Food
    → User taps "Add to the ledger"
    → React Hook Form validates with Zod schema
    → useMutation calls api.createTransaction({ amountMinor: 1050, currency: "USD", ... })
    → POST /api/transactions with Bearer token
    → Backend creates transaction, issues OTP email verification if needed
    → Response: { success: true, data: { transaction } }
    → useMutation onSuccess:
        → invalidates ['transactions'] query → refetches ledger
        → invalidates ['activity'] query → refetches activity log
        → router.back() → returns to previous screen
    → TanStack Query caches result, UI re-renders with new entry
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
    → If verified: returns { token, user }
    → Access token stored in expo-secure-store
    → User object stored in AuthContext
    → RootNavigator detects user → redirects to / (tabs dashboard)
```

### Token Storage Strategy

- **Access token:** Stored in memory (React Context state) AND persisted in `expo-secure-store` (`pennywise.accessToken`).
- **Refresh token:** Stored in `expo-secure-store` (`pennywise.refresh_token`) — used by the backend for rotating refresh sessions.
- **On logout:** Both tokens are cleared from secure store, user state is cleared.

---

## 📊 Ledger vs Activity — What's the Difference?

This is a common point of confusion. Here is the distinction:

| | **Ledger** (`/transactions`) | **Activity** (`/activity`) |
|---|---|---|
| **Purpose** | Manage your transactions | View history of everything that happened |
| **Can edit?** | Yes — correct or delete entries | No — read-only audit trail |
| **Can delete?** | Yes — "tear it out" with confirmation | No |
| **Can filter?** | Yes — by type, category, search, date | No — chronological only |
| **Can sort?** | Yes — by date (newest first) | Yes — chronological (newest first) |
| **Shows amounts?** | Yes, converted to display currency | Yes, colour-coded by direction |
| **Best for** | Fixing a wrong entry, removing a duplicate, seeing this month's spending | Seeing "what happened when" — an audit trail |

**Analogy:** The Ledger is your checkbook where you can cross things out and fix mistakes. The Activity log is the bank statement that shows every transaction in order — you can look at it, but you can't change it.

**Colour convention (financial best practice):**
- **Sage (green)** = money coming in (+ income, + vault deposit, + holding created)
- **Rust (red)** = money going out (− expense, − vault withdrawal, − transaction deleted, − holding deleted)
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
| **Charts** | `/(tabs)/charts` | Pie/bar charts of income/expense by category |
| **Activity** | `/(tabs)/activity` | Read-only chronological event history |
| **Settings** | `/(tabs)/settings` | Display currency, user profile, sign out |
| **New Entry** | `/new` | Create or correct a transaction (modal) |

---

## 🛠️ Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| App framework | Expo (SDK 58) + TypeScript | EAS cloud builds for APK without Android Studio. TypeScript matches backend/web. |
| Navigation | Expo Router (stack + bottom tabs) | File-based routes, simple auth gating via `Stack.Protected`. |
| Server state | TanStack Query | Loading/error states, caching, retries, optimistic updates. |
| Global state | React Context (auth, currency, month) | Familiar pattern, easy to explain. |
| Token storage | expo-secure-store | Encrypted native storage (replaces cookies). |
| Forms | react-hook-form + Zod | Validation matches backend Zod rules, minimal re-renders. |
| Charts | react-native-gifted-charts | Native charts (Recharts is browser-only). |
| Lists | FlatList | Fast rendering with `keyExtractor` and `React.memo`. |
| Styling | StyleSheet + theme file | Single theme file for colours, fonts, spacing. |
| Native features | expo-camera/expo-image-picker, expo-speech-recognition, expo-local-authentication, expo-notifications, @react-native-community/netinfo | Receipt scan, biometric lock, reminders, voice entry, offline queue. |
| Builds | EAS (development build + preview APK) | Voice recognition needs development build; APK is the submission artifact. |
| Backend | Express + MongoDB Atlas + Mongoose | Unchanged from web app. |
| Auth | JWT access token + rotating refresh token | Short-lived access, revocable refresh sessions. |
| Hosting | Vercel (serverless Express) | Free HTTPS for Android release builds. |

---

## 📁 Project Structure

```
src/
├── app/                    # Expo Router file-based routes
│   ├── _layout.tsx         # Root layout: providers + auth-gated stack
│   ├── new.tsx             # New/Edit entry screen (modal)
│   ├── (auth)/             # Auth group — logged-out only
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── verify-email.tsx
│   │   ├── forgot-password.tsx
│   │   └── reset-password.tsx
│   └── (tabs)/             # Tab group — authenticated only
│       ├── _layout.tsx     # Bottom tab navigator (5 tabs)
│       ├── index.tsx       # Today's Dashboard
│       ├── transactions.tsx # Ledger (all entries)
│       ├── charts.tsx      # Scrapbook charts
│       ├── activity.tsx    # Activity log (read-only)
│       └── settings.tsx    # Currency + profile
├── api/                    # API layer
│   └── client.ts           # Fetch wrapper + all endpoint functions
├── components/             # Shared UI components
│   ├── EmptyState.tsx
│   ├── InkButton.tsx       # Ticket-stub button
│   ├── InvestmentForm.tsx
│   ├── InvestmentForm.tsx
│   ├── MonthStepper.tsx    # Month navigation (prev/next)
│   ├── PaperCard.tsx       # Cream paper card with tilt + washi tape
│   ├── ReceiptClip.tsx     # Receipt photo upload + OCR prefill
│   ├── Stamp.tsx           # Rubber-stamp category badge
│   ├── StickyNote.tsx      # Pale mustard sticky note
│   ├── TransactionForm.tsx
│   ├── TransactionList.tsx
│   ├── TransactionWorkspace.tsx
│   ├── VoiceClip.tsx       # Voice dictation
│   ├── Visualizer.tsx      # Charts component
│   ├── VaultPage.tsx       # Investment vault
│   └── WashiTape.tsx       # Decorative washi tape strip
│   └── WaxSeal.tsx         # Round press-and-go button
├── context/                # React Context providers
│   ├── AuthContext.tsx     # Session + token management
│   ├── CurrencyContext.tsx # Display currency + conversion
│   └── MonthContext.tsx    # Selected month (for month flipping)
├── hooks/                  # Custom React hooks
├── theme/                  # Design tokens
│   ├── colors.ts           # Tea-stained paper palette
│   ├── fonts.ts            # Playfair Display, Special Elite, Caveat
│   └── native.ts           # RN-compatible spacing, radius
├── types.ts                # TypeScript interfaces (shared with backend)
└── utils/                  # Pure utility functions
    ├── formatDate.ts       # Date formatting helpers
    ├── money.ts            # Integer minor-unit money math
    ├── secureStore.ts      # expo-secure-store wrapper
    └── stats.ts            # Summaries, groupings, trends
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm (or bun)
- Expo Go app on your physical device (optional, for testing)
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

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_API_URL=https://your-backend-url/api
```

Replace the URL with your deployed backend (e.g., your Vercel serverless Express instance).

### 4. Start the development server

```bash
npx expo start
```

Choose your platform:

- Press `a` — Android emulator
- Press `w` — Web browser
- Scan QR code with **Expo Go** — physical device (iOS/Android)

To clear the cache:

```bash
npx expo start -c
```

### 5. Build for production (APK)

```bash
npx expo install eas-cli --save-dev
npx eas-cli build --platform android
```

Voice recognition (`expo-speech-recognition`) requires a development build:

```bash
npx expo-cli build --profile development
```

---

## 🎨 Design Philosophy

Pennywise uses a **scrapbook/journal-inspired design** ("tea-stained paper") to make financial management feel personal rather than clinical.

**Visual language:**
- Parchment `#f4ecd8` and cream `#fbf6ea` backgrounds — never pure white.
- Ink `#3b2f2f` text — never pure black.
- **Rust `#b5543a`** = expense / money out.
- **Sage `#7c8b6a`** = income / money in.
- **Mustard `#d9a441`** and **dusty `#5b7c8d`** = accents.
- Washi tape strips on cards, torn-paper edges, dashed borders, slight card rotations (±1°).
- Fonts: `Playfair Display` (headings), `Special Elite` (body), `Caveat` (handwritten notes).

---

## 🔐 Storage & Authentication

| Platform | Storage | Why |
|----------|---------|-----|
| Android / iOS | `expo-secure-store` | Encrypted native keystore/keychain |
| Web (development) | `localStorage` | Convenience only — not for production |

**Auth strategy:** JWT access token (short-lived) + rotating refresh token. If a refresh token is reused (stolen), the backend revokes **all** sessions for that user — a stolen token cannot be used to hijack the account indefinitely.

The app persists only transaction, holding, and activity queries plus paused transaction mutations in AsyncStorage for up to seven days. The persisted cache is versioned and cleared on sign out; access and refresh tokens and the saved account profile remain in SecureStore. Transaction creates, edits, archives, and restores are serialized and can be replayed after reconnecting. The backend enforces create idempotency with a unique per-user `clientId` index.

Login, registration, verification codes, password recovery, receipt parsing, and voice parsing require an internet connection.

New native modules require a new development build. Run `npx expo run:android` / `npx expo run:ios`, or create a development build with EAS before testing offline on a device.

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

# Clear Metro cache
npx expo start -c
```

---

## 🌱 Project Status

Pennywise Mobile is actively under development. The application is adapted from the Pennywise web app, sharing the same backend, TypeScript types, Zod validation schemas, and design tokens. Core flows (auth, transactions, ledger, activity, settings, charts, currency switcher) are implemented; receipt scanning, voice entry, and vault/holdings features are being progressively wired to the backend.

---

---

**Pennywise Mobile** — Making every little entry part of a bigger story. 💗