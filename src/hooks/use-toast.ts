import { useState } from "react";

export function useToast() {
  const [toast, setToast] = useState<{
    title?: string;
    description?: string;
    variant?: "default" | "destructive";
  } | null>(null);

  function showToast({
    title,
    description,
    variant = "default",
  }: {
    title: string;
    description?: string;
    variant?: "default" | "destructive";
  }) {
    setToast({ title, description, variant });

    // Auto-hide after 3 seconds
    setTimeout(() => setToast(null), 3000);
  }

  return {
    toast,
    showToast,
  };
}
