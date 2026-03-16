# Worker Task Mock Frontend

No-backend Next.js mock for client demos. The app simulates:

- SuperAdmin user/role/scope/invite management
- Admin task batch creation and scheduling (auto/manual assignment)
- Admin Kanban monitoring (custom columns, labels, review, cleanup)
- Employee login, own-task Kanban, checklist progress, optional photos, review submit/undo

All data is mock state stored in browser `localStorage`.

## Run

- From this folder run `npm install`
- Run `npm run dev`
- Open `http://localhost:3000`

## Build

- Run `npm run build`
- Run `npm run start`

## Notes

- Session switcher in the top bar allows testing `superadmin`, `admin`, and `employee` flows.
- "Service Activity Feed" shows simulated backend calls.
- "Run Retention Cleanup Now" removes completed tasks to mimic retention cron.
