
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import MemorizationSection from './components/MemorizationSection';
import StudyTimer from './components/StudyTimer';
import HomeworkTracker from './components/HomeworkTracker';
import NotesSection from './components/NotesSection';
import MotivationSection from './components/MotivationSection';
import SyncModal from './components/SyncModal';
import { MemorizationItem, HomeworkItem, StudyLog, Note, ListCategory, SyncConfig, AppState } from './types';

// ==========================================
// 🛠️ EMBED YOUR KEYS HERE (To avoid logging in)
// ==========================================
const EMBEDDED_GITHUB_TOKEN = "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"; 
const EMBEDDED_GIST_ID = "1dc6befde318e95db7931612e625c82e"; 
// ==========================================

const App: React.FC = () => {
  // Sync Configuration
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => {
    const saved = localStorage.getItem('syncConfig');
    const parsed = saved ? JSON.parse(saved) : { gistId: '', token: '', enabled: false };
    
    if (EMBEDDED_GITHUB_TOKEN && EMBEDDED_GIST_ID) {
      return {
        ...parsed,
        token: EMBEDDED_GITHUB_TOKEN,
        gistId: EMBEDDED_GIST_ID,
        enabled: true
      };
    }
    return parsed;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);

  // App Data States
  const [memoItems, setMemoItems] = useState<MemorizationItem[]>(() => {
    const saved = localStorage.getItem('memoItems');
    return saved ? JSON.parse(saved) : [
      { id: '1', text: 'Math Formula: Area of Circle', completed: false, category: ListCategory.LEARN },
      { id: '2', text: 'Hindi Poem: Kabir Ke Dohe', completed: true, category: ListCategory.REVISE }
    ];
  });
  const [homework, setHomework] = useState<HomeworkItem[]>(() => {
    const saved = localStorage.getItem('homework');
    return saved ? JSON.parse(saved) : [];
  });
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>(() => {
    const saved = localStorage.getItem('studyLogs');
    return saved ? JSON.parse(saved) : [];
  });
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('notes');
    return saved ? JSON.parse(saved) : [];
  });
  const [personalGoal, setPersonalGoal] = useState<string>(() => {
    return localStorage.getItem('personalGoal') || "Become a Math Whiz!";
  });
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    const saved = localStorage.getItem('dailyStudyGoal');
    return saved ? parseFloat(saved) : 2.0;
  });

  // Local Persistence
  useEffect(() => localStorage.setItem('memoItems', JSON.stringify(memoItems)), [memoItems]);
  useEffect(() => localStorage.setItem('homework', JSON.stringify(homework)), [homework]);
  useEffect(() => localStorage.setItem('studyLogs', JSON.stringify(studyLogs)), [studyLogs]);
  useEffect(() => localStorage.setItem('notes', JSON.stringify(notes)), [notes]);
  useEffect(() => localStorage.setItem('personalGoal', personalGoal), [personalGoal]);
  useEffect(() => localStorage.setItem('dailyStudyGoal', dailyGoal.toString()), [dailyGoal]);
  useEffect(() => localStorage.setItem('syncConfig', JSON.stringify(syncConfig)), [syncConfig]);

  // Cloud Sync Functions
  const pushToCloud = useCallback(async (overwriteData?: Partial<AppState>) => {
    if (!syncConfig.enabled || !syncConfig.gistId || !syncConfig.token) return;

    setIsSyncing(true);
    try {
      const stateToSave: AppState = {
        memoItems: overwriteData?.memoItems || memoItems,
        homework: overwriteData?.homework || homework,
        studyLogs: overwriteData?.studyLogs || studyLogs,
        notes: overwriteData?.notes || notes,
        personalGoal: overwriteData?.personalGoal || personalGoal,
        dailyStudyGoal: overwriteData?.dailyStudyGoal || dailyGoal,
      };

      const response = await fetch(`https://api.github.com/gists/${syncConfig.gistId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `token ${syncConfig.token}`,
          'Accept': 'application/vnd.github.v3+json',
        },
        body: JSON.stringify({
          files: {
            'study_dashboard_data.json': {
              content: JSON.stringify(stateToSave, null, 2)
            }
          }
        })
      });

      if (!response.ok) throw new Error('Failed to push to GitHub');
      setSyncConfig(prev => ({ ...prev, lastSynced: Date.now() }));
    } catch (err) {
      console.error("Cloud Sync Error:", err);
    } finally {
      setIsSyncing(false);
    }
  }, [syncConfig, memoItems, homework, studyLogs, notes, personalGoal, dailyGoal]);

  const pullFromCloud = useCallback(async () => {
    if (!syncConfig.gistId || !syncConfig.token) return;

    setIsSyncing(true);
    try {
      const response = await fetch(`https://api.github.com/gists/${syncConfig.gistId}`, {
        headers: {
          'Authorization': `token ${syncConfig.token}`,
          'Accept': 'application/vnd.github.v3+json',
        }
      });

      if (!response.ok) throw new Error('Failed to pull from GitHub');
      
      const gistData = await response.json();
      const content = gistData.files['study_dashboard_data.json']?.content;
      
      if (content && content !== "{}") {
        const data: AppState = JSON.parse(content);
        if (data.memoItems) setMemoItems(data.memoItems);
        if (data.homework) setHomework(data.homework);
        if (data.studyLogs) setStudyLogs(data.studyLogs);
        if (data.notes) setNotes(data.notes);
        if (data.personalGoal) setPersonalGoal(data.personalGoal);
        if (data.dailyStudyGoal) setDailyGoal(data.dailyStudyGoal);
        setSyncConfig(prev => ({ ...prev, lastSynced: Date.now() }));
      }
    } catch (err) {
      console.error("Cloud Fetch Error:", err);
    } finally {
      setIsSyncing(false);
    }
  }, [syncConfig]);

  useEffect(() => {
    if (syncConfig.token && syncConfig.gistId) {
      pullFromCloud();
    }
  }, [pullFromCloud, syncConfig.token, syncConfig.gistId]);

  return (
    <div className="min-h-screen flex flex-col pb-12 bg-[#F0F4F8] selection:bg-blue-100">
      <Header 
        syncStatus={isSyncing ? 'syncing' : (syncConfig.enabled ? 'connected' : 'none')}
        lastSynced={syncConfig.lastSynced}
        onOpenSync={() => setShowSyncModal(true)}
      />
      
      <main className="container mx-auto px-4 py-8 space-y-12">
        <section>
          <h2 className="text-3xl font-black text-gray-800 mb-8 font-student flex items-center justify-between">
            <span className="flex items-center"><span className="mr-3 text-4xl">🧠</span> Memorization Master (SRS)</span>
            {syncConfig.enabled && (
               <button 
                onClick={() => pushToCloud()} 
                disabled={isSyncing}
                className="text-[10px] uppercase tracking-widest font-black bg-white border-2 px-6 py-2.5 rounded-2xl hover:bg-gray-50 transition-all shadow-sm active:scale-95 disabled:opacity-50"
              >
                {isSyncing ? 'Syncing...' : 'Backup to Cloud'}
              </button>
            )}
          </h2>
          <MemorizationSection 
            items={memoItems} 
            setItems={(updater) => {
              setMemoItems(prev => {
                const next = typeof updater === 'function' ? updater(prev) : updater;
                if (syncConfig.enabled) pushToCloud({ memoItems: next });
                return next;
              });
            }} 
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <StudyTimer 
            logs={studyLogs} 
            dailyGoal={dailyGoal}
            setDailyGoal={(goal) => {
              setDailyGoal(goal);
              if (syncConfig.enabled) pushToCloud({ dailyStudyGoal: goal });
            }}
            onSaveLog={(log) => {
              const newLogs = [...studyLogs, log];
              setStudyLogs(newLogs);
              if (syncConfig.enabled) pushToCloud({ studyLogs: newLogs });
            }} 
          />
          <MotivationSection personalGoal={personalGoal} setPersonalGoal={(goal) => {
            setPersonalGoal(goal);
            if (syncConfig.enabled) pushToCloud({ personalGoal: goal });
          }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <HomeworkTracker 
            items={homework} 
            setItems={(updater) => {
              setHomework(prev => {
                const next = typeof updater === 'function' ? updater(prev) : updater;
                if (syncConfig.enabled) pushToCloud({ homework: next });
                return next;
              });
            }} 
          />
          <NotesSection 
            notes={notes} 
            setNotes={(updater) => {
              setNotes(prev => {
                const next = typeof updater === 'function' ? updater(prev) : updater;
                if (syncConfig.enabled) pushToCloud({ notes: next });
                return next;
              });
            }} 
          />
        </div>
      </main>

      {showSyncModal && (
        <SyncModal 
          config={syncConfig} 
          setConfig={setSyncConfig} 
          onClose={() => setShowSyncModal(false)}
          onPull={pullFromCloud}
          onPush={pushToCloud}
          isEmbedded={!!(EMBEDDED_GITHUB_TOKEN && EMBEDDED_GIST_ID)}
        />
      )}

      <footer className="mt-20 py-10 border-t bg-white text-center">
        <div className="max-w-md mx-auto px-4">
          <p className="text-gray-400 font-student font-black text-sm uppercase tracking-widest mb-2">
            Stay Focused • Study Smart
          </p>
          <p className="text-blue-500 font-student italic text-lg font-bold">
            "Small daily progress leads to big results!" 🚀
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
