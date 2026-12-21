# MedBrainix Mobile

React Native app for MedBrainix clinics, built with Expo SDK 58, TypeScript, Expo Router, TanStack Query, Zustand, and the existing MedBrainix REST API.

## Requirements

- Node.js 22.13 or newer (required by Expo SDK 58)
- npm
- EAS CLI access for cloud development builds
- A reachable MedBrainix API server

## Configure the API

Copy the example environment file and set the API URL. The URL must include `/api`.

```sh
cp .env.example .env
```

For the hosted backend:

```env
EXPO_PUBLIC_API_URL=https://medbrainix.com/api
```

For a local backend, use the development machine's LAN address instead of `localhost`, for example `http://192.168.1.20:5050/api`. The app only contains the public API origin; never put backend secrets in `EXPO_PUBLIC_*` variables.

## Install and run

```sh
npm install
npx expo start
```

Expo Go can be used to preview the screens and API flows. Native speech recognition is not included in Expo Go, so voice dictation requires a development build.

## Development builds

The native microphone and speech-recognition configuration is in `app.json`. Build a development client with EAS:

```sh
npx eas-cli build --profile development --platform android
npx eas-cli build --profile development --platform ios
```

Install the build on a device, then run `npx expo start --dev-client`. Android requires an available Google speech-recognition service; iOS requires the system speech-recognition service and language support. The app requests microphone and speech-recognition permissions and preserves finalized transcript text when the recognizer stops or fails.

## Verification

```sh
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

For release readiness, also build both Android and iOS development clients and exercise login, patient intake, consultation saving, image/PDF uploads, and Hindi/English dictation on physical devices. Device-level speech recognition and permission behavior cannot be fully verified in a simulator-only run.

## Implemented mobile workflows

- Email/password login, admin signup, secure token storage, profile hydration, logout, and protected navigation.
- Dashboard statistics and quick queue; searchable/paginated patients; patient creation/editing; duplicate matching and revisit registration; scheduled visits; pediatric birth history and head circumference; historical visit registration; vitals display; doctor assignment and transfer history; visit history and consultation details.
- Voice-assisted patient complaint and consultation dictation, AI extraction, Hindi/English voice-language selection, editable transcript review, and transcript persistence with saved consultations.
- Queue status updates, public patient self-registration, phone-verified waiting-room status, and public clinic queue display.
- Clinic profile and clinic logo/header/footer uploads; doctor profile and signature image; medicine/test catalogs; staff management; tutorial; subscriptions, searchable invoice history, invoice PDF print/share, and CSV export; WhatsApp connection/test messaging and birthday greetings; feedback; patient report image/PDF uploads; and clinic-branded prescription PDF print/share/upload.
- Central API client with JWT bearer authentication, timeout, request IDs, normalized errors, limited retry policy, secure token storage, and React Query caching.

## Backend limitations and mobile follow-up

The existing backend has no forgot-password or password-reset route, so the app does not fabricate those flows. Public website pages such as marketing, blog, legal pages, demo booking, and the public payment landing page remain web experiences. Subscription plan changes hand off to the website's verified Razorpay checkout; native payment checkout is not implemented. The mobile prescription PDF uses clinic branding and handles the no-header/no-footer choices, but does not reproduce the website's sidebar/preprinted layouts, measurement controls, or saved doctor signature placement. Report PDFs can be uploaded and opened; page-by-page review is not yet reproduced in the mobile UI. WhatsApp test and birthday sending actions send real messages when tapped; uploading a prescription uses the existing backend upload endpoint.

The backend's public self-registration requires a clinic and doctor selection. If the clinic API does not return an eligible doctor, the registration request cannot be submitted successfully.
