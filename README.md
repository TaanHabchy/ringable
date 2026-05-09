# Ringable

Ringable is an Expo prototype for adding friends by phone number and syncing them to Supabase.

## Supabase setup

1. Create a Supabase project.
2. Open the Supabase SQL editor and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env`.
4. Fill in:

```sh
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
```

Expo only exposes environment variables prefixed with `EXPO_PUBLIC_`.

## Run

```sh
npm install
npx expo start
```

For native-device testing without Expo Go, build a development app:

```sh
npx expo run:ios --device
# or
npx expo run:android --device
```

## Backend note

The current schema uses prototype-only public RLS policies because the app does not have auth yet. Before production, add Supabase Auth and replace the `device_id` field with authenticated `user_id` ownership policies.
