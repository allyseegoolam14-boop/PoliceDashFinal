# 🚀 Setup Guide - Police Accountability System

## Step 1: Supabase Setup

### 1.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and sign up
2. Click "New Project"
3. Fill in project details:
   - **Name:** `PoliceDash`
   - **Database Password:** Create a strong password (save it!)
   - **Region:** Select closest to your location

### 1.2 Initialize Database Schema
1. Once project is created, go to **SQL Editor**
2. Click **New Query**
3. Copy all content from `backend/database-schema.sql`
4. Paste it in the SQL Editor
5. Click **Run** (or Ctrl+Enter)
6. You should see "Success" message

### 1.3 Get Your Credentials
1. Go to **Project Settings** (gear icon)
2. Click **API**
3. Copy these values:
   - **Project URL** - your Supabase URL
   - **anon public** - your API key (under Project API keys)

---

## Step 2: Backend Setup

### 2.1 Create Environment File
```bash
cd backend
cp .env.example .env
```

### 2.2 Edit `.env` File
```
PORT=3001
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SECRET_KEY=your_supabase_secret_key_here
SUPABASE_STORAGE_BUCKET=complaint-evidence
SIGNED_URL_EXPIRES_IN=900
STREAM_HEARTBEAT_TIMEOUT_SECONDS=25
JWT_SECRET=your_random_secret_key_here_12345
JWT_EXPIRES_IN=12h
CORS_ORIGINS=http://localhost:3000,http://localhost:3002
RATE_LIMIT_MAX=400
ALLOW_LEGACY_AUTH=false
NODE_ENV=development
```

Important: use the Supabase secret key for backend only. Do not expose this key in frontend `.env` files.

### 2.2.1 Create Evidence Bucket (Required)
1. Open Supabase Dashboard > Storage > Buckets
2. Create bucket named `complaint-evidence`
3. Set bucket privacy to **Private**
4. Keep upload size limits aligned with backend (`25 MB`, max `5` files)

Run the SQL migration before using metadata fields:

```bash
cd backend
# Run backend/migrations/002-add-evidence-metadata.sql in Supabase SQL editor
# Run backend/migrations/003-add-dashcam-recordings.sql in Supabase SQL editor
# Run backend/migrations/004-add-user-password-hash.sql in Supabase SQL editor
# Run backend/migrations/005-add-live-streaming.sql in Supabase SQL editor
```

### 2.3 Install Dependencies
```bash
npm install
```

### 2.4 Test Backend
```bash
npm run dev
```
You should see: `🚔 Police Dashboard Backend running on port 3001`

Test the API:
- Open: `http://localhost:3001/api/health`
- You should see: `{"status":"ok","timestamp":"2024-03-30T..."}`

---

## Step 3: Admin Dashboard Setup

### 3.1 Install Dependencies
```bash
cd admin-dashboard
npm install
```

### 3.2 Create Environment File (Optional)
```
REACT_APP_API_URL=http://localhost:3001/api
```

### 3.3 Start Development Server
```bash
npm run dev
```
- Browser should open automatically to `http://localhost:3000`

---

## Step 4: Public Portal Setup

### 4.1 Install Dependencies
```bash
cd public-portal
npm install
```

### 4.2 Create Environment File (Optional)
```
REACT_APP_API_URL=http://localhost:3001/api
```

### 4.3 Start Development Server
```bash
npm run dev
```
- Opens at `http://localhost:3002`

---

## Step 5: Test the Application

### Backend Tests
```bash
# Check health endpoint
curl http://localhost:3001/api/health
# Login (requires existing user record)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@policedash.com","password":"your-password"}'

# Use returned JWT in Authorization header for protected endpoints.
```

### Admin Dashboard Tests
1. Navigate to `http://localhost:3000`
2. Check "Incidents" tab - should be empty (that's normal)
3. Check "Complaints" tab
4. Check "Users" tab and try creating a new user

### Public Portal Tests
1. Navigate to `http://localhost:3002`
2. Click "📝 Submit Complaint"
3. Fill out the form and submit
4. You should see success message with Complaint ID
5. Click "🔍 Track Complaint"
6. Enter the Complaint ID to track status

---

## Step 6: Raspberry Pi Bodycam Near-Live Setup

This project now supports a near-live bodycam pipeline for internal monitoring.

- Live mode: near-live chunked upload (about 10-30 second delay)
- Portal scope: Admin dashboard only (Live Monitoring section)
- Stream transport: chunked HTTP upload from Raspberry Pi

### 6.1 API Endpoints Added

- `POST /api/streaming/init` - Create a stream session
- `POST /api/streaming/:id/segment` - Upload one video chunk (`multipart/form-data`, field: `segment`)
- `POST /api/streaming/:id/heartbeat` - Keep stream alive between segment uploads
- `GET /api/streaming` - List streams
- `GET /api/streaming/:id` - Stream metadata + latest segments
- `GET /api/streaming/:id/manifest` - HLS-style manifest (`m3u8`)
- `POST /api/streaming/:id/finalize` - Mark stream completed

### 6.2 Raspberry Pi Capture Contract (v1)

1. Authenticate with officer/admin JWT in `Authorization: Bearer <token>`
2. Call `POST /api/streaming/init` once per shift/session
3. Upload chunk files in strict sequence order where possible
4. Include `sequence_index` (integer starting from 0)
5. Include optional `duration_ms` for better manifest timing
6. Send periodic heartbeat using `POST /api/streaming/:id/heartbeat` when segment upload pauses
7. Finalize stream at end of patrol with `POST /api/streaming/:id/finalize`

Recommended segment size for v1:
- Duration: 2-4 seconds per segment
- Max file size: less than 25 MB per segment

### 6.3 Raspberry Pi Uploader Script

A ready-to-run helper script is available at:

- `backend/scripts/pi_stream_uploader.py`

Prerequisites on Raspberry Pi:

1. Python 3.9+
2. `ffmpeg` installed (`sudo apt install ffmpeg`)
3. Python dependency: `pip install requests`

Example run command:

```bash
python3 backend/scripts/pi_stream_uploader.py \
  --base-url http://<your-server-ip>:3001/api \
  --token <officer-or-admin-jwt> \
  --device-id pi-unit-01 \
  --incident-id <optional-incident-uuid> \
  --segment-seconds 4
```

What it does:

1. Initializes stream
2. Captures camera to short `.ts` segments with ffmpeg
3. Uploads each segment with retry + exponential backoff
4. Sends heartbeat between uploads
5. Finalizes stream on Ctrl+C / shutdown

### 6.4 Stale Stream Detection

Backend marks an active stream as stale when heartbeat age exceeds `STREAM_HEARTBEAT_TIMEOUT_SECONDS`.
The admin Live Monitoring page now shows stale streams with a red alert badge and a stale warning panel.

### 6.5 Feasibility Note

True low-latency live (2-5 seconds) is possible but requires more infrastructure (RTMP/WebRTC class setup).
For this stack, near-live chunked HTTP upload is the practical first release: simpler rollout, better reliability on mobile networks, and easier operational support.

---

## Common Issues & Solutions

### Issue: "Cannot find module 'express'"
```bash
cd backend
npm install
```

### Issue: "Supabase connection failed"
- ✅ Check your SUPABASE_URL and SUPABASE_KEY
- ✅ Make sure project is running (check Supabase dashboard)
- ✅ Verify SQL schema was created

### Issue: "Port already in use"
```bash
# Change port in .env or vite.config.js
# For example, use 3001, 3003, 3004 instead
```

### Issue: "CORS error in debug console"
- This is expected during development
- Make sure backend is running on correct port
- Check API URL in frontend `.env` files

---

## Next Steps

### After testing, you should:

1. **Create API Routes** (Already done! ✅)
2. **Implement Authentication** - Add JWT/Supabase Auth
3. **Tune Live Monitoring** - Add stale-stream detection and viewer alerts
4. **Setup Notifications** - Email alerts for admins
5. **Deploy** - Vercel/Heroku for apps, Railway for backend

---

## Deployment Checklist

### Before Going Live:
- [ ] Environment variables configured (no defaults)
- [ ] Database backups enabled in Supabase
- [ ] HTTPS enabled
- [ ] CORS configured for production domains
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints
- [ ] Security headers configured
- [ ] Admin users created
- [ ] Monitoring/logging setup
- [ ] Incident response plan

---

## Useful Commands

```bash
# Run everything at once
npm run dev

# Build for production
npm run build

# Run tests
npm run test

# Check if port is in use (macOS/Linux)
lsof -i :3001
lsof -i :3000
lsof -i :3002

# Check if port is in use (Windows)
netstat -ano | findstr :3001
```

---

## Project Structure Reference

```
backend/
├── src/
│   ├── routes/
│   │   ├── incidents.js    ← Incident management
│   │   ├── complaints.js   ← Complaint tracking
│   │   ├── users.js        ← User management
│   │   ├── auth.js         ← Authentication
│   │   ├── recordings.js   ← Dashcam recordings
│   │   └── streaming.js    ← Near-live stream sessions
│   ├── utils/
│   │   └── supabase.js     ← Supabase client
│   └── index.js            ← Main server file
├── database-schema.sql     ← Database setup
└── package.json

admin-dashboard/
├── src/
│   ├── components/
│   │   ├── IncidentsList.jsx       ← View/manage incidents
│   │   ├── ComplaintsManagement.jsx ← Handle complaints
│   │   ├── LiveMonitoring.jsx      ← Near-live stream monitor
│   │   └── UsersManagement.jsx     ← Manage users
│   ├── services/
│   │   └── api.js          ← API client
│   ├── App.jsx             ← Main app
│   └── index.css           ← Global styles

public-portal/
├── src/
│   ├── components/
│   │   ├── ComplaintForm.jsx       ← Submit complaint
│   │   └── ComplaintTracking.jsx   ← Track complaint
│   ├── services/
│   │   └── api.js          ← API client
│   ├── App.jsx             ← Main app
│   └── index.css           ← Global styles
```

---

## Support

If you encounter issues:
1. Check the README.md for full documentation
2. Review error messages carefully
3. Check Supabase dashboard status
4. Verify all credentials are correct
5. Check that all three servers are running

**Happy coding! 🚀**
