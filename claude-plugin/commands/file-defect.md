---
description: File a defect in Orangescrum Test Lab after checking for duplicates
argument-hint: "<bug description, error message, or stack trace>"
---

Triage and file the bug in the command arguments at the end of this prompt, using the `orangescrum:triage-defect` skill.

Search `list_defects` for duplicates and closed matches (possible regressions) first. Present the matches and your recommendation. Draft the defect with title, steps to reproduce, expected and actual result, severity, priority, and environment, using the values from `list_test_lookups`. Create it with `create_defect`, or comment on an existing one with `add_test_comment`, only after the user confirms.
