import { useState, useEffect } from "react";
import { supabase } from "../integrations/supabase/client";

import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";

import {
  Car,
  CheckCircle,
  Clock,
  Wrench,
} from "lucide-react";

export default function DashboardPage() {
  const branches = ["SJ", "DB", "AD", "HD"];
  const [selectedBranch, setSelectedBranch] = useState(branches[0]);

  const [stats, setStats] = useState({
    totalVehicles: 0,
    availableVehicles: 0,
    rentedVehicles: 0,
    maintenanceVehicles: 0,
  });

  const [harFiles, setHarFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedBranch]);

  const fetchDashboardData = async () => {
    setLoading(true);
    await Promise.all([fetchStats(), fetchHarFiles()]);
    setLoading(false);
  };

  const fetchStats = async () => {
    const { data: vehicles = [] } = await supabase
      .from("vehicles")
      .select("status, is_active, branch_code")
      .eq("branch_code", selectedBranch);

    const totalVehicles = vehicles.filter(v => v.is_active).length;
    const availableVehicles = vehicles.filter(v => v.status === "available").length;
    const rentedVehicles = vehicles.filter(v => v.status === "rented").length;
    const maintenanceVehicles = vehicles.filter(v => v.status === "maintenance").length;

    setStats({ totalVehicles, availableVehicles, rentedVehicles, maintenanceVehicles });
  };

  const fetchHarFiles = async () => {
    const { data, error } = await supabase.storage
      .from("data")
      .list("", { limit: 100 });

    if (error) {
      console.error(error.message);
      return;
    }

    const filtered = data
      .filter(file => file.name.toLowerCase().endsWith(".har"))
      .filter(file => file.name.toLowerCase().includes(selectedBranch.toLowerCase()));

    const urls = filtered.map(file =>
      supabase.storage.from("data").getPublicUrl(file.name).data.publicUrl
    );

    setHarFiles(urls);
  };

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <Card className="p-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-muted-foreground text-sm">{title}</p>
          <h3 className="text-xl font-bold">{value}</h3>
        </div>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
    </Card>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Branch overview: {selectedBranch}
          </p>
        </div>

        <div className="space-x-2">
          {branches.map(branch => (
            <Button
              key={branch}
              variant={selectedBranch === branch ? "default" : "outline"}
              onClick={() => setSelectedBranch(branch)}
            >
              {branch}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Fleet" value={stats.totalVehicles} icon={Car} color="text-primary" />
            <StatCard title="Available" value={stats.availableVehicles} icon={CheckCircle} color="text-green-600" />
            <StatCard title="Rented" value={stats.rentedVehicles} icon={Clock} color="text-purple-600" />
            <StatCard title="Maintenance" value={stats.maintenanceVehicles} icon={Wrench} color="text-yellow-600" />
          </div>

          <Card className="p-4">
            <h2 className="text-lg font-semibold mb-3">HAR Files - {selectedBranch}</h2>

            {harFiles.length === 0 ? (
              <p className="text-muted-foreground">No HAR files for this branch.</p>
            ) : (
              <ul className="space-y-1">
                {harFiles.map((url, i) => (
                  <li key={i}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 underline"
                    >
                      {url.split("/").pop()}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
