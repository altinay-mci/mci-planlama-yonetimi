import type {MigrationInterface,QueryRunner} from 'typeorm';
import {randomUUID} from 'node:crypto';
import seed from '../seeds/production-references.json' with {type:'json'};
export class ProductionReferences1794000005000 implements MigrationInterface{
 name='ProductionReferences1794000005000';
 async up(r:QueryRunner):Promise<void>{
  await r.query(`CREATE TABLE [ProductionReference]([id] uniqueidentifier NOT NULL PRIMARY KEY,[kind] varchar(12) NOT NULL,[code] nvarchar(25) NOT NULL,[name] nvarchar(127) NOT NULL,[dataJson] nvarchar(max) NOT NULL,[active] bit NOT NULL,
   CONSTRAINT CK_ProductionReferenceKind CHECK([kind] IN ('operation','center','group')),CONSTRAINT CK_ProductionReferenceJson CHECK(ISJSON([dataJson])=1),CONSTRAINT UQ_ProductionReferenceCode UNIQUE([kind],[code]));`);
  for(const entry of seed.entries)await r.query('INSERT INTO [ProductionReference]([id],[kind],[code],[name],[dataJson],[active]) VALUES(@0,@1,@2,@3,@4,1)',[randomUUID(),entry.kind,entry.code,entry.name,JSON.stringify({groups:entry.groups,source:seed.source,extractedAt:seed.extractedAt,sourceHash:seed.sourceHash})]);
 }
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM [ProductionRoute]');if(rows[0].total)throw new Error('Rotalar varken referans tanımları geri alınamaz.');await r.query('DROP TABLE [ProductionReference]');}
}
