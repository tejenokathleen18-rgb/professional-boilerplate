
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index
} from 'typeorm';

export type UserRole = 'admin' | 'user';

@Entity('users')
@Index(['email'], { unique: true })
@Index(['verificationToken'], { unique: true })
@Index(['resetPasswordToken'], { unique: true })
@Index(['role'])
export class User {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    type: 'varchar',
    length: 255
  })
  name!: string;

  @Column({
    type: 'varchar',
    length: 255,
    unique: true
  })
  email!: string;

  @Column({
    type: 'varchar',
    length: 255
  })
  password!: string;

  // USER ROLE: ADMIN OR USER
  @Column({
    type: 'varchar',
    length: 20,
    default: 'user'
  })
  role!: UserRole;

  // ACCOUNT STATUS
  @Column({
    type: 'boolean',
    default: true
  })
  isActive!: boolean;

  // EMAIL VERIFICATION
  @Column({
    type: 'boolean',
    default: false
  })
  isVerified!: boolean;

  // EMAIL VERIFICATION TOKEN
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true
  })
  verificationToken!: string | null;

  @Column({
    type: 'datetime',
    nullable: true
  })
  verificationTokenExpiry!: Date | null;

  // PASSWORD RESET TOKEN
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    unique: true
  })
  resetPasswordToken!: string | null;

  @Column({
    type: 'datetime',
    nullable: true
  })
  resetPasswordExpiry!: Date | null;

  // EXISTING FIELDS
  @Column({
    type: 'int',
    nullable: true
  })
  age!: number | null;

  // TIMESTAMPS
  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
