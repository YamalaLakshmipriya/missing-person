import { useState } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import ReportMissing from './components/ReportMissing';
import ReportFound from './components/ReportFound';
import LiveCamera from './components/LiveCamera';

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'report-missing' | 'report-found' | 'live-camera'>('dashboard');

  return (
    <div className="min-h-screen bg-gray-100">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="container mx-auto px-4 py-8">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'report-missing' && <ReportMissing />}
        {activeTab === 'report-found' && <ReportFound />}
        {activeTab === 'live-camera' && <LiveCamera />}
      </main>

      <footer className="bg-gray-800 text-white py-6 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">Missing Person Identification System</p>
          <p className="text-xs text-gray-400 mt-2">Powered by AI Face Recognition Technology</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
