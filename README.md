# Ringable Prototype

A mobile-first prototype for a lightweight app that shows which friends are open to hopping on a phone call.

## What is included

- Contact sync prompt and matched-contact state
- Available / unavailable status toggle
- Available, favorites, and all-friends filters
- Search, favorite toggles, and call buttons
- Privacy settings dialog for the earliest trust model

## Open locally

Open `index.html` in a browser, or run a static server from this folder:

```sh
npx serve .
```

## Product shape

The app should stay intentionally narrow:

- Users sync contacts and see only matched Ringable users.
- Availability is visible only to approved contacts.
- Availability should expire automatically so the status stays trustworthy.
- Calls still happen through the native phone app at first.

Good next build step: move this prototype into Expo React Native and wire contacts through `expo-contacts`.
