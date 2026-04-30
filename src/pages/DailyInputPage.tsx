import { useState } from 'react';
import { Loader2, CheckCircle, Calendar, Droplets, Dumbbell, Brain, BookOpen, Wind, MessageSquare } from 'lucide-react';
import { showToast } from '../components/ToastPopup';

export default function DailyInputPage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [mood, setMood] = useState('Neutral');
  const [sleep, setSleep] = useState(8);
  const [stress, setStress] = useState(50);
  const [water, setWater] = useState(0);
  const [exercise, setExercise] = useState(0);
  const [focus, setFocus] = useState(0);
  const [reading, setReading] = useState(0);
  const [meditation, setMeditation] = useState(0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setIsSuccess(false);
    
    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          mood,
          sleepHours: sleep,
          stressLevel: stress > 70 ? 'High' : stress > 30 ? 'Medium' : 'Low',
          waterIntake: water,
          exerciseMinutes: exercise,
          focusHours: focus,
          readingMinutes: reading,
          meditationMinutes: meditation,
          notes,
          date: new Date(date).toISOString()
        })
      });

      if (response.status === 401 || response.status === 403) {
        onLogout();
        return;
      }

      if (response.ok) {
        setIsSuccess(true);
        showToast('Daily log saved successfully! Keep it up! 🎉', 'success');
        // Reset form state
        setMood('Neutral');
        setSleep(8);
        setStress(50);
        setWater(0);
        setExercise(0);
        setFocus(0);
        setReading(0);
        setMeditation(0);
        setNotes('');
        setDate(new Date().toISOString().split('T')[0]);
        
        setTimeout(() => setIsSuccess(false), 3000);
      } else {
        const errorText = await response.text();
        console.error(`Log failed with status ${response.status}:`, errorText);
      }
    } catch (error) {
      console.error("Failed to save habit:", error);
      showToast('Failed to save your log. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-lavender-dark tracking-tight">Daily Habit Log</h2>
          <p className="text-gray-500 font-medium">Capture your day to optimize your future self.</p>
        </div>
        <div className="flex items-center gap-3 bg-lavender-light p-3 rounded-2xl border border-white/40 shadow-sm">
          <Calendar size={20} className="text-lavender-dark" />
          <input 
            type="date" 
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-transparent font-bold outline-none text-lavender-dark cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Mood Selection */}
        <div className="bg-lavender-light p-6 rounded-3xl shadow-sm border border-white/40 md:col-span-2">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Brain size={16} /> Mood Selection
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {['Happy', 'Neutral', 'Stressed', 'Sad', 'Anxious'].map(m => (
              <button 
                key={m} 
                onClick={() => setMood(m)}
                className={`py-4 rounded-2xl transition-all font-black text-sm ${mood === m ? 'bg-lavender-dark text-white shadow-lg scale-105' : 'bg-white/60 hover:bg-white text-lavender-dark/60'}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Sleep & Stress */}
        <div className="bg-lavender-light p-6 rounded-3xl shadow-sm border border-white/40">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Calendar size={16} /> Sleep & Stress
          </h3>
          <div className="space-y-6">
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Sleep Hours</p>
              <div className="flex items-center justify-between">
                <input 
                  type="range" min="0" max="15" step="0.5"
                  value={sleep}
                  onChange={(e) => { setSleep(Number(e.target.value)); showToast(`Sleep set to ${e.target.value} hours`, 'info'); }}
                  className="flex-1 accent-lavender-dark mr-4"
                />
                <span className="text-xl font-black text-lavender-dark w-12 text-right">{sleep}h</span>
              </div>
            </div>
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Stress Level — Low / Medium / High</p>
              <input 
                type="range" 
                value={stress}
                onChange={(e) => { setStress(Number(e.target.value)); showToast(`Stress: ${Number(e.target.value) > 70 ? 'High 🔴' : Number(e.target.value) > 30 ? 'Medium 🟡' : 'Low 🟢'}`, 'info'); }}
                className="w-full accent-lavender-dark cursor-pointer" 
              />
              <div className="flex justify-between mt-1 text-[10px] font-bold text-gray-400 uppercase">
                <span>Low</span>
                <span>Med</span>
                <span>High</span>
              </div>
            </div>
          </div>
        </div>

        {/* Water & Exercise */}
        <div className="bg-lavender-light p-6 rounded-3xl shadow-sm border border-white/40">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Droplets size={16} /> Hydration & Fitness
          </h3>
          <div className="space-y-6">
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Water Intake (Glasses)</p>
              <div className="flex items-center gap-2 flex-wrap">
                {[...Array(12)].map((_, i) => (
                  <button 
                    key={i}
                    onClick={() => setWater(i + 1)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${water > i ? 'bg-blue-500 text-white shadow-md' : 'bg-white/60 text-blue-500 hover:bg-white'}`}
                  >
                    <Droplets size={14} fill={water > i ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Exercise (Minutes)</p>
              <div className="flex items-center gap-3">
                <Dumbbell size={20} className="text-lavender-dark" />
                <input 
                  type="number" 
                  value={exercise}
                  onChange={(e) => setExercise(Number(e.target.value))}
                  className="bg-transparent border-b-2 border-lavender-dark text-xl font-black w-20 outline-none text-center"
                />
                <span className="text-xs font-bold text-gray-400 uppercase">min</span>
              </div>
            </div>
          </div>
        </div>

        {/* Focus & Reading */}
        <div className="bg-lavender-light p-6 rounded-3xl shadow-sm border border-white/40">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Brain size={16} /> Focus & Growth
          </h3>
          <div className="space-y-6">
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Focus Time (Hours)</p>
              <div className="flex items-center gap-3">
                <Brain size={20} className="text-lavender-dark" />
                <input 
                  type="number" step="0.5"
                  value={focus}
                  onChange={(e) => setFocus(Number(e.target.value))}
                  className="bg-transparent border-b-2 border-lavender-dark text-xl font-black w-20 outline-none text-center"
                />
                <span className="text-xs font-bold text-gray-400 uppercase">hrs</span>
              </div>
            </div>
            <div className="bg-white/60 p-4 rounded-2xl">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Reading (Minutes)</p>
              <div className="flex items-center gap-3">
                <BookOpen size={20} className="text-lavender-dark" />
                <input 
                  type="number" 
                  value={reading}
                  onChange={(e) => setReading(Number(e.target.value))}
                  className="bg-transparent border-b-2 border-lavender-dark text-xl font-black w-20 outline-none text-center"
                />
                <span className="text-xs font-bold text-gray-400 uppercase">min</span>
              </div>
            </div>
          </div>
        </div>

        {/* Meditation & Notes */}
        <div className="bg-lavender-light p-6 rounded-3xl shadow-sm border border-white/40 md:col-span-2">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Wind size={16} /> Mindset & Notes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/60 p-4 rounded-2xl flex flex-col justify-center">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Meditation (Minutes)</p>
              <div className="flex items-center gap-3">
                <Wind size={20} className="text-lavender-dark" />
                <input 
                  type="number" 
                  value={meditation}
                  onChange={(e) => setMeditation(Number(e.target.value))}
                  className="bg-transparent border-b-2 border-lavender-dark text-xl font-black w-20 outline-none text-center"
                />
                <span className="text-xs font-bold text-gray-400 uppercase">min</span>
              </div>
            </div>
            <div className="bg-white/60 p-4 rounded-2xl md:col-span-2">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-2 flex items-center gap-1">
                <MessageSquare size={10} /> Daily Reflection
              </p>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What went well? What could be better?"
                className="w-full bg-transparent outline-none text-sm font-medium h-16 resize-none placeholder:text-gray-300"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="md:col-span-3 flex justify-end">
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full md:w-auto bg-lavender-dark text-white px-12 py-5 rounded-3xl font-black text-lg shadow-2xl hover:bg-opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-3 active:scale-95"
          >
            {isSubmitting ? <Loader2 className="animate-spin" /> : isSuccess ? <CheckCircle /> : null}
            {isSubmitting ? 'Optimizing Data...' : isSuccess ? 'Day Logged!' : 'Submit Daily Log'}
          </button>
        </div>
      </div>
    </div>
  );
}
