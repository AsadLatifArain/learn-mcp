**Live MCP URL:** https://learn-mcp-step-03.asadalatif.workers.dev/mcp

## Run Step 03

From `step-03-resources-and-prompts/`:

```powershell
npm ci
npm run dev -- -- --host 127.0.0.1 --port 8788 --strictPort
npm run typecheck
npm test
npm run build
npm run deploy
```

Local development and tests simulate KV. The deployed `learn-mcp-step-03` Worker binds its own `learn-mcp-step-03-notes` namespace as `NOTES`. This step has no authentication or tenant isolation; use synthetic notes only.

## Tool, resource, or prompt?

- `create_note` and `delete_note` are tools: they change the notes store. Each does one job. `delete_note` is marked destructive because it removes a note; the annotation is a hint to the client, not permission or confirmation.
- `list_notes` and `get_note` are read-only tools: the model can choose when to find note IDs, inspect tags and creation times, or read a full note. Their descriptions, schemas, and results still describe the same jobs as in Step 02. Keep both available for clients that don't expose resources.
- `note://{id}` is a resource: it lets the host or user attach the exact note body as `text/plain`, with no side effects. `resources/list` returns up to 20 entries per page, with UUID, title, URI and MIME type but no body. Follow `nextCursor` for more. `resources/read` accepts any valid note URI, even if its page hasn't been listed yet.
- `summarize_notes` is a prompt: the user chooses a task and can supply one exact `tag` (a string of 1–24 characters). The server returns a message asking the model to discover and summarize the past week's notes using `list_notes` and note resources, with `get_note` as a fallback. MCP prompts are still supported but rarely used; a prompt depends on the host exposing it for the user to pick. In Step 10 the model discovers and loads a skill as needed, so the workflow doesn't depend on a host's prompt picker. Keep the prompt here to practise the primitive.

## Initial deployment verification

- **Before deploy:** Typecheck, all 36 Vitest tests (20 inherited, 16 added), and the production build passed. The local MCP Inspector in modern protocol mode listed all four tools, the note template, and `summarize_notes`.
- **Deployed MCP `2026-07-28`:** `server/discover` identified `learn-mcp-step-03` and advertised tools, resources with `listChanged`, and prompts. Discovery returned the four notes tools, `note://{id}` and `summarize_notes` with its optional tag. `prompts/get` returned the expected messages both without a tag and with `pricing`.
- **Remote KV lifecycle:** Created a clearly labelled synthetic note. Separate HTTP requests found it through `list_notes`, `get_note`, `resources/list` and `resources/read`; the full body matched. After `delete_note` succeeded, both list methods omitted it and both read methods reported it missing. The checks allowed retries for KV propagation.
- **Remote notification test:** The curl SSE stream acknowledged the `resourcesListChanged` filter for subscription ID `377`. It delivered one `notifications/resources/list_changed` message after create. No second event was observed after the confirmed delete during the test window. Local curl received both create and delete events for subscription ID `77`.

## Note metadata visibility fix

During Claude.ai testing, the visible `list_notes` and `get_note` responses omitted tags and creation times. A read-only check of the deployed endpoint confirmed that KV had both values and that the tools returned them in `structuredContent`. The tool text formatters left them out, so the visible results didn't give `summarize_notes` the information it needed to filter by date and exact tag.

The fix includes the stored UTC `createdAt` value and a JSON tag array in each `list_notes` row and above the full body in `get_note`. Untagged notes show `Tags: []`; quotes, backslashes and line breaks inside tags are escaped. The tool schemas, structured results, pagination, storage, resources, and prompt are unchanged.

Typecheck, the production build, and all 38 tests passed before deployment. A fixed-time integration test followed three pages using just the tool text, selected recent notes, and distinguished exact tags from case variants and substring matches. A separate MCP `2026-07-28` check at `http://127.0.0.1:8788/mcp` confirmed both tools displayed the exact stored metadata and that `get_note` preserved the full multiline body. The two synthetic local notes were removed after that check.

Deployed the fix as Worker version `0426b78e-536b-48d7-a075-cfd069d18f97` using the existing `NOTES` namespace. Read-only MCP `2026-07-28` requests confirmed that `list_notes` and `get_note` return matching stored metadata in text and `structuredContent`, and that all four complete note records matched their pre-deployment values. `resources/list`, `resources/read`, `resources/templates/list`, and `prompts/list` passed. The two `prompts/get` instruction messages (without a tag and with `follow-up`) matched their pre-deployment values exactly.

At `2026-12-12T09:48:06.410Z`, the seven-day window began at `2026-12-05T09:48:06.410Z` (inclusive). The stored metadata yielded four matching notes without a tag and three with the exact `follow-up` tag. These are the reference counts calculated from live metadata.

## Final verification and evidence

- **Claude.ai — learner-reported, [claude.png](claude.png):** The captured conversation shows the original missing metadata, then `list_notes` returning tags and UTC timestamps after the fix. A tool-based seven-day summary includes all four notes; the exact `follow-up` summary includes three and excludes the inventory note. In that session, Claude reported that it could call the connector tools but could not invoke the registered MCP prompt directly. The screenshot does not show a native resource attachment.
- **ChatGPT — learner-reported, [chatgpt.png](chatgpt.png):** The captured conversation shows successful connector tool use, metadata in note results, and tool-based weekly and `follow-up` summaries. In that session, ChatGPT reported that the connector did not expose native resource reads or prompt invocation. The note URIs shown in the conversation were derived from tool results; they are not evidence of a native resource read or attachment.
- **Native MCP resource — [inspector-resources.png](inspector-resources.png):** The Inspector shows the resource list, the saved-note template, and the selected Stock Receiving note opened at its `note://` URI with its `text/plain` body.
- **Native MCP prompt — [without a tag](inspector-prompts.png) and [with `follow-up`](inspector-prompts-tag.png):** The Inspector shows the instruction message returned by the registered `summarize_notes` prompt for both invocations. The Inspector displays the prompt message; the summaries in the client screenshots were generated from tool calls.
- **Inspector CLI:** Read-only checks against the live endpoint using Inspector `2.19.0` in modern protocol mode passed for `resources/list`, `resources/templates/list`, `resources/read`, `prompts/list`, and `prompts/get` with and without `tag=follow-up`.
- **Final local checks:** `npm run typecheck`, `npm test` (38 passed, 0 failed), and `npm run build` passed.

To repeat the Inspector checks, set `$McpUrl` to the live URL at the top of this file and use a returned note URI in the read command:

```powershell
npx @modelcontextprotocol/inspector@2.19.0 --cli $McpUrl --protocol-era modern --method resources/list
npx @modelcontextprotocol/inspector@2.19.0 --cli $McpUrl --protocol-era modern --method resources/read --uri 'note://<uuid>'
npx @modelcontextprotocol/inspector@2.19.0 --cli $McpUrl --protocol-era modern --method prompts/get --prompt-name summarize_notes --prompt-args tag=follow-up
```

## Reproduce the notification check

Start the dev server to test locally, or set `$McpUrl` to the live URL in both terminals to test remotely. Paste this PowerShell helper into both terminals:

```powershell
$McpUrl = 'http://127.0.0.1:8788/mcp'
function Send-Mcp($id, $method, $params, $name) {
  $params._meta = @{
    'io.modelcontextprotocol/protocolVersion' = '2026-07-28'
    'io.modelcontextprotocol/clientInfo' = @{ name = 'step03-curl'; version = '1.0.0' }
    'io.modelcontextprotocol/clientCapabilities' = @{}
  }
  $headers = @(
    '-H', 'Content-Type: application/json',
    '-H', 'Accept: application/json, text/event-stream',
    '-H', 'MCP-Protocol-Version: 2026-07-28',
    '-H', "Mcp-Method: $method"
  )
  if ($name) { $headers += @('-H', "Mcp-Name: $name") }
  @{ jsonrpc = '2.0'; id = $id; method = $method; params = $params } |
    ConvertTo-Json -Depth 8 -Compress |
    curl.exe --silent --show-error --no-buffer @headers --data-binary '@-' $McpUrl
}
```

Open the `subscriptions/listen` stream in one terminal. Wait for `notifications/subscriptions/acknowledged`.

```powershell
Send-Mcp 77 'subscriptions/listen' @{ notifications = @{ resourcesListChanged = $true } }
```

Create a synthetic note in the second terminal, then use the returned `structuredContent.id` to delete it:

```powershell
Send-Mcp 78 'tools/call' @{ name = 'create_note'; arguments = @{ title = 'Local smoke test'; body = 'Synthetic note.' } } 'create_note'
Send-Mcp 79 'tools/call' @{ name = 'delete_note'; arguments = @{ id = '<returned note ID>' } } 'delete_note'
```

Watch for `notifications/resources/list_changed` in the first terminal, then stop that stream with Ctrl+C after the test.

## Known limitations

- The handler publishes after confirmed creates and deletes. Only open `subscriptions/listen` streams that opted in on the same handler instance can receive the event. A deployed Worker may route separate requests to different instances. A notification is a hint to refresh, and even a fresh read or list can lag while classic KV propagates changes.
- SDK 2.4.0's resource template listing callback does not pass the request cursor through. This server uses the SDK's lower-level `resources/list` handler for pagination and the registered template for discovery and reads. A malformed non-string prompt argument is rejected by the SDK's wire validation with JSON-RPC `-32603`.
- Vitest's loopback service binding hit a cross-request stream I/O error. Notification integration tests use the real handler within one Workers test context; the curl checks exercise separate HTTP requests.

## Lessons from verification

- Test both MCP result fields. A valid structured response can still leave a model without the facts it needs in the text it receives.
- Verify native resource and prompt requests separately from tool-based chat workflows. A successful summary does not tell you which MCP primitive the client used.
- Treat a list-change notification as a hint to refresh. A successful mutation can be confirmed by subsequent reads even if a remote listener did not receive the event.

## Reflection

- **What I learned:** I learned the difference between MCP tools, resources, and prompts, how resource templates and parameterized prompts work, and why different MCP clients may support different server capabilities.
- **What was hard and how I got past it:** The main challenge was client compatibility and missing metadata in plain-text tool responses. I investigated the issue with my coding agent, compared structured and plain-text responses, implemented a backward-compatible fix, and successfully retested the deployed server using MCP Inspector, ChatGPT, and Claude.ai.
- **What I will learn next:** I want to explore advanced MCP capabilities and improve my understanding of building secure, reliable, and production-ready MCP servers that work across different AI clients.
