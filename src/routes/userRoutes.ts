
import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { authMiddleware } from '../middleware/authMiddleware';
import { validate } from '../middleware/validate';

import {
    createUserSchema,
    updateUserSchema,
    updateUserRoleSchema,
    updateUserStatusSchema,
    idParamSchema,
    paginationQuerySchema
} from '../dto/user.dto';

import { asyncHandler } from '../utils/asyncHandler';

const handleUserController = <T extends (req: any, res: any) => Promise<unknown>>(controller: T) =>
    asyncHandler(async (req, res) => {
        await controller(req as Parameters<T>[0], res as Parameters<T>[1]);
    });

export const userRoutes = Router();

// All user management routes require authentication.
userRoutes.use(authMiddleware);

// GET ALL USERS - ADMIN ONLY
userRoutes.get(
    '/',
    validate(paginationQuerySchema, 'query'),
    handleUserController(UserController.getAll)
);

// GET USER BY ID - ADMIN ONLY
userRoutes.get(
    '/:id',
    validate(idParamSchema, 'params'),
    handleUserController(UserController.getById)
);

// CREATE USER - ADMIN ONLY
userRoutes.post(
    '/',
    validate(createUserSchema),
    handleUserController(UserController.create)
);

// UPDATE USER DETAILS - ADMIN ONLY
userRoutes.put(
    '/:id',
    validate(idParamSchema, 'params'),
    validate(updateUserSchema),
    handleUserController(UserController.update)
);

// CHANGE USER ROLE - ADMIN ONLY
// CHANGE USER ROLE
userRoutes.patch(
    '/:id/role',
    validate(idParamSchema, 'params'),
    validate(updateUserRoleSchema),
    handleUserController(UserController.updateRole)
);

// ACTIVATE / DEACTIVATE USER
userRoutes.patch(
    '/:id/status',
    validate(idParamSchema, 'params'),
    validate(updateUserStatusSchema),
    handleUserController(UserController.updateStatus)
);

// DELETE USER - ADMIN ONLY
userRoutes.delete(
    '/:id',
    validate(idParamSchema, 'params'),
    handleUserController(UserController.delete)
);
