export default function ConfidenceIndicator({ confidence, showLabel = true }) {
  const percentage = Math.round((confidence || 0) * 100);

  const getColorClass = () => {
    if (confidence < 0.4) return "bg-red-500";
    if (confidence < 0.75) return "bg-amber-500";
    if (confidence < 0.9) return "bg-green-500";
    return "bg-emerald-500";
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-500">Confidence</span>
          <span className="text-sm font-bold text-gray-700">{percentage}%</span>
        </div>
      )}
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${getColorClass()}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
