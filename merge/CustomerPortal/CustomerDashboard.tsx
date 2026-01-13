import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Car, AlertCircle, FileText, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AIAssistant from "@/components/AIAssistant";

interface Rental {
  id: string;
  rental_number: string;
  vehicle_id: string;
  pickup_datetime_planned: string;
  return_datetime_planned: string;
  daily_rate: number;
  total_amount: number;
  status: string;
}

interface Fine {
  id: string;
  fine_number: string;
  amount: number;
  status: string;
  violation_date: string;
  description: string;
  plate_number: string;
}

export default function CustomerDashboard() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [fines, setFines] = useState<Fine[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCustomerData();
  }, []);

  const fetchCustomerData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get customer profile
      const { data: customer } = await supabase
        .from("customer_profiles")
        .select("*")
        .eq("email", user.email)
        .single();

      if (customer) {
        setCustomerName(customer.name_en);

        // Get rentals
        const { data: rentalsData } = await supabase
          .from("rentals")
          .select("*")
          .eq("customer_id", customer.id)
          .order("created_at", { ascending: false });

        if (rentalsData) setRentals(rentalsData);

        // Get fines - match by emirates_id
        if (customer.emirates_id) {
          const { data: finesData } = await supabase
            .from("fines")
            .select("*")
            .eq("assigned_to_customer", customer.emirates_id)
            .order("violation_date", { ascending: false });

          if (finesData) setFines(finesData);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/customer-login");
  };

  const activeRentals = rentals.filter(r => r.status === "active");
  const pendingFines = fines.filter(f => f.status === "pending");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              ALTRACS
            </h1>
            <p className="text-sm text-muted-foreground">Customer Portal</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-foreground">Welcome, {customerName}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 border-primary/20 bg-card/50 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Car className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Rentals</p>
                <p className="text-2xl font-bold text-foreground">{activeRentals.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-destructive/20 bg-card/50 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Fines</p>
                <p className="text-2xl font-bold text-foreground">{pendingFines.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 border-accent/20 bg-card/50 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Rentals</p>
                <p className="text-2xl font-bold text-foreground">{rentals.length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Active Rentals */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-foreground">Active Rentals</h2>
          {activeRentals.length === 0 ? (
            <Card className="p-8 text-center border-border/50">
              <p className="text-muted-foreground">No active rentals</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {activeRentals.map((rental) => (
                <Card key={rental.id} className="p-6 border-primary/20 bg-card/50 backdrop-blur-xl">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="default">{rental.rental_number}</Badge>
                        <Badge variant="outline" className="capitalize">{rental.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(rental.pickup_datetime_planned).toLocaleDateString()} - {new Date(rental.return_datetime_planned).toLocaleDateString()}
                      </p>
                      <p className="text-lg font-semibold text-foreground">
                        AED {(rental.total_amount || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Pending Fines */}
        <div>
          <h2 className="text-xl font-semibold mb-4 text-foreground">Pending Fines</h2>
          {pendingFines.length === 0 ? (
            <Card className="p-8 text-center border-border/50">
              <p className="text-muted-foreground">No pending fines</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingFines.map((fine) => (
                <Card key={fine.id} className="p-6 border-destructive/20 bg-card/50 backdrop-blur-xl">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">{fine.fine_number || 'Pending'}</Badge>
                        <span className="text-sm text-muted-foreground">{fine.plate_number}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {fine.violation_date ? new Date(fine.violation_date).toLocaleDateString() : 'N/A'}
                      </p>
                      <p className="text-sm text-foreground">{fine.description}</p>
                      <p className="text-lg font-semibold text-destructive">
                        AED {fine.amount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border mt-12 py-6">
        <div className="container mx-auto px-4 text-center">
          <p className="text-xs text-muted-foreground">Powered by ezDevsoft</p>
        </div>
      </footer>

      <AIAssistant />
    </div>
  );
}