import type {MigrationInterface,QueryRunner} from 'typeorm';
export class FieldConsumableInfo1794000010000 implements MigrationInterface{
 name='FieldConsumableInfo1794000010000';
 async up(r:QueryRunner):Promise<void>{await r.query(`CREATE TABLE ProductionFieldConsumable(id uniqueidentifier NOT NULL PRIMARY KEY,workOrderNo nvarchar(50) NOT NULL,productId uniqueidentifier NOT NULL,productCode nvarchar(100) NOT NULL,productName nvarchar(2000) NOT NULL,stage varchar(10) NOT NULL,routeRevision int NOT NULL,outputQuantity int NOT NULL,itemsJson nvarchar(max) NOT NULL,revision int NOT NULL,createdAt datetime2 NOT NULL,updatedAt datetime2 NOT NULL,CONSTRAINT UQ_FieldConsumableOrder UNIQUE(workOrderNo,productId,stage),CONSTRAINT CK_FieldConsumableJson CHECK(ISJSON(itemsJson)=1),CONSTRAINT CK_FieldConsumableQuantity CHECK(outputQuantity>0));`)}
 async down(r:QueryRunner):Promise<void>{const rows=await r.query('SELECT COUNT(*) AS total FROM ProductionFieldConsumable');if(rows[0].total)throw new Error('Saha bilgi kayıtları varken geri alma yapılamaz.');await r.query('DROP TABLE ProductionFieldConsumable');}
}
