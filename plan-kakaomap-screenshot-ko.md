---
name: kakaomap-screenshot-overlay
overview: >
  Mobile app: user enters address (paste or type), store name, display date.
  Geocode via Kakao Local REST API, show Kakao Map embedded in-app, overlay
  Korean labels, export one image (save/share). External Kakao Map app capture
  is not feasible on normal OS policies; embedded map matches the agreed approach.
todos:
  - id: confirm-stack
    content: Finalize PWA vs Flutter; REST key handling (proxy or not)
    status: pending
  - id: scaffold-project
    content: Scaffold project; Kakao developer app keys (domain / package)
    status: pending
  - id: geocode-map
    content: Address search API; show lat/lng and marker on embedded map
    status: pending
  - id: overlay-capture
    content: Overlay date + store name; composite capture; save/share
    status: pending
  - id: polish
    content: Errors, loading, zoom level, accessibility (font size)
    status: pending
isProject: false
---

# Kakao Map + text overlay screenshot (plan)

## Scope

- **Map**: Embedded only (WebView + Kakao Maps JavaScript API, or Android native
  Kakao Map SDK). This is implementable and legally normal for screenshots.
- **Address to map**: Kakao Local REST
  [search by address](https://developers.kakao.com/docs/latest/ko/local/dev-guide#search-by-address)
  then use `x` (longitude), `y` (latitude) for center + marker.
- **Overlay text** (example):
  - `진열일자 : M월d일요일` (Korean weekday)
  - `점포명: {user input}점`
- **Capture**: One widget combining map + overlays; render to bitmap
  (e.g. Flutter `RepaintBoundary` + `toImage`, or Android `PixelCopy`).

## Stack options

| Option | Pros | Notes |
|--------|------|-------|
| A. Mobile web (PWA) | Easy deploy, cross-platform | Prefer server proxy for REST key |
| B. Flutter | One codebase, simple capture | Map often via `webview_flutter` + JS API |
| C. Android Kotlin + Kakao SDK | Native map performance | No iOS in same codebase |

## Flow (mermaid)

```mermaid
flowchart LR
  user[UserInput]
  addr[Address]
  meta[DateStoreName]
  api[KakaoLocalAPI]
  map[EmbeddedMap]
  cap[CompositeCapture]
  out[SaveOrShare]
  user --> addr
  user --> meta
  addr --> api
  api --> map
  map --> cap
  meta --> cap
  cap --> out
```

## Implementation steps

1. Kakao Developers: app, enable **JavaScript** (map) + **REST** (Local API).
   Set web domain or Android package + key hash as required.
2. On search: trim input, call `search/address`, handle empty / errors.
3. Map: center on result, one marker, fixed zoom (e.g. 15-17).
4. Overlay: semi-transparent bar, readable typography; format date as e.g.
   `4월10일목요일`.
5. Actions: Save image / Share; handle Android storage + iOS photo permission.
6. Security: REST key ideally behind a small backend; rate limit + key restrictions.

## Example layout (Flutter)

- `lib/main.dart` — entry, theme
- `lib/screens/capture_screen.dart` — fields, WebView, `RepaintBoundary`
- `lib/services/kakao_local_service.dart` — HTTP client for Local API
- `assets/map.html` — Kakao JS map, `postMessage` for lat/lng
- Optional: `api/` or serverless for REST proxy

## Risks

- Kakao quotas and terms (especially commercial use).
- Cannot reliably screenshot the **installed** Kakao Map app; requirement is met
  by **same search result shown inside our embedded map**.

## Encoding note (why Korean broke in the IDE)

The earlier plan was saved with a broken UTF-8 path/name or bytes, so Hangul
showed as U+FFFD. This file uses **ASCII-only** so it stays readable everywhere.
A full Korean copy should live in chat or be re-exported from an editor that
saves UTF-8 after copy-paste.

## Open decision

Confirm **PWA** vs **Flutter (Android/iOS)** before scaffolding.
