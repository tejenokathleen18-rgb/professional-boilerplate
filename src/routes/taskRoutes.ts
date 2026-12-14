
import { Router, type RequestHandler } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

const asyncHandler = (
    handler: (...args: any[]) => Promise<unknown>
): RequestHandler => {
    return (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
};

// All task routes require authentication.
router.use(authMiddleware);

// TASK ROUTES
router.get('/', asyncHandler(TaskController.getAllTasks));
router.get('/users/:userId', asyncHandler(TaskController.getTasksByUser));
router.get('/:id', asyncHandler(TaskController.getTaskById));

router.post('/', asyncHandler(TaskController.createTask));
router.put('/:id', asyncHandler(TaskController.updateTask));
router.patch('/:id/status', asyncHandler(TaskController.updateTaskStatus));
router.delete('/:id', asyncHandler(TaskController.deleteTask));

export default router;
