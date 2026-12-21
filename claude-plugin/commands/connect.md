---
description: Connect Claude to Orangescrum, pick the right workspace, and check the connection
---

Help the user connect to Orangescrum and confirm it works.

1. Call `get_current_user`.
2. If it returns a profile, report the user's name, email, timezone, and default workspace, then call `list_projects` with `limit=5` and list the projects they can see. Tell them they are ready, and suggest `/orangescrum:my-tasks` or `/orangescrum:standup`.
3. If the tool is missing, or the call fails with an authentication error, explain how to sign in, in short numbered steps:
   - **Claude Code:** open the MCP servers list with the built-in MCP slash command, select **plugin:orangescrum:orangescrum**, and choose **Authenticate**. The Orangescrum sign-in page opens in the browser.
   - **Claude Desktop or Cowork:** open the Orangescrum connector from the app's connectors page and select **Connect**.
   - In the browser, sign in to Orangescrum, **pick the workspace** to connect (the sign-in covers that one workspace only), and approve the scopes. Approve the write scopes only for the modules you want Claude to change; read scopes are enough for reports.
   - Come back and run `/orangescrum:connect` again.
4. If the call fails with `403` naming a scope, the sign-in worked but that scope was not granted. Tell them to reconnect and approve it. If the consent screen does not offer it, a workspace admin has not allowed it yet.
5. If sign-in loops or the consent screen is empty, MCP is probably not enabled for their workspace. An Orangescrum admin can ask support@orangescrum.com to enable it.
6. If they can't see a project they expect, they connected a different workspace. Reconnect and pick the other one.

Never ask the user to paste a password or sign-in code into the chat.
