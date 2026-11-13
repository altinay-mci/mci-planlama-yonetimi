import type {MigrationInterface,QueryRunner} from 'typeorm';
export class OperationConsumables1794000009000 implements MigrationInterface{
 name='OperationConsumables1794000009000';
 async up(r:QueryRunner):Promise<void>{await r.query(`CREATE TABLE ProductionConsumable(id uniqueidentifier NOT NULL PRIMARY KEY,sourceGuid uniqueidentifier NOT NULL UNIQUE,code nvarchar(25) NOT NULL UNIQUE,name nvarchar(127) NOT NULL,accountCode nvarchar(25) NOT NULL,unitsJson nvarchar(max) NOT NULL,active bit NOT NULL,sourceHash char(64) NOT NULL,importedAt datetime2 NOT NULL,CONSTRAINT CK_ConsumableUnits CHECK(ISJSON(unitsJson)=1));`)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM ProductionConsumable');if(rows[0].total)throw new Error('Sarf kataloğu varken otomatik geri alma yapılamaz.');await r.query('DROP TABLE ProductionConsumable');}
}
