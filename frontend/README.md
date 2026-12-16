# Skillora frontend workspace

The frontend is an npm workspaces monorepo with three JavaScript packages:

- `web`: React and Vite workspaces for Support, Administration, and Company.
- `android`: React Native and Expo workspaces for Customer, Professional, and Company. Expo Router owns app navigation.
- `shared`: platform-independent API client, theme tokens, and React connection-status hook.

The role-selection screens are development previews only. Selecting a role does not authenticate the user or grant permissions.

## Requirements

Use Node.js 24 and npm 11. The Android app also requires Expo Go compatible with the Expo SDK declared in its package manifest, or an Android development build.

## Install and run

From this directory:

```powershell
npm ci
npm run web
```

In another terminal:

```powershell
Set-Location frontend
npm run android
```

Run shared tests and builds with:

```powershell
npm test
npm run lint
npm run build:web
npm run bundle:android
```

The web development proxy sends `/api` requests to `http://localhost:8080` by default. Set `API_PROXY_TARGET` in `web/.env` to use another backend host. Set `VITE_API_BASE_URL` if the API base path differs from `/api/v1`.

The Android emulator uses `http://10.0.2.2:8080/api/v1` by default. For a physical device, set `EXPO_PUBLIC_API_BASE_URL` in `android/.env` to a reachable development API URL ending in `/api/v1`. Client environment variables are public and must not contain secrets.

## Shared API client

`createApiClient` accepts the configured `baseUrl` and an optional async `getAccessToken` callback. Its `getPage(path, query, options)` helper serializes caller-owned `page`, `size`, and filter parameters while returning the server response unchanged. `upload(path, formData, options)` accepts `FormData` (POST by default) and leaves the multipart content-type boundary to Fetch. Neither helper implies that a preview screen is connected to a live workflow.

HTTP, network, token-provider, and invalid-JSON failures use `ApiError`; HTTP errors expose `status`, `code`, `message`, `fieldErrors`, and `requestId`, while transport/parse errors retain their `cause`. Store tokens outside public client environment variables and provide them only through the runtime token callback.

Use `mapApiErrorToForm(error, knownFieldNames)` to turn an `ApiError` into known field messages and a separate form summary. It ignores unknown server fields, returns generic copy for unexpected failures, and rethrows aborts; updating only the returned error state leaves the form's current values intact.

## Professional API adapters (provisional)

`android/src/features/professional/professionalApi.js` exposes `createProfessionalApi(client)` wrappers for the proposed vacancy-recommendation, help-article, and support routes in `Docs/architecture/API Conventions and DTO - Team CodeX_Project Skillora.md`. These wrappers pass request options and response values through the shared client; they do not supply sample responses or connect the local preview screens. The API document labels these contracts as proposals, so route and DTO assumptions are provisional.

The current vacancy-match proposal derives skills from the authenticated professional profile and accepts only pagination parameters; it does not define a request for sending recorded skill IDs. This difference from the frontend handoff requirement needs owner confirmation. The Android preview currently has no token provider, so the adapters must not be treated as live integration or authorization. FE-050 and FE-051 remain without documented route proposals; do not invent those contracts.
