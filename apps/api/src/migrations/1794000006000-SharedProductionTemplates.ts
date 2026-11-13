import type {MigrationInterface,QueryRunner} from 'typeorm';
export class SharedProductionTemplates1794000006000 implements MigrationInterface{
 name='SharedProductionTemplates1794000006000';
 async up(r:QueryRunner):Promise<void>{await r.query(`
 CREATE TABLE [ProductionTemplate]([id] uniqueidentifier NOT NULL PRIMARY KEY,[stage] varchar(10) NOT NULL,[matchKey] char(64) NOT NULL,[matchJson] nvarchar(max) NOT NULL,[componentId] uniqueidentifier NOT NULL REFERENCES [ProductionCard]([id]),[quantity] decimal(28,9) NOT NULL,[stepsJson] nvarchar(max) NOT NULL,[revision] int NOT NULL,[updatedAt] datetime2 NOT NULL,
 CONSTRAINT CK_TemplateStage CHECK([stage] IN ('semi','finished')),CONSTRAINT CK_TemplateMatch CHECK(ISJSON([matchJson])=1),CONSTRAINT CK_TemplateSteps CHECK(ISJSON([stepsJson])=1),CONSTRAINT CK_TemplateQuantity CHECK([quantity]=1),CONSTRAINT CK_TemplateRevision CHECK([revision]>0),CONSTRAINT UQ_TemplateMatch UNIQUE([stage],[matchKey]));
 ALTER TABLE [ProductionRoute] ADD [templateId] uniqueidentifier NULL;
 ALTER TABLE [ProductionRoute] ADD CONSTRAINT FK_RouteTemplate FOREIGN KEY([templateId]) REFERENCES [ProductionTemplate]([id]);
 CREATE INDEX IX_RouteTemplate ON [ProductionRoute]([templateId]);
 `)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM [ProductionTemplate]');if(rows[0].total)throw new Error('Ortak şablonlar varken şema geri alınamaz.');await r.query('DROP INDEX IX_RouteTemplate ON [ProductionRoute];ALTER TABLE [ProductionRoute] DROP CONSTRAINT FK_RouteTemplate;ALTER TABLE [ProductionRoute] DROP COLUMN [templateId];DROP TABLE [ProductionTemplate];');}
}
