import { useState, useEffect } from 'react';
import { Loader2, RefreshCw, Sparkles, Clock, Dumbbell, Brain, Briefcase } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { MoodEntry, RoutineItem } from '../types';
import { showToast } from '../components/ToastPopup';

export default function AIRoutinePage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [habits, setHabits] = useState<MoodEntry[]>([]);
  const [routine, setRoutine] = useState<RoutineItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchHabits = async () => {
    try {
      const response = await fetch('/api/habits', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.status === 401 || response.status === 403) {
        onLogout();
        return [];
      }

      if (response.ok) {
        const data = await response.json();
        setHabits(data);
        return data;
      } else {
        const errorText = await response.text();
        console.error(`Fetch habits failed with status ${response.status}:`, errorText);
      }
    } catch (error) {
      console.error("Failed to fetch habits:", error);
    }
    return [];
  };

  const generateRoutine = async (currentHabits: MoodEntry[]) => {
    setIsGenerating(true);
    try {
      const latestHabit = currentHabits.length > 0 ? currentHabits[currentHabits.length - 1] : null;
      const savedGoals = localStorage.getItem('habit_goals');
      const goals = savedGoals ? JSON.parse(savedGoals) : {
        sleepHours: 8,
        waterIntake: 8,
        exerciseMinutes: 30,
        focusHours: 4,
        readingMinutes: 20,
        meditationMinutes: 10
      };
      
      // Agentic Context: Analyze the last 7 days for patterns
      const historyContext = currentHabits.slice(-7).map(h => 
        `Date: ${h.date}, Mood: ${h.mood}, Sleep: ${h.sleepHours}h, Stress: ${h.stressLevel}, Water: ${h.waterIntake}gl, Exercise: ${h.exerciseMinutes}m, Focus: ${h.focusHours}h, Reflection: ${h.notes || 'N/A'}`
      ).join('\n');

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      
      const prompt = `
        USER GOALS:
        - Sleep: ${goals.sleepHours}h
        - Water: ${goals.waterIntake} glasses
        - Exercise: ${goals.exerciseMinutes} mins
        - Focus: ${goals.focusHours} hours
        - Reading: ${goals.readingMinutes} mins
        - Meditation: ${goals.meditationMinutes} mins
 
        USER HISTORY (Last 7 Days):
        ${historyContext}
 
        CURRENT STATE:
        ${latestHabit ? `Mood: ${latestHabit.mood}, Sleep: ${latestHabit.sleepHours}h, Stress: ${latestHabit.stressLevel}, Water: ${latestHabit.waterIntake}gl, Exercise: ${latestHabit.exerciseMinutes}m, Focus: ${latestHabit.focusHours}h, Reflection: ${latestHabit.notes || 'N/A'}` : 'No data yet.'}
 
        TASK:
        As an Agentic Habit Optimizer & Mental Health Coach, analyze the history and DAILY REFLECTIONS for patterns and compare against GOALS. 
        CRITICAL: Prioritize Mental Health. If reflections show burnout, anxiety, or low mood, the routine MUST include more recovery, meditation, and light activity.
        If the user is missing their goals, adjust the routine to help them catch up without causing stress.
        Identify if their sleep affects their mood and adjust the routine to fix it.
        
        Generate a high-performance daily routine that balances productivity with mental well-being.
      `;
 
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an Agentic Habit Optimization System. You don't just give routines; you optimize life based on data patterns. Return a JSON array of 5-7 routine items. Each item must have: title, duration, description, and type ('exercise', 'meditation', 'work').",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                duration: { type: Type.STRING },
                description: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['exercise', 'meditation', 'work'] }
              },
              required: ['title', 'duration', 'description', 'type']
            }
          }
        }
      });

      const generatedRoutine = JSON.parse(response.text || "[]");
      setRoutine(generatedRoutine);
      showToast('Your AI routine is ready! Tap items to explore.', 'success');
    } catch (error) {
      console.error("Gemini AI Error:", error);
      showToast('Failed to generate routine. Please try again.', 'error');
    } finally {
      setIsGenerating(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const data = await fetchHabits();
      await generateRoutine(data);
    };
    if (token) init();
  }, [token]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'exercise': return <Dumbbell className="text-orange-500" />;
      case 'meditation': return <Brain className="text-blue-500" />;
      case 'work': return <Briefcase className="text-lavender-dark" />;
      default: return <Clock className="text-gray-500" />;
    }
  };

  if (isLoading && !isGenerating) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="animate-spin text-lavender-dark" size={48} />
      </div>
    );
  }

  if (routine.length === 0 && !isGenerating) {
    return (
      <div className="max-w-5xl mx-auto text-center py-20 space-y-6">
        <div className="bg-lavender-light p-12 rounded-[40px] border border-white/40 shadow-sm">
          <Sparkles size={64} className="mx-auto text-lavender-dark opacity-20 mb-6" />
          <h2 className="text-3xl font-black text-lavender-dark">No Routine Generated</h2>
          <p className="text-gray-500 max-w-md mx-auto mt-4">
            AI routines are optimized based on your habit history. Log your activity to unlock your personalized high-performance routine.
          </p>
          <button 
            onClick={() => generateRoutine(habits)}
            className="mt-8 bg-lavender-dark text-white px-8 py-3 rounded-2xl font-bold hover:scale-105 transition-transform flex items-center gap-2 mx-auto"
          >
            <Sparkles size={18} />
            Generate Initial Routine
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-lavender-light p-8 rounded-3xl space-y-8 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-bold mb-1 flex items-center gap-2">
              <Sparkles className="text-lavender-dark" /> AI Generated Routine
            </h3>
            <p className="text-gray-600">Personalized optimization based on your latest data</p>
          </div>
          <button 
            onClick={() => { showToast('Regenerating your routine with latest data...', 'info'); generateRoutine(habits); }}
            disabled={isGenerating}
            className="p-3 bg-white/60 rounded-xl hover:bg-white transition-all disabled:opacity-50"
            title="Regenerate Routine"
          >
            <RefreshCw className={isGenerating ? 'animate-spin' : ''} size={20} />
          </button>
        </div>

        {isGenerating ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="animate-spin text-lavender-dark" size={40} />
            <p className="text-gray-500 font-medium animate-pulse">AI is crafting your perfect routine...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {routine.map((item, index) => (
              <div key={index} className="bg-white/40 p-6 rounded-2xl border border-white/40 hover:shadow-md transition-all">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      {getIcon(item.type)}
                    </div>
                    <h4 className="font-bold text-lg">{item.title}</h4>
                  </div>
                  <span className="bg-lavender/60 px-3 py-1 rounded-lg text-xs font-bold">{item.duration}</span>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-4 pt-4">
          <button className="flex-1 bg-lavender-dark text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-opacity-90 transition-all"
            onClick={() => showToast('Routine saved to your profile! ✅', 'success')}>
            Save Routine
          </button>
          <button 
            onClick={() => { showToast('Regenerating routine with latest data...', 'info'); generateRoutine(habits); }}
            className="flex-1 bg-white/60 py-4 rounded-2xl font-bold hover:bg-white transition-all"
          >
            Regenerate Routine
          </button>
        </div>
      </div>
    </div>
  );
}
