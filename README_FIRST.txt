# DSP Request Konsumsi V24 — Repository Starter

This package separates the frontend and the Apps Script backend.

## Folder structure
- `frontend/` — current V24 preview UI and department form assets.
- `apps-script/Code.gs` — V24 backend source connected to the V24 spreadsheet.

## Important status
This is a repository starter for controlled testing, NOT a production-ready release.

The Apps Script backend source is the V24 source that was used for the successful
`testDatabaseConnection()` and `setupDatabase()` checks. The deployed `/exec`
endpoint responded to `doGet()` with the V24 health JSON.

However, end-to-end submission has NOT yet been verified:
- The frontend currently submits with `mode: "no-cors"`, so it cannot read the
  Apps Script response and cannot truthfully show a confirmed save.
- The GA dashboard file still calls legacy `gaLogin` / `gaDashboard` JSONP actions.
  The current V24 backend does not implement those legacy actions.
- Do not use this package for live operational data until the submission response,
  duplicate protection, GA authentication/dashboard, revision workflow and PDF
  archive are implemented and tested end-to-end.

## Deployment sequence
1. Create the new GitHub repository.
2. Upload the contents of this ZIP (keep the `frontend/` and `apps-script/` folders).
3. Deploy the contents of `frontend/` to Vercel as the project root, or move the
   contents of `frontend/` to repository root if Vercel is configured for root.
4. Apps Script is managed separately: copy `apps-script/Code.gs` into the existing
   Google Apps Script project only when instructed, then save and create a new
   deployment version. Do not replace the working deployment before testing.

## Security
The Apps Script endpoint is currently publicly callable. Department ID is a
selection value, not proof of identity. Do not place passwords, private tokens,
employee personal data, or secrets in this public repository.
