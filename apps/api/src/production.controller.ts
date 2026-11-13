import {referenceInput,operationDetailInput} from './production-reference-input.js';
import {BadRequestException,Body,Controller,Delete,Get,Headers,Param,Post,Query} from '@nestjs/common';
import {z} from 'zod';
import {SpecialProductionService} from './special-production.service.js';
import {ProductionService,type ProductionRules} from './production.service.js';
const specialChoice=z.discriminatedUnion('mode',[z.object({mode:z.literal('new')}).strict(),z.object({mode:z.literal('existing'),referenceId:z.uuid()}).strict()]);
const specialInput=z.object({productId:z.uuid(),productRevision:z.number().int().positive(),semi:specialChoice,blank:specialChoice}).strict();
const ids=z.array(z.uuid()).min(1).max(200);
const routeStage=z.enum(['blank','semi','finished']);
const consumableUse=z.object({consumableId:z.uuid(),quantity:z.number().finite().positive().max(1000000),unitIndex:z.number().int().min(1).max(4)}).strict();
const routeStep=z.object({operationCode:z.string().trim().min(1).max(25),description:z.string().trim().max(80),workCenterType:z.enum(['center','group']).default('center'),workCenterCode:z.string().trim().max(25),setupSeconds:z.number().int().min(0).max(2147483647),runSeconds:z.number().int().min(0).max(2147483647),consumables:z.array(consumableUse).max(50).optional()}).strict();
const rulesSchema=z.object({semi:z.object({removedPrefix:z.string().regex(/^\d{3}$/),coatingValue:z.string().regex(/^\d$/),splitAfter:z.number().int().min(1).max(10),separator:z.enum(['-','_','.'])}).strict(),blank:z.object({prefixByFlute:z.record(z.string().regex(/^[4-8]$/),z.string().regex(/^[A-Z]{2,5}$/)),dinSuffixes:z.array(z.string().regex(/^DIN\d+$/)).max(20),suffixStyle:z.enum(['legacy','din-code']).optional(),diameterPrefixes:z.record(z.string().regex(/^[A-Z0-9]{1,12}$/),z.string().regex(/^[A-Z]{1,8}$/)).optional()}).strict()}).strict();
function parse<T>(schema:z.ZodType<T>,input:unknown):T{const result=schema.safeParse(input);if(!result.success)throw new BadRequestException({message:'Üretim alanlarını kontrol edin.',errors:result.error.issues.map(i=>({field:i.path.join('.'),message:i.message}))});return result.data;}
@Controller('api/production')
export class ProductionController{
 constructor(private readonly service:ProductionService,private readonly special:SpecialProductionService){}
 @Get('external-cards') externalCards(@Query() query:unknown){const q=parse(z.object({stage:z.enum(['blank','semi']),q:z.string().max(200).default(''),page:z.coerce.number().int().positive().max(100000).default(1)}).strict(),query);return this.special.catalog(q.stage,q.q,q.page);}
 @Post('special-preview') specialPreview(@Body() body:unknown,@Headers('x-pilot-role') role:string){return this.special.preview(parse(specialInput,body),parse(z.enum(['planlama','arge']),role));}
 @Post('special-create') specialCreate(@Body() body:unknown,@Headers('x-pilot-role') role:string){return this.special.create(parse(specialInput.extend({previewHash:z.string().regex(/^[a-f0-9]{64}$/),requestId:z.uuid()}),body),parse(z.enum(['planlama','arge']),role));}
 @Get('consumables') consumables(@Query() query:unknown){const q=parse(z.object({q:z.string().max(200).default(''),page:z.coerce.number().int().min(1).max(100000).default(1),account:z.enum(['all','157.01.001','157.01.002','157.01.003','157.01.004']).default('all')}).strict(),query);return this.service.consumables(q.q,q.page,q.account);}
 @Post('references') addReference(@Body() body:unknown,@Headers('x-pilot-role') role:string){return this.service.addReference(parse(referenceInput,body),parse(z.enum(['planlama','arge']),role));}
 @Post('operation-details') addOperationDetail(@Body() body:unknown,@Headers('x-pilot-role') role:string){return this.service.addOperationDetail(parse(operationDetailInput,body),parse(z.enum(['planlama','arge']),role));}
 @Get('references') references(){return this.service.references();}
 @Get('route-library') routeLibrary(@Query() query:unknown){const q=parse(z.object({stage:z.enum(['all','blank','semi','finished']).default('all'),q:z.string().max(200).default(''),page:z.coerce.number().int().min(1).max(100000).default(1)}).strict(),query);return this.service.routeLibrary(q.q,q.page,q.stage);}
 @Get('products/:id') product(@Param('id') id:string){return this.service.productRecipe(parse(z.uuid(),id));}
 @Get('products/:id/routes/:stage') route(@Param('id') id:string,@Param('stage') stage:string){return this.service.route(parse(z.uuid(),id),parse(routeStage,stage));}
 @Post('route') saveRoute(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({productId:z.uuid(),stage:routeStage,targetId:z.uuid(),productRevision:z.number().int().positive(),revision:z.number().int().min(0),steps:z.array(routeStep).max(100)}).strict(),body);return this.service.saveRoute(b,parse(z.enum(['planlama','arge']),role));}
 @Post('product-definition') saveDefinition(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({productId:z.uuid(),stage:routeStage,targetId:z.uuid(),revision:z.number().int().min(0),productionMode:z.number().int().min(0).max(2),productType:z.number().int().min(0).max(3),outsourcing:z.number().int().min(0).max(2)}).strict(),body);return this.service.saveProductDefinition(b,parse(z.enum(['planlama','arge']),role));}
 @Get('overview') overview(){return this.service.overview();}
 @Get('blank-code-transition') blankTransition(){return this.service.blankCodeTransition();}
 @Get('rules') rules(){return this.service.rules();}
 @Post('rules') saveRules(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({config:rulesSchema,revision:z.number().int().positive()}).strict(),body);return this.service.saveRules(b.config as ProductionRules,b.revision,parse(z.enum(['planlama','arge']),role));}
 @Get('cards') cards(@Query() query:unknown){const q=parse(z.object({stage:z.enum(['all','raw','blank','semi']).default('all'),q:z.string().max(200).default(''),page:z.coerce.number().int().min(1).max(100000).default(1)}).strict(),query);return this.service.cards(q.stage,q.q,q.page);}
 @Post('raw') raw(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({code:z.string().trim().min(1).max(25),nameTr:z.string().trim().min(1).max(127),material:z.enum(['HSS','PM','RAW']).default('RAW')}).strict(),body);return this.service.addRaw(b,parse(z.enum(['planlama','arge']),role));}
 @Post('derive-preview') preview(@Body() body:unknown){const b=parse(z.object({productIds:ids}).strict(),body);return this.service.preview(b.productIds);}
 @Post('derive') derive(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({productIds:ids,ruleVersion:z.number().int().positive(),productRevisions:z.record(z.uuid(),z.number().int().positive())}).strict(),body);return this.service.create(b.productIds,b.ruleVersion,b.productRevisions,parse(z.enum(['planlama','arge']),role));}
 @Post('blank-recipe') recipe(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({blankId:z.uuid(),rawId:z.uuid(),kg:z.number().finite().positive().max(100000).refine(n=>Math.abs(n-Number(n.toFixed(9)))<1e-12,'En fazla 9 ondalık hane girin.'),revision:z.number().int().min(0)}).strict(),body);return this.service.blankRecipe(b,parse(z.enum(['planlama','arge']),role));}
 @Post('blank-recipe-lines') recipeLines(@Body() body:unknown,@Headers('x-pilot-role') role:string){const b=parse(z.object({blankId:z.uuid(),revision:z.number().int().min(0),lines:z.array(z.object({rawId:z.uuid(),kg:z.number().finite().positive().max(100000),alternativeGroup:z.number().int().min(0).max(20),preferred:z.boolean()}).strict()).min(1).max(50)}).strict(),body);return this.service.blankRecipeLines(b,parse(z.enum(['planlama','arge']),role));}
 @Post('transfer-plan') transfer(@Body() body:unknown){const b=parse(z.object({productIds:ids}).strict(),body);return this.service.transferPlan(b.productIds);}
}

