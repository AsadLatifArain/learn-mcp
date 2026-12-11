// INTENTIONALLY BAD TOOL DESIGN — educational example only.
//
// This file is the counter-example to create_note in src/index.ts: a vague
// name, no description, a loose optional input, no parameter descriptions, no
// output schema, no annotations and no error contract.
//
// It is exported but never imported or registered, so the running server never
// exposes it. The handler below does no work: it reads no storage and writes no
// storage. Every weakness is labelled so a reader can compare it with the real
// create_note tool.

import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// A deliberately bad registration. Do not copy this pattern into a real server.
export function registerBadDesignExample(server: McpServer): void {
  server.registerTool(
    "save",
    {
      // BAD: no description. The model has to guess what "save" saves, so it
      // competes with every other save-shaped tool and gives the model no
      // reason to choose it for a note.
      //
      // BAD: no title and no annotations. Without them, a host can only fall
      // back to the protocol's conservative defaults, so it cannot tell a
      // harmless call from a destructive one. Approval and confirmation are
      // host policy, not something an annotation enforces.
      //
      // BAD: no outputSchema. Nothing checks, documents or type-checks the
      // shape a caller receives.
      inputSchema: z.object({
        // BAD: one optional free-form string. Nothing is required, so an empty
        // call is valid, and the model must invent the structure of a note.
        data: z.string().optional(),
      }),
    },
    // BAD: a bare "ok" whatever happened. There is no note ID to follow up
    // with, no structured content and no error path, so a caller cannot tell
    // success from failure or recover from a bad call.
    //
    // The handler intentionally does nothing: it performs no storage read or
    // write, so this example cannot destroy or persist anything.
    async () => ({
      content: [{ type: "text" as const, text: "ok" }],
    }),
  );
}
