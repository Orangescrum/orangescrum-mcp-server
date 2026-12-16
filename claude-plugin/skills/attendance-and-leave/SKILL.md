---
name: attendance-and-leave
description: "Handle Orangescrum attendance and leave: clock in or out, check leave balances and holidays, preview and apply for leave, cancel a pending request, see who is out today, and, for managers, review and approve or reject leave requests waiting on them. Use when the user says 'clock me in', 'how much leave do I have', 'apply for leave next Friday', 'am I approved', 'who is on leave today', or 'approve pending leave'."
---

# Attendance and Leave

## Overview

Self-service attendance and leave for the signed-in user, plus the approval queue for managers. Clock and leave actions only ever apply to the signed-in user; approvals only to steps assigned to them.

---

## Clock in and out

1. Call `get_attendance_status`: it shows whether the user is clocked in, today's sessions, and the work locations they can pick.
2. Confirm, then call `clock_in` (optional `work_location_id`, `project_id`, `notes`) or `clock_out` (optional `notes`).
3. For a timesheet, call `list_attendance_records` with `start_date` and `end_date` (at most 92 days).

## Apply for leave

1. `list_leave_types` for the leave type ids, and whether half days are allowed.
2. `get_leave_balances` for the available days per type this year.
3. `preview_leave_days` with `start_date`, `end_date`, and `is_half_day`: it counts days exactly as the request will, skipping weekends and holidays (`list_holidays` shows the calendar).
4. Show the request:

   ```
   Type:      Casual leave
   Dates:     2026-12-18 to 2026-12-19 (2 working days)
   Balance:   6 available, 4 after this request
   Reason:    Family event
   ```

5. After a yes, call `apply_leave` with `leave_type_id`, `start_date`, `end_date`, `reason`, and, for a half day, `is_half_day=true` and `half_day_period` (`first_half` or `second_half`).
6. To check progress, call `list_leave_requests` with `scope="my"`, then `get_leave_request` for the approval chain.

To cancel a pending request, use `cancel_leave_request` only when the user asks to cancel that request.

## Approve leave (managers)

1. Call `list_leave_approvals`. Only rows with `can_act` true can be decided now; the others wait on a lower level.
2. For each request, show who, type, dates, days, reason, and the person's balance (`get_leave_balances` with their `user_id`). Call `get_team_attendance` for those dates if overlap with others matters.
3. Ask for a decision on each request. Never approve or reject in bulk without the user naming the requests.
4. Call `approve_leave_request` or `reject_leave_request` with the `leave_request_id` and a `comment` (required for both).

## Team view

- `get_team_attendance` with `date` for who is in, out, or on leave.
- `get_attendance_report` (`attendance_summary` or `late_arrivals`) and `get_leave_report` (`leave_summary` or `leave_balances`) for period reports.
- `get_attendance_dashboard` for the user's own summary and upcoming holidays.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:leaves.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
