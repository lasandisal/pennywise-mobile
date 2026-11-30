# Pennywise Mobile 💸📖

**A personal finance tracker with a scrapbook-inspired experience.**

Pennywise Mobile is the mobile application of Pennywise, designed to make managing personal finances simple, organised, and enjoyable. Built with React Native and Expo, it brings the Pennywise experience to mobile devices with a warm, journal-inspired interface.

> Your money, your story, your little financial journal. ✨

## ✨ Features

- **Authentication** – User registration, login, and session management.
- **Responsive UI** – Layouts designed to adapt to different screen sizes.
- **Personal Finance Management** – A mobile experience for tracking and organising finances.
- **Cross-Platform Support** – Built with Expo for Android, iOS, and web development.
- **Scrapbook-Inspired Design** – A warm visual experience featuring paper-like surfaces, earthy colours, and journal-inspired elements.

*Features are being progressively adapted as the mobile application develops.*

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Framework | React Native, Expo |
| Language | TypeScript |
| Navigation | Expo Router |
| Forms & Validation | React Hook Form, Zod |
| Authentication | Context API |
| Secure Storage | Expo SecureStore |
| Styling | React Native StyleSheet |

## 📁 Project Structure

```text
src/
├── app/                # Screens and file-based routing
│   ├── (auth)/         # Authentication screens
│   └── (tabs)/         # Main application navigation
├── api/                # API client and requests
├── components/         # Reusable UI components
├── context/            # Application context providers
├── hooks/              # Custom React hooks
├── theme/              # Colours, typography and spacing
├── types/              # TypeScript definitions
└── utils/              # Utility functions
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Expo Go (for physical device testing)
- Android Studio (optional, for Android emulator testing)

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

Replace the URL with your backend API address.

### 4. Start the development server

```bash
npx expo start
```

Choose your preferred platform:

- Press `a` to open an Android emulator.
- Press `w` to run the web version.
- Scan the QR code using Expo Go to run on a physical device.

To clear the development cache:

```bash
npx expo start -c
```

## 🎨 Design Philosophy

Pennywise uses a scrapbook-inspired design language to make financial management feel more personal and approachable.

The interface incorporates:

- Warm parchment and cream backgrounds.
- Earthy brown, dusty blue, sage, and rust accents.
- Paper-inspired cards and subtle shadows.
- Journal-inspired typography and visual details.
- Responsive layouts for different screen dimensions.

## 🔐 Storage & Authentication

Pennywise uses platform-aware token storage:

- **Android / iOS:** Expo SecureStore.
- **Web development:** Browser localStorage.

Browser localStorage is intended for development and testing; it does not provide the same protection as native secure storage.

## 🧪 Development

Run the following commands during development:

```bash
# Start Expo
npx expo start

# Start for web
npx expo start --web

# Run TypeScript checks
npx tsc --noEmit

# Run linting
npx expo lint
```

## 🌱 Project Status

Pennywise Mobile is actively under development. The application is being progressively adapted from the original web experience into a cross-platform mobile application, with a focus on native-friendly layouts, reusable components, and maintainable architecture.

---

**Pennywise Mobile** — Making every little expense part of a bigger story. 💗