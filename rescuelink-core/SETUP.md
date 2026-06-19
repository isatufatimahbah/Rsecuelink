# RescueLink Core — External Service Setup

## Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql).
3. Go to **Database → Replication** and enable **Realtime** on `sos_alerts`.
4. In **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Paste both values into [`.env.local`](.env.local).

## Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Upload a short alert/beep MP3 via **Media Library**.
3. Copy your **cloud name** → `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`.
4. Copy the direct HTTPS URL of the uploaded audio → `NEXT_PUBLIC_ALERT_SOUND_URL`.
5. Paste both values into [`.env.local`](.env.local).

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
