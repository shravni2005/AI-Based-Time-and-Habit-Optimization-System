import { User } from 'lucide-react';

export default function Header({ title, avatarUrl }: { title: string, avatarUrl: string | null }) {
  return (
    <header className="h-16 bg-white/70 backdrop-blur-md border-b border-gray-200 flex items-center justify-between px-8">
      <h2 className="text-sm font-semibold text-gray-400 tracking-widest">{title}</h2>
      <div className="flex items-center gap-4">
        <div className="w-8 h-8 rounded-full bg-lavender flex items-center justify-center overflow-hidden">
          {avatarUrl ? (
            <img 
              src={avatarUrl} 
              alt="Avatar" 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <User size={16} className="text-gray-700" />
          )}
        </div>
      </div>
    </header>
  );
}
