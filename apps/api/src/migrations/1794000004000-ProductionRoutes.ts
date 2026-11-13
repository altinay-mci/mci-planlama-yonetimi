import type {MigrationInterface,QueryRunner} from 'typeorm';
export class ProductionRoutes1794000004000 implements MigrationInterface{
 name='ProductionRoutes1794000004000';
 async up(r:QueryRunner):Promise<void>{await r.query(`
 CREATE TABLE [ProductionRoute]([id] uniqueidentifier NOT NULL PRIMARY KEY,[outputCardId] uniqueidentifier NULL REFERENCES [ProductionCard]([id]),[outputProductId] uniqueidentifier NULL REFERENCES [Product]([id]),[stepsJson] nvarchar(max) NOT NULL,[revision] int NOT NULL,[updatedAt] datetime2 NOT NULL,
 CONSTRAINT CK_RouteOutput CHECK(([outputCardId] IS NULL AND [outputProductId] IS NOT NULL) OR ([outputCardId] IS NOT NULL AND [outputProductId] IS NULL)),CONSTRAINT CK_RouteJson CHECK(ISJSON([stepsJson])=1),CONSTRAINT CK_RouteRevision CHECK([revision]>0));
 CREATE UNIQUE INDEX UX_RouteCard ON [ProductionRoute]([outputCardId]) WHERE [outputCardId] IS NOT NULL;
 CREATE UNIQUE INDEX UX_RouteProduct ON [ProductionRoute]([outputProductId]) WHERE [outputProductId] IS NOT NULL;
 `)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM [ProductionRoute]');if(rows[0].total)throw new Error('Rota kayıtları varken şema otomatik geri alınamaz.');await r.query('DROP TABLE [ProductionRoute]');}
}
