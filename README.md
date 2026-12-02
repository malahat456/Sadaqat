# Sadaqat / VerifyMe

AI-assisted misinformation and authenticity verification platform.

This repo includes:
- Next.js web app (`app/`, `components/`) on port `3000`
- Python FastAPI text verification service (`python-api/`) on port `8000`
- Django deepfake image detection service (`deepfake_detector/`) on port `8001`

## Prerequisites

- Node.js 20+ (tested with Node 22)
- Python 3.10+ (tested with Python 3.11)
- Git
- MongoDB connection string

## 1) Clone and install

```bash
git clone https://github.com/mughalbilal08/sadaqat.git
cd sadaqat
npm install
```

## 2) Environment variables

Create `.env.local` in the project root:

```env
# Required
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB=verifyme

# Optional (defaults shown)
PYTHON_API_URL=http://127.0.0.1:8000
DEEPFAKE_API_URL=http://127.0.0.1:8001

# Optional features
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
SMTP_USER=
SMTP_PASS=
GOOGLE_CLIENT_ID=
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ANON_TRIALS_SECRET=
```

## 3) Start all services (recommended, Windows)

Open 3 terminals in the repo root and run:

### Terminal A - Web app
```bat
start_web.bat
```

### Terminal B - Text ML API (FastAPI)
```bat
start_api.bat
```

### Terminal C - Deepfake API (Django)
```bat
start_deepfake.bat
```

When all are up:
- Web app: http://localhost:3000
- Text API health: http://127.0.0.1:8000/health
- Deepfake API health: http://127.0.0.1:8001/api/health/

## 4) Manual run (cross-platform)

### Web app
```bash
npm install
npm run dev
```

### Text API (`python-api`)
```bash
cd python-api
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn main:app --host 127.0.0.1 --port 8000
```

> Note: `start_api.bat` expects these files to exist:
> - `python-api/model/fake_news_model.pkl`
> - `python-api/model/label_encoder.pkl`
>
> Without them, the text API will not start.

### Deepfake API (`deepfake_detector`)
```bash
cd deepfake_detector
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python download_weights.py
python manage.py runserver 8001
```

## Common issues

- `POST /api/verify` returns `502`:
  - Make sure text API is running on `8000`
  - Check `PYTHON_API_URL` in `.env.local`
- Image verification unavailable:
  - Make sure deepfake API is running on `8001`
  - Check `DEEPFAKE_API_URL` in `.env.local`
- Mongo/auth failures:
  - Verify `MONGODB_URI` and `MONGODB_DB`

## Useful scripts

- `start_web.bat` - install deps (if needed) + run Next.js
- `start_api.bat` - set up venv + install Python deps + run FastAPI
- `start_deepfake.bat` - set up venv + install deps + migrate + run Django

## Notes for contributors

- Do not commit local virtual envs (`.venv`) or model binaries.
- Keep service ports consistent (`3000`, `8000`, `8001`) unless you update env vars.
