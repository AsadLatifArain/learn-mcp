import { exports } from "cloudflare:workers";
import { describe, it, expect } from "vitest";

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id: number;
  result?: {
    content?: Array<{ type: string; text?: string }>;
    structuredContent?: { greeting?: string };
    isError?: boolean;
  };
  error?: { code: number; message: string };
};

async function readMcpResponse(response: Response): Promise<JsonRpcResponse> {
  const contentType = response.headers.get("content-type") ?? "";
  const body = await response.text();

  if (contentType.includes("text/event-stream")) {
    // Streamable HTTP may return SSE; take the last JSON-RPC message event.
    const dataLines = body
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice("data:".length).trim())
      .filter((line) => line.length > 0 && line !== "[DONE]");

    const last = dataLines[dataLines.length - 1];
    if (!last) {
      throw new Error(`No SSE data found in MCP response: ${body}`);
    }
    return JSON.parse(last) as JsonRpcResponse;
  }

  return JSON.parse(body) as JsonRpcResponse;
}

async function callGreet(name: string, id: number): Promise<JsonRpcResponse> {
  const worker = exports.default!;
  const response = await worker.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name: "greet",
        arguments: { name },
      },
    }),
  });

  expect(response.status).toBe(200);
  return readMcpResponse(response);
}

describe("learn-mcp-step-01 MCP server", () => {
  it("handles 20 concurrent greet calls without mixing up names", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User-${i + 1}`);

    const results = await Promise.all(
      names.map((name, index) => callGreet(name, index + 1)),
    );

    results.forEach((result, index) => {
      const name = names[index];
      const expectedGreeting = `Hello, ${name}! Nice to meet you.`;

      expect(result.error).toBeUndefined();
      expect(result.result?.isError).not.toBe(true);
      expect(result.result?.structuredContent?.greeting).toBe(expectedGreeting);

      const text = result.result?.content?.[0]?.text;
      expect(text).toBe(expectedGreeting);
    });
  }, 30_000);
});
