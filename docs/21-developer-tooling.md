# Developer tooling (MCP servers and skills)

These help people building TACTICA. They are not part of the product and grant it no access.

`.mcp.json` lists Kernel, Context7, Figma, PostHog, Mobbin, Gmail, Google Drive and 21st.
Open the repository in an MCP client that reads this file, then sign in to each server from the client.
Nothing is connected until you do. Google's Gmail and Drive servers may also need an OAuth client in your own
Google Cloud project. 21st reads `API_KEY_21ST` from your shell. Never put a key in the file.

Skills, installed per developer:

- Superpowers (Claude Code): `/plugin install superpowers@claude-plugins-official`
- UI UX Pro Max: `npx ui-ux-pro-max-cli@latest init --ai claude`

Grant the least access each task needs. Do not let a tool send mail or change shared files without confirming it first.
