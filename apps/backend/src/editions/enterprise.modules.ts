import { IntegrationsModule } from '../integrations/integrations.module';
import { McpModule } from '../mcp/mcp.module';
import { MultiBranchModule } from '../modules/multi-branch/multi-branch.module';
import { ProcurementModule } from '../modules/procurement/procurement.module';

export const ENTERPRISE_MODULES = [
  IntegrationsModule,
  McpModule,
  MultiBranchModule,
  ProcurementModule,
];
