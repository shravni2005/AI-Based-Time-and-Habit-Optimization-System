import { useState, useEffect } from 'react';
import { Loader2, Sparkles, TrendingUp, Moon, Smile, Zap, Activity, CheckCircle2, Circle, Clock, ClipboardList } from 'lucide-react';
import { MoodEntry, UserGoals, Habit } from '../types';

export default function DashboardPage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [logs, setLogs] = useState<MoodEntry[]>([]);
  const [habitsList, setHabitsList] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsRes, habitsRes, goalsRes] = await Promise.all([
          fetch('/api/habits', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/habits-list', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/goals', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        if (logsRes.status === 403 || logsRes.status === 401 || habitsRes.status === 403 || habitsRes.status === 401 || goalsRes.status === 401 || goalsRes.status === 403) {
          console.error('Authentication failed, logging out...');
          onLogout();
          return;
        }

        if (logsRes.ok) {
          setLogs(await logsRes.json());
        }

        if (habitsRes.ok) {
          setHabitsList(await habitsRes.json());
        }

        if (goalsRes.ok) {
          setGoals(await goalsRes.json());
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    if (token) fetchData();
  }, [token, onLogout]);

  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null;
  
  const avgSleep = logs.length > 0 
    ? (logs.reduce((acc, h) => acc + h.sleepHours, 0) / logs.length).toFixed(1)
    : '7.0';

  const moodCounts = logs.reduce((acc: any, h) => {
    acc[h.mood] = (acc[h.mood] || 0) + 1;
    return acc;
  }, {});
  
  const dominantMood = Object.keys(moodCounts).reduce((a, b) => moodCounts[a] > moodCounts[b] ? a : b, 'Neutral');

  const [goals, setGoals] = useState<UserGoals>({
    sleepHours: 8,
    waterIntake: 8,
    exerciseMinutes: 30,
    focusHours: 4,
    readingMinutes: 20,
    meditationMinutes: 10
  });

  const productivityScore = latestLog 
    ? Math.min(100, (latestLog.sleepHours * 8) + ((latestLog.focusHours || 0) * 5) + (latestLog.stressLevel === 'Low' ? 20 : 0))
    : 0;

  const toggleHabit = async (id: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/habits-list/${id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isCompleted: !currentStatus })
      });

      if (response.ok) {
        const habitsRes = await fetch('/api/habits-list', { headers: { 'Authorization': `Bearer ${token}` } });
        if (habitsRes.ok) setHabitsList(await habitsRes.json());
      }
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const getFocusRecommendation = () => {
    if (!latestLog) return "No data yet";
    if (latestLog.sleepHours < 6) return "Late Afternoon (3 PM - 5 PM)";
    if (latestLog.stressLevel === 'High') return "Short bursts (25m Pomodoro)";
    return "Morning Peak (8 AM - 12 PM)";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="animate-spin text-lavender-dark" size={48} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div className="bg-lavender-light p-6 rounded-3xl space-y-4 shadow-sm border border-white/40">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Smile className="text-lavender-dark" size={20} />
          Mood Summary
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Current Mood</p>
            <p className="text-xl font-black text-lavender-dark">{latestLog?.mood || 'No data'}</p>
          </div>
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Dominant This Week</p>
            <p className="text-xl font-black text-lavender-dark">{dominantMood}</p>
          </div>
        </div>
      </div>

      <div className="bg-lavender-light p-6 rounded-3xl space-y-4 shadow-sm border border-white/40">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Moon className="text-lavender-dark" size={20} />
          Sleep Summary
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Last Night</p>
            <p className="text-xl font-black text-lavender-dark">{latestLog?.sleepHours || '0'}h</p>
          </div>
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Goal Progress</p>
            <p className="text-xl font-black text-lavender-dark">{Math.round(((latestLog?.sleepHours || 0) / goals.sleepHours) * 100)}%</p>
          </div>
        </div>
      </div>

      <div className="bg-lavender-light p-6 rounded-3xl space-y-4 shadow-sm border border-white/40">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <TrendingUp className="text-lavender-dark" size={20} />
          Activity Stats
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Exercise Goal</p>
            <p className="text-xl font-black text-lavender-dark">{Math.round(((latestLog?.exerciseMinutes || 0) / goals.exerciseMinutes) * 100)}%</p>
          </div>
          <div className="bg-white/60 p-4 rounded-2xl text-center">
            <p className="text-gray-500 text-[10px] uppercase font-bold">Water Goal</p>
            <p className="text-xl font-black text-lavender-dark">{Math.round(((latestLog?.waterIntake || 0) / goals.waterIntake) * 100)}%</p>
          </div>
        </div>
      </div>

      <div className="bg-lavender-light p-8 rounded-3xl flex flex-col items-center justify-center text-center shadow-sm border border-white/40">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Zap className="text-lavender-dark" size={20} />
          Productivity Score
        </h3>
        <div className="bg-white/60 w-full p-8 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 bg-lavender-dark" style={{ width: `${productivityScore}%` }} />
          <p className="text-5xl font-black text-lavender-dark tracking-tighter">{productivityScore}%</p>
          <p className="font-bold mt-2 text-xs uppercase text-gray-500">Daily Efficiency Index</p>
        </div>
      </div>

      <div className="bg-lavender-light p-8 rounded-3xl flex flex-col items-center justify-center text-center shadow-sm border border-white/40">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Clock className="text-lavender-dark" size={20} />
          Focus Time Recommendation
        </h3>
        <div className="bg-white/60 w-full p-8 rounded-2xl relative overflow-hidden">
          <p className="text-2xl font-black text-lavender-dark tracking-tighter">{getFocusRecommendation()}</p>
          <p className="font-bold mt-2 text-xs uppercase text-gray-500">Optimized for your energy</p>
        </div>
      </div>

      <div className="bg-lavender-light p-6 rounded-3xl space-y-4 shadow-sm border border-white/40">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <ClipboardList className="text-lavender-dark" size={20} />
          Today's Habits
        </h3>
        <div className="space-y-2 max-h-48 overflow-auto pr-2">
          {habitsList.length === 0 ? (
            <p className="text-gray-400 text-sm italic py-4">No habits set for today.</p>
          ) : (
            habitsList.map(habit => (
              <div key={habit.id} className="flex items-center justify-between bg-white/60 p-3 rounded-xl">
                <span className={`text-sm font-medium ${habit.isCompleted ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                  {habit.title}
                </span>
                <button onClick={() => toggleHabit(habit.id, habit.isCompleted)}>
                  {habit.isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300" />
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-lavender-light p-8 rounded-3xl flex flex-col items-center justify-center text-center shadow-sm border border-white/40 lg:col-span-3">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Sparkles className="text-lavender-dark" size={20} />
          AI Insight
        </h3>
        <div className="bg-white/60 w-full p-8 rounded-2xl mb-4 relative">
          <p className="text-gray-700 italic text-sm leading-relaxed">
            {!latestLog 
              ? '"Welcome to HabitAI! Log your first day to unlock personalized AI insights and productivity scores."'
              : latestLog.stressLevel === 'High' 
              ? '"Your stress levels are high today. Analysis suggests a 15-minute meditation session will improve your productivity score by 12%."'
              : latestLog.sleepHours < goals.sleepHours
              ? `"Sleep debt detected. You're ${goals.sleepHours - latestLog.sleepHours}h below your goal. Prioritize an early bedtime tonight."`
              : latestLog.waterIntake < goals.waterIntake
              ? `"You are below your hydration goal of ${goals.waterIntake} glasses. Drinking ${goals.waterIntake - (latestLog.waterIntake || 0)} more glasses could boost your focus."`
              : '"You\'re in a peak performance state. This is the perfect time to tackle your most challenging tasks."'}
          </p>
        </div>
      </div>
      
      <div className="md:col-span-2 lg:col-span-3 rounded-3xl overflow-hidden h-48 relative shadow-sm group">
        <img 
          src="https://picsum.photos/seed/wellness/1200/400" 
          alt="Wellness" 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent flex items-center px-12">
          <div className="text-white">
            <p className="text-xs font-bold tracking-widest uppercase mb-1 opacity-80">Daily Inspiration</p>
            <p className="text-3xl font-black tracking-tight">Stay Focused, Stay Healthy 🌿</p>
          </div>
        </div>
      </div>
    </div>
  );
}
