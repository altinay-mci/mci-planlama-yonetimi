import {Entity,PrimaryColumn,Column} from 'typeorm';
@Entity('ProductionConsumable')
export class ProductionConsumable{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('uniqueidentifier') sourceGuid!:string;
 @Column('nvarchar',{length:25}) code!:string;
 @Column('nvarchar',{length:127}) name!:string;
 @Column('nvarchar',{length:25}) accountCode!:string;
 @Column('nvarchar',{length:'MAX'}) unitsJson!:string;
 @Column('bit') active!:boolean;
 @Column('char',{length:64}) sourceHash!:string;
 @Column('datetime2') importedAt!:Date;
}
