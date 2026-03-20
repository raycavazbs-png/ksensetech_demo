# DemoMed Healthcare API Assessment (TypeScript + Express)

A resilient TS/Express app that:

- Fetches all patients (paginated)
- Handles rate limits (429), intermittent 5xx, and inconsistent data
- Scores risk per spec (BP, Temperature, Age)
- Submits alert lists to the assessment API

## Requirements

- Node.js v18+ (Node 20/22 recommended)
- npm or yarn
- API key

## Setup

```bash
git clone <this-repo> demomed-ts-assessment
cd demomed-ts-assessment
npm install
```
