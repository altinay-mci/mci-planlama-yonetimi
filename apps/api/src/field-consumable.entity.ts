import {Entity,PrimaryColumn,Column} from 'typeorm';
@Entity('ProductionFieldConsumable')
export class ProductionFieldConsumable{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('nvarchar',{length:50}) workOrderNo!:string;
 @Column('uniqueidentifier') productId!:string;
 @Column('nvarchar',{length:100}) productCode!:string;
 @Column('nvarchar',{length:2000}) productName!:string;
 @Column('varchar',{length:10}) stage!:string;
 @Column('int') routeRevision!:number;
 @Column('int') outputQuantity!:number;
 @Column('nvarchar',{length:'MAX'}) itemsJson!:string;
 @Column('int') revision!:number;
 @Column('datetime2') createdAt!:Date;
 @Column('datetime2') updatedAt!:Date;
}
