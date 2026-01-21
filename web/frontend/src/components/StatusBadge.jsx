export default function StatusBadge({ status }) {
  const statusConfig = {
    new: { label: "New", className: "bg-gray-100 text-gray-600 border-gray-200" },
    weak: { label: "Needs Practice", className: "bg-red-50 text-red-600 border-red-100" },
    learning: { label: "Learning", className: "bg-amber-50 text-amber-600 border-amber-100" },
    stable: { label: "Well Known", className: "bg-green-50 text-green-600 border-green-100" },
    archived: { label: "Mastered", className: "bg-emerald-50 text-emerald-600 border-emerald-100" }
  };

  const config = statusConfig[status] || statusConfig.new;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.className}`}
    >
      {config.label}
    </span>
  );
}
