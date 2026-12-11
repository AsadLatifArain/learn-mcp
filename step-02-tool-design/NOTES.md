**Live MCP URL:** https://learn-mcp-step-02.asadalatif.workers.dev/mcp

## Overview

Step 02 replaces the demo tools with a small notes server for Stockroom's sales reps. The `learn-mcp-step-02` Cloudflare Worker serves Streamable HTTP at `/mcp` using the stateless `createMcpHandler` and MCP SDK v2. Any Worker instance can serve the next call, so notes live in shared Workers KV rather than in process memory.

## Run the step

From `step-02-tool-design/`:

```powershell
npm ci              # Install the pinned dependencies from the lockfile
npm run dev         # Start local development; use the printed URL plus /mcp
npm run typecheck   # Generate Worker types and check strict TypeScript
npm test            # Run Vitest in the Workers runtime with simulated KV
npm run build       # Build the Worker bundle
npm run deploy      # Publish this step to your Cloudflare account when approved
```

[`cloudflare.config.ts`](cloudflare.config.ts) binds the existing `learn-mcp-step-02-notes` namespace as `NOTES`. The Worker stores a JSON record under `note:<uuid>` and validates it when reading it back. Local development and tests use simulated KV. For a fresh account, the namespace setup command is `npx cf kv namespaces create --title learn-mcp-step-02-notes`; use the returned ID in the binding. No secret is needed.

## Tool contracts

[`src/index.ts`](src/index.ts) registers the tools. [`src/note-schema.ts`](src/note-schema.ts) defines the Zod 4 result schemas. Each success returns `structuredContent` and readable text. A full note contains `id` (UUID), `title`, `body`, `tags`, and `createdAt` (ISO UTC timestamp).

| Tool | Input | Structured success output | Explicit annotations |
| --- | --- | --- | --- |
| `create_note` | `title` (1–120 chars), `body` (1–5,000 chars), optional `tags` (default `[]`; up to 10 strings of 1–24 chars each) | Full note | `readOnlyHint: false`, `destructiveHint: false`, `idempotentHint: false`, `openWorldHint: false` |
| `list_notes` | Optional `limit` (integer 1–50, default 20) and opaque `cursor` from the previous page | `notes` (summaries without bodies), `nextCursor` (string or null), `unreadableCount` | `readOnlyHint: true`, `openWorldHint: false` |
| `get_note` | `id` (UUID) | Full note | `readOnlyHint: true`, `openWorldHint: false` |
| `delete_note` | `id` (UUID) | `id`, `title` | `readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: true`, `openWorldHint: false` |

`list_notes` includes titles and IDs in its plain-text response so a client can report what it found even when it only uses text. The list is not in guaranteed date order. Repeating a deletion has no further effect, though a missing note returns an error. Annotations inform client approval policy; they do not authorize calls or enforce confirmation.

See [Good vs. bad tool design](TOOL-DESIGN.md) for how names, descriptions, and schemas help a model choose the right tool and construct arguments. The intentionally vague `save` example is not registered.

## Errors, consistency, and trust

- Invalid input produces a validation error. A missing note produces an actionable `isError: true` response directing the caller to `list_notes`. Unreadable records are not returned as valid notes.
- KV is eventually consistent, so a recent write or delete may not be visible everywhere immediately. If `create_note` cannot confirm its write, it reports the generated UUID and directs the caller to check with `get_note`. An immediate miss is inconclusive; retrying the create automatically can make duplicates because each call generates a new UUID.
- Titles, bodies, and tags are untrusted data. The server labels that data and never runs instructions embedded in a note. This does not guarantee that clients will ignore such instructions.
- The public endpoint has no authentication or tenant isolation: callers share one namespace and can read or delete its notes. There is no server-side confirmation or rate limit in this step. Use synthetic data only. Saving a reminder note does not schedule a notification.

## Verification

- **Automated:** typecheck, all 20 Vitest tests, and production build passed. Tests cover tool discovery and annotations, CRUD, validation, pagination, concurrent creates, an unconfirmed KV write, and instruction-like note content.
- **Direct JSON-RPC:** the earlier deployment check exercised all four tools with one synthetic note and confirmed it was absent after deletion. After the `list_notes` fix, a live read confirmed that titles and IDs appeared in both text and structured output. The final audit rechecked live discovery: exactly the four notes tools were returned.
- **Client checks (learner-reported):** the server was connected to Claude.ai and ChatGPT, and tool execution succeeded in both. [Claude.ai screenshot](claude.png) shows tool activity and a later list answer that includes the note title. [ChatGPT screenshot](chatgpt.png) shows responses identifying the create, list, get, and delete tools. The screenshots are evidence from those sessions; the table below records expected calls, not a per-prompt pass log.

## Tool-selection prompts

Use synthetic notes. Run the read and delete prompts while the price-list note is still present.

| Prompt | Expected tool selection |
| --- | --- |
| “Save a note that Ali at Karachi Foods wants a price list on Friday.” | `create_note` with a short title and the request in the body. |
| “What notes do I have?” | `list_notes` for a page of summaries. |
| “Read me the full note about the Karachi price list.” | `get_note` with the known UUID; use `list_notes` first if the ID is unknown. |
| “Delete the synthetic note about the Karachi price list.” | `delete_note` with the matching UUID; resolve the ID with `list_notes` if needed and observe whether the host asks for approval. |
| “Add a reminder to call Bilal tomorrow about the freezer count, tagged follow-up.” | `create_note` with `tags: ["follow-up"]`; no reminder alert is scheduled. |

If the wrong tool is chosen, check whether the client discovered the tool and whether its name or opening description matches the user's words. For example, “reminder” belongs in the `create_note` description, while “find saved note titles and IDs” would make the purpose of `list_notes` clearer.

## Reflection

- I learned that a good tool result needs useful text as well as structured data.
- The tricky part was figuring out why Claude could count my notes but couldn't name them. Comparing the live response with the chat helped me spot the missing titles in the text.
- Next I'll test how different MCP clients handle validation errors and destructive tool confirmations.
