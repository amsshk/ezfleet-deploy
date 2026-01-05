import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function VehicleDetailsDialog({ open, onOpenChange, vehicle }) {
  if (!vehicle) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vehicle Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          <p><strong>Plate:</strong> {vehicle.plate_number}</p>
          <p><strong>Model:</strong> {vehicle.model}</p>
          <p><strong>Status:</strong> {vehicle.status}</p>
          <p><strong>Year:</strong> {vehicle.year}</p>
          <p><strong>Branch:</strong> {vehicle.branch_code}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
