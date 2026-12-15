# CEB Attendance Management System (AMS)

The Next.js front end of the Ceylon Electricity Board Attendance Management System.

This project migrates the original AMS front end (ASP.NET MVC with jQuery) to **Next.js and TypeScript**. It is a technology migration, not a redesign: every screen, message, request and printed report matches the original system, which remains the single source of truth. The AMS server, its database and its API contracts are unchanged.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Production write protection](#production-write-protection)
- [Development guidelines](#development-guidelines)
- [Project status](#project-status)
- [Team](#team)

## Features

| Module | Pages |
| --- | --- |
| **Login and Main Operations** | Login, Registration, Dashboard (tiles decided by AMS for each user), Pending Tasks, My Tasks, Roster review |
| **Configuration** | Edit Users, Flexible (attendance configuration), Edit Profile, Change Password |
| **Attendance** | Time Card, Submit Time Card, Leaves, Pre and Post Movements, Work on Holiday (single and bulk), Attendance Correction, Time card review |
| **Reports** | Weekly Time Card, Duty Roster, Over Time Application, Over Time (all, skilled, NVQ and casual employees), Trainee payment, Time Card Status |

List pages and reports keep the original Copy, CSV, Excel, PDF and Print actions with the same output.

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| Next.js (App Router, Turbopack) | 16.4.6 | Routing, server routes, build |
| React | 19.3 | User interface |
| TypeScript | 5 | All application code |
| JSZip, pdfmake | 3.10, 0.3 | Excel and PDF export |
| Tailwind CSS | 4.3 | Base styles only; AMS pages use the original stylesheets |
| ESLint | 9 | Code checks |

No jQuery is used. The original jQuery plugins (bootstrap-select, bootstrap-datepicker, datetimepicker, bootstrap4-toggle, MonthPicker, Bootstrap modal and DataTables with Buttons) were rebuilt as React components that produce the plugins' own markup, so the original CSS applies unchanged.

## How it works

```
Browser (Next.js pages)
   │  amsPost("Controller/Action", body)
   ▼
Next.js server
   ├─ proxy.ts ............ sends signed-out visitors to /login
   ├─ /api/auth/* ......... sign in to AMS, logout, current user
   └─ /api/ams/[controller]/[action]
         gateway: write protection → AMS session cookie → original page as Referer
   ▼
Original AMS server (/AMSCEB, unchanged)
```

- Pages never contact AMS directly. Every call goes through the gateway on the Next.js server.
- The AMS session is kept in an **httpOnly** cookie, so page scripts cannot read it.
- Requests and responses pass through unchanged, so the original API contracts are kept exactly.
- Privileges and business rules are decided by AMS, not by this front end.

## Getting started

### Requirements

- Node.js 20 or later
- Network access to the AMS server

### Installation

```bash
git clone https://github.com/chamara053/Ams-rev.git
cd Ams-rev
npm install
```

Create a `.env.local` file in the project folder (see [Environment variables](#environment-variables)), then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to the login page. Sign in with your own AMS account.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `AMS_BASE_URL` | Yes | Address of the AMS server, including `/AMSCEB`. Used only on the server. |
| `AMS_WRITE_MODE` | No | Set to `approved-test-server` **only** on an approved test environment. |
| `AMS_TEST_BASE_URL` | No | Must equal `AMS_BASE_URL` for saving to be enabled. |

```env
# .env.local (never commit this file)
AMS_BASE_URL=http://<ams-host>:<port>/AMSCEB
```

`.env*` files are ignored by Git.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type check |

Run the type check, lint and build before every commit.

## Project structure

```
src/
├── app/
│   ├── (auth)/                     Login and registration (public)
│   ├── api/auth/                   Sign in, logout, current user
│   ├── api/ams/[controller]/[action]/   Gateway to the AMS actions
│   ├── api/ams-data/[...path]/     Profile images from AMS
│   └── dashboard/(ams)/            All signed-in pages, inside the original page frame
│       ├── attendance/             Attendance routes
│       ├── reports/                Reports routes
│       └── ...                     Main operations and configuration routes
├── components/
│   ├── layout/                     Page frame (header, profile menu, footer)
│   ├── legacy/                     React versions of the original jQuery plugins
│   ├── attendance/                 Attendance module
│   ├── reports/                    Reports module
│   ├── process/                    Pending Tasks, My Tasks
│   ├── configuration/              Configuration pages
│   ├── roster/                     Roster review
│   └── auth/                       Registration
├── services/
│   ├── ams/                        AMS client, server caller, action list, write protection
│   └── reports/                    Report data functions
├── lib/                            Dates, address map, session, HTML cleaning
├── styles/                         Original stylesheets, scoped under .ams-legacy
├── types/                          AMS request and response types
└── proxy.ts                        Route guard
public/ams/                         Original fonts and images
```

Route groups in brackets, `(auth)` and `(ams)`, organise the pages without changing their addresses.

## Production write protection

During development the application reads from the **production** AMS server, so every operation that can change data is blocked on the server before it reaches AMS:

- Only actions listed as reads in `src/services/ams/actions.ts` are forwarded. Anything else, including actions nobody has classified yet, is refused.
- The check runs in the gateway and again in `callAms()`, which is the only code that contacts AMS.
- Saving can be enabled only through server environment settings, and only for an approved test server that is not production. No browser setting can bypass this.
- A blocked save shows **"Saving is disabled"**. No record is changed and no success message is shown.

When you add a new AMS action, put it in the correct group in `actions.ts`. If you are not sure it only reads data, treat it as a write.

## Development guidelines

- **The original system is the reference.** Keep the same behaviour, messages, requests and layout. Do not add or remove features without agreement.
- **No dummy data.** Never hard-code data or fake a successful response.
- **Use the shared code.** Call AMS through `amsPost` (or `reportsApi`), use the components in `components/legacy`, and use `lib/dates.ts` for dates.
- **Keep AMS names exactly as they are**, including the original spelling of action and field names.
- **Adding a page:** register its actions in `actions.ts`, add types, build the component in its module folder, add the route under `app/dashboard/(ams)`, and map the original address in `lib/routes.ts`.
- **Shared folders** (`components/legacy`, `components/layout`, `services/ams`, `lib`) affect all modules. Agree changes with the team and re-test every module.
- **Naming:** components in PascalCase, helpers in camelCase, route folders in kebab-case. Import from `src` with the `@/` alias.

## Project status

| Area | Status |
| --- | --- |
| All screens, dialogs, read requests, printing and export | Verified against the original on live read-only data |
| Save operations | Implemented to the original request structure; not yet tested end to end (blocked on production) |
| Pre-save checks (CheckForEmployeeLeave and similar) | Blocked until confirmed as read-only |
| Duty Roster and roster review with real roster data | Pending verification |
| Six edit pages opened from Pending Tasks | Not built yet |

## Team

| Module | Developer |
| --- | --- |
| Reports, project lead | Nisal Gunathilaka |
| Attendance | Malmi Gamagedara |
| Login, Main Operations and Configuration | Pathum |
