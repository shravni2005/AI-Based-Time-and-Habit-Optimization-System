import { 
  LayoutDashboard, 
  ClipboardList, 
  Zap, 
  MessageSquare, 
  Bell, 
  History as HistoryIcon, 
  User,
  LogOut,
  Target
} from 'lucide-react';
import { Page } from '../types';

interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (p: Page) => void;
  onLogout: () => void;
  avatarUrl: string | null;
}

export default function Sidebar({ currentPage, setCurrentPage, onLogout, avatarUrl }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'habit-manager', label: 'Habit Manager', icon: Target },
    { id: 'daily-input', label: 'Daily Input', icon: ClipboardList },
    { id: 'ai-routine', label: 'AI Routine', icon: Zap },
    { id: 'ai-chatbot', label: 'AI Chatbot', icon: MessageSquare },
    { id: 'alerts', label: 'Alerts', icon: Bell },
    { id: 'history', label: 'History', icon: HistoryIcon },
  ];

  return (
    <aside className="w-64 bg-white/70 backdrop-blur-md border-r border-gray-200 flex flex-col p-4">
      <div className="mb-8 px-2">
        <h1 className="text-lg font-bold text-gray-800 tracking-tight">AI HABIT OPTIMIZATION</h1>
      </div>
      
      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentPage(item.id as Page)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              currentPage === item.id 
                ? 'bg-lavender text-gray-900 font-medium shadow-sm' 
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <item.icon size={20} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto pt-4 border-t border-gray-100 flex flex-col gap-2">
        <button 
          onClick={() => setCurrentPage('profile')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
            currentPage === 'profile' 
              ? 'bg-lavender text-gray-900 font-medium shadow-sm' 
              : 'text-gray-500 hover:bg-gray-100'
          }`}
        >
          {avatarUrl ? (
            <div className="w-5 h-5 rounded-full overflow-hidden">
              <img 
                src={avatarUrl} 
                alt="Avatar" 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                  (e.target as HTMLImageElement).parentElement?.classList.add('hidden');
                }}
              />
            </div>
          ) : (
            <User size={20} />
          )}
          Profile
        </button>
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-50">
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
}
