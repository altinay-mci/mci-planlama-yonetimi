import type {MigrationInterface,QueryRunner} from 'typeorm';
export class MachineReferences1794000012000 implements MigrationInterface{
 name='MachineReferences1794000012000';
 async up(r:QueryRunner){await r.query("ALTER TABLE ProductionReference DROP CONSTRAINT CK_ProductionReferenceKind");await r.query("ALTER TABLE ProductionReference ADD CONSTRAINT CK_ProductionReferenceKind CHECK(kind IN ('operation','center','group','machine','machinegroup'))");}
 async down(r:QueryRunner){if((await r.query("SELECT COUNT(*) n FROM ProductionReference WHERE kind IN ('machine','machinegroup')"))[0].n)throw new Error('Makine tanımları varken geri alınamaz.');await r.query('ALTER TABLE ProductionReference DROP CONSTRAINT CK_ProductionReferenceKind');await r.query("ALTER TABLE ProductionReference ADD CONSTRAINT CK_ProductionReferenceKind CHECK(kind IN ('operation','center','group'))");}
}
