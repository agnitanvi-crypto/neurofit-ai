# My Health Compass

A modern health tracking application built with Next.js, TypeScript, and Bun.

## Features

- 🏥 Health Metrics Tracking
- 🏃 Activity Monitoring
- 🍎 Nutrition Tracking
- 😴 Sleep Analysis
- 📋 Medical Records Management
- 🎯 Goal Setting
- 🧠 AI-Powered Insights
- ⚙️ Settings Management

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Runtime:** Bun
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** Radix UI + shadcn/ui
- **State Management:** React Query
- **Charts:** Recharts
- **Animations:** Framer Motion

## Getting Started

1. Install dependencies:
```bash
bun install
```

2. Run the development server:
```bash
bun dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/                  # Next.js App Router
│   ├── (authenticated)/ # Protected routes
│   ├── login/          # Login page
│   ├── signup/         # Signup page
│   └── layout.tsx      # Root layout
├── src/
│   ├── components/     # React components
│   ├── contexts/       # Context providers
│   ├── pages/          # Page components
│   ├── hooks/          # Custom hooks
│   ├── lib/            # Utility functions
│   └── data/           # Mock data
└── public/             # Static assets
```

## Scripts

- `bun dev` - Start development server
- `bun build` - Build for production
- `bun start` - Start production server
- `bun lint` - Run ESLint
- `bun test` - Run tests
- `bun test:watch` - Run tests in watch mode

## License

MIT

