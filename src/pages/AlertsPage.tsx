import { useState, useEffect } from 'react';
import { Loader2, Bell, CheckCircle, Clock, Sparkles } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { Alert, MoodEntry, Habit } from '../types';
import { showToast } from '../components/ToastPopup';

export default function AlertsPage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('All');

  const fetchData = async () => {
    try {
      const [logsRes, habitsRes] = await Promise.all([
        fetch('/api/habits', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/habits-list', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (logsRes.status === 401 || logsRes.status === 403 || habitsRes.status === 401 || habitsRes.status === 403) {
        onLogout();
        return { logs: [], habits: [] };
      }

      if (!logsRes.ok) {
        const errorText = await logsRes.text();
        console.error(`Fetch logs failed with status ${logsRes.status}:`, errorText);
      }
      if (!habitsRes.ok) {
        const errorText = await habitsRes.text();
        console.error(`Fetch habits failed with status ${habitsRes.status}:`, errorText);
      }
      
      const logs = logsRes.ok ? await logsRes.json() : [];
      const habits = habitsRes.ok ? await habitsRes.json() : [];
      return { logs, habits };
    } catch (error) {
      console.error("Failed to fetch data:", error);
    }
    return { logs: [], habits: [] };
  };

  const generateAlerts = async (logs: MoodEntry[], habits: Habit[]) => {
    setIsGenerating(true);
    try {
      const goalsRes = await fetch('/api/goals', { headers: { 'Authorization': `Bearer ${token}` } });
      if (goalsRes.status === 401 || goalsRes.status === 403) {
        onLogout();
        return;
      }
      const goals = goalsRes.ok ? await goalsRes.json() : {
        sleepHours: 8,
        waterIntake: 8,
        exerciseMinutes: 30,
        focusHours: 4,
        readingMinutes: 20,
        meditationMinutes: 10
      };

      const latestLogs = logs.slice(-3).map(h => 
        `Mood: ${h.mood}, Sleep: ${h.sleepHours}h, Stress: ${h.stressLevel}, Water: ${h.waterIntake}gl, Exercise: ${h.exerciseMinutes}m, Focus: ${h.focusHours}h`
      ).join('\n');

      const pendingHabits = habits.filter(h => !h.isCompleted).map(h => h.title).join(', ');

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const prompt = `
        USER GOALS:
        - Sleep: ${goals.sleepHours}h
        - Water: ${goals.waterIntake} glasses
        - Exercise: ${goals.exerciseMinutes} mins
        - Focus: ${goals.focusHours} hours

        USER HISTORY (Last 3 Days):
        ${latestLogs}

        PENDING HABITS FOR TODAY:
        ${pendingHabits || 'None'}

        TASK:
        As the HabitAI Mental Health & Performance Engine, generate 3-5 actionable AI alerts for today.
        CRITICAL: Analyze the PENDING HABITS and create reminders for them.
        Compare history against GOALS. If they are falling behind, create an urgent alert.
        If they are doing well, create a motivational alert.
        Each alert must have: id, title, time (e.g. 10:00 AM), description, and status ('pending').
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are the HabitAI Notification Engine. Generate timely, actionable alerts. Each alert must have: id, title, time (e.g. 10:00 AM), description, and status ('pending').",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                time: { type: Type.STRING },
                description: { type: Type.STRING },
                status: { type: Type.STRING, enum: ['pending', 'completed'] }
              },
              required: ['id', 'title', 'time', 'description', 'status']
            }
          }
        }
      });

      const data = JSON.parse(response.text || "[]");
      setAlerts(data);
      showToast(`${data.length} AI alerts generated for today!`, 'success');
    } catch (error) {
      console.error("Alert Generation Error:", error);
      showToast('Failed to generate alerts. Please try again.', 'error');
    } finally {
      setIsGenerating(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const { logs, habits } = await fetchData();
      await generateAlerts(logs, habits);
    };
    if (token) init();
  }, [token]);

  const toggleStatus = (id: string) => {
    setAlerts(prev => prev.map(a => {
      if (a.id !== id) return a;
      const next = a.status === 'pending' ? 'completed' : 'pending';
      showToast(next === 'completed' ? 'Alert marked as done! ✅' : 'Alert marked as pending.', next === 'completed' ? 'success' : 'info');
      return { ...a, status: next };
    }));
  };

  const filteredAlerts = alerts.filter(a => {
    if (filter === 'All') return true;
    if (filter === 'Pending') return a.status === 'pending';
    if (filter === 'Completed') return a.status === 'completed';
    return true;
  });

  if (isLoading && !isGenerating) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="animate-spin text-lavender-dark" size={48} />
      </div>
    );
  }

  if (alerts.length === 0 && !isGenerating) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20 space-y-6">
        <div className="bg-lavender-light p-12 rounded-[40px] border border-white/40 shadow-sm">
          <Bell size={64} className="mx-auto text-lavender-dark opacity-20 mb-6" />
          <h2 className="text-3xl font-black text-lavender-dark">No Alerts Yet</h2>
          <p className="text-gray-500 max-w-md mx-auto mt-4">
            AI alerts are generated based on your daily logs and habits. Log your activity to receive personalized notifications.
          </p>
          <button 
            onClick={() => fetchData().then(({ logs, habits }) => generateAlerts(logs, habits))}
            className="mt-8 bg-lavender-dark text-white px-8 py-3 rounded-2xl font-bold hover:scale-105 transition-transform flex items-center gap-2 mx-auto"
          >
            <Sparkles size={18} />
            Generate Initial Alerts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          {['All', 'Pending', 'Completed'].map(f => (
            <button 
              key={f} 
              onClick={() => setFilter(f as any)}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${filter === f ? 'bg-lavender-dark text-white' : 'bg-lavender-light text-gray-600 hover:bg-lavender'}`}
            >
              {f}
            </button>
          ))}
        </div>
        <button 
          onClick={() => fetchData().then(({ logs, habits }) => generateAlerts(logs, habits))}
          disabled={isGenerating}
          className="flex items-center gap-2 bg-white/60 px-4 py-2 rounded-xl text-sm font-bold hover:bg-white transition-all disabled:opacity-50"
        >
          <Sparkles size={16} className={isGenerating ? 'animate-spin' : ''} />
          AI Refresh
        </button>
      </div>

      {isGenerating ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="animate-spin text-lavender-dark" size={40} />
          <p className="text-gray-500 font-medium animate-pulse">AI is analyzing your habits for today's alerts...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map(alert => (
            <div key={alert.id} className={`bg-lavender-light p-6 rounded-3xl relative overflow-hidden transition-all ${alert.status === 'completed' ? 'opacity-60 grayscale' : ''}`}>
              <div className={`absolute top-4 right-6 px-3 py-1 rounded-lg text-[10px] font-black tracking-widest ${alert.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-white/60 text-gray-500'}`}>
                {alert.status.toUpperCase()}
              </div>
              <h4 className="text-xl font-bold mb-1 flex items-center gap-2">
                <Bell size={18} className="text-lavender-dark" />
                {alert.title}
              </h4>
              <p className="text-xs text-gray-500 mb-4 flex items-center gap-1">
                <Clock size={12} /> Scheduled for: {alert.time}
              </p>
              <div className="bg-lavender/60 p-4 rounded-2xl mb-4 text-sm leading-relaxed">
                {alert.description}
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => toggleStatus(alert.id)}
                  className={`px-6 py-2 rounded-xl text-sm font-bold shadow-md transition-all flex items-center gap-2 ${alert.status === 'completed' ? 'bg-green-600 text-white' : 'bg-lavender-dark text-white'}`}
                >
                  {alert.status === 'completed' ? <CheckCircle size={16} /> : null}
                  {alert.status === 'completed' ? 'Done' : 'Mark Done'}
                </button>
                <button className="bg-white/60 px-6 py-2 rounded-xl text-sm font-bold hover:bg-white"
                  onClick={() => showToast('Alert snoozed for 30 minutes. ⏰', 'info')}>
                  Snooze
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
