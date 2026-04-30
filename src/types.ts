export type Page = 'login' | 'dashboard' | 'daily-input' | 'ai-routine' | 'ai-chatbot' | 'alerts' | 'history' | 'profile' | 'habit-manager';

export interface UserGoals {
  sleepHours: number;
  waterIntake: number;
  exerciseMinutes: number;
  focusHours: number;
  readingMinutes: number;
  meditationMinutes: number;
}

export interface Habit {
  id: string;
  username: string;
  title: string;
  frequency: 'daily' | 'weekly';
  category: 'health' | 'productivity' | 'mindfulness' | 'other';
  isCompleted: boolean;
  streak: number;
  createdAt: string;
}

export interface MoodEntry {
  id?: string;
  username?: string;
  mood: string;
  sleepHours: number;
  stressLevel: 'Low' | 'Medium' | 'High';
  waterIntake: number; // glasses
  exerciseMinutes: number;
  focusHours: number;
  readingMinutes: number;
  meditationMinutes: number;
  notes: string;
  date: string;
  createdAt?: string;
}

export interface RoutineItem {
  title: string;
  duration: string;
  description: string;
  type: 'exercise' | 'meditation' | 'work';
}

export interface Alert {
  id: string;
  title: string;
  time: string;
  description: string;
  status: 'pending' | 'completed';
}

export interface Message {
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
}
