
import Joi from 'joi';

export const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(2).max(255).required(),

  description: Joi.string()
    .allow('', null)
    .optional(),

  priority: Joi.string()
    .valid('Low', 'Medium', 'High')
    .default('Medium'),

  status: Joi.string()
    .valid('Pending', 'Done', 'Disabled')
    .default('Pending'),

  dueDate: Joi.date()
    .iso()
    .allow(null, '')
    .optional(),

  assignedTo: Joi.number()
    .integer()
    .positive()
    .allow(null)
    .optional()
});

export const updateTaskSchema = Joi.object({
  title: Joi.string().trim().min(2).max(255).optional(),

  description: Joi.string()
    .allow('', null)
    .optional(),

  priority: Joi.string()
    .valid('Low', 'Medium', 'High')
    .optional(),

  status: Joi.string()
    .valid('Pending', 'Done', 'Disabled')
    .optional(),

  dueDate: Joi.date()
    .iso()
    .allow(null, '')
    .optional(),

  assignedTo: Joi.number()
    .integer()
    .positive()
    .allow(null)
    .optional()
}).min(1);

export const updateTaskStatusSchema = Joi.object({
  status: Joi.string()
    .valid('Pending', 'Done', 'Disabled')
    .required()
});
