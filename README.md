<p align="center">
  <img src="public/images/logo.png" alt="Workora logo" width="110" />
</p>

<h1 align="center">Workora</h1>

<p align="center"><strong>Don't type for a job. Speak for your future.</strong></p>
<p align="center">A voice-first, AI-powered hyperlocal employment platform for India's informal and semi-skilled workforce.</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-181818?style=flat-square&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini_AI-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Wispr_Flow-Demo_Target-15A82E?style=flat-square" alt="Wispr Flow demo target" />
  <img src="https://img.shields.io/badge/Status-Hackathon_MVP-15A82E?style=flat-square" alt="Hackathon MVP" />
</p>

<p align="center">Built for the <strong>Wispr Flow × Scaler Hackathon</strong></p>

<p align="center">
  <a href="#the-problem">Problem</a> ·
  <a href="#the-solution">Solution</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Get started</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

<!-- Add the live deployment, demo video, and product screenshots here once available.
Example screenshot: ![Workora dashboard](docs/images/dashboard.png)
Only add image links after committing the corresponding files. -->

---

## The problem

**India does not lack skilled workers. It lacks accessible ways for many of them to discover the right opportunities.**

For electricians, plumbers, carpenters, drivers, construction workers and daily-wage labourers, finding the next job can involve navigating language barriers, complicated digital forms, fragmented listings and dependence on personal contacts or intermediaries.

Traditional job portals are often designed for people who are comfortable typing, navigating filters and preparing formal résumés. Workora is designed around a different starting point: a worker who knows their trade and can describe the work they need.

## The solution

Workora turns everyday language into actionable job searches. Workers describe their skills, preferred location, travel radius and expected wages in a single request. The platform extracts these requirements and finds relevant nearby listings.

The goal is to make finding work as intuitive as having a conversation, while helping local employers connect directly with people who have the skills they need.

**Speak. Match. Work.**

| 01 — Speak | 02 — Match | 03 — Work |
| :--- | :--- | :--- |
| Describe the job you want using natural language. | Convert the request into skill, wage and location filters. | Explore nearby listings, apply and track your application. |

## See it in action

Imagine an electrician in Vajarahalli, Bengaluru, looking for daily-wage work.

> “Mujhe Vajarahalli se 5 kilometre ke andar electrician ka kaam chahiye, jisme roz ke kam se kam 800 rupaye milen.”

Instead of completing several search forms, the worker can provide one request. Workora's intended voice-first workflow extracts:

| Search parameter | Extracted requirement |
| :--- | :--- |
| Trade | Electrician |
| Location | Vajarahalli, Bengaluru |
| Maximum distance | 5 km |
| Minimum wage | ₹800/day |

The matching engine searches available listings using these requirements. The worker can review suitable opportunities, see their location and apply.

*This is an illustrative demo scenario; sample listings are fictional.*

## Features

### For workers

- **Voice-first discovery:** Search naturally rather than navigating complex filters; text input remains available.
- **Intelligent job matching:** Filter and rank listings by skills, wages, category and distance.
- **Hyperlocal search:** Find nearby opportunities using GPS or manually selected areas.
- **Visual job discovery:** Illustrations, recognizable trade categories and a mobile-friendly interface reduce reliance on text-heavy navigation.
- **Application tracking:** Save jobs, apply and monitor application status.
- **Document review:** Submit a verification request for manual review; the standalone demo uses synthetic documents only.

### For employers

- Publish local vacancies and manage job listings.
- Specify required skills, location and compensation.
- Review applications and update their status.
- Connect with relevant workers through the application workflow.

### For administrators

- Role-based access and document review workflows.
- Manage verification requests and review reported listings.
- Backend access policies designed to protect private user records.

## Why Wispr Flow matters

Wispr Flow is central to Workora's hackathon vision. The intended experience uses supported Wispr Flow dictation to enter natural-language requests into Workora's search field, reducing the need to type or navigate multiple filters.

The technology has a distinct role in the pipeline:

| Component | Responsibility |
| :--- | :--- |
| **Wispr Flow** | Voice-to-text dictation into the application, targeted for the hackathon experience. |
| **Google Gemini** | Interpret the resulting text and extract structured job-search requirements when configured. |
| **Workora** | Search, filter and rank available listings, display results and handle applications. |

The earlier prototype supports browser-based voice recognition. Wispr Flow is the intended replacement for the hackathon voice experience; no proprietary Wispr Flow API integration or verified multilingual coverage is claimed. Manual text entry provides a fallback.

## Architecture

```mermaid
flowchart TD
    A[Worker] --> B[Voice dictation or text input]
    B --> C[React frontend]
    C --> D{Gemini configured?}
    D -->|Yes| E[Supabase Edge Function: parse-query]
    E --> F[Gemini structured intent extraction]
    D -->|No| G[Local query parser]
    F --> H[Skill, wage and distance filters]
    G --> H
    I[(Supabase PostgreSQL or demo listings)] --> H
    H --> J[Filter and rank jobs]
    J --> K[Job cards and map]
    K --> L[Worker application]
    L --> M[Employer dashboard]
```

Gemini interprets search intent; it does **not** invent job openings. Workora uses structured criteria to filter actual database records in connected mode, or clearly labelled fictional records in demo mode.

## Technology stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 18, TypeScript, Tailwind CSS, Vite |
| Routing & UI | React Router, Lucide React |
| Voice | Wispr Flow-compatible text input (target); browser speech recognition (earlier prototype) |
| AI | Google Gemini API, structured query parsing, deterministic fallback |
| Backend | Supabase, Edge Functions |
| Database | PostgreSQL |
| Authentication & storage | Supabase Auth, Storage, Row Level Security (RLS) |
| Maps & location | Leaflet, OpenStreetMap, Browser Geolocation, Haversine distance |
| Deployment target | Vercel |

## Getting started

### Prerequisites

- Node.js 22 and npm
- Git
- A modern browser
- Supabase and Gemini credentials only if using connected mode

### 1. Run locally

Clone the repository using the URL from GitHub's **Code** button, then open its root directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The documented prototype supports local demo mode without external API credentials.

### 2. Try the standalone demo (optional)

If `Workora_Demo.html` is included in the repository, open it in Chrome or Edge. If the browser restricts local files, serve the folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/Workora_Demo.html`. Voice and location features may require browser permissions and a network connection.

**Use fictional data only.** Demo accounts, job listings, applications and document approvals are simulated.

### 3. Configure Supabase (optional)

Create a fresh sandbox Supabase project and review `supabase/migrations/001_initial.sql` before applying it using the SQL Editor. Do not run the initial schema against an existing production database.

Copy `.env.example` to `.env.local` and configure:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

Restart the development server. Configure authentication redirect URLs and email confirmation in Supabase. Review RLS, storage policies and role permissions before using real data. Assign administrator roles only through a trusted administrative workflow.

Optional fictional seed listings are in `supabase/seed.sql`; follow its account-ID requirements and use it only in a sandbox.

### 4. Configure Gemini (optional)

Install the Supabase CLI, authenticate and link your sandbox project:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set GEMINI_API_KEY=YOUR_PRIVATE_KEY
supabase secrets set GEMINI_MODEL=YOUR_SUPPORTED_MODEL_ID
```

The earlier prototype provides the `parse-query` and `contact` Edge Functions. Review their authentication, CORS and rate-limit configuration before deployment. They were designed for pre-login requests, so public access requires additional abuse prevention before launch.

Keep private Gemini keys and Supabase service-role credentials on the server. Never put them in a `VITE_` variable or commit them to GitHub.

### 5. Validate and build

```bash
npm run typecheck
npm run build
```

The build output is generated in `dist/`. For Vercel, import the GitHub repository, select the Vite framework preset and configure the public Supabase environment variables if using connected mode. Update Supabase authentication redirect settings to match the deployed domain.

## Project structure

Based on the documented prototype:

```text
.
├── src/
│   ├── App.tsx             # Application routes and user workflows
│   ├── main.tsx            # Application entry point
│   ├── data.ts             # Demo data, query parsing and matching
│   ├── Map.tsx             # Job map and location visualization
│   ├── Illustration.tsx    # Visual assets and trade illustrations
│   ├── content.ts          # FAQs and draft policies
│   └── styles.css          # Workora design system
├── public/                 # Static assets and branding
├── supabase/
│   ├── migrations/         # Database schema and access policies
│   ├── functions/          # Backend functions
│   └── seed.sql             # Optional sandbox data
├── tests/                  # Prototype smoke tests
├── .env.example            # Environment configuration template
├── package.json
└── README.md
```

## Security and privacy

Workora's backend design includes role-based access, row-level security policies, private document storage and server-side API credentials. These mechanisms require independent testing and review before production use.

- Location and microphone access should be permission-based.
- Send only the necessary search text to the AI parser, not raw audio or GPS coordinates.
- Never upload real identity documents to demo mode.
- Keep demo authentication separate from live authentication.
- Introduce production-grade rate limiting, moderation, retention policies and account deletion before public launch.

A manual document review is not equivalent to official identity verification, nor does it guarantee the safety or legitimacy of a job listing.

## Project status

Workora is a **hackathon MVP**, not a production-ready employment service.

| Capability | Documented status |
| :--- | :--- |
| Search, filtering and demo job matching | Demonstrated in the earlier standalone prototype |
| Worker and employer workflows | Demonstrated with fictional data |
| Map view and visual job categories | Demonstrated in the prototype |
| Supabase backend and access policies | Configuration provided; live integration requires validation |
| Gemini query parsing | Integration code provided; credentials and end-to-end testing required |
| Wispr Flow experience | Hackathon target; confirm on supported devices |
| External identity verification (e.g. Yoti) | Future integration |
| Production deployment and full security testing | Not verified |

The earlier standalone Chromium smoke test covered search, bookmarking, applications, document review simulation, employer workflows and responsive navigation. Live voice, GPS, AI, authentication, storage and security enforcement were not independently validated end-to-end. Run the current project's checks before release.

## Roadmap

- [ ] Validate Wispr Flow dictation across supported devices and regional languages.
- [ ] Expand multilingual search and full interface translations.
- [ ] Complete connected Supabase and Gemini integration testing.
- [ ] Improve geographical coverage and availability-based matching.
- [ ] Add secure third-party identity verification.
- [ ] Enable direct worker-employer communication and stronger reporting workflows.
- [ ] Complete accessibility, privacy and security testing.
- [ ] Pilot the platform with local workers and employers in Bengaluru.

## Contributing

Contributions and constructive feedback are welcome, subject to the repository owner's permissions. For team development:

1. Create a feature branch (`git checkout -b feature/your-feature`).
2. Implement and test your changes.
3. Commit with a descriptive message.
4. Push the branch and open a pull request.

Do not commit API keys, personal records or real identity documents. Use synthetic test data and report security issues privately to the maintainers.

## Acknowledgements

Built for the Wispr Flow × Scaler Hackathon, with a technology stack centered on React, Supabase, Google Gemini and the OpenStreetMap ecosystem.

## License

An open-source license has not yet been specified. Reuse and distribution are subject to the repository owner's permissions until a license is added.

---

<h3 align="center">Workora — Work, within reach.</h3>
<p align="center">Building a future where opportunity is not limited by language, literacy or location.</p>
