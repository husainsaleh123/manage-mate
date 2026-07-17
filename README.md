# ManageMate

Responsive business-management skeleton built with Next.js, TypeScript, and Supabase.

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and add your Supabase URL and publishable key.
3. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor.
4. Invite users from Supabase Authentication. Public sign-up is intentionally not exposed.
5. Run `npm run dev`.

When Supabase environment variables are absent, middleware leaves the visual skeleton accessible for local UI work. Once credentials are present, all application routes are protected.
