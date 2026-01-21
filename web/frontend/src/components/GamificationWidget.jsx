import { useState, useEffect } from "react";
import { getGamificationStats } from "../services/api";

// Assuming we might move the API call logic to service if not already there, 
// but sticking to existing pattern of fetch in component if that's what's used,
// OR simplifying if I can see api.js. 
// For now, I'll keep the fetch logic but style it.
// Actually, the previous file imported `getStudentContext` from service but did raw fetch here.
// I will keep the raw fetch to minimize logic changes, but I should use the API_BASE_URL constant if I can.
// I'll make it self-contained.

const API_BASE_URL = "http://localhost:8000/api";

export default function GamificationWidget({ studentId }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadGamificationStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(loadGamificationStats, 30000);
    return () => clearInterval(interval);
  }, [studentId]);

  async function loadGamificationStats() {
    try {
      setError(null);
      const response = await fetch(
        `${API_BASE_URL}/gamification/stats/${studentId}`
      );
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to load gamification stats:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-center text-sm">
        Error: {error}
      </div>
    );
  }

  if (loading || !stats) {
    return (
      <div className="p-8 text-center text-gray-500 animate-pulse">
        Loading progress...
      </div>
    );
  }

  const xpToNextLevel = ((stats.level * 100) - stats.total_xp) + ((stats.level - 1) * 100);
  const xpProgress = (stats.total_xp - ((stats.level - 1) * 100)) / (stats.level * 100 - ((stats.level - 1) * 100));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-8 animate-in fade-in duration-500">
      {/* Level & XP Section */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center justify-center w-16 h-16 bg-gradient-to-br from-brand-500 to-indigo-600 rounded-2xl text-white shadow-lg shadow-brand-200">
            <span className="text-2xl font-bold leading-none">{stats.level}</span>
            <span className="text-[10px] font-medium uppercase tracking-wider opacity-90">Level</span>
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex justify-between items-end">
              <h3 className="text-sm font-semibold text-gray-700">Progress to Next Level</h3>
              <span className="text-xs font-medium text-gray-500">
                {Math.max(0, Math.ceil(xpToNextLevel))} XP remaining
              </span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand-500 to-indigo-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${Math.min(xpProgress * 100, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>Level {stats.level}</span>
              <span>Level {stats.level + 1}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center py-3 px-4 bg-gray-50 rounded-xl border border-gray-100">
          <span className="text-sm font-medium text-gray-600">Total Experience</span>
          <span className="text-lg font-bold text-gray-900">{stats.total_xp.toLocaleString()} XP</span>
        </div>
      </div>

      {/* Streaks Section */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-orange-50/50 border border-orange-100 rounded-xl flex items-center gap-3">
          <span className="text-2xl">🔥</span>
          <div>
            <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Current Streak</p>
            <p className="text-xl font-bold text-gray-900">{stats.current_streak} days</p>
          </div>
        </div>

        <div className="p-4 bg-yellow-50/50 border border-yellow-100 rounded-xl flex items-center gap-3">
          <span className="text-2xl">⚡</span>
          <div>
            <p className="text-xs font-semibold text-yellow-700 uppercase tracking-wide">Best Streak</p>
            <p className="text-xl font-bold text-gray-900">{stats.longest_streak} days</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { icon: "📚", value: stats.concepts_learned, label: "Learned" },
          { icon: "✅", value: stats.concepts_mastered, label: "Mastered" },
          { icon: "📝", value: stats.quizzes_taken, label: "Quizzes" },
          { icon: "💯", value: stats.perfect_quizzes, label: "Perfect" },
        ].map((stat, idx) => (
          <div key={idx} className="flex flex-col items-center p-3 text-center bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
            <span className="text-xl mb-1">{stat.icon}</span>
            <p className="text-lg font-bold text-gray-900 leading-none">{stat.value}</p>
            <p className="text-[10px] text-gray-500 mt-1 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Badges Section */}
      {stats.badges_earned.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <span>🏆</span> Achievements Unlocked
          </h4>
          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {stats.badges_earned.map((badge) => (
              <div
                key={badge.id}
                className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all hover:scale-105 ${badge.rarity === 'legendary' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                    badge.rarity === 'rare' ? 'bg-purple-50 border-purple-200 text-purple-800' :
                      'bg-blue-50 border-brand-200 text-brand-800'
                  }`}
                title={badge.description}
              >
                <span className="text-lg">{badge.icon}</span>
                <span className="truncate">{badge.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Motivation Message */}
      <div className="text-center py-2 px-4 bg-gradient-to-r from-brand-50 to-indigo-50 rounded-lg text-sm font-medium text-brand-700">
        {stats.current_streak === 0 && (
          <p>🚀 Start a learning streak today!</p>
        )}
        {stats.current_streak > 0 && stats.current_streak < 7 && (
          <p>🔥 Keep it up! {7 - stats.current_streak} more days to unlock "Week Warrior"</p>
        )}
        {stats.current_streak >= 7 && stats.current_streak < 30 && (
          <p>⚡ Amazing! {30 - stats.current_streak} more days for "Streak Master"</p>
        )}
        {stats.current_streak >= 30 && (
          <p>👑 You're a legend! Keep maintaining your streak!</p>
        )}
      </div>
    </div>
  );
}
