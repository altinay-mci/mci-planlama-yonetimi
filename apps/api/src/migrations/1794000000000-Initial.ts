import { MigrationInterface, QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { seeds, validateConfig } from '@mci/core';

export class Initial1794000000000 implements MigrationInterface {
  name = 'Initial1794000000000';
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE [CodingScheme] ([id] uniqueidentifier NOT NULL PRIMARY KEY, [groupId] uniqueidentifier NOT NULL, [version] int NOT NULL, [name] nvarchar(150) NOT NULL, [active] bit NOT NULL, [configJson] nvarchar(max) NOT NULL, [createdAt] datetime2 NOT NULL CONSTRAINT DF_SchemeDate DEFAULT SYSUTCDATETIME(), CONSTRAINT UQ_SchemeVersion UNIQUE ([groupId],[version]), CONSTRAINT CK_SchemeJson CHECK(ISJSON([configJson])=1));
      CREATE UNIQUE INDEX UX_SchemeActive ON [CodingScheme]([groupId]) WHERE [active]=1;
      CREATE TABLE [ProductFamily] ([id] uniqueidentifier NOT NULL PRIMARY KEY, [articleCode] nvarchar(120) NOT NULL CONSTRAINT UQ_FamilyArticle UNIQUE, [shortCode] nvarchar(4) NULL, [createdAt] datetime2 NOT NULL DEFAULT SYSUTCDATETIME());
      CREATE UNIQUE INDEX UX_FamilyShort ON [ProductFamily]([shortCode]) WHERE [shortCode] IS NOT NULL;
      CREATE TABLE [Product] ([id] uniqueidentifier NOT NULL PRIMARY KEY, [kind] varchar(10) NOT NULL, [code] nvarchar(100) NOT NULL CONSTRAINT UQ_ProductCode UNIQUE, [baseCode] nvarchar(80) NOT NULL, [schemeId] uniqueidentifier NOT NULL, [familyId] uniqueidentifier NULL, [technicalKey] char(64) NOT NULL CONSTRAINT UQ_ProductTechnical UNIQUE, [nameTr] nvarchar(2000) NOT NULL, [nameEn] nvarchar(2000) NOT NULL, [dataJson] nvarchar(max) NOT NULL, [active] bit NOT NULL, [revision] int NOT NULL, [createdAt] datetime2 NOT NULL, [updatedAt] datetime2 NOT NULL, CONSTRAINT FK_ProductScheme FOREIGN KEY ([schemeId]) REFERENCES [CodingScheme]([id]), CONSTRAINT FK_ProductFamily FOREIGN KEY ([familyId]) REFERENCES [ProductFamily]([id]), CONSTRAINT CK_ProductKind CHECK ([kind] IN ('standard','special')), CONSTRAINT CK_ProductData CHECK(ISJSON([dataJson])=1), CONSTRAINT CK_ProductKindFamily CHECK (([kind]='standard' AND [familyId] IS NOT NULL) OR ([kind]='special' AND [familyId] IS NULL)));
      CREATE INDEX IX_ProductList ON [Product]([active],[kind],[updatedAt]);
      CREATE TABLE [ChangeLog] ([id] uniqueidentifier NOT NULL PRIMARY KEY, [productId] uniqueidentifier NULL, [role] nvarchar(30) NOT NULL, [action] nvarchar(80) NOT NULL, [detailsJson] nvarchar(max) NOT NULL, [createdAt] datetime2 NOT NULL, CONSTRAINT FK_ChangeProduct FOREIGN KEY ([productId]) REFERENCES [Product]([id]));
      CREATE INDEX IX_ChangeProduct ON [ChangeLog]([productId],[createdAt]);
      CREATE TABLE [GenerationBatch] ([id] uniqueidentifier NOT NULL PRIMARY KEY, [payloadHash] char(64) NOT NULL, [resultJson] nvarchar(max) NOT NULL, [createdAt] datetime2 NOT NULL);
    `);
    // Başlangıçta yalnız algoritma sözlükleri: PDM ürünleri veya örnek ürün yok.
    for (const config of seeds) {
      validateConfig(config);
      const id = randomUUID();
      await runner.query('INSERT INTO [CodingScheme]([id],[groupId],[version],[name],[active],[configJson]) VALUES (@0,@1,1,@2,1,@3)', [id, id, config.name, JSON.stringify(config)]);
    }
  }
  async down(runner: QueryRunner): Promise<void> {
    const rows = await runner.query('SELECT COUNT(*) AS total FROM [Product]');
    if (Number(rows[0].total) > 0) throw new Error('Ürün içeren başlangıç şeması otomatik geri alınamaz. Önce doğrulanmış yedek/geri dönüş planı gerekir.');
    await runner.query('DROP TABLE [GenerationBatch]; DROP TABLE [ChangeLog]; DROP TABLE [Product]; DROP TABLE [ProductFamily]; DROP TABLE [CodingScheme];');
  }
}
