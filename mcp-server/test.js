import { spawn } from "child_process";

console.log("Testing MCP Server startup & schema...");

const child = spawn("node", ["index.js"], {
  cwd: process.cwd(),
  stdio: ["pipe", "pipe", "pipe"],
});

let output = "";
let errOutput = "";

child.stdout.on("data", (data) => {
  output += data.toString();
});

child.stderr.on("data", (data) => {
  errOutput += data.toString();
});

// Send JSON-RPC initialize request
const initRequest = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "test-client", version: "1.0.0" }
  }
};

child.stdin.write(JSON.stringify(initRequest) + "\n");

setTimeout(() => {
  // Send tools/list request
  const listToolsRequest = {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {}
  };
  child.stdin.write(JSON.stringify(listToolsRequest) + "\n");
}, 500);

setTimeout(() => {
  console.log("STDERR:", errOutput);
  console.log("STDOUT received lines:", output.split("\n").filter(Boolean).length);

  try {
    const lines = output.trim().split("\n");
    for (const line of lines) {
      if (!line) continue;
      const parsed = JSON.parse(line);
      if (parsed.id === 2 && parsed.result && parsed.result.tools) {
        console.log(`SUCCESS: MCP Server registered ${parsed.result.tools.length} tools!`);
        console.log("Tools discovered:", parsed.result.tools.map(t => t.name).join(", "));
      }
    }
  } catch (e) {
    console.error("Failed parsing response:", e.message);
  }

  child.kill();
  process.exit(0);
}, 1500);
