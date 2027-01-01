import { z } from "zod";

export const registrationSchema = z
  .object({
    email: z.string().trim().toLowerCase().max(254).email(),

    password: z
      .string()
      .min(8)
      .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
        message: "Password exceeds BCrypt byte limit",
      }),
  })
  .strict();

export type RegistrationInput = z.infer<typeof registrationSchema>;
export const accountDeletionSchema = z
  .object({
    password: z
      .string()
      .min(1)
      .refine((value) => Buffer.byteLength(value, "utf8") <= 72),
    confirmDeletion: z.literal(true),
  })
  .strict();
