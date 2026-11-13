import type {MigrationInterface,QueryRunner} from 'typeorm';
export class ExternalProductionStocks1794000011000 implements MigrationInterface{
 async up(r:QueryRunner):Promise<void>{await r.query("CREATE TABLE [ProductionExternalStock]([id] uniqueidentifier NOT NULL PRIMARY KEY,[kind] varchar(12) NOT NULL,[code] nvarchar(25) NOT NULL,[name] nvarchar(127) NOT NULL,[dataJson] nvarchar(max) NOT NULL,[active] bit NOT NULL,CONSTRAINT UQ_ExternalStockKindCode UNIQUE([kind],[code]),CONSTRAINT CK_ExternalStockKind CHECK([kind] IN('stock-semi','stock-blank')),CONSTRAINT CK_ExternalStockJson CHECK(ISJSON([dataJson])=1));");}
 async down(r:QueryRunner):Promise<void>{await r.query('DROP TABLE [ProductionExternalStock]');}
}
