import { z } from "zod";

const email = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address, like name@example.com"));

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Name must be 100 characters or fewer"),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer"),
});

// Only checks that a password was typed. Saying why it is wrong would help attackers.
export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});
