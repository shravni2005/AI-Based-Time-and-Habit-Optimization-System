import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, CheckCircle2, Circle, Target, Zap, Heart, Brain } from 'lucide-react';
import { Habit } from '../types';

interface HabitManagerPageProps {
  token: string;
  onLogout: () => void;
}

export const HabitManagerPage: React.FC<HabitManagerPageProps> = ({ token, onLogout }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState<Habit['category']>('productivity');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHabits();
  }, []);

  const fetchHabits = async () => {
    try {
      const response = await fetch('/api/habits-list', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.status === 401 || response.status === 403) {
        onLogout();
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Fetch habits failed with status ${response.status}:`, errorText);
        return;
      }

      const data = await response.json();
      setHabits(data);
    } catch (error) {
      console.error('Error fetching habits:', error);
    } finally {
      setLoading(false);
    }
  };

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;

    try {
      const response = await fetch('/api/habits-list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: newHabitTitle,
          category: newHabitCategory,
          frequency: 'daily'
        })
      });

      if (response.ok) {
        setNewHabitTitle('');
        fetchHabits();
      }
    } catch (error) {
      console.error('Error adding habit:', error);
    }
  };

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
        fetchHabits();
      }
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const deleteHabit = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this habit?')) return;
    
    try {
      const response = await fetch(`/api/habits-list/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchHabits();
      }
    } catch (error) {
      console.error('Error deleting habit:', error);
    }
  };

  const getCategoryIcon = (category: Habit['category']) => {
    switch (category) {
      case 'health': return <Heart className="w-5 h-5 text-rose-500" />;
      case 'productivity': return <Zap className="w-5 h-5 text-amber-500" />;
      case 'mindfulness': return <Brain className="w-5 h-5 text-indigo-500" />;
      default: return <Target className="w-5 h-5 text-emerald-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">Habit Manager</h1>
          <p className="text-gray-500 mt-2 italic font-serif">Build consistency, one step at a time.</p>
        </div>
      </header>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100"
      >
        <form onSubmit={addHabit} className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="What habit do you want to build?"
            className="flex-1 px-6 py-4 rounded-2xl bg-gray-50 border-none focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
            value={newHabitTitle}
            onChange={(e) => setNewHabitTitle(e.target.value)}
          />
          <select
            className="px-6 py-4 rounded-2xl bg-gray-50 border-none focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
            value={newHabitCategory}
            onChange={(e) => setNewHabitCategory(e.target.value as any)}
          >
            <option value="productivity">Productivity</option>
            <option value="health">Health</option>
            <option value="mindfulness">Mindfulness</option>
            <option value="other">Other</option>
          </select>
          <button
            type="submit"
            className="px-8 py-4 bg-emerald-500 text-white rounded-2xl font-semibold hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Habit
          </button>
        </form>
      </motion.div>

      <div className="grid gap-4">
        {loading ? (
          <div className="text-center py-12 text-gray-400">Loading your habits...</div>
        ) : habits.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
            <Target className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No habits yet. Start by adding one above!</p>
          </div>
        ) : (
          habits.map((habit, index) => (
            <motion.div
              key={habit.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex items-center justify-between p-6 rounded-3xl border transition-all ${
                habit.isCompleted ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-gray-100 hover:border-emerald-200'
              }`}
            >
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => toggleHabit(habit.id, habit.isCompleted)}
                  className="transition-transform hover:scale-110 active:scale-95"
                >
                  {habit.isCompleted ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 fill-emerald-50" />
                  ) : (
                    <Circle className="w-8 h-8 text-gray-300" />
                  )}
                </button>
                <div>
                  <h3 className={`font-semibold text-lg ${habit.isCompleted ? 'text-emerald-900 line-through opacity-60' : 'text-gray-900'}`}>
                    {habit.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-gray-400">
                      {getCategoryIcon(habit.category)}
                      {habit.category}
                    </span>
                    <span className="text-xs text-gray-300">•</span>
                    <span className="text-xs font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {habit.streak} day streak
                    </span>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={() => deleteHabit(habit.id)}
                className="p-2 text-gray-300 hover:text-rose-500 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};
