
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';

import { User } from './User';

export enum TaskPriority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export enum TaskStatus {
  PENDING = 'Pending',
  DONE = 'Done',
  DISABLED = 'Disabled'
}

@Entity('tasks')
@Index(['createdBy'])
@Index(['assignedTo'])
@Index(['status'])
export class Task {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    type: 'enum',
    enum: TaskPriority,
    default: TaskPriority.MEDIUM
  })
  priority!: TaskPriority;

  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.PENDING
  })
  status!: TaskStatus;

  @Column({ type: 'date', nullable: true })
  dueDate!: string | null;

  // TASK CREATOR
  @Column({ type: 'int' })
  createdBy!: number;

  @ManyToOne(() => User, {
    onDelete: 'RESTRICT'
  })
  @JoinColumn({
    name: 'createdBy',
    referencedColumnName: 'id'
  })
  creator!: User;

  // ASSIGNED USER
  @Column({ type: 'int', nullable: true })
  assignedTo!: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL'
  })
  @JoinColumn({
    name: 'assignedTo',
    referencedColumnName: 'id'
  })
  assignee!: User | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
