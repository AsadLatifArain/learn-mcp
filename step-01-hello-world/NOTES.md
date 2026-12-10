**Live MCP URL:** https://learn-mcp-step-01.asadalatif.workers.dev/mcp

# Step 01 — Hello World MCP Server

## Implementation

Implemented and deployed a remote MCP server on Cloudflare Workers using Streamable HTTP transport.

The server exposes two tools:

- `greet`: Accepts a name and returns a personalized greeting.
- `get_time`: Returns the current time for an optional IANA timezone, defaulting to UTC.

Both tools use Zod validation and return structured output. Invalid timezones are handled gracefully.

## Technology Stack

- TypeScript
- Cloudflare CLI v1.1.0
- Cloudflare Workers
- Cloudflare Vite Plugin v2.0.3
- MCP SDK v2.4.0
- Cloudflare Agents SDK v0.35.1
- Zod v4
- Vitest and Cloudflare Vitest Plugin

## Architecture and Design Decisions

The `createMcpHandler` handler is created once at module level, while a fresh `McpServer` instance is created inside the factory for every request.

This design isolates request-specific state and prevents concurrent requests from interfering with each other.

Streamable HTTP was selected to allow remote AI clients to connect to the server through a public endpoint without installing a local MCP server.

## Cloudflare CLI Migration

The server was initially implemented using Wrangler and later migrated to the new Cloudflare CLI to follow the updated bootcamp requirements.

The migration introduced `cloudflare.config.ts` and `vite.config.ts` without changing the MCP business logic or public endpoint.

Type checking, concurrency testing, local development, production build, and deployment were successfully completed using the migrated setup.

## How to Run, Test and Deploy

Run the following commands from the `step-01-hello-world` directory.

### Install dependencies

`npm ci`

### Start the local development server

`npm run dev -- --port 8787 --strictPort`

Local MCP endpoint: http://localhost:8787/mcp

### Run TypeScript type checking

`npm run typecheck`

### Run automated tests

`npm test`

The concurrency test sends 20 simultaneous greet requests with different names and verifies that every response contains the correct greeting.

### Test using MCP Inspector

`npx @modelcontextprotocol/inspector`

Select Streamable HTTP and connect to the local or deployed MCP endpoint.

### Build the project

`npm run build`

### Preview deployment

`npx cf deploy --dry-run`

### Deploy to Cloudflare

`npm run deploy`

Cloudflare account authentication is required before deployment.

## Verification

| Test | Result |
|---|---|
| TypeScript typecheck | Passed |
| 20 concurrent greet requests | Passed |
| Local MCP Inspector | Passed |
| Default UTC timezone | Passed |
| Asia/Karachi timezone | Passed |
| Invalid timezone handling | Passed |
| Production build | Passed |
| Deployment dry-run | Passed |
| Cloudflare CLI deployment | Successful |
| ChatGPT integration after migration | Verified |
| Claude.ai integration after migration | Verified |

All 20 concurrent requests returned their respective greetings without mixing up user names.

## Screenshots

### ChatGPT

- [Primary tool verification](./chatgpt.png)
- [Additional verification](./chatgpt-2.png)

### Claude.ai

- [Primary tool verification](./claude.png)
- [Additional verification](./claude-2.png)

## Personal Reflection

- **What I learned:** I learned how remote MCP servers expose tools to AI clients and why creating a fresh MCP server instance for each request is important for request isolation.
- **What was hard and how I got past it:** Migrating from Wrangler to the new Cloudflare CLI was challenging because the configuration, bundler, and development workflow changed. I overcame this by reviewing the documentation, performing a migration dry-run, and validating the migrated implementation through automated and manual tests.
- **What I will learn next:** I want to explore MCP resources, prompts, authentication, and how to build more advanced MCP servers that integrate with external services and databases.
