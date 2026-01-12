import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from '../controllers/task.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createTaskSchema,
  updateTaskSchema,
  taskParamsSchema,
} from '../schemas/task.schema';

const router = Router();

// Todas as rotas de tarefas requerem autenticação
router.use(authenticate);

router.post('/', validate(createTaskSchema), createTask);
router.get('/', getTasks);
router.get('/:id', validate(taskParamsSchema), getTaskById);
router.put('/:id', validate(updateTaskSchema), updateTask);
router.delete('/:id', validate(taskParamsSchema), deleteTask);

export default router;

