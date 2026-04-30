import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Trash2, Sparkles } from 'lucide-react';
import { Message, MoodEntry } from '../types';
import { GoogleGenAI } from "@google/genai";
import { showToast } from '../components/ToastPopup';

export default function AIChatbotPage({ token, onLogout }: { token: string | null, onLogout: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'ai', content: 'Hello! I\'m your Agentic Habit Optimizer. I have access to your recent habit data and can help you optimize your life. What\'s on your mind?', timestamp: new Date().toLocaleTimeString() }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [habits, setHabits] = useState<MoodEntry[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchHabits = async () => {
      try {
        const response = await fetch('/api/habits', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.status === 401 || response.status === 403) {
          onLogout();
          return;
        }

        if (response.ok) {
          const data = await response.json();
          setHabits(data);
        } else {
          const errorText = await response.text();
          console.error(`Fetch habits failed with status ${response.status}:`, errorText);
        }
      } catch (error) {
        console.error("Failed to fetch habits for chatbot:", error);
      }
    };
    if (token) fetchHabits();
  }, [token]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const habitContext = habits.slice(-10).map(h => 
        `Date: ${h.date}, Mood: ${h.mood}, Sleep: ${h.sleepHours}h, Stress: ${h.stressLevel}/10, Water: ${h.waterIntake}gl, Exercise: ${h.exerciseMinutes}m, Focus: ${h.focusHours}h, Reflection: ${h.notes || 'N/A'}`
      ).join('\n');

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: [
          { text: `User Data Context (Last 10 entries):\n${habitContext}` },
          { text: `User Question: ${input}` }
        ],
        config: {
          systemInstruction: "You are the HabitAI Agentic Optimizer & Mental Health Coach. You provide data-driven, proactive advice based on the user's habit history and DAILY REFLECTIONS. Analyze patterns in their sleep, mood, stress, and emotional state to give 'god-tier' optimization tips. CRITICAL: Prioritize mental health. If reflections show burnout, anxiety, or low mood, offer supportive, scientific advice and suggest specific lifestyle adjustments. Be direct, scientific, and highly practical. If you see a negative trend, point it out and suggest a specific fix."
        }
      });

      const aiMessage: Message = {
        role: 'ai',
        content: response.text || "I'm sorry, I couldn't generate a response.",
        timestamp: new Date().toLocaleTimeString()
      };

      setMessages(prev => [...prev, aiMessage]);
      showToast('AI response received! Scroll down to read.', 'success');
    } catch (error) {
      console.error("Gemini AI Error:", error);
      const errorMessage: Message = {
        role: 'ai',
        content: "I'm having trouble connecting to my brain right now. Please check your API key or try again later.",
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages(prev => [...prev, errorMessage]);
      showToast('Connection error. Please check your API key.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{ 
      role: 'ai', 
      content: 'Chat cleared. How can I help you optimize your habits now?', 
      timestamp: new Date().toLocaleTimeString() 
    }]);
    showToast('Chat history cleared.', 'info');
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6 h-[75vh]">
      <div className="lg:col-span-3 bg-lavender-light rounded-3xl flex flex-col overflow-hidden shadow-sm border border-white/40">
        <div className="p-6 border-b border-white/20 flex justify-between items-center bg-white/20">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Sparkles size={20} className="text-lavender-dark" />
              Agentic Optimizer
            </h3>
            <p className="text-xs text-gray-600">Proactive data-driven coaching</p>
          </div>
          <button 
            onClick={clearChat}
            className="p-2 hover:bg-white/40 rounded-lg transition-all text-gray-500"
            title="Clear Chat"
          >
            <Trash2 size={18} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${msg.role === 'user' ? 'bg-lavender-dark text-white rounded-tr-none' : 'bg-white/80 rounded-tl-none'}`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                <p className="text-[10px] mt-2 opacity-50 text-right">{msg.timestamp}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white/80 p-4 rounded-2xl shadow-sm flex items-center gap-3 rounded-tl-none">
                <Loader2 size={16} className="animate-spin text-lavender-dark" />
                <p className="text-xs text-gray-500 font-medium">AI is analyzing your data...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-6 bg-white/40 flex gap-3 border-t border-white/20">
          <input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Ask about your habits, sleep, or stress patterns..." 
            className="flex-1 bg-white p-4 rounded-2xl outline-none shadow-inner focus:ring-2 focus:ring-lavender-dark transition-all text-sm"
            disabled={isLoading}
          />
          <button 
            onClick={handleSendMessage}
            disabled={isLoading}
            className="bg-lavender-dark text-white p-4 rounded-2xl shadow-lg hover:bg-opacity-90 transition-all disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>

      <div className="bg-lavender-light rounded-3xl p-6 space-y-6 shadow-sm border border-white/40 overflow-y-auto">
        <div>
          <h4 className="font-bold text-xs text-gray-500 uppercase tracking-widest mb-4">Optimization Focus</h4>
          <div className="space-y-3">
            {[
              { label: 'Sleep Quality', value: 'High', color: 'text-green-600' },
              { label: 'Stress Level', value: 'Moderate', color: 'text-orange-600' },
              { label: 'Consistency', value: '85%', color: 'text-lavender-dark' }
            ].map(stat => (
              <div key={stat.label} className="bg-white/60 p-3 rounded-xl">
                <p className="text-[10px] text-gray-500 font-bold uppercase">{stat.label}</p>
                <p className={`text-lg font-black ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-xs text-gray-500 uppercase tracking-widest mb-4">Quick Actions</h4>
          <div className="space-y-2">
            {[
              'Analyze my sleep trend',
              'How is my stress affecting mood?',
              'Suggest a better routine',
              'Why was my mood low yesterday?'
            ].map(action => (
              <button 
                key={action}
                onClick={() => setInput(action)}
                className="w-full text-left bg-white/40 p-3 rounded-xl text-xs font-bold hover:bg-white transition-all border border-transparent hover:border-lavender-dark/20"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
