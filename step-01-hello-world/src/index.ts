// Step 01: minimal stateless remote MCP server on Cloudflare Workers.
// The handler is created once at module scope; the factory builds a fresh
// McpServer per request so no request-specific data is ever shared.

import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Created once at module scope. Holds no request data.
const handler = createMcpHandler(
  // Runs for every request and returns a fresh server with registered tools.
  () => {
    const server = new McpServer({
      name: "learn-mcp-step-01",
      version: "0.0.1",
    });

    server.registerTool(
      "greet",
      {
        description:
          "Return a friendly personalized greeting for a person by name. Use this when the user wants a greeting or to say hello to someone.",
        inputSchema: z.object({
          name: z.string().min(1).describe("The name of the person to greet."),
        }),
        outputSchema: z.object({
          greeting: z.string(),
        }),
        annotations: {
          readOnlyHint: true,
        },
      },
      async ({ name }) => {
        const greeting = `Hello, ${name}! Nice to meet you.`;

        return {
          content: [{ type: "text", text: greeting }],
          structuredContent: { greeting },
        };
      },
    );

    server.registerTool(
      "get_time",
      {
        description:
          "Return the current date and time. Use this when the user asks for the current time, the time in a city/region, or the time in a specific IANA timezone. Defaults to UTC when no timezone is provided.",
        inputSchema: z.object({
          timezone: z
            .string()
            .min(1)
            .optional()
            .describe(
              'Optional IANA timezone name, such as "UTC", "America/New_York", or "Asia/Karachi". Defaults to UTC when omitted.',
            ),
        }),
        outputSchema: z.object({
          isoDatetime: z.string(),
          timezone: z.string(),
          readable: z.string(),
        }),
        annotations: {
          readOnlyHint: true,
        },
      },
      async ({ timezone }) => {
        const tz = timezone ?? "UTC";
        const now = new Date();

        let readable: string;
        try {
          readable = new Intl.DateTimeFormat("en-US", {
            timeZone: tz,
            dateStyle: "full",
            timeStyle: "long",
            hourCycle: "h23",
          }).format(now);
        } catch {
          return {
            content: [
              {
                type: "text",
                text:
                  `Invalid IANA timezone: "${tz}". ` +
                  'Use a valid IANA timezone name such as "UTC", "America/New_York", or "Asia/Karachi".',
              },
            ],
            isError: true,
          };
        }

        const isoDatetime = now.toISOString();
        const text = `Current time (${tz}): ${readable}. ISO (UTC): ${isoDatetime}`;

        return {
          content: [{ type: "text", text }],
          structuredContent: { isoDatetime, timezone: tz, readable },
        };
      },
    );

    return server;
  },
  // Explicitly serve MCP at /mcp (also the handler default).
  { route: "/mcp" },
);

export default {
  fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler;
