import {Entity,PrimaryColumn,Column} from 'typeorm';
@Entity('ProductionExternalStock')
export class ProductionExternalStock{
 @PrimaryColumn('uniqueidentifier') id!:string;
 @Column('varchar',{length:12}) kind!:string;
 @Column('nvarchar',{length:25}) code!:string;
 @Column('nvarchar',{length:127}) name!:string;
 @Column('nvarchar',{length:'MAX'}) dataJson!:string;
 @Column('bit') active!:boolean;
}
