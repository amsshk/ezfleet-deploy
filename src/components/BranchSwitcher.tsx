import { useState } from "react";
import { Button } from "../components/ui/button";

export const branches = ["SJ", "DB", "AD", "HD"];

export default function BranchSwitcher({ value, onChange }) {
  return (
    <div className="space-x-2">
      {branches.map((b) => (
        <Button
          key={b}
          variant={value === b ? "default" : "outline"}
          onClick={() => onChange(b)}
        >
          {b}
        </Button>
      ))}
    </div>
  );
}
