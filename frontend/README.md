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
