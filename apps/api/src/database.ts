import {MachineReferences1794000012000} from './migrations/1794000012000-MachineReferences.js';
import 'reflect-metadata';
import {ProductionExternalStock} from './production-external-stock.entity.js';
import {ExternalProductionStocks1794000011000} from './migrations/1794000011000-ExternalProductionStocks.js';
import {ProductionFieldConsumable} from './field-consumable.entity.js';
import {FieldConsumableInfo1794000010000} from './migrations/1794000010000-FieldConsumableInfo.js';
import {ProductionConsumable} from './production-consumable.entity.js';
import {OperationConsumables1794000009000} from './migrations/1794000009000-OperationConsumables.js';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { BatchEntity, ChangeEntity, FamilyEntity, ProductEntity, SchemeEntity } from './entities.js';
import { Initial1794000000000 } from './migrations/1794000000000-Initial.js';
import { FormCompatibility1794000001000 } from './migrations/1794000001000-FormCompatibility.js';
import { PdmIdentity1794000002000 } from './migrations/1794000002000-PdmIdentity.js';
import {Production1794000003000} from './migrations/1794000003000-Production.js';
import {ProductionRoutes1794000004000} from './migrations/1794000004000-ProductionRoutes.js';
import {ProductionReferences1794000005000} from './migrations/1794000005000-ProductionReferences.js';
import {SharedProductionTemplates1794000006000} from './migrations/1794000006000-SharedProductionTemplates.js';
import {RemoveSharedTemplates1794000008000} from './migrations/1794000008000-RemoveSharedTemplates.js';
import {BlankRecipeLines1794000007000} from './migrations/1794000007000-BlankRecipeLines.js';
import {ProductionCard,ProductionLink,ProductionRecipe,ProductionRoute,ProductionReference,ProductionTemplate,ProductionRecipeLine} from './production.entities.js';
config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });
const migrationMode = process.argv.some(value => value.startsWith('migration:'));
export const databaseOptions = {
  type: 'mssql' as const, host: process.env.DB_HOST ?? '127.0.0.1', port: Number(process.env.DB_PORT ?? 14330),
  database: process.env.DB_NAME ?? 'MciProductPilot', username: migrationMode ? process.env.DB_MIGRATION_USER ?? process.env.DB_USER : process.env.DB_USER ?? 'mci_pilot', password: migrationMode ? process.env.DB_MIGRATION_PASSWORD ?? process.env.DB_PASSWORD : process.env.DB_PASSWORD,
  options: { encrypt: process.env.DB_ENCRYPT !== 'false', trustServerCertificate: process.env.DB_TRUST_CERTIFICATE === 'true', enableArithAbort: true },
  entities: [ProductionExternalStock,ProductionFieldConsumable,ProductionConsumable,SchemeEntity, FamilyEntity, ProductEntity, ChangeEntity, BatchEntity,ProductionCard,ProductionLink,ProductionRecipe,ProductionRoute,ProductionReference,ProductionTemplate,ProductionRecipeLine], migrations: [MachineReferences1794000012000,ExternalProductionStocks1794000011000,Initial1794000000000, FormCompatibility1794000001000, PdmIdentity1794000002000,Production1794000003000,ProductionRoutes1794000004000,ProductionReferences1794000005000,SharedProductionTemplates1794000006000,BlankRecipeLines1794000007000,RemoveSharedTemplates1794000008000,OperationConsumables1794000009000,FieldConsumableInfo1794000010000],
  synchronize: false, migrationsRun: false, migrationsTableName: 'MciMigrations', logging: false, pool: { min: 0, max: 5 },
};
export default new DataSource(databaseOptions);
