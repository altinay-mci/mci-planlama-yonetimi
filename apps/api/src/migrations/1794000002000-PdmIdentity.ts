import type {MigrationInterface,QueryRunner} from 'typeorm';
export class PdmIdentity1794000002000 implements MigrationInterface{
  name='PdmIdentity1794000002000';
  async up(runner:QueryRunner):Promise<void>{
    await runner.query('ALTER TABLE [Product] ADD [identityKey] char(64) NULL;');
    await runner.query('UPDATE [Product] SET [identityKey]=[technicalKey];');
    await runner.query('ALTER TABLE [Product] ALTER COLUMN [identityKey] char(64) NOT NULL; CREATE INDEX IX_ProductIdentity ON [Product]([identityKey]);');
  }
  async down(runner:QueryRunner):Promise<void>{
    await runner.query('DROP INDEX IX_ProductIdentity ON [Product]; ALTER TABLE [Product] DROP COLUMN [identityKey];');
  }
}
