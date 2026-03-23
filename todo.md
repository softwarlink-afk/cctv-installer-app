# CCTV Pro Installer - Project TODO

## Phase 1: Database Schema & Backend
- [x] Design and migrate database schema (projects, cameras, equipment, quotations)
- [x] Seed default equipment catalog (cameras, DVR/NVR, cables, accessories)
- [x] Backend routers: projects CRUD
- [x] Backend routers: equipment catalog
- [x] Backend routers: quotation CRUD
- [x] Backend routers: camera placements CRUD

## Phase 2: Global Layout & Navigation
- [x] Global theme (dark elegant, deep navy/slate + gold accents)
- [x] AppLayout with sidebar navigation
- [x] Projects list page (dashboard home)
- [x] Project detail page shell

## Phase 3: Floor Plan Editor
- [x] Canvas-based floor plan editor (upload image background)
- [x] Drag-and-drop camera placement on canvas
- [x] Camera types: Dome, Bullet, PTZ, Fisheye, Turret, Box
- [x] Camera field-of-view (FOV) cone visualization
- [x] Detection zone overlay
- [x] DVR/NVR placement on canvas
- [x] Cable path drawing between cameras and DVR
- [x] Cable length auto-calculation based on positions

## Phase 4: Equipment Catalog & Quotation
- [x] Equipment catalog page with search and filter
- [x] Product cards with specs and pricing
- [x] Add to project / quotation from catalog
- [x] Quotation builder page
- [x] Auto-calculate equipment costs
- [x] Labor cost configuration
- [x] Tax and discount fields
- [x] Quotation summary with itemized pricing

## Phase 5: PDF Export & Polish
- [x] PDF export for quotation (browser print / save as PDF)
- [x] Company profile settings (name, address, phone, email)
- [x] Print-friendly quotation layout
- [x] Mobile-responsive design
- [x] Landing page with feature highlights

## Phase 6: Tests & Delivery
- [x] Vitest unit tests for backend routers (10 tests, all passing)
- [x] Final checkpoint and delivery


## Phase 7: PWA & Mobile Installation
- [x] Create PWA manifest.json with app metadata
- [x] Implement service worker for offline support
- [x] Add PWA installation prompt with UI component
- [x] Add offline indicator to app header
- [x] Register service worker in main.tsx
- [x] Add PWA meta tags to HTML head


## Phase 8: Android APK Build Setup
- [x] Install Capacitor and configure Android project
- [x] Build web assets and sync to Android
- [x] Create APK build guide with local build instructions
- [x] Create GitHub Actions workflow for automated APK builds
- [ ] Build and sign APK locally (requires Java 17+)
- [ ] Test APK on Android device
- [ ] Upload to Google Play Store (optional)
