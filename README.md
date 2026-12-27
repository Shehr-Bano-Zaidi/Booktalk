# BookTalk — upgraded digital library

## Run on Windows (Node.js 24+)
1. Extract the ZIP. Open the BookTalk folder (where package.json is).
2. Double-click `Start-BookTalk.bat` or open PowerShell and run:
   ```powershell
   npm install
   npm start
   ```
3. Open http://localhost:5000 in Chrome. Do not open frontend/index.html directly and do not use Live Server. Keep the terminal running.
   If you already have dependencies installed in your original project, copy its node_modules folder into this new folder to save installation time.

## User and admin demo
- Register an account from the sign-in dialog. Users can search, filter, read/download available PDFs, add books to their shelf, track reading progress, and suggest books.
- To turn a registered account into an admin, open a second PowerShell window in this folder and run:
  ```powershell
  npm run admin -- your-real-email@example.com
  ```
  Replace the example email with the account you just registered. Refresh the website. The Admin dashboard appears.
- For a proper demo, create two accounts: one regular user and one admin. The user submits a title, author, genre, description, cover URL and permitted PDF. Sign out and log into the admin. Preview the submission and click Approve or Reject. An approved book appears in Explore; the original user can view the status in My submissions.
- Admin also has book editing/removal, member list, and live counts for books, users, pending requests and download clicks.

## Database
The original local snapshot (21 books, 3 users and 4 shelf entries) is preserved. Startup automatically adds the missing PDF, role, downloads and submission fields without deleting existing records. Local SQLite is used when no Turso credentials are supplied.
If your main database is Turso, copy your original private .env into the root or backend folder, with TURSO_DATABASE_URL and TURSO_AUTH_TOKEN both set. Startup adds the new tables and columns to that database too. The uploaded .env did not contain those credentials; remote connectivity could not be tested here. Back up the remote database before first startup.
A sample configuration is .env.example. Never distribute your credentials.
PDF uploads are stored under backend/uploads and should be backed up with the database. A persistent shared upload volume, durable session storage, HTTPS, malware scanning and production hardening are recommended before public deployment. Only distribute PDFs you have rights to share. The original PDFs supplied in the project were retained, not newly sourced.

## Tests
Local API integration passed registration, login, authorization, PDF submission, pending privacy, admin approval, publication, bookshelf and download click logging. Browser rendering could not be verified in the execution environment. No remote database credentials or live production site were used.
