# Step 00 — Readiness Check

## Environment

| Tool | Version |
|---|---|
| Node.js | v24.24.0 |
| npm | 11.21.3 |
| Git | 2.54.0.windows.1 |
| Wrangler | 4.172.1 |
| Operating System | Windows |

## Readiness Checks

| Check | Passed? | What I read / verified |
|---|---|---|
| 1. Git and GitHub | Yes | GitHub fork, repository remotes, branch and repository status. |
| 2. Terminal | Yes | Basic terminal commands and PowerShell workflow. |
| 3. Reading TypeScript | Yes | `checkStock`, Zod validation, async/await, fetch and HTTP error handling. |
| 4. HTTP and JSON | Yes | GitHub REST API response, HTTP status, Content-Type and JSON fields. |
| 5. SQL | Yes | LEFT JOIN, COUNT, SUM and GROUP BY, including customers with no orders. |
| 6. Secrets | Yes | Local `.dev.vars`, production `wrangler secret put`, and secret rotation. |
| 7. Skills and Instructions | Yes | `build-mcp-server/SKILL.md` and root `AGENTS.md`; confirmed Streamable HTTP for remotely hosted MCP servers. |

## Development Setup

- Using OpenCode to work with repository instructions and skills instead of Claude Projects.
- Confirmed `.dev.vars`, `node_modules/` and `.wrangler/` are ignored by Git.
- Confirmed `.dev.vars.example` is not ignored.

## Reflection

**What I learned:** I strengthened my understanding of TypeScript validation, asynchronous HTTP requests, SQL joins and grouping, API responses, and secure secret management.

**What was challenging:** The GitHub API initially returned a rate-limit response. I retried the request and successfully verified the HTTP response and JSON data.

**What I want to learn next:** Building MCP servers, understanding their tools and resources, and connecting them through Streamable HTTP.
