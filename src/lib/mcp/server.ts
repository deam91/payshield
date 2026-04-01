import { McpServer } from "@modelcontextprotocol/server";
import { registerClientTools } from "./tools/clients";
import { registerInvoiceTools } from "./tools/invoices";
import { registerContractTools } from "./tools/contracts";
import { registerTimeTools } from "./tools/time";
import { registerTaskTools } from "./tools/tasks";
import { registerExpenseTools } from "./tools/expenses";
import { registerProjectTools } from "./tools/projects";
import { registerDemandLetterTools } from "./tools/demand-letters";
import { registerUtilityTools } from "./tools/utility";
import { registerWorkflowTools } from "./tools/workflows";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "payshield",
    version: "1.0.0",
  });

  registerClientTools(server);
  registerInvoiceTools(server);
  registerContractTools(server);
  registerTimeTools(server);
  registerTaskTools(server);
  registerExpenseTools(server);
  registerProjectTools(server);
  registerDemandLetterTools(server);
  registerUtilityTools(server);
  registerWorkflowTools(server);

  return server;
}
