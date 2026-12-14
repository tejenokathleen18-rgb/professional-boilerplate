
import Joi from 'joi';

// CREATE USER OR ADMIN
export const createUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.min': 'Name must be at least 2 characters',
            'string.max': 'Name must not exceed 100 characters',
            'any.required': 'Name is required',
        }),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .lowercase()
        .required()
        .messages({
            'string.email': 'Please provide a valid email address',
            'any.required': 'Email is required',
        }),

    password: Joi.string()
        .min(8)
        .max(50)
        .pattern(new RegExp('^(?=.*[A-Za-z])(?=.*\\d)'))
        .required()
        .messages({
            'string.min': 'Password must be at least 8 characters',
            'string.pattern.base': 'Password must contain at least one letter and one number',
            'any.required': 'Password is required',
        }),

    age: Joi.number()
        .integer()
        .min(13)
        .max(120)
        .optional(),

    // Admin can create either an admin or a regular user.
    // If omitted, the account defaults to user.
    role: Joi.string()
        .valid('admin', 'user')
        .default('user')
        .messages({
            'any.only': 'Role must be admin or user',
        }),
}).unknown(false);


// UPDATE USER DETAILS
export const updateUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100),

    email: Joi.string()
        .trim()
        .email({ tlds: { allow: false } })
        .lowercase(),

    age: Joi.number()
        .integer()
        .min(13)
        .max(120),
}).min(1).unknown(false);


// UPDATE USER ROLE
export const updateUserRoleSchema = Joi.object({
    role: Joi.string()
        .valid('admin', 'user')
        .required()
        .messages({
            'any.only': 'Role must be admin or user',
            'any.required': 'Role is required',
        }),
}).unknown(false);


// UPDATE ACCOUNT STATUS
export const updateUserStatusSchema = Joi.object({
    isActive: Joi.boolean()
        .required()
        .messages({
            'boolean.base': 'isActive must be true or false',
            'any.required': 'Account status is required',
        }),
}).unknown(false);


// USER ID
export const idParamSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .required(),
});


// PAGINATION
export const paginationQuerySchema = Joi.object({
    page: Joi.number()
        .integer()
        .min(1)
        .default(1),

    limit: Joi.number()
        .integer()
        .min(1)
        .max(100)
        .default(10),

    sort: Joi.string()
        .valid('id', 'createdAt', 'updatedAt', 'name', 'email', 'role')
        .default('createdAt'),

    order: Joi.string()
        .uppercase()
        .valid('ASC', 'DESC')
        .default('DESC'),
});
