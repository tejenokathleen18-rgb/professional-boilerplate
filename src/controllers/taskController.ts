import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';

type AuthenticatedRequest = Request & {
    user?: {
        id: number;
        userId: number;
        email: string;
        role: string;
    };
};

// CHECK AUTHENTICATED USER
const getUser = (req: AuthenticatedRequest) => {
    if (!req.user) {
        throw new Error('Authentication required.');
    }

    return {
        id: req.user.id,
        isAdmin: req.user.role.toLowerCase() === 'admin',
    };
};

// HANDLE ERRORS
const handleError = (res: Response, error: unknown) => {
    const message =
        error instanceof Error ? error.message : 'Something went wrong.';

    const statusCode =
        message === 'Authentication required.' ? 401 :
        message.includes('not found') ? 404 :
        message.includes('not authorized') ? 403 : 500;

    return res.status(statusCode).json({
        success: false,
        message,
    });
};

export class TaskController {

    // GET ALL TASKS
    static async getAllTasks(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id, isAdmin } = getUser(req);

            const tasks = await TaskService.findAll(id, isAdmin);

            return res.status(200).json({
                success: true,
                count: tasks.length,
                tasks,
            });

        } catch (error) {
            return handleError(res, error);
        }
    }

    // GET TASK BY ID
    static async getTaskById(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id: userId, isAdmin } = getUser(req);
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.',
                });
            }

            const tasks = await TaskService.findAll(userId, isAdmin);
            const task = tasks.find((item) => item.id === taskId);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found.',
                });
            }

            return res.status(200).json({
                success: true,
                task,
            });

        } catch (error) {
            return handleError(res, error);
        }
    }

    // CREATE TASK
    
// CREATE TASK
static async createTask(
    req: AuthenticatedRequest,
    res: Response
) {
    try {
        const { id: userId, isAdmin } = getUser(req);

        const {
            title,
            description,
            status,
            priority,
            dueDate,
            assignedTo
        } = req.body;

        if (
            typeof title !== 'string' ||
            !title.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Task title is required.',
            });
        }

        const task = await TaskService.create(
            {
                title: title.trim(),
                description,
                status,
                priority,
                dueDate,
                assignedTo: isAdmin && assignedTo
                    ? Number(assignedTo)
                    : null,
            },
            userId,
            isAdmin
        );

        return res.status(201).json({
            success: true,
            message: 'Task created successfully.',
            task,
        });

    } catch (error) {
        return handleError(res, error);
    }
}


    // UPDATE TASK
    static async updateTask(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id: userId, isAdmin } = getUser(req);
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.',
                });
            }

            const task = await TaskService.update(
                taskId,
                req.body,
                userId,
                isAdmin
            );

            return res.status(200).json({
                success: true,
                message: 'Task updated successfully.',
                task,
            });

        } catch (error) {
            return handleError(res, error);
        }
    }

    // DELETE TASK
    static async deleteTask(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id: userId, isAdmin } = getUser(req);
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.',
                });
            }

            await TaskService.delete(
                taskId,
                userId,
                isAdmin
            );

            return res.status(200).json({
                success: true,
                message: 'Task deleted successfully.',
            });

        } catch (error) {
            return handleError(res, error);
        }
    }

    // UPDATE TASK STATUS
    static async updateTaskStatus(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id: userId, isAdmin } = getUser(req);
            const taskId = Number(req.params.id);
            const { status } = req.body;

            if (!Number.isInteger(taskId) || taskId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.',
                });
            }

            if (!status || typeof status !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Status is required.',
                });
            }

            const task = await TaskService.updateStatus(
                taskId,
                status,
                userId,
                isAdmin
            );

            return res.status(200).json({
                success: true,
                message: 'Task status updated successfully.',
                task,
            });

        } catch (error) {
            return handleError(res, error);
        }
    }

    // GET TASKS BY USER ID (ADMIN ONLY)
    static async getTasksByUser(
        req: AuthenticatedRequest,
        res: Response
    ) {
        try {
            const { id: userId, isAdmin } = getUser(req);

            if (!isAdmin) {
                return res.status(403).json({
                    success: false,
                    message: 'Admin access required.',
                });
            }

            const targetUserId = Number(req.params.userId);

            if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID.',
                });
            }

            const tasks = await TaskService.findByUser(
                targetUserId,
                userId,
                isAdmin
            );

            return res.status(200).json({
                success: true,
                count: tasks.length,
                tasks,
            });

        } catch (error) {
            return handleError(res, error);
        }
    }
}   