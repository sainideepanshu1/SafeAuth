import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive must be a boolean.' }),
});
