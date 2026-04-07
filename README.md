# Create Anything

Monorepo for the Create Anything platform with:

- A React Router + Vite web app in apps/web
- An Expo + React Native mobile app in apps/mobile

This README is designed to get a new developer from clone to running both apps locally.

## Table Of Contents

1. Overview
2. Project Structure
3. Tech Stack
4. Prerequisites
5. Quick Start
6. Running The Apps
7. Environment Variables
8. Troubleshooting
9. Mobile Release Notes (EAS)
10. Useful Commands

## Overview

Create Anything is split into two applications:

- Web app: server-side rendering enabled, React Router development server on port 4000 by default.
- Mobile app: Expo Router app powered by Metro and Expo CLI.

Each app has its own dependencies and lockfile strategy.

## Project Structure

```
create-anything/
  apps/
    web/      # React Router + Vite application
    mobile/   # Expo + React Native application
```

## Tech Stack

### Web (apps/web)

- React 18
- React Router 7
- Vite
- TypeScript
- Tailwind CSS + Chakra UI

### Mobile (apps/mobile)

- Expo SDK 54
- React Native 0.81
- Expo Router
- TypeScript
- patch-package for local dependency patches

## Prerequisites

- Linux/macOS/WSL recommended
- Node.js 20+
- npm 10+
- Bun 1.3+ (used by the web app workflow)
- For mobile device testing:
  - Expo Go app, or
  - Android Studio / Xcode simulator tooling

## Quick Start

### 1) Clone And Enter The Repository

```bash
git clone <your-repo-url>
cd create-anything
```

### 2) Install Web Dependencies

```bash
cd apps/web
bun install
```

### 3) Install Mobile Dependencies

```bash
cd ../mobile
npm install --legacy-peer-deps
```

Why legacy peer deps here: current dependency graph (Expo Router + React versioning) can trigger npm peer resolution conflicts without it.

## Running The Apps

### Web App

From apps/web:

```bash
bun run dev
```

Default URLs:

- Local: http://localhost:4000/
- Network: http://<your-lan-ip>:4000/

### Mobile App

From apps/mobile:

```bash
npx expo start --clear
```

Useful Expo shortcuts:

- Press a to open Android
- Press i to open iOS (macOS only)
- Press w to open web preview

Metro default URL is typically:

- exp://<your-lan-ip>:8081

## Environment Variables

### Mobile

- Uses apps/mobile/.env
- Expo exports EXPO_PUBLIC_* variables to the app runtime

### Web

- Vite is configured with envPrefix = NEXT_PUBLIC_
- Use NEXT_PUBLIC_* variables for client-safe values

## Troubleshooting

### web: react-router: not found

If bun run dev or npm run dev cannot find react-router:

```bash
cd apps/web
bun install
bun run dev
```

### mobile: expo or patch-package binary not found

This usually means node_modules is stale or was installed with a different linker strategy.

```bash
cd apps/mobile
rm -rf node_modules
npm install --legacy-peer-deps
npx expo start --clear
```

### mobile: npm ERESOLVE dependency conflict

Use:

```bash
npm install --legacy-peer-deps
```

### Patch warnings during mobile install

The project applies patches in apps/mobile/patches via patch-package. You may see version mismatch warnings when upstream package patch versions differ slightly. If behavior is correct, this is usually acceptable.

## Mobile Release Notes (EAS)

The mobile app includes EAS configuration in apps/mobile/eas.json with profiles:

- development
- preview
- production

To run EAS builds, install and authenticate EAS CLI, then run from apps/mobile:

```bash
npx eas build --platform android --profile preview
npx eas build --platform ios --profile production
```

## Useful Commands

### Web (apps/web)

```bash
bun run dev
npm run typecheck
```

### Mobile (apps/mobile)

```bash
npx expo start --clear
npx expo start --android
npx expo start --web
```

---

If you only want to run one app:

- Web only: install and run from apps/web
- Mobile only: install and run from apps/mobile
