# Fluent Personality — Full-Stack EdTech Platform

**Tagline:** *"Think Better, Speak Better, Become Better."*

A complete full-stack web application for **Fluent Personality** built with **React + Vite** (Frontend) and **Node.js + Express + SQLite** (Backend).

## Features
- **Brand Identity & EN/Hinglish Toggle:** Deep Navy (`#0B2545`) & Golden Amber (`#F59E0B`) design system with uploaded Fluent Personality logo across Header, Mobile Drawer, Footer, and Student Certificates.
- **Course Catalog & Full Syllabus Viewer:** Filter by Spoken English, English Writing, Communication & Personality, and Value Combos, plus real-time search and module-by-module syllabus modals.
- **Side-by-Side Comparison & Bundle/EMI Calculator:** Compare courses and compute 10% bundle savings, `FLUENT20` promo discounts, and 3/6/9/12-month EMI breakdowns.
- **Interactive Practice Lab:**
  - *Speaking Practice:* 60-second timer, live browser microphone recording/playback, WPM & filler-word metrics, and backend persistence.
  - *Writing Studio:* Email/message templates with clarity score, tone detection, and grammar diagnostics.
  - *Vocabulary Flip Cards:* 3D flip cards with phonetic guides and backend mastery sync.
- **2-Minute Fluency Diagnostic Quiz:** Evaluates speaking, writing, and presence, then recommends a best-fit course.
- **Cart, Coupons & Checkout:** Supports `FLUENT20` (20% off), `WELCOME10` (10% off), and instant demo enrollment into the Student Portal.
- **Student Learning Portal (`My Learning`) & Certificate Preview:** Lesson completion tracking, daily streak & streak-freeze counter, homework checklist, saved practice logs, and printable Certificate of Completion.
- **Admin Studio:** Manage courses, promo coupons, student orders, and brand/logo settings.

## Quick Start

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The Vite dev server runs on `http://localhost:5173` and proxies `/api/*` to `http://localhost:5000`.

## Demo Credentials
- **Student:** `student@fluentpersonality.in` / `Fluent@123`
- **Admin:** `admin@fluentpersonality.com` / `Girish@2026`
- **Promo Code:** `FLUENT20` (20% off)
