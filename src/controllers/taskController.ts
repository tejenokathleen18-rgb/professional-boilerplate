
import { Request, Response } from 'express';
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { User } from '../entities/User';

type AuthenticatedRequest = Omit<Request, 'user'> & {
    user?: {
        id: number;
        role: string;
    };
};

const taskRepository = () => AppDataSource.getRepository(Task);
const userRepository = () => AppDataSource.getRepository(User);

const isAdmin = (req: AuthenticatedRequest): boolean =>
    req.user?.role?.toLowerCase() === 'admin';

const isValidId = (id: number): boolean =>
    Number.isInteger(id) && id > 0;

const parseDueDate = (value: unknown): string | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;

    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return undefined;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value) {
        return undefined;
    }

    return value;
};

// GET ALL TASKS
export const getTasks = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const authReq = req as AuthenticatedRequest;

        if (!authReq.user) {
            res.status(401).json({ message: 'Unauthorized.' });
            return;
        }

        const tasks = await taskRepository().find({
            where: isAdmin(authReq)
                ? {}
                : { createdBy: authReq.user.id },
            order: { createdAt: 'DESC' }
        });

        res.status(200).json(tasks);

    } catch (error) {
        console.error('Get tasks error:', error);
        res.status(500).json({
            message: 'Failed to retrieve tasks.'
        });
    }
};

// CREATE TASK
export const createTask = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const authReq = req as AuthenticatedRequest;

        if (!authReq.user) {
            res.status(401).json({ message: 'Unauthorized.' });
            return;
        }

        const body = req.body ?? {};

        if (
            typeof body.title !== 'string' ||
            !body.title.trim() ||
            typeof body.priority !== 'string' ||
            typeof body.status !== 'string'
        ) {
            res.status(400).json({
                message: 'Title, priority, and status are required.'
            });
            return;
        }

        const assignedTo = body.assignedTo == null
            ? null
            : Number(body.assignedTo);

        if (assignedTo !== null && !isValidId(assignedTo)) {
            res.status(400).json({
                message: 'Invalid assigned user ID.'
            });
            return;
        }

        if (
            !isAdmin(authReq) &&
            assignedTo !== null &&
            assignedTo !== authReq.user.id
        ) {
            res.status(403).json({
                message: 'You can only assign tasks to yourself.'
            });
            return;
        }

        if (assignedTo !== null) {
            const user = await userRepository().findOneBy({
                id: assignedTo
            });

            if (!user || !user.isActive) {
                res.status(404).json({
                    message: 'Assigned user not found or inactive.'
                });
                return;
            }
        }

        const dueDate = parseDueDate(body.dueDate);

        if (dueDate === undefined) {
            res.status(400).json({
                message: 'Invalid due date. Use YYYY-MM-DD.'
            });
            return;
        }

        const task = taskRepository().create({
            title: body.title.trim(),
            description: body.description ?? null,
            priority: body.priority,
            status: body.status,
            dueDate: dueDate ?? null,
            createdBy: authReq.user.id,
            assignedTo
        });

        await taskRepository().save(task);

        res.status(201).json({
            message: 'Task created successfully.',
            task
        });

    } catch (error) {
        console.error('Create task error:', error);
        res.status(500).json({
            message: 'Failed to create task.'
        });
    }
};

// UPDATE TASK
export const updateTask = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const authReq = req as AuthenticatedRequest;

        if (!authReq.user) {
            res.status(401).json({ message: 'Unauthorized.' });
            return;
        }

        const id = Number(req.params.id);

        if (!isValidId(id)) {
            res.status(400).json({
                message: 'Invalid task ID.'
            });
            return;
        }

        const body = req.body ?? {};

        const task = await taskRepository().findOneBy(
            isAdmin(authReq)
                ? { id }
                : { id, createdBy: authReq.user.id }
        );

        if (!task) {
            res.status(404).json({
                message: 'Task not found.'
            });
            return;
        }

        if (
            body.title !== undefined &&
            (typeof body.title !== 'string' || !body.title.trim())
        ) {
            res.status(400).json({
                message: 'Title cannot be empty.'
            });
            return;
        }

        if (
            !isAdmin(authReq) &&
            body.assignedTo != null &&
            Number(body.assignedTo) !== authReq.user.id
        ) {
            res.status(403).json({
                message: 'You can only assign tasks to yourself.'
            });
            return;
        }

        if (body.assignedTo !== undefined) {
            const assignedTo = body.assignedTo == null
                ? null
                : Number(body.assignedTo);

            if (assignedTo !== null) {
                if (!isValidId(assignedTo)) {
                    res.status(400).json({
                        message: 'Invalid assigned user ID.'
                    });
                    return;
                }

                const user = await userRepository().findOneBy({
                    id: assignedTo
                });

                if (!user || !user.isActive) {
                    res.status(404).json({
                        message: 'Assigned user not found or inactive.'
                    });
                    return;
                }
            }

            task.assignedTo = assignedTo;
        }

        if (body.title !== undefined) {
            task.title = body.title.trim();
        }

        if (body.description !== undefined) {
            task.description = body.description;
        }

        if (body.priority !== undefined) {
            if (typeof body.priority !== 'string') {
                res.status(400).json({
                    message: 'Invalid priority.'
                });
                return;
            }
            task.priority = body.priority;
        }

        if (body.status !== undefined) {
            if (typeof body.status !== 'string') {
                res.status(400).json({
                    message: 'Invalid status.'
                });
                return;
            }
            task.status = body.status;
        }

        if (body.dueDate !== undefined) {
            const dueDate = parseDueDate(body.dueDate);

            if (dueDate === undefined) {
                res.status(400).json({
                    message: 'Invalid due date. Use YYYY-MM-DD.'
                });
                return;
            }

            task.dueDate = dueDate;
        }

        await taskRepository().save(task);

        res.status(200).json({
            message: 'Task updated successfully.',
            task
        });

    } catch (error) {
        console.error('Update task error:', error);
        res.status(500).json({
            message: 'Failed to update task.'
        });
    }
};

// DELETE TASK
export const deleteTask = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const authReq = req as AuthenticatedRequest;

        if (!authReq.user) {
            res.status(401).json({ message: 'Unauthorized.' });
            return;
        }

        const id = Number(req.params.id);

        if (!isValidId(id)) {
            res.status(400).json({
                message: 'Invalid task ID.'
            });
            return;
        }

        const task = await taskRepository().findOneBy(
            isAdmin(authReq)
                ? { id }
                : { id, createdBy: authReq.user.id }
        );

        if (!task) {
            res.status(404).json({
                message: 'Task not found.'
            });
            return;
        }

        await taskRepository().remove(task);

        res.status(200).json({
            message: 'Task deleted successfully.'
        });

    } catch (error) {
        console.error('Delete task error:', error);
        res.status(500).json({
            message: 'Failed to delete task.'
        });
    }
};

// UPDATE TASK STATUS
export const updateTaskStatus = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const authReq = req as AuthenticatedRequest;

        if (!authReq.user) {
            res.status(401).json({ message: 'Unauthorized.' });
            return;
        }

        const id = Number(req.params.id);

        if (!isValidId(id)) {
            res.status(400).json({
                message: 'Invalid task ID.'
            });
            return;
        }

        const { status } = req.body ?? {};

        if (typeof status !== 'string' || !status.trim()) {
            res.status(400).json({
                message: 'A valid task status is required.'
            });
            return;
        }

        const task = await taskRepository().findOneBy(
            isAdmin(authReq)
                ? { id }
                : { id, createdBy: authReq.user.id }
        );

        if (!task) {
            res.status(404).json({
                message: 'Task not found.'
            });
            return;
        }

        task.status = status as typeof task.status;

        await taskRepository().save(task);

        res.status(200).json({
            message: 'Task status updated successfully.',
            task
        });

    } catch (error) {
        console.error('Update task status error:', error);
        res.status(500).json({
            message: 'Failed to update task status.'
        });
    }
};
