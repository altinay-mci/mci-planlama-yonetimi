import {Entity,PrimaryColumn,Column} from 'typeorm';
@Entity('ProductionReference')
export class ProductionReference{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('varchar',{length:12}) kind!:string;
 @Column('nvarchar',{length:25}) code!:string;
 @Column('nvarchar',{length:127}) name!:string;
 @Column('nvarchar',{length:'MAX'}) dataJson!:string;
 @Column('bit') active!:boolean;
}
@Entity('ProductionCard')
export class ProductionCard{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('varchar',{length:10}) stage!:string;
 @Column('nvarchar',{length:100}) code!:string;
 @Column('char',{length:64}) identityKey!:string;
 @Column('nvarchar',{length:2000}) nameTr!:string;
 @Column('varchar',{length:5}) unit!:string;
 @Column('varchar',{length:5}) material!:string;
 @Column('nvarchar',{length:'MAX'}) dataJson!:string;
 @Column('bit') active!:boolean;
 @Column('int') revision!:number;
 @Column('datetime2') updatedAt!:Date;
}
@Entity('ProductionLink')
export class ProductionLink{
 @PrimaryColumn('uniqueidentifier') productId!:string;
 @Column('uniqueidentifier') blankId!:string;
 @Column('uniqueidentifier') semiId!:string;
 @Column('int') ruleVersion!:number;
}
@Entity('ProductionRecipe')
export class ProductionRecipe{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('uniqueidentifier',{nullable:true}) outputCardId!:string|null;
 @Column('uniqueidentifier',{nullable:true}) outputProductId!:string|null;
 @Column('uniqueidentifier') componentId!:string;
 @Column('decimal',{precision:28,scale:9}) quantity!:number;
 @Column('int') revision!:number;
 @Column('datetime2') updatedAt!:Date;
}
@Entity('ProductionRoute')
export class ProductionRoute{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('uniqueidentifier',{nullable:true}) outputCardId!:string|null;
 @Column('uniqueidentifier',{nullable:true}) outputProductId!:string|null;
 @Column('uniqueidentifier',{nullable:true}) templateId!:string|null;
 @Column('nvarchar',{length:'MAX'}) stepsJson!:string;
 @Column('int') revision!:number;
 @Column('datetime2') updatedAt!:Date;
}
@Entity('ProductionRecipeLine')
export class ProductionRecipeLine{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('uniqueidentifier') recipeId!:string;
 @Column('uniqueidentifier') componentId!:string;
 @Column('decimal',{precision:28,scale:9}) quantity!:number;
 @Column('int') alternativeGroup!:number;
 @Column('bit') preferred!:boolean;
 @Column('int') position!:number;
}
@Entity('ProductionTemplate')
export class ProductionTemplate{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('varchar',{length:10}) stage!:string;
 @Column('char',{length:64}) matchKey!:string;
 @Column('nvarchar',{length:'MAX'}) matchJson!:string;
 @Column('uniqueidentifier') componentId!:string;
 @Column('decimal',{precision:28,scale:9}) quantity!:number;
 @Column('nvarchar',{length:'MAX'}) stepsJson!:string;
 @Column('int') revision!:number;
 @Column('datetime2') updatedAt!:Date;
}
