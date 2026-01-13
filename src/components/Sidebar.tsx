import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gray-100 h-screen p-4">
      <nav className="space-y-4">
        <Link to="/dashboard" className="block text-lg font-medium">
          Dashboard
        </Link>
        <Link to="/vehicles" className="block text-lg font-medium">
          Vehicles
        </Link>
        <Link to="/branches" className="block text-lg font-medium">
          Branches
        </Link>
      </nav>
    </aside>
  );
}
