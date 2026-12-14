
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { NotFoundError, ConflictError } from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

type UserRole = 'admin' | 'user';

// Never expose password hashes.
const safeUser = (user: User) => {
    const { password, ...result } = user;
    return result;
};

export class UserService {

    // GET ALL USERS
    static async findAll(
        options: FindAllOptions
    ): Promise<[Partial<User>[], number]> {

        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;

        const allowedSortFields = [
            'id',
            'name',
            'email',
            'role',
            'createdAt',
            'updatedAt'
        ];

        const safeSort = allowedSortFields.includes(sort)
            ? sort
            : 'createdAt';

        return userRepository.findAndCount({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                isVerified: true,
                age: true,
                createdAt: true,
                updatedAt: true
            },
            order: { [safeSort]: order } as any,
            skip,
            take: limit
        });
    }

    // GET USER BY ID
    static async findById(id: number): Promise<Partial<User>> {

        const user = await userRepository.findOne({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                isVerified: true,
                age: true,
                createdAt: true,
                updatedAt: true
            }
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        return user;
    }

    // CREATE USER OR ADMIN
    static async create(data: {
        name: string;
        email: string;
        password: string;
        age?: number;
        role?: UserRole;
    }): Promise<Partial<User>> {

        const name = data.name.trim();
        const email = data.email.trim().toLowerCase();
        const role: UserRole = data.role ?? 'user';

        if (role !== 'admin' && role !== 'user') {
            throw new Error('Invalid user role.');
        }

        const existing = await userRepository.findOne({
            where: { email }
        });

        if (existing) {
            throw new ConflictError(
                'A user with this email already exists'
            );
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const user = userRepository.create({
            name,
            email,
            password: hashedPassword,
            age: data.age ?? null,
            role,
            isActive: true,

            // Newly created accounts must complete email verification.
            isVerified: false
        });

        const savedUser = await userRepository.save(user);

        logger.info('Account created by admin', {
            userId: savedUser.id,
            role: savedUser.role
        });

        return safeUser(savedUser);
    }

    // UPDATE BASIC USER DETAILS
    static async update(
        id: number,
        data: Partial<User>
    ): Promise<Partial<User>> {

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        if (data.name !== undefined) {
            if (!data.name.trim()) {
                throw new Error('Name is required.');
            }

            user.name = data.name.trim();
        }

        if (data.email !== undefined) {
            const email = data.email.trim().toLowerCase();

            if (!email) {
                throw new Error('Email is required.');
            }

            if (email !== user.email) {
                const existing = await userRepository.findOne({
                    where: { email }
                });

                if (existing) {
                    throw new ConflictError(
                        'A user with this email already exists'
                    );
                }

                user.email = email;
            }
        }

        if (data.age !== undefined) {
            user.age = data.age;
        }

        const savedUser = await userRepository.save(user);

        return safeUser(savedUser);
    }

    // CHANGE USER ROLE
    static async updateRole(
        id: number,
        role: UserRole
    ): Promise<Partial<User>> {

        if (role !== 'admin' && role !== 'user') {
            throw new Error('Invalid role. Use admin or user.');
        }

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        user.role = role;

        const savedUser = await userRepository.save(user);

        logger.info('User role updated', {
            userId: id,
            role
        });

        return safeUser(savedUser);
    }

    // ACTIVATE OR DEACTIVATE USER
    static async updateStatus(
        id: number,
        isActive: boolean
    ): Promise<Partial<User>> {

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        user.isActive = isActive;

        const savedUser = await userRepository.save(user);

        logger.info('User account status updated', {
            userId: id,
            isActive
        });

        return safeUser(savedUser);
    }

    // DELETE USER
    static async delete(id: number): Promise<void> {

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new NotFoundError('User', id);
        }

        await userRepository.remove(user);

        logger.info('User deleted', { userId: id });
    }
}
