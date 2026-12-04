---
name: knowledge-base-page
description: "Find, read, draft, and publish pages in the Orangescrum Knowledge Base (wiki). Searches pages and uploaded documents, drafts a new page or an edit in Markdown, saves it as a draft, requests a review or publishes it, and links it to a task or project. Use when the user asks 'is there a wiki page on X', 'find the runbook', 'write a wiki page for this', 'update the onboarding doc', 'publish this page', or 'link this spec to the task'."
---

# Knowledge Base Page

## Overview

Use the wiki as the team's memory: find what already exists before writing, then draft, review, and publish with a version saved before any large edit.

---

## Find

1. `search_wiki_pages` with `query` (typo tolerant; add `book_id` or `label` to narrow). Results come best match first with a snippet.
2. `list_wiki_pages_for_target` with `target_type` and `target_id` for pages already linked to a task or project.
3. `search_documents` with `query` for uploaded PDFs and Word files, which the wiki search does not cover.
4. Read a page with `get_wiki_page` and `format="text"`. `get_wiki_book_tree` shows where it sits.

Answer with the page title, its book, a one-line summary, and whether it is a draft or published. Say when nothing relevant exists.

## Draft a new page

1. Call `list_wiki_library` to pick the book (`book_id`), and `get_wiki_book_tree` to pick a parent page if the user wants one.
2. Write the page in Markdown. Show the full draft with title, book, parent, and labels.
3. After a yes, call `create_wiki_page` with `book_id`, `title`, `content`, `content_format="markdown"`, `parent_id`, and `labels`. Leave `pub_state` as the default `draft` unless the user says publish now.

## Edit an existing page

1. `get_wiki_page` for the current body.
2. Show the changes as a short before and after summary.
3. For a large edit, call `save_wiki_page_version` with a `note` first, so the old body stays in history.
4. After a yes, call `update_wiki_page` with `page_id`, the new `content`, and a `revision_note`.

## Review and publish

- To send it for review: find the reviewer with `list_users`, then `request_wiki_review` with `page_id`, `reviewer_id`, and a `note`.
- To publish without review (only when the user asks): `update_wiki_page` with `pub_state="published"`.
- `get_wiki_review` shows the review state; a reviewer decides with `decide_wiki_review`.

## Link it to work

`link_wiki_page` with `page_id`, `target_type`, and `target_id` puts the page in a task's or project's Knowledge base panel.

---

## Rules

- Show exactly what you will create or change, then wait for a clear yes before every write tool call.
- Never call a delete, archive, remove, or cancel tool unless the user asks for that exact change.
- A `403` that names a scope means the user did not grant it. Tell them the scope to approve when they reconnect (for example `mcp:wiki.write`), then stop. Do not work around it with other tools.
- Use ids returned by the tools. Never guess an id.
- Archiving a page (`archive_wiki_page`) hides it for everyone. Do it only when the user asks for that page to be removed.
