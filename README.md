# StudyHub 2.0

A Next.js starter for an ICS and FSc study platform.

## Included in this starter
- Dark and light themes
- ICS, FSc Pre-Medical and FSc Pre-Engineering stream selector
- User-managed subjects (starts empty)
- Dashboard navigation for schedule, tests, notes, lectures and progress
- Account sign-up/sign-in UI using Supabase Auth
- Group chat interface with Supabase Realtime integration
- Responsive layout with a fixed desktop sidebar and independently scrolling page content

## Setup
1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to Vercel Project Settings > Environment Variables.
4. Deploy using Vercel.

## Important
This is the starter foundation, not a finished production learning platform. Timetable, tests, notes, lectures, moderation, private groups, file sharing, and AI tutoring still need implementation. Group chat requires Supabase configuration and authenticated users. The starter stores the selected theme and subject list in the current browser only. For production, add profile records, room membership, moderation controls, rate limiting, and appropriate data retention policies.
