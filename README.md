# frontend-ts-rtk

React + TypeScript frontend for the Austrian Civil Law assistant.

[![CI](https://github.com/bukoeu/burglawfrontend/actions/workflows/vitest-ci.yml/badge.svg)](https://github.com/bukoeu/burglawfrontend/actions/workflows/vitest-ci.yml)
[![CD](https://github.com/bukoeu/burglawfrontend/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/bukoeu/burglawfrontend/actions/workflows/deploy-pages.yml)
[![Tests](https://img.shields.io/badge/tests-vitest-6E9F18)](https://vitest.dev/)
[![Vite](https://img.shields.io/badge/vite-5.x-646CFF)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/react-18-61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/typescript-5.x-3178C6)](https://www.typescriptlang.org/)
[![Redux Toolkit](https://img.shields.io/badge/redux%20toolkit-2.x-764ABC)](https://redux-toolkit.js.org/)

Badges are configured for: https://github.com/bukoeu/burglawfrontend

## Features

- Legal chat with paragraph citations
- Interactive paragraph graph with reference navigation
- Austria map view
- Admin user management
- Admin logs tab

Backend integration is designed for the Spring API at http://localhost:8001.

## Tech Stack

- React 18
- TypeScript
- Redux Toolkit
- Vite
- Material UI
- Vitest

## Prerequisites

- Node.js 18+
- npm 9+
- Running backend API at http://localhost:8001

## Quick Start

```bash
npm install
npm run dev
```

Default app URL: http://localhost:5173

## Environment

Optional environment variable:

```bash
VITE_API_URL=http://localhost:8001
```

If VITE_API_URL is not set, the app uses relative /api requests and the Vite proxy configuration.

## Scripts

- npm run dev: start development server
- npm run build: create production build
- npm run preview: preview production build
- npm run test: run unit tests

## Testing

Run all tests:

```bash
npm run test
```

Run a single test file:

```bash
npx vitest run src/api/chat.test.ts
```

Run tests by name:

```bash
npx vitest run -t "chat api models"
```

## Project Structure

```text
src/
  api/
    admin.ts
    auth.ts
    chat.ts
    graph.ts
  components/
    GraphView.tsx
    UserManagement.tsx
    ChatWindow.tsx
    ...
  store/
    authSlice.ts
    chatSlice.ts
    graphSlice.ts
    usersSlice.ts
    uiSlice.ts
    store.ts
```

## Data Model Strategy

Typed model classes are used for API payload parsing and runtime validation.

- Admin: AdminUser, CreateUserRequest, PatchUserRequest
- Chat: ChatCitation, ChatReply
- Graph: GraphNode, GraphEdge, GraphStats, GraphData, GraphAnswerData

This keeps validation at the API boundary and simplifies reducers and components.

## Build And Deploy

Create a production build:

```bash
npm run build
```

Preview locally:

```bash
npm run preview
```

Deploy the dist folder to static hosting.

For GitHub Pages CD, set Repository Settings -> Pages -> Source to Deploy from a branch and select `gh-pages` / `/ (root)`.

## Standalone GitHub Repo Setup

If you want to publish only this folder as its own repository:

```bash
cd frontend-ts-rtk
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```

## Disclaimer

KI-generierte Information auf Basis oesterreichischen Rechts. Keine Rechtsberatung.
