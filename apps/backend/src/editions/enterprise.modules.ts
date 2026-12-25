import { IntegrationsModule } from '../integrations/integrations.module';
import { McpModule } from '../mcp/mcp.module';
import { MultiBranchModule } from '../modules/multi-branch/multi-branch.module';
import { ProcurementModule } from '../modules/procurement/procurement.module';
import { CentralMenuModule } from '../modules/central-menu/central-menu.module';
import { StockTransfersModule } from '../modules/stock-transfers/stock-transfers.module';

export const ENTERPRISE_MODULES = [
  IntegrationsModule,
  McpModule,
  MultiBranchModule,
  ProcurementModule,
  CentralMenuModule,
  StockTransfersModule,
];
