export default function BranchesPage() {
  const branches = ["SJ", "DB", "AD", "HD"];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Branches</h1>

      <ul className="space-y-2">
        {branches.map((branch) => (
          <li
            key={branch}
            className="p-3 bg-gray-100 rounded-md border text-lg font-medium"
          >
            {branch}
          </li>
        ))}
      </ul>
    </div>
  );
}
