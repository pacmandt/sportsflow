# Task 4e — Notifications + Settings modules

- Agent: notif-settings-module
- Scope: four view files under `src/components/views/`
  - `notifications-view.tsx` (default export `NotificationsView`)
  - `settings-view.tsx` (default export `SettingsView`)
  - `settings-team-view.tsx` (default export `SettingsTeamView`)
  - `settings-users-view.tsx` (default export `SettingsUsersView`)
- Backend routes used (already present):
  - `GET /api/notifications`, `PUT /api/notifications/[id]`, `POST /api/notifications/read-all`, `DELETE /api/notifications/[id]`
  - `GET/PUT /api/profile`
  - `GET /api/teams`
  - `GET/PUT /api/users` (admin)
  - `GET /api/auth/me` (to refresh user after profile update)
  - `GET /api/athletes`, `GET /api/trainings`, `GET /api/matches` (for team stats counts)
- Store interaction: `setView('settings' | 'settings-team' | 'settings-users')`, `useAppStore.setState({ user })` after profile save.
- Color discipline: emerald primary + chart-2/3/4/5 + amber/rose for notification type accents. NO indigo/blue as primary accents.
