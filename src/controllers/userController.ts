
import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import {
    sendSuccess,
    sendCreated,
    sendNoContent,
    sendPaginated,
    createPaginationMeta
} from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserController');

type UserRequest = Request & {
    user?: {
        id: number;
        userId: number;
        email: string;
        role: string;
    };
};

// CHECK ADMIN PERMISSION
const requireAdmin = (req: UserRequest, res: Response): boolean => {
    if (req.user?.role?.toLowerCase() !== 'admin') {
        res.status(403).json({
            success: false,
            message: 'Admin access required.'
        });

        return false;
    }

    return true;
};

// VALIDATE USER ID
const getUserId = (req: Request): number => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid user ID.');
    }

    return id;
};

export class UserController {

    // GET ALL USERS - ADMIN ONLY
    static async getAll(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number(req.query.limit) || 10)
        );

        const sort = String(req.query.sort || 'createdAt');
        const order =
            String(req.query.order).toUpperCase() === 'ASC'
                ? 'ASC'
                : 'DESC';

        const [users, total] = await UserService.findAll({
            page,
            limit,
            sort,
            order
        });

        const meta = createPaginationMeta(total, page, limit);

        logger.info('Users retrieved', {
            count: total,
            page,
            limit
        });

        sendPaginated(res, users, meta);
    }

    // GET USER BY ID - ADMIN ONLY
    static async getById(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const id = getUserId(req);
        const user = await UserService.findById(id);

        logger.info('User retrieved', { userId: id });

        sendSuccess(res, user);
    }

    // CREATE USER OR ADMIN - ADMIN ONLY
    static async create(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const { name, email, password, age, role } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: 'Valid name, email, and password (at least 8 characters) are required.'
            });
        }

        if (role !== undefined && role !== 'admin' && role !== 'user') {
            return res.status(400).json({
                success: false,
                message: 'Role must be admin or user.'
            });
        }

        const user = await UserService.create({
            name,
            email,
            password,
            age,
            role: role ?? 'user'
        });

        logger.info('Account created by admin', {
            userId: user.id,
            email: user.email,
            role: user.role
        });

        sendCreated(
            res,
            user,
            `${role === 'admin' ? 'Admin' : 'User'} account created successfully`
        );
    }

    // UPDATE USER DETAILS - ADMIN ONLY
    static async update(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const id = getUserId(req);

        const user = await UserService.update(id, {
            name: req.body.name,
            email: req.body.email,
            age: req.body.age
        });

        logger.info('User updated', { userId: id });

        sendSuccess(res, user, 'User updated successfully');
    }

    // CHANGE USER ROLE - ADMIN ONLY
    static async updateRole(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const id = getUserId(req);
        const { role } = req.body;

        if (role !== 'admin' && role !== 'user') {
            return res.status(400).json({
                success: false,
                message: 'Role must be admin or user.'
            });
        }

        if (id === req.user?.id) {
            return res.status(400).json({
                success: false,
                message: 'You cannot change your own role.'
            });
        }

        const user = await UserService.updateRole(id, role);

        sendSuccess(res, user, 'User role updated successfully');
    }

    // ACTIVATE / DEACTIVATE USER - ADMIN ONLY
    static async updateStatus(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const id = getUserId(req);
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isActive must be true or false.'
            });
        }

        if (id === req.user?.id && !isActive) {
            return res.status(400).json({
                success: false,
                message: 'You cannot deactivate your own account.'
            });
        }

        const user = await UserService.updateStatus(id, isActive);

        sendSuccess(
            res,
            user,
            isActive
                ? 'User account activated successfully'
                : 'User account deactivated successfully'
        );
    }

    // DELETE USER - ADMIN ONLY
    static async delete(req: UserRequest, res: Response) {
        if (!requireAdmin(req, res)) return;

        const id = getUserId(req);

        if (id === req.user?.id) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account.'
            });
        }

        await UserService.delete(id);

        logger.info('User deleted', { userId: id });

        sendNoContent(res);
    }
}
