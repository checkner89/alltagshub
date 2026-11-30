# Alltagshub for Home Assistant

**Your everyday. Your home. All in one place.**

Version 0.6.6 · Home Assistant 2026.11.0+ · [Deutsch](README.md)

Alltagshub combines local household organization with your smart home, directly in Home Assistant without another account.

## Features

| Module | What you can do |
| --- | --- |
| Dashboard | Personal cards, compact header, global create menu, cross-module search, shortcuts, overdue tasks, priorities and project progress. |
| Tasks & calendar | Templates, rooms, priorities, per-occurrence checklists, one-time and recurring due dates, personal task overview. |
| Reward shop (optional) | Personal rewards with XP costs, available balance and redemption history; no real purchases. |
| Challenges (optional) | XP, levels, personal profiles, achievements, shared weekly challenges and team progress. |
| Household projects (optional) | Group tasks by project name and track progress. |
| People | Availability, weekly budgets, absences, fair allocation and claim/release flexible tasks using linked HA persons. |
| Shopping & pantry | Shared local shopping, optional HA to-do list, stock levels, storage and dates. |
| Recipes | Mela file import/export, favourites, pictures, serving calculator, ingredient checklist and cooking mode. |
| Meals | Weekly meal plan with servings, optional external calendar and stock matching. |
| Maintenance | Deadlines, intervals, rooms and completion history. |
| Smart home | Native sensors including gamification, optional reminders, HA areas/floors and explicitly configured device-state completion. |
| Settings | Setup guide, isolated demo with projects and checklists, German/English, light/dark mode, optional password and ZIP backups. |

## Install & use

Add `checkner89/haushalt-planer` as a custom integration repository in the HA Marketplace (HACS), download, restart HA and add Alltagshub under Settings → Devices & services. Open the sidebar panel and follow the setup guide. Existing installations only need an update and restart. Back up before updating.

Create tasks in settings, assign rooms, priorities and project names, and schedule them. Projects group tasks with the same name; recurring tasks count the current week, one-time tasks their saved occurrence. Self-assignment requires a unique linked HA person belonging to the signed-in user. Existing assignments are protected.

Mela imports support files up to 500 MiB. Serving changes do not modify original recipes. External meal calendars are read-only; there is no direct live Mela sync. Explicitly confirm shopping transfers and backup restores. ZIP backups are unencrypted; store securely.

## Privacy & support

Data and recipe pictures stay local. HA session permissions apply; configuration requires admin access. No autonomous device control or automatic external shopping-list sync. Demo data is isolated.

[Issues and ideas](https://github.com/checkner89/haushalt-planer/issues) · [Releases](https://github.com/checkner89/haushalt-planer/releases) · [Buy me a coffee](https://buymeacoffee.com/christophht) (optional; all features are free).
