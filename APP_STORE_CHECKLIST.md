# App Store Build Checklist

## Prerequisites

- Apple Developer Program membership.
- Expo account logged in with `npx eas-cli login`.
- Supabase production project configured.
- EAS environment variables set for:
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## One-time setup

1. Link this local project to EAS, which will add the real `expo.extra.eas.projectId` to `app.json`:

```sh
npx eas-cli init
```

2. Confirm the App Store bundle id:

```text
com.sharbelhabchy.ringable
```

3. Create the App Store Connect app record using the same bundle id.

## Build

```sh
npm run build:ios
```

EAS will ask for Apple credentials and signing setup if they are not already configured.

## Submit

```sh
npm run submit:ios
```

If EAS asks for an App Store Connect app id, copy it from App Store Connect and add it to `eas.json` under `submit.production.ios.ascAppId`.

## Before Review

- Replace prototype public Supabase RLS policies with authenticated user policies.
- Replace placeholder app icons with final branded assets.
- Add App Store screenshots and privacy nutrition labels.
- Update `expo.version` and iOS `buildNumber` for each release.
