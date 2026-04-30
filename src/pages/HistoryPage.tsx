import { useState, useEffect } from 'react';
import { TrendingUp, Moon, ClipboardList, CheckCircle2, Clock, Activity, Loader2, Sparkles, BrainCircuit, Target } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { MoodEntry, Habit } from '../types';

export default function HistoryPage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [logs, setLogs] = useState<MoodEntry[]>([]);
  const [habitsList, setHabitsList] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fetchData = async () => {
    try {
      const [logsRes, habitsRes] = await Promise.all([
        fetch('/api/habits', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/habits-list', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (logsRes.status === 401 || logsRes.status === 403 || habitsRes.status === 401 || habitsRes.status === 403) {
        onLogout();
        return;
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData);
      } else {
        const errorText = await logsRes.text();
        console.error(`Fetch logs failed with status ${logsRes.status}:`, errorText);
      }
      if (habitsRes.ok) {
        const habitsData = await habitsRes.json();
        setHabitsList(habitsData);
      } else {
        const errorText = await habitsRes.text();
        console.error(`Fetch habits list failed with status ${habitsRes.status}:`, errorText);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeTrends = async (logsData: MoodEntry[], habitsData: Habit[]) => {
    if (logsData.length < 3) {
      setAiAnalysis("Log at least 3 days of data to unlock deep AI trend analysis.");
      return;
    }
    setIsAnalyzing(true);
    try {
      const logsContext = logsData.slice(-14).map(h => 
        `Date: ${h.date}, Mood: ${h.mood}, Sleep: ${h.sleepHours}h, Stress: ${h.stressLevel}, Water: ${h.waterIntake}gl, Exercise: ${h.exerciseMinutes}m, Focus: ${h.focusHours}h`
      ).join('\n');

      const habitsContext = habitsData.map(h => 
        `Habit: ${h.title}, Category: ${h.category}, Streak: ${h.streak}, Completed: ${h.isCompleted}`
      ).join('\n');

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: `Analyze these habit trends and daily logs for the last 14 days. Provide a concise, high-impact summary of patterns, mental health risks, and optimization tips.
        
        DAILY LOGS:
        ${logsContext}
        
        CURRENT HABIT STATUS:
        ${habitsContext}`,
        config: {
          systemInstruction: "You are the HabitAI Performance Coach. Analyze the user's data. Identify correlations between habits, sleep, and mood. Provide 3 bullet points: 1. Weekly Performance Summary, 2. Productivity Bottlenecks, 3. Next Week's Strategy. Keep it under 150 words."
        }
      });
      setAiAnalysis(response.text || "Analysis unavailable.");
    } catch (error) {
      console.error("AI Analysis Error:", error);
      setAiAnalysis("Failed to generate AI analysis. Please check your connection.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchData();
    };
    if (token) init();
  }, [token]);

  useEffect(() => {
    if (logs.length > 0) {
      analyzeTrends(logs, habitsList);
    }
  }, [logs, habitsList]);

  const moodToScore = (mood: string) => {
    switch (mood) {
      case 'Happy': return 5;
      case 'Neutral': return 3;
      case 'Stressed': return 2;
      case 'Sad': return 1;
      case 'Anxious': return 2;
      default: return 3;
    }
  };

  const chartData = logs.length > 0 ? logs.map(h => ({
    date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    moodScore: moodToScore(h.mood),
    sleep: h.sleepHours,
    water: h.waterIntake || 0,
    exercise: h.exerciseMinutes || 0,
    focus: h.focusHours || 0,
    mood: h.mood
  })).slice(-7) : [];

  const stats = {
    totalEntries: logs.length,
    avgSleep: logs.length > 0 ? (logs.reduce((acc, h) => acc + h.sleepHours, 0) / logs.length).toFixed(1) : 0,
    avgWater: logs.length > 0 ? (logs.reduce((acc, h) => acc + (h.waterIntake || 0), 0) / logs.length).toFixed(1) : 0,
    avgExercise: logs.length > 0 ? (logs.reduce((acc, h) => acc + (h.exerciseMinutes || 0), 0) / logs.length).toFixed(0) : 0,
    minSleep: logs.length > 0 ? Math.min(...logs.map(h => h.sleepHours)) : 0,
    maxSleep: logs.length > 0 ? Math.max(...logs.map(h => h.sleepHours)) : 0,
    habitCompletion: habitsList.length > 0 ? Math.round((habitsList.filter(h => h.isCompleted).length / habitsList.length) * 100) : 0
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="animate-spin text-lavender-dark" size={48} />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20 space-y-6">
        <div className="bg-lavender-light p-12 rounded-[40px] border border-white/40 shadow-sm">
          <Activity size={64} className="mx-auto text-lavender-dark opacity-20 mb-6" />
          <h2 className="text-3xl font-black text-lavender-dark">No History Yet</h2>
          <p className="text-gray-500 max-w-md mx-auto mt-4">
            Your journey to optimization starts with your first log. Head over to the Daily Log page to begin tracking your habits.
          </p>
          <button 
            onClick={() => window.location.hash = '#daily-log'}
            className="mt-8 bg-lavender-dark text-white px-8 py-3 rounded-2xl font-bold hover:scale-105 transition-transform"
          >
            Log Your First Day
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="bg-lavender-light p-8 rounded-3xl shadow-sm border border-white/40">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <BrainCircuit className="text-lavender-dark" /> AI Trend Analysis
          </h3>
          <button 
            onClick={() => analyzeTrends(logs, habitsList)}
            disabled={isAnalyzing}
            className="flex items-center gap-2 bg-white/60 px-4 py-2 rounded-xl text-xs font-bold hover:bg-white transition-all disabled:opacity-50"
          >
            <Sparkles size={14} className={isAnalyzing ? 'animate-spin' : ''} />
            Re-Analyze
          </button>
        </div>
        <div className="bg-white/60 p-6 rounded-2xl border border-white/40 min-h-[100px] flex items-center justify-center">
          {isAnalyzing ? (
            <div className="flex items-center gap-3 text-gray-500">
              <Loader2 className="animate-spin" size={20} />
              <p className="text-sm font-medium">AI is crunching your data...</p>
            </div>
          ) : (
            <div className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
              {aiAnalysis}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-lavender-light p-8 rounded-3xl shadow-sm border border-white/40">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <TrendingUp className="text-lavender-dark" /> Mood & Focus Trend
          </h3>
          <div className="h-64 bg-white/40 rounded-2xl p-4 border border-white/40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis hide domain={[0, 10]} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="moodScore" 
                  stroke="#8b5cf6" 
                  strokeWidth={3} 
                  dot={{ r: 6, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }}
                  name="Mood"
                />
                <Line 
                  type="monotone" 
                  dataKey="focus" 
                  stroke="#10b981" 
                  strokeWidth={3} 
                  dot={{ r: 6, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                  name="Focus (Hrs)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-lavender-light p-8 rounded-3xl shadow-sm border border-white/40">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Moon className="text-lavender-dark" /> Sleep & Exercise
          </h3>
          <div className="h-64 bg-white/40 rounded-2xl p-4 border border-white/40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(139, 92, 246, 0.05)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="sleep" radius={[6, 6, 0, 0]} name="Sleep (Hrs)" fill="#8b5cf6" />
                <Bar dataKey="exercise" radius={[6, 6, 0, 0]} name="Exercise (Min)" fill="#c4b5fd" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-lavender-light p-8 rounded-3xl shadow-sm border border-white/40">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <Activity className="text-lavender-dark" /> Habit Averages
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Avg Sleep', value: `${stats.avgSleep}h`, icon: Moon },
            { label: 'Habit Success', value: `${stats.habitCompletion}%`, icon: Target },
            { label: 'Avg Exercise', value: `${stats.avgExercise}m`, icon: TrendingUp },
            { label: 'Total Logs', value: stats.totalEntries, icon: ClipboardList },
          ].map(stat => (
            <div key={stat.label} className="bg-white/40 p-6 rounded-2xl text-center hover:bg-white transition-all">
              <stat.icon size={24} className="mx-auto mb-3 text-lavender-dark" />
              <p className="text-3xl font-black">{stat.value}</p>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
