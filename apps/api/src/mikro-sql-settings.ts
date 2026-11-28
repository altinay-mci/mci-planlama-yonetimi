import {BadRequestException,ConflictException,ForbiddenException} from '@nestjs/common';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {z} from 'zod';

export const sqlSettingsSchema=z.object({
 revision:z.number().int().nonnegative(),
 server:z.string().trim().min(1).max(200).regex(/^[a-zA-Z0-9_.-]+(?:\\[a-zA-Z0-9_-]+)?$/),
 port:z.number().int().min(1).max(65535),
 database:z.string().trim().min(1).max(128).regex(/^[\p{L}\p{N}_.-]+$/u).refine(v=>v.toUpperCase()!=='MIKRODB_V16_SBACNC','Eski Mikro kaynağı kullanım dışıdır.'),
 user:z.string().trim().min(1).max(128),
 encrypt:z.boolean(),trustServerCertificate:z.boolean(),
 password:z.string().min(1).max(500).optional()
}).strict();
type Settings=Omit<z.infer<typeof sqlSettingsSchema>,'password'>;
type TestResult={ok:boolean;testedAt:string;message:string;database:string;milliseconds:number};
type Stored=Partial<Settings>&{server:string;database:string;user:string;cipher:string;passwordFormat?:'exact-v1';updatedAt?:string;lastTest?:TestResult|null};
const defaults:Settings={revision:0,server:'192.168.1.184',port:1433,database:'MikroDesktop_SBACNC_TEST',user:'',encrypt:true,trustServerCertificate:true};

export function sqlSecret(mode:'Protect'|'Unprotect',value:string):string{
 const result=spawnSync('pwsh.exe',['-NoProfile','-NonInteractive','-File',resolve('scripts/mikro-secrets.ps1'),'-Mode',mode],{input:value,encoding:'utf8',windowsHide:true,timeout:10000});
 if(result.error||result.status!==0)throw new BadRequestException('SQL şifresi bu Windows hesabıyla açılamadı veya saklanamadı. Şifreyi yeniden girip kaydedin.');
 return result.stdout;
}
function publicSettings(value:Stored|null):Settings{
 return {revision:value?.revision??0,server:value?.server??defaults.server,port:value?.port??1433,database:(value?.database??defaults.database) as Settings['database'],user:value?.user??'',encrypt:value?.encrypt??true,trustServerCertificate:value?.trustServerCertificate??true};
}
export function sqlConnectionOptions(settings:Settings,password:string){
 const [server,instanceName]=settings.server.split('\\');
 return {server,...(instanceName?{}:{port:settings.port}),database:settings.database,user:settings.user,password,options:{encrypt:settings.encrypt,trustServerCertificate:settings.trustServerCertificate,...(instanceName?{instanceName}:{})},connectionTimeout:12000,requestTimeout:30000};
}
const connect=async(options:any)=>new (createRequire(import.meta.url)('mssql').ConnectionPool)(options).connect();

// One reader is shared by the settings page and both existing SQL workflows.
export class MikroSqlSettingsStore{
 private busy=false;
 constructor(private readonly file=resolve('.local/mikro-sql/settings.json'),private readonly secret=sqlSecret,private readonly connection=connect){}
 private planner(role:string){if(role!=='planlama')throw new ForbiddenException('Mikro SQL ayarları Planlama yetkisi gerektirir.');}
 private async stored():Promise<Stored|null>{try{return JSON.parse(await readFile(this.file,'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw new BadRequestException('Mikro SQL ayar dosyası okunamadı.');}}
 private async write(value:Stored){await mkdir(dirname(this.file),{recursive:true});await writeFile(this.file+'.tmp',JSON.stringify(value,null,2),{mode:0o600});await rename(this.file+'.tmp',this.file);}
 async status(role:string){this.planner(role);const stored=await this.stored();return {settings:publicSettings(stored),passwordSet:Boolean(stored?.cipher),updatedAt:stored?.updatedAt??null,lastTest:stored?.lastTest??null};}
 async assertTicket(ticket:{sqlRevision?:number},role:string){const current=await this.status(role);if((ticket.sqlRevision??0)!==current.settings.revision)throw new ConflictException('SQL bağlantı ayarları değişti. İşlemi yeniden önizleyin.');}
 async save(body:unknown,role:string){
  this.planner(role);const parsed=sqlSettingsSchema.safeParse(body);if(!parsed.success)throw new BadRequestException('Sunucu, port, veritabanı ve SQL kullanıcı bilgilerini kontrol edin. Eski Mikro kaynağı kullanılamaz.');
  if(this.busy)throw new ConflictException('SQL bağlantı işlemi sürüyor.');this.busy=true;
  try{const input=parsed.data,old=await this.stored();if(input.revision!==(old?.revision??0))throw new ConflictException('SQL ayarları değişti. Yeniden yükleyin.');
   if(!input.password&&!old?.cipher)throw new BadRequestException('SQL kullanıcı şifresini girin.');
   const {password,...settings}=input;await this.write({...settings,revision:input.revision+1,cipher:password?this.secret('Protect',password):old!.cipher,passwordFormat:password?'exact-v1':old?.passwordFormat,updatedAt:new Date().toISOString(),lastTest:null});return this.status(role);
  }finally{this.busy=false;}
 }
 async open(expectedRevision?:number){
  const stored=await this.stored();if(!stored?.cipher)throw new BadRequestException('Önce Mikro SQL bağlantı ayarlarını kaydedin.');
  const parsed=sqlSettingsSchema.safeParse(publicSettings(stored));if(!parsed.success)throw new BadRequestException('SQL hedefi veya ayarları geçersiz. Entegrasyon ayarlarını kontrol edin.');
  if(expectedRevision!==undefined&&parsed.data.revision!==expectedRevision)throw new ConflictException('SQL ayarları değişti. Yeniden kontrol edin.');
  let pool:any;try{const decrypted=this.secret('Unprotect',stored.cipher);const password=stored.passwordFormat==='exact-v1'?decrypted:decrypted.replace(/[\r\n]+$/,'');pool=await this.connection(sqlConnectionOptions(parsed.data,password));const check=await pool.request().query('SELECT DB_NAME() AS name');if(check.recordset?.[0]?.name!==parsed.data.database)throw new Error('database mismatch');Object.defineProperty(pool,'mciSqlRevision',{value:parsed.data.revision});return pool;}catch{if(pool)await pool.close().catch(()=>{});throw new BadRequestException('SQL bağlantısı veya hedef veritabanı doğrulanamadı. Sunucu, port, kullanıcı ve şifreyi kontrol edin.');}
 }
 async test(revision:number,role:string){
  this.planner(role);if(this.busy)throw new ConflictException('SQL bağlantı işlemi sürüyor.');this.busy=true;
  try{const stored=await this.stored();if(!stored?.cipher)throw new BadRequestException('Önce SQL ayarlarını kaydedin.');if(revision!==(stored.revision??0))throw new ConflictException('SQL ayarları değişti. Yeniden yükleyin.');
   const start=Date.now();let pool:any;let ok=false;
   try{pool=await this.open();ok=true;}catch{}finally{if(pool)await pool.close().catch(()=>{});}
   const result:TestResult={ok,testedAt:new Date().toISOString(),database:stored.database,milliseconds:Date.now()-start,message:ok?'SQL bağlantısı ve hedef veritabanı doğrulandı.':'SQL bağlantısı doğrulanamadı. Sunucu, port, kullanıcı, şifre ve erişim izinlerini kontrol edin.'};
   await this.write({...stored,lastTest:result});return result;
  }finally{this.busy=false;}
 }
}
export const mikroSqlSettings=new MikroSqlSettingsStore();
