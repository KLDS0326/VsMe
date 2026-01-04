# VsMe - Better than yesterday

VsMe is a self-improvement tracking application that works completely offline in your browser. It helps you record your daily activities (exercise, study, hobbies) and compete against your past self.

## Features
- **Offline First**: All data is stored in your device's browser (LocalStorage). No server required.
- **Stopwatch**: Track time, input calories/distance, and save records.
- **Geolocation**: One-click location tagging for activities.
- **Rank**: Compare your current performance with your history.
- **Privacy**: Your data never leaves your device.

## Getting Started

### Prerequisites
- Node.js 18+

### Running Locally
1. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:5173

## Deployment (Vercel)
This project is ready for one-click deployment to Vercel.
1. Push the `frontend` folder to GitHub.
2. Import the project in Vercel.
3. Vercel will auto-detect Vite and deploy it.

## Troubleshooting
- **Missing Data**: Since data is stored in LocalStorage, clearing your browser cache will delete your records.
