# RescueLink SL 🇸🇱

RescueLink SL is a unified community-mapping, climate-resilience, and real-time emergency response platform designed for a technology hackathon. It empowers citizens in Sierra Leone to broadcast high-accuracy location tracking data immediately to local volunteer responders during climate crises or sudden emergencies.

## 🚀 Features

- **Real-Time GPS SOS Beacon:** One-click emergency broadcast that captures precise device coordinates via the browser's Geolocation API.
- **Freetown Fallback System:** Built-in coordinate fallback safeguards for areas with weak or unavailable GPS signals.
- **Instant Data Pipeline:** Live integration with Supabase for secure, real-time alert dispatch and state management.
- **Automated Dispatch Messaging:** Triggers visual hooks for immediate email/message routing to active volunteers and community contacts.
- **Continuous Deployment:** Seamlessly integrated with GitHub and Vercel for automated, touch-free production updates.

## 🛠️ Tech Stack

- **Framework:** Next.js (React)
- **Styling:** Tailwind CSS & Lucide Icons
- **Database / Backend:** Supabase (PostgreSQL)
- **Deployment:** Vercel

## 📦 Project Structure

```text
rescuelink-core/
├── app/
│   ├── rescuelink/
│   │   ├── responder/      # Responder dashboards & tracking grids
│   │   └── page.tsx        # Core emergency SOS dashboard & GPS broadcast logic
│   └── layout.tsx
├── lib/
│   ├── supabase.ts         # Supabase client Initialization
│   └── types.ts            # TypeScript type definitions
└── public/                 # Static visual assets
