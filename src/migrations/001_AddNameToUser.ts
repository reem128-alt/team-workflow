import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNameToUser1640000000001 implements MigrationInterface {
  name = 'AddNameToUser1640000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "name" character varying NOT NULL DEFAULT ''`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "name"`);
  }
}
