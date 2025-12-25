
# BlendView — Full Project (Local)

## Requirements
- Python 3.11+
- PostgreSQL 17
- pgAdmin 4
- Windows

## Setup (Backend)
1. Create empty DB in pgAdmin, e.g. `blendview_db`.
2. Open `database/dump.sql` in pgAdmin Query Tool and run.
3. Edit `backend/config/settings.py` DATABASES section.
4. Create venv and install deps:
   ```bash
   pip install -r backend/requirements.txt
   ```
5. Run server:
   ```bash
   python backend/manage.py runserver
   ```

## Frontend
Open `frontend/index.html` in browser (desktop-first UI).
The frontend is prepared to be wired to API endpoints.

## Notes
- JWT auth (access/refresh) is prepared in backend scaffold.
- SQL dump contains categories and 60 assets.
