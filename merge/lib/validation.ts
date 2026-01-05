import { z } from 'zod';

// Blacklist validation schema
export const blacklistSchema = z.object({
  customer_id_number: z.string().trim().min(1, "ID number is required").max(50, "ID number must be less than 50 characters"),
  customer_name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  passport_number: z.string().trim().max(50, "Passport number must be less than 50 characters").optional().or(z.literal('')),
  driving_license: z.string().trim().max(50, "License must be less than 50 characters").optional().or(z.literal('')),
  reason: z.string().trim().min(10, "Reason must be at least 10 characters").max(500, "Reason must be less than 500 characters"),
  notes: z.string().trim().max(1000, "Notes must be less than 1000 characters").optional().or(z.literal('')),
});

// Customer signup validation schema
export const customerSchema = z.object({
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  full_name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  phone: z.string().trim().regex(/^[+]?[0-9]{10,15}$/, "Phone must be 10-15 digits, optionally starting with +"),
  id_number: z.string().trim().min(5, "ID number must be at least 5 characters").max(50, "ID number must be less than 50 characters"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100, "Password must be less than 100 characters"),
});

// Contract validation schema
export const contractSchema = z.object({
  vehicle_id: z.string().uuid("Invalid vehicle ID"),
  customer_name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name must be less than 100 characters"),
  customer_email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters").optional().or(z.literal('')),
  customer_phone: z.string().trim().regex(/^[+]?[0-9]{10,15}$/, "Phone must be 10-15 digits").optional().or(z.literal('')),
  customer_id_number: z.string().trim().min(5, "ID number must be at least 5 characters").max(50, "ID number must be less than 50 characters").optional().or(z.literal('')),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  daily_rate: z.number().positive("Daily rate must be positive").max(100000, "Daily rate seems unusually high"),
  deposit_amount: z.number().nonnegative("Deposit cannot be negative").max(1000000, "Deposit seems unusually high").optional(),
  notes: z.string().trim().max(1000, "Notes must be less than 1000 characters").optional().or(z.literal('')),
});

export type BlacklistFormData = z.infer<typeof blacklistSchema>;
export type CustomerFormData = z.infer<typeof customerSchema>;
export type ContractFormData = z.infer<typeof contractSchema>;
