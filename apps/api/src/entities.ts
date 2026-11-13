import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('CodingScheme')
export class SchemeEntity {
  @PrimaryColumn('uniqueidentifier') id!: string;
  @Column('uniqueidentifier') groupId!: string;
  @Column('int') version!: number;
  @Column('nvarchar', { length: 150 }) name!: string;
  @Column('bit') active!: boolean;
  @Column('nvarchar', { length: 'MAX' }) configJson!: string;
  @Column('datetime2') createdAt!: Date;
}
@Entity('ProductFamily')
export class FamilyEntity {
  @PrimaryColumn('uniqueidentifier') id!: string;
  @Column('nvarchar', { length: 120 }) articleCode!: string;
  @Column('nvarchar', { length: 4, nullable: true }) shortCode!: string | null;
  @Column('datetime2') createdAt!: Date;
}
@Entity('Product')
export class ProductEntity {
  @PrimaryColumn('uniqueidentifier') id!: string;
  @Column('varchar', { length: 10 }) kind!: string;
  @Column('nvarchar', { length: 100 }) code!: string;
  @Column('nvarchar', { length: 80 }) baseCode!: string;
  @Column('uniqueidentifier') schemeId!: string;
  @Column('uniqueidentifier', { nullable: true }) familyId!: string | null;
  @Column('char', { length: 64 }) technicalKey!: string;
  @Column('char', { length: 64 }) identityKey!: string;
  @Column('nvarchar', { length: 2000 }) nameTr!: string;
  @Column('nvarchar', { length: 2000 }) nameEn!: string;
  @Column('nvarchar', { length: 'MAX' }) dataJson!: string;
  @Column('bit') active!: boolean;
  @Column('int') revision!: number;
  @Column('datetime2') createdAt!: Date;
  @Column('datetime2') updatedAt!: Date;
}
@Entity('ChangeLog')
export class ChangeEntity {
  @PrimaryColumn('uniqueidentifier') id!: string;
  @Column('uniqueidentifier', { nullable: true }) productId!: string | null;
  @Column('nvarchar', { length: 30 }) role!: string;
  @Column('nvarchar', { length: 80 }) action!: string;
  @Column('nvarchar', { length: 'MAX' }) detailsJson!: string;
  @Column('datetime2') createdAt!: Date;
}
@Entity('GenerationBatch')
export class BatchEntity {
  @PrimaryColumn('uniqueidentifier') id!: string;
  @Column('char', { length: 64 }) payloadHash!: string;
  @Column('nvarchar', { length: 'MAX' }) resultJson!: string;
  @Column('datetime2') createdAt!: Date;
}
