import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailVerificationFields1795492840435 implements MigrationInterface {
    name = 'AddEmailVerificationFields1795492840435'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`isEmailVerified\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`isEmailVerified\` tinyint NOT NULL DEFAULT '0'`);
    }

}
