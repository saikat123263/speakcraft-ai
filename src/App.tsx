import { useMemo, useState } from 'react';
import { SCENARIOS } from './data/scenarios';
import {
  clearDemoSessions,
  computeProgressSummary,
  loadDailyActivityMap,
  loadSessions,
  loadSettings,
  recordLivePracticeTurn,
  resetToDemoSessions,
  saveSession,
  saveSettings,
} from './engine/storage';
import {
  AppSettings,
  DailyActivityEntry,
  LanguageCode,
  ProficiencyLevel,
  SessionRecord,
  TopicCategory,
} from './types/communication';
import { AssessmentReport } from './components/AssessmentReport';
import { CoachGallery } from './components/CoachGallery';
import { AppView, Navbar } from './components/Navbar';
import { PracticeStudio } from './components/PracticeStudio';
import { ProgressTracker } from './components/ProgressTracker';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const [activeView, setActiveView] = useState<AppView>('studio');
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [dailyActivityMap, setDailyActivityMap] = useState<Record<string, DailyActivityEntry>>(
    () => loadDailyActivityMap(),
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>('en-US');
  const [selectedLevel, setSelectedLevel] = useState<ProficiencyLevel>('intermediate');
  const [selectedTopic, setSelectedTopic] = useState<TopicCategory>('interview');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('interview-behavioral-star');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>('elena');
  const [activeReportSessionId, setActiveReportSessionId] = useState<string | null>(null);

  const summary = useMemo(
    () => computeProgressSummary(sessions, dailyActivityMap),
    [sessions, dailyActivityMap],
  );

  const handleRecordLiveTurn = (wordCount: number, durationSeconds: number) => {
    const nextMap = recordLivePracticeTurn(wordCount, durationSeconds);
    setDailyActivityMap({ ...nextMap });
  };

  const handleCompleteSession = (record: SessionRecord) => {
    const updated = saveSession(record);
    setSessions(updated);
    setDailyActivityMap({ ...loadDailyActivityMap() });
    setActiveReportSessionId(record.id);
    setActiveView('assessment');
  };

  const handlePracticeTopic = (topic: TopicCategory) => {
    setSelectedTopic(topic);
    const matching = SCENARIOS.find((s) => s.category === topic);
    if (matching) {
      setSelectedScenarioId(matching.id);
      setSelectedCharacterId(matching.recommendedCharacterId);
    }
    setActiveView('studio');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#14171F]">
      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenSettings={() => setSettingsOpen(true)}
        streakDays={summary.streakDays}
        todayMinutes={summary.todayActivity.minutes}
        dailyGoalMinutes={settings.dailyGoalMinutes}
        hasGeminiKey={Boolean(settings.geminiApiKey.trim() && settings.useGeminiWhenAvailable)}
        latestScore={summary.latestScore}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {activeView === 'studio' && (
          <PracticeStudio
            settings={settings}
            selectedLanguage={selectedLanguage}
            selectedLevel={selectedLevel}
            selectedTopic={selectedTopic}
            selectedScenarioId={selectedScenarioId}
            selectedCharacterId={selectedCharacterId}
            onChangeLanguage={setSelectedLanguage}
            onChangeLevel={setSelectedLevel}
            onChangeTopic={setSelectedTopic}
            onChangeScenarioId={setSelectedScenarioId}
            onChangeCharacterId={setSelectedCharacterId}
            onRecordLiveTurn={handleRecordLiveTurn}
            onCompleteSession={handleCompleteSession}
          />
        )}

        {activeView === 'assessment' && (
          <AssessmentReport
            sessions={sessions}
            activeSessionId={activeReportSessionId}
            onSelectSession={setActiveReportSessionId}
            onPracticeTopic={handlePracticeTopic}
            settings={settings}
          />
        )}

        {activeView === 'progress' && (
          <ProgressTracker
            sessions={sessions}
            dailyActivityMap={dailyActivityMap}
            dailyGoalMinutes={settings.dailyGoalMinutes}
            onOpenReport={(id) => {
              setActiveReportSessionId(id);
              setActiveView('assessment');
            }}
            onStartPractice={() => setActiveView('studio')}
            onClearDemo={() => {
              const live = clearDemoSessions();
              setSessions(live);
              setActiveReportSessionId(live[0]?.id ?? null);
            }}
          />
        )}

        {activeView === 'coaches' && (
          <CoachGallery
            selectedLanguage={selectedLanguage}
            settings={settings}
            onSelectCoachAndLanguage={(charId, lang) => {
              setSelectedCharacterId(charId);
              setSelectedLanguage(lang);
              setActiveView('studio');
            }}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        selectedLanguage={selectedLanguage}
        sessions={sessions}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(next) => {
          setSettings(next);
          saveSettings(next);
        }}
        onResetDemoData={() => {
          const restored = resetToDemoSessions();
          setSessions(restored);
          setActiveReportSessionId(restored[restored.length - 1]?.id ?? null);
        }}
      />
    </div>
  );
}

export default App;
