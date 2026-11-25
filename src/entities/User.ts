
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index
} from 'typeorm';

@Entity('users')
@Index(['email'], { unique: true })
@Index(['verificationToken'], { unique: true })
@Index(['resetPasswordToken'], { unique: true })
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  password!: string;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  // EMAIL VERIFICATION FIELDS

  @Column({ type: 'boolean', default: false })
  isVerified!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  verificationToken!: string | null;

  @Column({ type: 'datetime', nullable: true })
  verificationTokenExpiry!: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  resetPasswordToken!: string | null;

  @Column({ type: 'datetime', nullable: true })
  resetPasswordExpiry!: Date | null;

  // EXISTING FIELDS

  @Column({ type: 'int', nullable: true })
  age!: number | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
