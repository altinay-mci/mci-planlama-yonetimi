import type {MigrationInterface,QueryRunner} from 'typeorm';
export class RemoveSharedTemplates1794000008000 implements MigrationInterface{
 name='RemoveSharedTemplates1794000008000';
 async up(r:QueryRunner):Promise<void>{
  await r.query(`DECLARE @details nvarchar(max)=(SELECT JSON_QUERY((SELECT * FROM ProductionTemplate FOR JSON PATH)) AS templates,JSON_QUERY((SELECT id,templateId,revision FROM ProductionRoute WHERE templateId IS NOT NULL FOR JSON PATH)) AS bindings FOR JSON PATH,WITHOUT_ARRAY_WRAPPER);
   INSERT INTO ChangeLog(id,productId,role,action,detailsJson,createdAt) VALUES(NEWID(),NULL,'planlama','SHARED_TEMPLATES_REMOVED',@details,SYSUTCDATETIME());
   UPDATE ProductionRoute SET templateId=NULL,revision=revision+1 WHERE templateId IS NOT NULL;
   DELETE FROM ProductionTemplate;`);
 }
 async down():Promise<void>{throw new Error('Kaldırılan ortaklıklar otomatik etkinleştirilmez. Arşivden kontrollü geri dönüş gerekir.');}
}
