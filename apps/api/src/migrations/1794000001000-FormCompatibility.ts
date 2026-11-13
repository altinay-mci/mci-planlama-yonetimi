import { type MigrationInterface, type QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { validateConfig, type SchemeConfig } from '@mci/core';

export class FormCompatibility1794000001000 implements MigrationInterface {
  name='FormCompatibility1794000001000';
  async up(runner:QueryRunner):Promise<void>{
    const active=await runner.query('SELECT [id],[groupId],[version],[name],[configJson] FROM [CodingScheme] WHERE [active]=1');
    const byCode:Record<string,string[]>={'4':['3','5'],'5':['3','5'],'6':['2'],'7':['3'],'8':['3']};
    for(const row of active){
      const config:SchemeConfig=JSON.parse(row.configJson);
      if(config.formCompatibility)continue;
      const flutes=config.components.find(c=>c.key==='flute')?.options;
      const forms=config.components.find(c=>c.key==='form')?.options;
      if(!flutes?.length||!forms?.length||flutes.some(o=>!Object.hasOwn(byCode,o.code)))continue;
      const rules:Record<string,string[]>={};
      for(const flute of flutes){
        rules[flute.id??flute.code]=byCode[flute.code].map(code=>{
          const form=forms.find(o=>o.code===code);
          if(!form)throw new Error('Form uyumluluğu için B/C/E kod eşlemesi bulunamadı.');
          return form.id??form.code;
        });
      }
      config.formCompatibility=rules;validateConfig(config);
      const versions=await runner.query('SELECT MAX([version]) AS version FROM [CodingScheme] WHERE [groupId]=@0',[row.groupId]);
      const version=Number(versions[0].version)+1;const id=randomUUID();
      await runner.query('UPDATE [CodingScheme] SET [active]=0 WHERE [groupId]=@0 AND [active]=1',[row.groupId]);
      await runner.query('INSERT INTO [CodingScheme]([id],[groupId],[version],[name],[active],[configJson]) VALUES(@0,@1,@2,@3,1,@4)',[id,row.groupId,version,config.name,JSON.stringify(config)]);
      await runner.query('INSERT INTO [ChangeLog]([id],[productId],[role],[action],[detailsJson],[createdAt]) VALUES(@0,NULL,@1,@2,@3,SYSUTCDATETIME())',[randomUUID(),'planlama','FORM_RULES_VERSIONED',JSON.stringify({previousSchemeId:row.id,schemeId:id,version,reason:'Kullanıcı: Helix/Straight C-E, Gun Point B, Former C'})]);
    }
  }
  async down():Promise<void>{throw new Error('Form kuralı sürümleri otomatik silinmez. Önceki sürüm Planlama tarafından aktif edilebilir; ürünler kendi sürümünde korunur.');}
}
