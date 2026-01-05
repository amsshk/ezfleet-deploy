import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Car,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Wrench,
  DollarSign,
  ArrowUpRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useBranch } from "@/contexts/BranchContext";

interface DashboardStats {
  totalVehicles: number;
  availableVehicles: number;
  rentedVehicles: number;
  maintenanceVehicles: number;
  totalFines: number;
  pendingFines: number;
  activeBranches: number;
  totalUsers: number;
}

export default function ModernDashboard() {
  const navigate = useNavigate();
  const { currentBranch } = useBranch();
  const [stats, setStats] = useState<DashboardStats>({
    totalVehicles: 0,
    availableVehicles: 0,
    rentedVehicles: 0,
    maintenanceVehicles: 0,
    totalFines: 0,
    pendingFines: 0,
    activeBranches: 0,
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentBranch) {
      fetchDashboardStats();
      
      // Set up real-time subscriptions
      const vehiclesChannel = supabase
        .channel('modern-dashboard-vehicles')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, () => {
          fetchDashboardStats();
        })
        .subscribe();

      const finesChannel = supabase
        .channel('modern-dashboard-fines')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'fines' }, () => {
          fetchDashboardStats();
        })
        .subscribe();

      const branchesChannel = supabase
        .channel('modern-dashboard-branches')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, () => {
          fetchDashboardStats();
        })
        .subscribe();

      const profilesChannel = supabase
        .channel('modern-dashboard-profiles')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
          fetchDashboardStats();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(vehiclesChannel);
        supabase.removeChannel(finesChannel);
        supabase.removeChannel(branchesChannel);
        supabase.removeChannel(profilesChannel);
      };
    }
  }, [currentBranch]);

  const fetchDashboardStats = async () => {
    if (!currentBranch) return;
    
    try {
      setLoading(true);

      // Fetch all data in parallel
      const [vehiclesResult, branchesResult, profilesResult] = await Promise.all([
        supabase.from("vehicles").select("id, status, is_active").eq("branch_id", currentBranch.id),
        supabase.from("branches").select("is_active"),
        supabase.from("profiles").select("is_active"),
      ]);

      const vehicles = vehiclesResult.data || [];
      const totalVehicles = vehicles.filter((v) => v.is_active).length;
      const availableVehicles = vehicles.filter((v) => v.status === "available" && v.is_active).length;
      const rentedVehicles = vehicles.filter((v) => v.status === "rented" && v.is_active).length;
      const maintenanceVehicles = vehicles.filter((v) => v.status === "maintenance" && v.is_active).length;

      // Fetch fines for branch vehicles
      const vehicleIds = vehicles.map(v => v.id);
      const { data: fines } = vehicleIds.length > 0 
        ? await supabase.from("fines").select("status").in("vehicle_id", vehicleIds)
        : { data: [] };
      
      const totalFines = fines?.length || 0;
      const pendingFines = fines?.filter((f) => f.status === "pending" || f.status === "overdue").length || 0;
      const activeBranches = branchesResult.data?.filter((b) => b.is_active).length || 0;
      const totalUsers = profilesResult.data?.filter((p) => p.is_active).length || 0;

      setStats({
        totalVehicles,
        availableVehicles,
        rentedVehicles,
        maintenanceVehicles,
        totalFines,
        pendingFines,
        activeBranches,
        totalUsers,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({
    title,
    value,
    icon: Icon,
    trend,
    trendValue,
    color,
    bgGradient,
  }: {
    title: string;
    value: number | string;
    icon: any;
    trend?: "up" | "down";
    trendValue?: string;
    color: string;
    bgGradient: string;
  }) => (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
      <div
        className={`absolute inset-0 opacity-5 ${bgGradient}`}
        style={{ background: bgGradient }}
      />
      <div className="relative p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>
            <h3 className="text-3xl font-bold tracking-tight">{value}</h3>
            {trendValue && (
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp
                  className={`h-4 w-4 ${
                    trend === "up" ? "text-success" : "text-destructive"
                  }`}
                />
                <span
                  className={
                    trend === "up" ? "text-success" : "text-destructive"
                  }
                >
                  {trendValue}
                </span>
                <span className="text-muted-foreground">vs last month</span>
              </div>
            )}
          </div>
          <div
            className={`p-3 rounded-xl ${color} bg-opacity-10 group-hover:scale-110 transition-transform`}
          >
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
        </div>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-2">
            Welcome back! Here's what's happening with your fleet today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button size="lg" className="shadow-lg">
            <ArrowUpRight className="mr-2 h-4 w-4" />
            View Reports
          </Button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Fleet"
          value={stats.totalVehicles}
          icon={Car}
          trend="up"
          trendValue="+12%"
          color="text-primary"
          bgGradient="linear-gradient(135deg, hsl(221 83% 53% / 0.1) 0%, hsl(265 80% 60% / 0.1) 100%)"
        />
        <StatCard
          title="Available Now"
          value={stats.availableVehicles}
          icon={CheckCircle}
          color="text-success"
          bgGradient="linear-gradient(135deg, hsl(142 76% 36% / 0.1) 0%, hsl(142 76% 46% / 0.1) 100%)"
        />
        <StatCard
          title="Currently Rented"
          value={stats.rentedVehicles}
          icon={Clock}
          trend="up"
          trendValue="+8%"
          color="text-accent"
          bgGradient="linear-gradient(135deg, hsl(265 80% 60% / 0.1) 0%, hsl(280 80% 65% / 0.1) 100%)"
        />
        <StatCard
          title="In Maintenance"
          value={stats.maintenanceVehicles}
          icon={Wrench}
          color="text-warning"
          bgGradient="linear-gradient(135deg, hsl(32 95% 44% / 0.1) 0%, hsl(32 95% 54% / 0.1) 100%)"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">UAE Fines</h3>
            <Badge variant={stats.pendingFines > 0 ? "destructive" : "secondary"}>
              {stats.pendingFines} Pending
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Fines</span>
              <span className="text-2xl font-bold">{stats.totalFines}</span>
            </div>
            {stats.pendingFines > 0 && (
              <div className="flex items-center gap-2 text-sm text-destructive mt-2">
                <AlertCircle className="h-4 w-4" />
                <span>Action required</span>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Active Branches</h3>
            <Badge variant="default">{stats.activeBranches}</Badge>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Locations
              </span>
              <span className="text-2xl font-bold">{stats.activeBranches}</span>
            </div>
          </div>
        </Card>

        <Card className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">System Users</h3>
            <Badge variant="secondary">{stats.totalUsers}</Badge>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Active Users
              </span>
              <span className="text-2xl font-bold">{stats.totalUsers}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Fleet Status Overview */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Fleet Status Overview</h3>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Available</span>
                <span className="text-sm text-muted-foreground">
                  {stats.totalVehicles > 0
                    ? Math.round(
                        (stats.availableVehicles / stats.totalVehicles) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-success rounded-full transition-all"
                  style={{
                    width: `${
                      stats.totalVehicles > 0
                        ? (stats.availableVehicles / stats.totalVehicles) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Rented</span>
                <span className="text-sm text-muted-foreground">
                  {stats.totalVehicles > 0
                    ? Math.round(
                        (stats.rentedVehicles / stats.totalVehicles) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all"
                  style={{
                    width: `${
                      stats.totalVehicles > 0
                        ? (stats.rentedVehicles / stats.totalVehicles) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Maintenance</span>
                <span className="text-sm text-muted-foreground">
                  {stats.totalVehicles > 0
                    ? Math.round(
                        (stats.maintenanceVehicles / stats.totalVehicles) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-warning rounded-full transition-all"
                  style={{
                    width: `${
                      stats.totalVehicles > 0
                        ? (stats.maintenanceVehicles / stats.totalVehicles) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
