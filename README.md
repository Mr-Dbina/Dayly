# Daily

Zero-based budget app. It divides the amount left after the plan across the days left in the month.

- `app/`: Expo (React Native) for web, Android and iOS. Change the look in `app/src/theme.ts`. The pages are `Home`, `Bills`, `Add`, `History` and `Budget` in `app/src/`; the menu is `Nav.tsx`.
- `src/`: Rust (Axum) API. The daily math is in `src/budget.rs`.
- `api/index.rs`: runs the same API as a Vercel function.
- `mockups/`: the first design mock.

## Run

Needs Node 24, Rust, PowerShell 7 and PostgreSQL 18 (programs only; the project makes its own database in `.pgdata`).

    npm install --prefix app     # first time only
    pwsh -ExecutionPolicy Bypass -File dev.ps1

Then open http://localhost:8081

### Dayly icon (Windows)

`dayly.ps1` opens the app in its own Edge window and runs the database and the API, restarting any that stop. The API serves a built copy of the app at http://localhost:4000; after a code change, the next launch rebuilds it first (about a minute). Closing the window stops what it started. Logs are in `%LOCALAPPDATA%\Dayly`. To put its icon on the desktop, run this in PowerShell from the project folder:

    $s = (New-Object -ComObject WScript.Shell).CreateShortcut("$([Environment]::GetFolderPath('Desktop'))\Dayly.lnk")
    $s.TargetPath = (Get-Command pwsh).Source
    $s.Arguments = "-WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PWD\dayly.ps1`""
    $s.WorkingDirectory = "$PWD"
    $s.IconLocation = "$PWD\app\assets\dayly.ico"
    $s.Save()

## Test

    pwsh -ExecutionPolicy Bypass -File db.ps1     # the API tests need the database
    cargo test
    cd app; npm test; npm run typecheck

## Deploy

Vercel builds the web app and the API from `vercel.json` on every push to `main`. Set two environment variables there:

- `DATABASE_URL`: a hosted PostgreSQL string with `sslmode=require`. Use a direct or session connection, not a transaction pooler: on Neon the unpooled string, on Supabase the session pooler (port 5432, not 6543).
- `APP_PASSWORD`: 16 or more plain letters, numbers and symbols. The app asks for it once per browser.

There are no user accounts: whoever has the password sees and changes everything. Locally the password is optional, because the API only accepts connections from this computer.
