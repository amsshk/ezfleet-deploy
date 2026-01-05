import { z } from "zod";

export const customerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters")
    .regex(/^[a-zA-Z\s\u0600-\u06FF]+$/, "Name can only contain letters and spaces"),
  
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .max(255, "Email must be less than 255 characters")
    .toLowerCase(),
  
  phone: z
    .string()
    .trim()
    .regex(/^[\d\s\-\+\(\)]{7,20}$/, "Invalid phone number format")
    .optional()
    .or(z.literal("")),
  
  address: z
    .string()
    .trim()
    .max(500, "Address must be less than 500 characters")
    .optional()
    .or(z.literal("")),
  
  city: z
    .string()
    .trim()
    .max(100, "City must be less than 100 characters")
    .optional()
    .or(z.literal("")),
  
  country: z
    .string()
    .trim()
    .max(100, "Country must be less than 100 characters")
    .default("United Arab Emirates"),
  
  id_number: z
    .string()
    .trim()
    .max(50, "ID number must be less than 50 characters")
    .regex(/^[A-Z0-9\-]+$/i, "ID number can only contain letters, numbers, and hyphens")
    .optional()
    .or(z.literal("")),
  
  passport_number: z
    .string()
    .trim()
    .max(50, "Passport number must be less than 50 characters")
    .regex(/^[A-Z0-9\-]+$/i, "Passport number can only contain letters, numbers, and hyphens")
    .optional()
    .or(z.literal("")),
  
  nationality: z
    .string()
    .trim()
    .max(100, "Nationality must be less than 100 characters")
    .optional()
    .or(z.literal("")),
  
  gender: z
    .enum(["male", "female", "other"], {
      errorMap: () => ({ message: "Please select a valid gender" }),
    })
    .optional()
    .or(z.literal("")),
  
  date_of_birth: z
    .string()
    .optional()
    .refine(
      (date) => {
        if (!date) return true;
        const birthDate = new Date(date);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        return age >= 18 && age <= 120;
      },
      { message: "Customer must be at least 18 years old" }
    ),
  
  name_arabic: z
    .string()
    .trim()
    .max(100, "Arabic name must be less than 100 characters")
    .regex(/^[\u0600-\u06FF\s]*$/, "Arabic name can only contain Arabic characters and spaces")
    .optional()
    .or(z.literal("")),
  
  profile_category: z
    .string()
    .trim()
    .max(50, "Profile category must be less than 50 characters")
    .default("Individual"),
  
  photo_url: z
    .string()
    .url("Invalid photo URL")
    .optional()
    .or(z.literal("")),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

export const validateCustomer = (data: unknown) => {
  return customerSchema.safeParse(data);
};
