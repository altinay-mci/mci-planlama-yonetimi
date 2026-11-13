import {z} from 'zod';
const code=z.string().trim().min(1).max(25);
export const referenceInput=z.object({kind:z.enum(['operation','center','group','machine','machinegroup']),code,name:z.string().trim().min(1).max(127),groups:z.array(code).max(5).default([]),machineCode:z.string().trim().max(25).default('')}).strict();
export const operationDetailInput=z.object({operationCode:code,label:z.string().trim().min(1).max(80),workCenterType:z.enum(['center','group']),workCenterCode:code,setupSeconds:z.number().int().min(0).max(2147483647),runSeconds:z.number().int().min(0).max(2147483647)}).strict();
