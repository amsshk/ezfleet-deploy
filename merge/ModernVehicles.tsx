import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { VehicleDetailsDialog } from "@/components/Vehicles/VehicleDetailsDialog";
import ImportDialog from "@/components/Import/ImportDialog";
import { Car, Plus, Search, Filter, Image, AlertTriangle, MapPin, Calendar, Gauge } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  color: string | null;
  status: string;
  daily_rate: number | null;
  image_url: string | null;
  mileage: number | null;
  fuel_type: string | null;
  transmission: string | null;
  seats: number | null;
  is_active: boolean;
  chassis_number: string | null;
  odometer: number | null;
  license_expiry_date: string | null;
  insurance_expiry_date: string | null;
  current_location: string | null;
  expected_return_date: string | null;
  latest_return_date: string | null;
  categories: string[] | null;
  reference_number: string | null;
  sale_date: string | null;
  sale_price: number | null;
  sold_to: string | null;
  sale_notes: string | null;
}

const statusConfig = {
  available: { label: "Available", variant: "default" as const, color: "bg-success" },
  rented: { label: "Rented", variant: "secondary" as const, color: "bg-accent" },
  maintenance: { label: "Maintenance", variant: "destructive" as const, color: "bg-warning" },
  reserved: { label: "Reserved", variant: "outline" as const, color: "bg-info" },
  sold: { label: "Sold", variant: "secondary" as const, color: "bg-muted" },
};

export default function ModernVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVehicles(data || []);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      toast({
        title: "Error",
        description: "Failed to load vehicles",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesStatus =
      filterStatus === "all" || vehicle.status === filterStatus;
    const matchesSearch =
      searchTerm === "" ||
      vehicle.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.plate_number.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const statusCounts = {
    all: vehicles.length,
    available: vehicles.filter((v) => v.status === "available").length,
    rented: vehicles.filter((v) => v.status === "rented").length,
    maintenance: vehicles.filter((v) => v.status === "maintenance").length,
    reserved: vehicles.filter((v) => v.status === "reserved").length,
    sold: vehicles.filter((v) => v.status === "sold").length,
  };

  const handleVehicleClick = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setDetailsOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Vehicles</h1>
          <p className="text-muted-foreground mt-1">
            Manage your vehicle fleet
          </p>
        </div>
        <div className="flex gap-2">
          <ImportDialog
            entityType="vehicles"
            entityLabel="Vehicles"
            onImportComplete={fetchVehicles}
          />
          <Button size="lg" className="shadow-lg">
            <Plus className="mr-2 h-4 w-4" />
            Add Vehicle
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-6">
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("all")}>
          <div className="text-sm text-muted-foreground mb-1">Total Fleet</div>
          <div className="text-2xl font-bold">{statusCounts.all}</div>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("available")}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <div className="h-2 w-2 rounded-full bg-success" />
            Available
          </div>
          <div className="text-2xl font-bold text-success">{statusCounts.available}</div>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("rented")}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <div className="h-2 w-2 rounded-full bg-accent" />
            Rented
          </div>
          <div className="text-2xl font-bold text-accent">{statusCounts.rented}</div>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("maintenance")}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <div className="h-2 w-2 rounded-full bg-warning" />
            Maintenance
          </div>
          <div className="text-2xl font-bold text-warning">{statusCounts.maintenance}</div>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("reserved")}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <div className="h-2 w-2 rounded-full bg-info" />
            Reserved
          </div>
          <div className="text-2xl font-bold text-info">{statusCounts.reserved}</div>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus("sold")}>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <div className="h-2 w-2 rounded-full bg-muted-foreground" />
            Sold
          </div>
          <div className="text-2xl font-bold">{statusCounts.sold}</div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by make, model, or plate..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Vehicles</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="rented">Rented</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="reserved">Reserved</SelectItem>
            <SelectItem value="sold">Sold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Vehicles Grid */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading vehicles...</p>
        </div>
      ) : filteredVehicles.length === 0 ? (
        <Card className="p-12 text-center">
          <Car className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No vehicles found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || filterStatus !== "all"
              ? "Try adjusting your filters"
              : "Get started by adding your first vehicle"}
          </p>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Vehicle
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredVehicles.map((vehicle) => (
              <Card
                key={vehicle.id}
                className="overflow-hidden hover:shadow-xl transition-all duration-300 group cursor-pointer"
                onClick={() => handleVehicleClick(vehicle)}
              >
                {/* Vehicle Image */}
                <div className="relative h-48 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center overflow-hidden">
                  {vehicle.image_url ? (
                    <img
                      src={vehicle.image_url}
                      alt={`${vehicle.make} ${vehicle.model}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Image className="h-12 w-12" />
                      <span className="text-sm">No image</span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <Badge variant={statusConfig[vehicle.status as keyof typeof statusConfig]?.variant || "default"}>
                      {statusConfig[vehicle.status as keyof typeof statusConfig]?.label || vehicle.status}
                    </Badge>
                  </div>
                </div>

                {/* Vehicle Info */}
                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-xl font-bold">
                        {vehicle.make} {vehicle.model}
                      </h3>
                      {vehicle.reference_number && (
                        <Badge variant="secondary" className="text-xs">
                          {vehicle.reference_number}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {vehicle.year} • {vehicle.plate_number}
                    </p>
                    {vehicle.categories && vehicle.categories.length > 0 && (
                      <div className="flex gap-1 mt-2">
                        {vehicle.categories.map((cat, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {cat}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Location & Odometer */}
                  <div className="flex items-center gap-4 text-sm pb-3 border-b">
                    {vehicle.current_location && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span>{vehicle.current_location}</span>
                      </div>
                    )}
                    {vehicle.odometer && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Gauge className="h-3 w-3" />
                        <span>{vehicle.odometer.toLocaleString()} km</span>
                      </div>
                    )}
                  </div>

                  {/* Vehicle Specs */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {vehicle.fuel_type && (
                      <div>
                        <span className="text-muted-foreground">Fuel</span>
                        <p className="font-medium capitalize">{vehicle.fuel_type}</p>
                      </div>
                    )}
                    {vehicle.transmission && (
                      <div>
                        <span className="text-muted-foreground">Trans.</span>
                        <p className="font-medium capitalize">{vehicle.transmission}</p>
                      </div>
                    )}
                    {vehicle.seats && (
                      <div>
                        <span className="text-muted-foreground">Seats</span>
                        <p className="font-medium">{vehicle.seats}</p>
                      </div>
                    )}
                    {vehicle.chassis_number && (
                      <div>
                        <span className="text-muted-foreground">Chassis</span>
                        <p className="font-medium text-xs">{vehicle.chassis_number.substring(0, 10)}...</p>
                      </div>
                    )}
                  </div>

                  {/* Expiry Warnings */}
                  {(vehicle.license_expiry_date || vehicle.insurance_expiry_date) && (
                    <div className="space-y-2 pt-3 border-t">
                      {vehicle.license_expiry_date && (
                        <div className={`flex items-center justify-between text-xs ${
                          new Date(vehicle.license_expiry_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                            ? "text-warning"
                            : "text-muted-foreground"
                        }`}>
                          <div className="flex items-center gap-1">
                            {new Date(vehicle.license_expiry_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            <span>License</span>
                          </div>
                          <span>{new Date(vehicle.license_expiry_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      {vehicle.insurance_expiry_date && (
                        <div className={`flex items-center justify-between text-xs ${
                          new Date(vehicle.insurance_expiry_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                            ? "text-warning"
                            : "text-muted-foreground"
                        }`}>
                          <div className="flex items-center gap-1">
                            {new Date(vehicle.insurance_expiry_date) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            <span>Insurance</span>
                          </div>
                          <span>{new Date(vehicle.insurance_expiry_date).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Expected Return */}
                  {vehicle.expected_return_date && (
                    <div className="flex items-center gap-2 text-xs text-info bg-info/10 rounded p-2">
                      <Calendar className="h-3 w-3" />
                      <span>Expected return: {new Date(vehicle.expected_return_date).toLocaleDateString()}</span>
                    </div>
                  )}

                  {vehicle.daily_rate && vehicle.status !== 'sold' && (
                    <div className="pt-3 border-t">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Daily Rate</span>
                        <span className="text-xl font-bold text-primary">
                          {vehicle.daily_rate} AED
                        </span>
                      </div>
                    </div>
                  )}

                  <Button variant="outline" className="w-full">
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          
          <VehicleDetailsDialog 
            vehicle={selectedVehicle}
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            onUpdate={fetchVehicles}
          />
        </>
      )}

      <p className="text-sm text-muted-foreground text-center">
        Showing {filteredVehicles.length} of {vehicles.length} vehicles
      </p>
    </div>
  );
}
