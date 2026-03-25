import { Users, Camera, FileSearch } from 'lucide-react';

interface HeaderProps {
  activeTab: 'dashboard' | 'report-missing' | 'report-found' | 'live-camera';
  onTabChange: (tab: 'dashboard' | 'report-missing' | 'report-found' | 'live-camera') => void;
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  return (
    <header className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <h1 className="text-2xl font-bold mb-4">Missing Person Identification System</h1>
        <nav className="flex flex-wrap gap-2">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              activeTab === 'dashboard'
                ? 'bg-white text-blue-600'
                : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            <FileSearch size={20} />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => onTabChange('report-missing')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              activeTab === 'report-missing'
                ? 'bg-white text-blue-600'
                : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            <Users size={20} />
            <span>Report Missing</span>
          </button>
          <button
            onClick={() => onTabChange('report-found')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              activeTab === 'report-found'
                ? 'bg-white text-blue-600'
                : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            <Users size={20} />
            <span>Report Found</span>
          </button>
          <button
            onClick={() => onTabChange('live-camera')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              activeTab === 'live-camera'
                ? 'bg-white text-blue-600'
                : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            <Camera size={20} />
            <span>Live Camera</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
