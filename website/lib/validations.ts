import { z } from "zod";

export const demoFormSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters"),
  email: z.string().email("Please enter a valid email address"),
  organization: z
    .string()
    .min(2, "Organization must be at least 2 characters")
    .max(100, "Organization must be less than 100 characters"),
  role: z.enum(
    [
      "physician",
      "researcher",
      "pharmacist",
      "nurse",
      "student",
      "other",
    ],
    {
      errorMap: () => ({ message: "Please select your role" }),
    }
  ),
  useCase: z
    .string()
    .min(10, "Please describe your use case in at least 10 characters")
    .max(500, "Use case must be less than 500 characters"),
  newsletter: z.boolean().default(false),
});

export type DemoFormData = z.infer<typeof demoFormSchema>;
export type DemoFormInput = z.input<typeof demoFormSchema>;
export type DemoFormOutput = z.output<typeof demoFormSchema>;
