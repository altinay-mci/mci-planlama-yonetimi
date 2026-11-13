import type {MigrationInterface,QueryRunner} from 'typeorm';
export class BlankRecipeLines1794000007000 implements MigrationInterface{
 name='BlankRecipeLines1794000007000';
 async up(r:QueryRunner):Promise<void>{await r.query(`
 CREATE TABLE [ProductionRecipeLine]([id] uniqueidentifier NOT NULL PRIMARY KEY,[recipeId] uniqueidentifier NOT NULL REFERENCES [ProductionRecipe]([id]),[componentId] uniqueidentifier NOT NULL REFERENCES [ProductionCard]([id]),[quantity] decimal(28,9) NOT NULL,[alternativeGroup] int NOT NULL,[preferred] bit NOT NULL,[position] int NOT NULL,
 CONSTRAINT CK_RecipeLineQuantity CHECK([quantity]>0),CONSTRAINT CK_RecipeLineGroup CHECK([alternativeGroup] BETWEEN 0 AND 20),CONSTRAINT CK_RecipeLinePreferred CHECK([alternativeGroup]>0 OR [preferred]=0),CONSTRAINT UQ_RecipeLinePosition UNIQUE([recipeId],[position]),CONSTRAINT UQ_RecipeLineChoice UNIQUE([recipeId],[alternativeGroup],[componentId]));
 CREATE UNIQUE INDEX UX_RecipeLinePreferred ON [ProductionRecipeLine]([recipeId],[alternativeGroup]) WHERE [preferred]=1;
 INSERT INTO [ProductionRecipeLine]([id],[recipeId],[componentId],[quantity],[alternativeGroup],[preferred],[position]) SELECT NEWID(),r.id,r.componentId,r.quantity,0,0,0 FROM [ProductionRecipe] r JOIN [ProductionCard] c ON c.id=r.outputCardId WHERE c.stage='blank';
 `)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM (SELECT recipeId FROM [ProductionRecipeLine] GROUP BY recipeId HAVING COUNT(*)>1 OR MAX(alternativeGroup)>0) x');if(rows[0].total)throw new Error('Çok satırlı/alternatif reçeteler varken şema geri alınamaz.');await r.query('DROP TABLE [ProductionRecipeLine]');}
}
