# T21 — Local AI Planning Gateway

This milestone connects the existing T20 DOT plan validator to a server-side OpenAI
Responses gateway. The Next.js API route returns a **proposed** command script.
It never executes scene edits or automatically approves a proposal.

## Local-only opt-in

The route is disabled by default. It only runs when all the following are true:

1. The Next.js process runs with NODE_ENV=development.
2. The server-only DOT_AI_LOCAL_API_ENABLED value is the exact string "true".
3. The request targets http://127.0.0.1 or http://localhost (loopback).
4. The browser sends a matching same-origin Origin header.
5. The method is POST with a bounded application/json request body.
6. OPENAI_API_KEY is configured server-side.

The Origin and URL checks are **not user authentication** and cannot prove that
a network request truly came from the local machine. Do not expose your
development server over a LAN, tunnel, public preview, or remote port-forward
when the API is enabled. Do not use this endpoint for public deployment.

To opt in locally, create a **gitignored** file named .env.local at project
root containing your own values:

    DOT_AI_LOCAL_API_ENABLED=true
    OPENAI_API_KEY=<your OpenAI API key>
    OPENAI_MODEL=gpt-4o-mini

Never commit this file or share your key in chat, logs, screenshots, or code.

Start Next.js **bound to loopback**, instead of the default potentially
externally reachable interface:

    npm run dev -- --hostname 127.0.0.1

Visit http://127.0.0.1:3000 (not a LAN IP). If the dev server uses a
different port, keep the Origin and URL port numbers consistent.

## POST /api/ai/plan

JSON request (semantic scene metadata only):

    {
      "prompt": "Add a circle in the center",
      "scene": {
        "id": "dot-editable-scene",
        "name": "DOT Scene",
        "objects": []
      }
    }

Each object uses the existing DOT fields (id, shape, optional label, position,
scale, rotation). Never send groups, particles, nextDotId, animation state,
API keys, model selections, or instructions from the client.

Successful JSON response (not automatically applied):

    {
      "format": "dot-ai-plan",
      "version": 1,
      "summary": "Add a circle",
      "script": "add circle at 0.5 0.5"
    }

The browser receives the strict JSON envelope and routes it through
T20's existing **Preview plan → Approve & apply** flow. The T20 checks
re-evaluate the proposal against the current scene before committing commands.

## UI usage

In the Sun & Earth workspace, find **AI plan review**:

1. Type a request into **Describe a DOT scene**, then select **Generate AI plan**.
2. The client sends only the prompt and semantic scene objects to the local
   `/api/ai/plan` endpoint. The provider key stays on the server.
3. After the response is validated, DOT displays its proposed script and
   object changes. It does **not** modify the canvas automatically.
4. Select **Approve & apply** to commit, or **Discard plan** to keep the
   current scene unchanged. **Cancel request** aborts an in-flight request.
5. If an object, target, counter or viewport changed while the model was
   generating, DOT rejects the stale result and asks you to generate again.

When the endpoint is disabled, the natural-language form displays an error,
but the existing **Use sample plan** and manual JSON **Preview plan** features
continue working without any paid API request.

## Security limits and next work

- The HTTP body is capped at 16 KiB; prompts at 1000 characters and scenes
  at 128 objects, with a secondary 12 KiB semantic context budget.
- The server selects the model, enforces strict output JSON schema, makes
  non-stored, timeout-bounded requests, and hides provider error messages.
- The endpoint deliberately lacks production authentication, shared
  rate limiting, account quotas and abuse detection. It always rejects
  requests in production, even if the opt-in flag is set.
- The workspace's natural-language prompt is connected, but model
  generation is unavailable until explicitly enabled for local development.
  Client requests can be canceled and stale generation results are rejected.
- AI requests can incur provider charges. Use a spending limit on the
  corresponding OpenAI API project before enabling.
