import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import dotenv from "dotenv";

dotenv.config();

const API_BASE_URL = process.env.LARAVEL_API_URL || "http://localhost:8000/api";
let API_TOKEN = process.env.LARAVEL_API_TOKEN || "";

/**
 * Authenticate or use existing token to query Laravel API
 */
async function apiRequest(endpoint, method = "GET", body = null) {
  // If no token provided, authenticate with default dev credentials
  if (!API_TOKEN) {
    try {
      const authRes = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: "admin@linkedin-agent.com",
          password: "password123",
        }),
      });
      if (authRes.ok) {
        const authData = await authRes.json();
        API_TOKEN = authData.token;
      }
    } catch (e) {
      console.error("[MCP] Auto-login failed:", e.message);
    }
  }

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (API_TOKEN) {
    headers["Authorization"] = `Bearer ${API_TOKEN}`;
  }

  const options = { method, headers };
  if (body && (method === "POST" || method === "PUT")) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || `HTTP ${response.status}: ${JSON.stringify(data)}`);
  }

  return data;
}

// Initialize MCP Server
const server = new Server(
  {
    name: "linkedin-agent-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register MCP Tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "generate_linkedin_post",
        description: "Generate an engaging, structured LinkedIn post draft using AI (hook, body, takeaways, call-to-action, hashtags) and optionally save as draft.",
        inputSchema: {
          type: "object",
          properties: {
            topic: { type: "string", description: "The core theme, insight, or announcement for the post" },
            audience: { type: "string", description: "Target audience (e.g., Engineering Leaders, Tech Founders, B2B Marketers)" },
            tone: { type: "string", description: "Tone of voice (e.g., Authoritative, Inspiring, Casual, Storytelling)" },
            length: { type: "string", description: "Post length (e.g., Short (50-100 words), Medium (150-250 words), Long)" },
            prompt: { type: "string", description: "Additional instructions or key points to include" },
            save_as_draft: { type: "boolean", description: "Whether to automatically save as a draft in the database (default: true)" },
          },
          required: ["topic"],
        },
      },
      {
        name: "list_drafts",
        description: "Retrieve a list of LinkedIn posts from the system, filterable by status (draft, review, approved, scheduled, published, failed).",
        inputSchema: {
          type: "object",
          properties: {
            status: {
              type: "string",
              description: "Filter by status: 'draft', 'review', 'approved', 'scheduled', 'published', or 'all'",
              enum: ["all", "draft", "review", "approved", "scheduled", "published", "failed"],
            },
          },
        },
      },
      {
        name: "get_post",
        description: "Retrieve the complete details of a specific LinkedIn post including status, content, schedule, and publish history.",
        inputSchema: {
          type: "object",
          properties: {
            post_id: { type: "integer", description: "The ID of the post to retrieve" },
          },
          required: ["post_id"],
        },
      },
      {
        name: "update_post",
        description: "Update the title, content, status, or visibility of an existing LinkedIn post draft.",
        inputSchema: {
          type: "object",
          properties: {
            post_id: { type: "integer", description: "The ID of the post to update" },
            title: { type: "string", description: "Updated internal title or topic" },
            content: { type: "string", description: "Updated post content text" },
            status: { type: "string", enum: ["draft", "review", "approved", "scheduled", "published", "failed"] },
            visibility: { type: "string", enum: ["PUBLIC", "CONNECTIONS"] },
          },
          required: ["post_id"],
        },
      },
      {
        name: "approve_post",
        description: "Advance a post draft from 'draft' or 'review' to 'approved' status, marking it ready for scheduling or immediate publishing.",
        inputSchema: {
          type: "object",
          properties: {
            post_id: { type: "integer", description: "The ID of the post to approve" },
          },
          required: ["post_id"],
        },
      },
      {
        name: "schedule_post",
        description: "Set a future publishing timestamp for an approved post to be automatically published by the background queue worker.",
        inputSchema: {
          type: "object",
          properties: {
            post_id: { type: "integer", description: "The ID of the post to schedule" },
            scheduled_at: { type: "string", description: "ISO 8601 publication timestamp (e.g., 2026-09-25T14:30:00Z)" },
            timezone: { type: "string", description: "Timezone identifier (default: UTC)" },
          },
          required: ["post_id", "scheduled_at"],
        },
      },
      {
        name: "publish_post",
        description: "Immediately publish a post to the connected LinkedIn account (personal profile or company page) via the LinkedIn REST API gateway.",
        inputSchema: {
          type: "object",
          properties: {
            post_id: { type: "integer", description: "The ID of the post to publish immediately" },
          },
          required: ["post_id"],
        },
      },
      {
        name: "get_publishing_history",
        description: "Retrieve recent LinkedIn publishing logs, including delivery status, timestamps, LinkedIn share URNs, and error diagnostics.",
        inputSchema: {
          type: "object",
          properties: {
            limit: { type: "integer", description: "Maximum number of logs to retrieve" },
          },
        },
      },
    ],
  };
});

// Handle Tool Execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "generate_linkedin_post": {
        const payload = {
          topic: args.topic,
          audience: args.audience || "Industry Leaders",
          tone: args.tone || "Authoritative and Insightful",
          length: args.length || "Medium (150-250 words)",
          prompt: args.prompt || "",
          save_as_draft: args.save_as_draft !== false,
        };
        const data = await apiRequest("/ai/generate", "POST", payload);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                message: "Post generated successfully",
                content: data.content,
                post_id: data.post ? data.post.id : null,
                provider: data.provider,
                tokens_used: data.tokens_used,
              }, null, 2),
            },
          ],
        };
      }

      case "list_drafts": {
        const status = args.status || "all";
        const data = await apiRequest(`/posts?status=${encodeURIComponent(status)}`);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                count: data.posts.length,
                posts: data.posts.map(p => ({
                  id: p.id,
                  title: p.title,
                  status: p.status,
                  account: p.linkedin_account?.name || "Unassigned",
                  preview: p.content.substring(0, 100) + "...",
                  created_at: p.created_at,
                })),
              }, null, 2),
            },
          ],
        };
      }

      case "get_post": {
        const data = await apiRequest(`/posts/${args.post_id}`);
        return {
          content: [{ type: "text", text: JSON.stringify(data.post, null, 2) }],
        };
      }

      case "update_post": {
        const { post_id, ...updateFields } = args;
        const data = await apiRequest(`/posts/${post_id}`, "PUT", updateFields);
        return {
          content: [{ type: "text", text: JSON.stringify({ message: data.message, post: data.post }, null, 2) }],
        };
      }

      case "approve_post": {
        const data = await apiRequest(`/posts/${args.post_id}/approve`, "POST");
        return {
          content: [{ type: "text", text: JSON.stringify({ message: data.message, post: data.post }, null, 2) }],
        };
      }

      case "schedule_post": {
        const data = await apiRequest(`/posts/${args.post_id}/schedule`, "POST", {
          scheduled_at: args.scheduled_at,
          timezone: args.timezone || "UTC",
        });
        return {
          content: [{ type: "text", text: JSON.stringify({ message: data.message, schedule: data.schedule }, null, 2) }],
        };
      }

      case "publish_post": {
        const data = await apiRequest(`/posts/${args.post_id}/publish`, "POST");
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        };
      }

      case "get_publishing_history": {
        const data = await apiRequest("/analytics/publishing-logs");
        return {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      isError: true,
      content: [{ type: "text", text: `Error executing tool '${name}': ${error.message}` }],
    };
  }
});

// Start Server Transport
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[MCP] LinkedIn Agent MCP Server running on stdio");
