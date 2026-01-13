import React from "react";

export function Badge({ children, variant = "default" }) {
  const styles = {
    default: "bg-gray-200 text-gray-800 px-2 py-1 rounded",
    destructive: "bg-red-600 text-white px-2 py-1 rounded",
    secondary: "bg-blue-200 text-blue-800 px-2 py-1 rounded",
  };

  return <span className={styles[variant]}>{children}</span>;
}
