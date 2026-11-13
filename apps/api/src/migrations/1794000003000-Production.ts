import type {MigrationInterface,QueryRunner} from 'typeorm';
export class Production1794000003000 implements MigrationInterface{
 name='Production1794000003000';
 async up(r:QueryRunner):Promise<void>{await r.query(`
 CREATE TABLE [ProductionCard]([id] uniqueidentifier NOT NULL PRIMARY KEY,[stage] varchar(10) NOT NULL,[code] nvarchar(100) NOT NULL UNIQUE,[identityKey] char(64) NOT NULL UNIQUE,[nameTr] nvarchar(2000) NOT NULL,[unit] varchar(5) NOT NULL,[material] varchar(5) NOT NULL,[dataJson] nvarchar(max) NOT NULL,[active] bit NOT NULL,[revision] int NOT NULL,[updatedAt] datetime2 NOT NULL,CONSTRAINT CK_ProductionStage CHECK([stage] IN ('raw','blank','semi')),CONSTRAINT CK_ProductionUnit CHECK(([stage]='raw' AND [unit]='KG') OR ([stage]<>'raw' AND [unit]='ADET')),CONSTRAINT CK_ProductionJson CHECK(ISJSON([dataJson])=1));
 CREATE TABLE [ProductionLink]([productId] uniqueidentifier NOT NULL PRIMARY KEY REFERENCES [Product]([id]),[blankId] uniqueidentifier NOT NULL REFERENCES [ProductionCard]([id]),[semiId] uniqueidentifier NOT NULL REFERENCES [ProductionCard]([id]),[ruleVersion] int NOT NULL);
 CREATE TABLE [ProductionRecipe]([id] uniqueidentifier NOT NULL PRIMARY KEY,[outputCardId] uniqueidentifier NULL REFERENCES [ProductionCard]([id]),[outputProductId] uniqueidentifier NULL REFERENCES [Product]([id]),[componentId] uniqueidentifier NOT NULL REFERENCES [ProductionCard]([id]),[quantity] decimal(28,9) NOT NULL,[revision] int NOT NULL,[updatedAt] datetime2 NOT NULL,CONSTRAINT CK_RecipeOutput CHECK(([outputCardId] IS NULL AND [outputProductId] IS NOT NULL) OR ([outputCardId] IS NOT NULL AND [outputProductId] IS NULL)),CONSTRAINT CK_RecipeQty CHECK([quantity]>0));
 CREATE UNIQUE INDEX UX_RecipeCard ON [ProductionRecipe]([outputCardId]) WHERE [outputCardId] IS NOT NULL;
 CREATE UNIQUE INDEX UX_RecipeProduct ON [ProductionRecipe]([outputProductId]) WHERE [outputProductId] IS NOT NULL;
 `)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM [ProductionCard]');if(rows[0].total)throw new Error('Üretim kartları varken şema otomatik geri alınamaz.');await r.query('DROP TABLE [ProductionRecipe];DROP TABLE [ProductionLink];DROP TABLE [ProductionCard];')}
}
