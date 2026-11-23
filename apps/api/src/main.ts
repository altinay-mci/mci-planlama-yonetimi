import {createPortalAuth} from './portal-auth.js';
import {fileURLToPath} from 'node:url';
import {createAuth} from './auth.js';
import {ProductionReferenceSync} from './production-reference-sync.js';
import {SalesViewPreferencesController} from './sales-view-preferences.controller.js';
import {ViewPreferencesController} from './view-preferences.controller.js';
import {OfflineService} from './offline.service.js';
import {OfflineController} from './offline.controller.js';
import {offlineCache} from './offline-cache.js';
import {ProductionWorkflowService} from './production-workflow.service.js';
import {ReceiptSqlService} from './receipt-sql.service.js';
import {WorkOrderEditsService} from './work-order-edits.service.js';
import {WorkOrderMonitorService} from './work-order-monitor.service.js';
import {PlanningActionsService} from './planning-actions.service.js';
import {PlanningActionsController} from './planning-actions.controller.js';
import {RequestJobSqlService} from './request-job-sql.service.js';
import {ProductionRequestsService} from './production-requests.service.js';
import {PlanningJobsService} from './planning-jobs.service.js';
import {PlanningProgressService} from './planning-progress.service.js';
import {MikroTransferController} from './mikro-transfer.controller.js';
import {PlanningController} from './planning.controller.js';
import {PlanningService} from './planning.service.js';
import {MikroTransferService} from './mikro-transfer.service.js';
import {MikroImportController} from './mikro-import.controller.js';
import {MikroApiController} from './mikro-api.controller.js';
import {MikroApiService} from './mikro-api.service.js';
import 'reflect-metadata';
import type {NestExpressApplication} from '@nestjs/platform-express';
import {SpecialProductionService} from './special-production.service.js';
import {ExcelImportService} from './excel-import.service.js';
import {ExcelImportController} from './excel-import.controller.js';
import { Module, Catch, HttpException, type ExceptionFilter, type ArgumentsHost, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { databaseOptions } from './database.js';
import { ProductService } from './product.service.js';
import { AppController } from './controller.js';
import {ProductionController} from './production.controller.js';
import {ProductionService} from './production.service.js';

@Catch()
class Errors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof HttpException) {
      const body = error.getResponse();
      response.status(error.getStatus()).json(typeof body === 'string' ? { message: body } : body);
      return;
    }
    Logger.error(error instanceof Error ? error.message : 'Unknown error', 'API');
    response.status(500).json({ message: 'İşlem tamamlanamadı. Sunucu bağlantısını kontrol edip tekrar deneyin.' });
  }
}
@Module({ imports: [TypeOrmModule.forRoot({ ...databaseOptions, retryAttempts: 1 })], controllers: [SalesViewPreferencesController,ViewPreferencesController,OfflineController,PlanningActionsController,AppController,ProductionController,ExcelImportController,MikroApiController,MikroImportController,MikroTransferController,PlanningController], providers: [ProductionReferenceSync,OfflineService,ProductionWorkflowService,ReceiptSqlService,WorkOrderEditsService,WorkOrderMonitorService,PlanningActionsService,ProductService,ProductionService,ExcelImportService,SpecialProductionService,MikroApiService,MikroTransferService,PlanningService,PlanningProgressService,PlanningJobsService,ProductionRequestsService,RequestJobSqlService] })
class AppModule {}
async function bootstrap() {
  const host = process.env.API_HOST ?? '127.0.0.1';
  if (host !== '127.0.0.1' || process.env.PILOT_LOCAL_ONLY !== 'true') throw new Error('İlk pilot yalnız 127.0.0.1 üzerinde çalışır. LAN yayını için kullanıcı doğrulaması ve sunucu kurulumu ayrıca tamamlanmalı.');
  if (!process.env.DB_PASSWORD) throw new Error('.env içinde SQL Server bağlantısını hazırlayın (DB_PASSWORD eksik).');
  const app = await NestFactory.create<NestExpressApplication>(AppModule,{rawBody:true});
  app.useBodyParser('json',{limit:'8mb'});
  app.useBodyParser('urlencoded',{extended:false,limit:'16kb'});
  app.use(helmet({ contentSecurityPolicy: false }));
  app.enableCors({ origin: ['http://127.0.0.1:5173','http://localhost:5173'], allowedHeaders: ['Content-Type','x-pilot-role','x-lan-csrf'], credentials:true, methods: ['GET','POST','PATCH','DELETE'] });
  // API remains loopback-only. Authenticated HTTPS gateway forwards sessions; local browser also requires login.
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '')) { response.status(403).json({ message: 'Bu deneme sürümü yalnız bu bilgisayardan kullanılabilir.' }); return; }
    next();
  });
  const auth=process.env.MCI_PORTAL_ENABLED==='true'?createPortalAuth():await createAuth();
  app.use(auth.middleware);
  if(process.env.MCI_PORTAL_ENABLED==='true')app.useStaticAssets(fileURLToPath(new URL('../../web/dist/',import.meta.url)));
  app.use(offlineCache());
  app.useGlobalFilters(new Errors());
  await app.listen(Number(process.env.API_PORT ?? 3100), host);
  Logger.log(`MCi API: http://${host}:${process.env.API_PORT ?? 3100}/api/health`);
}
bootstrap().catch(error => { Logger.error(error instanceof Error ? error.message : error); process.exitCode = 1; });



