# Family Coordination Hub

A lightweight, respectful, mobile-friendly web app for real-time family funeral planning.

## Tech stack

- Next.js App Router
- React
- TailwindCSS
- Google Sheets (database)
- Google Apps Script (REST API layer)
- Vercel-ready deployment

## Quick start

1. Install dependencies:
   npm install

2. Configure API endpoint:
   - Copy .env.example to .env.local
   - Set NEXT_PUBLIC_API_BASE_URL to your deployed Apps Script URL (without trailing slash)

3. Start the app:
   npm run dev

4. Open in browser:
   http://localhost:3000

If NEXT_PUBLIC_API_BASE_URL is not configured or unreachable, the app automatically uses in-memory mock data so the UI remains fully usable.

## App layout

- Fixed left sidebar with 10 funeral planning steps
- Your tasks button above Immediate Arrangements
- Admins page button above Guest list in sidebar
- Guest list page button pinned at the bottom of the sidebar
- Each step includes:
  - Header with title and status
  - Checklist with per-task notes, drag-to-reorder, complete/delete, and assignee
  - Updates feed and add-update form
- Step 4 (Service Planning) also includes a 24-hour multi-day event scheduler
- Step 10 (Consolation Feast) also includes guest seating with drag-and-drop table assignment

## Guest list page

- Route: /guest-list
- Floating Add family button at bottom-right
- Family form fields: family name, note
- Each family card supports adding member rows with:
  - first name
  - middle name
  - last name
  - adult / child type (emoji labelled)
- Members can be edited or deleted inline
- Family tiles collapse when done editing
- Per-family and overall adult / child totals displayed automatically

## Admins page

- Route: /admins
- Add or remove admins with name, phone, and role
- Admin names populate the Assigned to dropdown on every planning step checklist

## Service Planning scheduler (Step 4 only)

- 24-hour timeline in 15-minute increments
- Add events with name, description, and duration
- Events are color-coded and draggable into the timeline
- Supports multiple days via Add day tabs
- Click a scheduled event to view its details overlay
- Events can be deleted from the pool or from the schedule

## Consolation Feast planner (Step 10 only)

- Guests tile: shows all guest list families and members with adult / child emoji
- Drag a whole family or individual members to a table
- Guest seating tile: Add table creates numbered table blocks
- Per-table adult / child count updates automatically
- Delete a table to return its guests to the unseated list
- Drag seated members back to the Guests tile to unseat them

## Your tasks page

- Route: /your-tasks
- Includes a Which admin dropdown sourced from Admins
- Shows all 10 planning steps with only incomplete checklist items assigned to the selected admin
- Unassigned tasks are highlighted yellow with a total unassigned count warning box

## Routes

- / redirects to /step/1
- /your-tasks
- /step/[stepId] where stepId is 1 through 10
- /admins
- /guest-list

## Google Sheets tabs and columns

Create a Google Sheet with these tabs and exact headers:

1) steps
- step_id
- title
- status
- notes

2) tasks
- id
- step_id
- task
- notes
- assigned_to
- status
- task_order

3) updates
- id
- step_id
- user
- message
- timestamp

4) family
- name
- phone
- role

5) guest_families
- id
- family_name
- note
- created_at

6) guest_members
- id
- family_id
- first_name
- middle_name
- last_name
- type
- created_at

7) app_state
- key
- value

  Stores JSON state for Step 4 scheduler and Step 10 seating.
  Pre-populate with two rows: key=schedule, key=seating (values can be empty, the app will write them on first save).

## Google Apps Script API

Use apps-script/Code.gs as your backend code.

Deploy as Web App:
- Execute as: Me
- Who has access: Anyone with link

Supported frontend calls:
- GET /data?step_id=xxx
- GET /admins
- GET /guest-list
- POST /update
- POST /task
- POST /task-delete
- POST /task-reorder
- POST /notes
- POST /guest-family
- POST /guest-family-delete
- POST /guest-member
- POST /guest-member-update
- POST /guest-member-delete
- POST /admin-add
- POST /admin-delete
- GET /schedule
- POST /schedule-save
- GET /seating
- POST /seating-save

For compatibility, the script also infers route by payload shape.

## Vercel deployment

1. Push this project to GitHub
2. Import into Vercel
3. Set environment variable NEXT_PUBLIC_API_BASE_URL
4. Deploy

## Notes

- No authentication is included for MVP
- Designed for shared private link usage
- Optimized for low cognitive load and mobile browsers
- Service Planning scheduler and Consolation Feast seating are now persisted to Google Sheets via the app_state tab
- When deploying to Vercel ensure NEXT_PUBLIC_API_BASE_URL is set to your Apps Script web app URL
- On Windows, use `cmd /c npm run dev` to start the local dev server if PowerShell blocks execution
