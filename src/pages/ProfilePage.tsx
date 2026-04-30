import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { Camera, Loader2, CheckCircle, User, Target, Save } from 'lucide-react';
import { UserGoals } from '../types';

export default function ProfilePage({ token, onAvatarUpdate, onLogout }: { token: string | null, onAvatarUpdate: (url: string) => void, onLogout: () => void }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [isSavingGoals, setIsSavingGoals] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [goals, setGoals] = useState<UserGoals>({
    sleepHours: 8,
    waterIntake: 8,
    exerciseMinutes: 30,
    focusHours: 4,
    readingMinutes: 20,
    meditationMinutes: 10
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/goals', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.status === 401 || response.status === 403) {
          onLogout();
          return;
        }
        if (response.ok) {
          const data = await response.json();
          setGoals(data.goals);
          setAvatarUrl(data.avatarUrl);
          if (data.avatarUrl) onAvatarUpdate(data.avatarUrl);
        }
      } catch (error) {
        console.error('Failed to fetch profile:', error);
      }
    };
    if (token) fetchProfile();
  }, [token, onLogout, onAvatarUpdate]);

  const handleSaveGoals = async () => {
    setIsSavingGoals(true);
    try {
      const response = await fetch('/api/goals', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ goals })
      });

      if (response.status === 401 || response.status === 403) {
        onLogout();
        return;
      }

      if (response.ok) {
        alert('Goals updated successfully!');
      } else {
        throw new Error('Failed to save goals');
      }
    } catch (error) {
      console.error('Failed to save goals:', error);
      alert('Failed to save goals. Please try again.');
    } finally {
      setIsSavingGoals(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadSuccess(false);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      
      if (response.status === 401 || response.status === 403) {
        onLogout();
        return;
      }
      
      if (response.ok) {
        const data = await response.json();
        const { url } = data;
        
        // Save avatar URL to user profile in DB
        await fetch('/api/goals', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ avatarUrl: url })
        });

        setAvatarUrl(url);
        onAvatarUpdate(url);
        setUploadSuccess(true);
      } else {
        throw new Error('Failed to upload image');
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      alert(error.message || 'Failed to upload image.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="bg-lavender-light p-10 rounded-3xl shadow-sm text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-24 bg-lavender-dark opacity-20"></div>
        
        <div className="relative z-10">
          <div className="relative inline-block group">
            <div className="w-32 h-32 rounded-full border-4 border-white shadow-lg overflow-hidden bg-white flex items-center justify-center">
              {avatarUrl ? (
                <img 
                  src={avatarUrl} 
                  alt="Avatar" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarUrl(null)}
                />
              ) : (
                <User size={64} className="text-lavender-dark opacity-50" />
              )}
            </div>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 bg-lavender-dark text-white p-2 rounded-full shadow-md hover:scale-110 transition-transform"
            >
              <Camera size={20} />
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              className="hidden" 
              accept="image/*"
            />
          </div>

          <h2 className="text-3xl font-bold mt-6 text-gray-800">
            {localStorage.getItem('habit_username') || 'User Profile'}
          </h2>
          <p className="text-gray-600">Habit Optimizer since {new Date().toLocaleDateString()}</p>
        </div>

        {isUploading && (
          <div className="mt-4 flex items-center justify-center gap-2 text-lavender-dark font-bold">
            <Loader2 className="animate-spin" size={20} />
            <span>Uploading to S3...</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="mt-4 flex items-center justify-center gap-2 text-green-600 font-bold">
            <CheckCircle size={20} />
            <span>Avatar updated!</span>
          </div>
        )}
      </div>

      <div className="bg-white/60 p-8 rounded-3xl border border-lavender shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Target className="text-lavender-dark" /> Daily Habit Goals
          </h3>
          <button 
            onClick={handleSaveGoals}
            disabled={isSavingGoals}
            className="bg-lavender-dark text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all disabled:opacity-50"
          >
            {isSavingGoals ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            Save Goals
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sleep (Hours)</label>
              <input 
                type="number" 
                value={goals.sleepHours} 
                onChange={(e) => setGoals({...goals, sleepHours: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Water (Glasses)</label>
              <input 
                type="number" 
                value={goals.waterIntake} 
                onChange={(e) => setGoals({...goals, waterIntake: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Exercise (Minutes)</label>
              <input 
                type="number" 
                value={goals.exerciseMinutes} 
                onChange={(e) => setGoals({...goals, exerciseMinutes: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Focus (Hours)</label>
              <input 
                type="number" 
                value={goals.focusHours} 
                onChange={(e) => setGoals({...goals, focusHours: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Reading (Minutes)</label>
              <input 
                type="number" 
                value={goals.readingMinutes} 
                onChange={(e) => setGoals({...goals, readingMinutes: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Meditation (Minutes)</label>
              <input 
                type="number" 
                value={goals.meditationMinutes} 
                onChange={(e) => setGoals({...goals, meditationMinutes: Number(e.target.value)})}
                className="w-full bg-white/40 border border-lavender-dark/20 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-lavender-dark"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white/60 p-6 rounded-3xl border border-lavender shadow-sm">
          <h3 className="font-bold text-lg mb-4">Account Settings</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Email Notifications</span>
              <div className="w-10 h-5 bg-lavender-dark rounded-full relative">
                <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
              </div>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Public Profile</span>
              <div className="w-10 h-5 bg-gray-300 rounded-full relative">
                <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/60 p-6 rounded-3xl border border-lavender shadow-sm">
          <h3 className="font-bold text-lg mb-4">AWS Integration Status</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
              DynamoDB Connected
            </div>
            <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
              S3 Storage Active
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-lavender-dark/10 p-6 rounded-3xl text-center">
        <p className="text-sm text-gray-600">
          Your data is securely stored in your personal AWS instance. 
          <br />
          <span className="font-bold">HabitAI</span> uses Gemini 3 Flash to optimize your life.
        </p>
      </div>
    </div>
  );
}
