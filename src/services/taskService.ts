
import { AppDataSource } from '../config/data-source';
import { Task, TaskPriority, TaskStatus } from '../entities/Task';
import { User } from '../entities/User';
import { NotFoundError } from '../utils/errors';

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

export class TaskService {
    static createTask(arg0: { title: string; description: any; status: any; priority: any; dueDate: any; assignedTo: number | null; }, userId: number, isAdmin: boolean) {
        throw new Error('Method not implemented.');
    }

    // VALIDATE PRIORITY
    private static validatePriority(priority: unknown): void {
        if (
            priority !== undefined &&
            !Object.values(TaskPriority).includes(priority as TaskPriority)
        ) {
            throw new Error('Invalid task priority.');
        }
    }

    // VALIDATE STATUS
    private static validateStatus(status: unknown): void {
        if (
            status !== undefined &&
            !Object.values(TaskStatus).includes(status as TaskStatus)
        ) {
            throw new Error('Invalid task status.');
        }
    }

    // VALIDATE ASSIGNED USER
    private static async validateAssignedUser(
        assignedTo: number | null | undefined
    ): Promise<void> {

        if (assignedTo === undefined || assignedTo === null) {
            return;
        }

        if (!Number.isInteger(Number(assignedTo)) || Number(assignedTo) <= 0) {
            throw new Error('Invalid assigned user ID.');
        }

        const user = await userRepository.findOne({
            where: {
                id: Number(assignedTo),
                isActive: true
            }
        });

        if (!user) {
            throw new NotFoundError('Active user', Number(assignedTo));
        }
    }

    // GET ALL TASKS
    static async findAll(
        userId: number,
        isAdmin: boolean
    ): Promise<Task[]> {

        if (isAdmin) {
            return taskRepository.find({
                relations: {
                    creator: true
                },
                order: {
                    createdAt: 'DESC'
                }
            });
        }

        // Users see tasks they created OR tasks assigned to them.
        return taskRepository.find({
            where: [
                { createdBy: userId },
                { assignedTo: userId }
            ],
            relations: {
                creator: true
            },
            order: {
                createdAt: 'DESC'
            }
        });
    }

    // GET TASK BY ID
    // Only Admin or task creator can edit/delete.
    
static async create(
    data: {
        title: string;
        description?: string | null;
        status?: TaskStatus;
        priority?: TaskPriority;
        dueDate?: string | null;
        assignedTo?: number | null;
    },
    userId: number,
    isAdmin: boolean
): Promise<Task> {

    if (!data.title || !data.title.trim()) {
        throw new Error('Task title is required.');
    }

    this.validatePriority(data.priority);
    this.validateStatus(data.status);

    // Only Admin can assign tasks to other users.
    if (!isAdmin && data.assignedTo) {
        throw new Error('You are not authorized to assign tasks.');
    }

    if (isAdmin && data.assignedTo !== undefined) {
        await this.validateAssignedUser(data.assignedTo);
    }

    const task = taskRepository.create({
        title: data.title.trim(),
        description: data.description ?? null,
        priority: data.priority ?? TaskPriority.MEDIUM,
        status: data.status ?? TaskStatus.PENDING,
        dueDate: data.dueDate || null,
        createdBy: userId,
        assignedTo: isAdmin ? (data.assignedTo ?? null) : null
    });

    return taskRepository.save(task);
}

    // GET TASK VISIBLE TO USER
    // Includes tasks assigned to the user.
    private static async findVisibleTask(
        id: number,
        userId: number,
        isAdmin: boolean
    ): Promise<Task> {

        const task = await taskRepository.findOne({
            where: isAdmin
                ? { id }
                : [
                    { id, createdBy: userId },
                    { id, assignedTo: userId }
                ]
        });

        if (!task) {
            throw new Error(
                'Task not found or you are not authorized to access it.'
            );
        }

        return task;
    }

    // Only Admin or the task creator can edit or delete.
    private static async findById(
        id: number,
        userId: number,
        isAdmin: boolean
    ): Promise<Task> {
        const task = await taskRepository.findOne({
            where: isAdmin ? { id } : { id, createdBy: userId }
        });

        if (!task) {
            throw new Error(
                'Task not found or you are not authorized to access it.'
            );
        }

        return task;
    }

    // UPDATE TASK
    // Only Admin or creator can edit task details.
    static async update(
        id: number,
        data: Partial<Task>,
        userId: number,
        isAdmin: boolean
    ): Promise<Task> {

        const task = await this.findById(id, userId, isAdmin);

        this.validatePriority(data.priority);
        this.validateStatus(data.status);

        // Users cannot change task assignment.
        if (!isAdmin && data.assignedTo !== undefined) {
            throw new Error(
                'You are not authorized to change task assignment.'
            );
        }

        if (data.assignedTo !== undefined) {
            await this.validateAssignedUser(data.assignedTo);
        }

        if (data.title !== undefined) {
            if (!data.title.trim()) {
                throw new Error('Task title is required.');
            }

            task.title = data.title.trim();
        }

        if (data.description !== undefined) {
            task.description = data.description;
        }

        if (data.priority !== undefined) {
            task.priority = data.priority;
        }

        if (data.status !== undefined) {
            task.status = data.status;
        }

        if (data.dueDate !== undefined) {
            task.dueDate = data.dueDate;
        }

        if (isAdmin && data.assignedTo !== undefined) {
            task.assignedTo = data.assignedTo;
        }

        // Never allow the request to change createdBy or task ID.
        return taskRepository.save(task);
    }

    // DELETE TASK
    // Only Admin or creator can delete.
    static async delete(
        id: number,
        userId: number,
        isAdmin: boolean
    ): Promise<void> {

        const task = await this.findById(id, userId, isAdmin);

        await taskRepository.remove(task);
    }

    // UPDATE TASK STATUS
    // Creator, assigned user, or Admin can update status.
    static async updateStatus(
        id: number,
        status: string,
        userId: number,
        isAdmin: boolean
    ): Promise<Task> {

        this.validateStatus(status);

        const task = await this.findVisibleTask(
            id,
            userId,
            isAdmin
        );

        task.status = status as TaskStatus;

        return taskRepository.save(task);
    }

    // GET TASKS BY USER ID
    // ADMIN ONLY
    static async findByUser(
        targetUserId: number,
        _userId: number,
        isAdmin: boolean
    ): Promise<Task[]> {

        if (!isAdmin) {
            throw new Error(
                'You are not authorized to view user tasks.'
            );
        }

        const targetUser = await userRepository.findOne({
            where: { id: targetUserId }
        });

        if (!targetUser) {
            throw new NotFoundError('User', targetUserId);
        }

        // Tasks created by or assigned to the selected user.
        return taskRepository.find({
            where: [
                { createdBy: targetUserId },
                { assignedTo: targetUserId }
            ],
            relations: {
                creator: true
            },
            order: {
                createdAt: 'DESC'
            }
        });
    }
}
