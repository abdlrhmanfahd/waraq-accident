import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CorridorMode,
  SCENARIO_PRESETS,
  SafetyToggles,
  ScenarioPresetId,
} from './physics/constants';
import {
  SimulationController,
  SimulationSnapshot,
} from './physics/simulationController';
import { AcademicNavbar, PAGES, PageId } from './components/AcademicNavbar';
import { SimulationToolbar } from './components/SimulationToolbar';
import { OverviewPage } from './pages/OverviewPage';
import { Module1ImpactPage } from './pages/Module1ImpactPage';
import { Module2SloshPage } from './pages/Module2SloshPage';
import { Module3ContainmentPage } from './pages/Module3ContainmentPage';
import { Module4ExposurePage } from './pages/Module4ExposurePage';

export function App() {
  const controllerRef = useRef<SimulationController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new SimulationController();
  }

  const [activePage, setActivePage] = useState<PageId>('overview');
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(() =>
    controllerRef.current!.getSnapshot()
  );
  const [activePreset, setActivePreset] = useState<ScenarioPresetId | null>(
    'ring_road_incident'
  );

  // Fixed-timestep rAF loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;
      const ctrl = controllerRef.current!;
      if (ctrl.getSnapshot().phase === 'running') {
        ctrl.step(dt);
        setSnapshot({ ...ctrl.getSnapshot() });
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const syncSnapshot = useCallback(() => {
    setSnapshot({ ...controllerRef.current!.getSnapshot() });
  }, []);

  const handleSelectPreset = useCallback(
    (presetId: ScenarioPresetId) => {
      const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const ctrl = controllerRef.current!;
      ctrl.setFillPercent(preset.fillPercent);
      ctrl.setCorridorMode(preset.corridorMode);
      ctrl.reset();
      setActivePreset(presetId);
      syncSnapshot();
    },
    [syncSnapshot]
  );

  const handleStartImpact = useCallback(() => {
    controllerRef.current!.startImpact();
    syncSnapshot();
  }, [syncSnapshot]);

  const handlePause = useCallback(() => {
    controllerRef.current!.pause();
    syncSnapshot();
  }, [syncSnapshot]);

  const handleReset = useCallback(() => {
    controllerRef.current!.reset();
    syncSnapshot();
  }, [syncSnapshot]);

  const handleForceRollover = useCallback(() => {
    controllerRef.current!.forceRollover();
    syncSnapshot();
  }, [syncSnapshot]);

  const handleChangeFill = useCallback(
    (fill: number) => {
      setActivePreset(null);
      controllerRef.current!.setFillPercent(fill);
      syncSnapshot();
    },
    [syncSnapshot]
  );

  const handleChangeCorridor = useCallback(
    (mode: CorridorMode) => {
      setActivePreset(null);
      controllerRef.current!.setCorridorMode(mode);
      syncSnapshot();
    },
    [syncSnapshot]
  );

  const handleToggleSafety = useCallback(
    (key: keyof SafetyToggles) => {
      const current = controllerRef.current!.getSnapshot().compliantToggles;
      controllerRef.current!.setCompliantToggles({
        ...current,
        [key]: !current[key],
      });
      syncSnapshot();
    },
    [syncSnapshot]
  );

  const pageIdx = PAGES.findIndex((p) => p.id === activePage);
  const prevPage = pageIdx > 0 ? PAGES[pageIdx - 1] : null;
  const nextPage = pageIdx < PAGES.length - 1 ? PAGES[pageIdx + 1] : null;

  return (
    <div className="academic-grid min-h-screen bg-white text-slate-900">
      <AcademicNavbar
        activePage={activePage}
        simTimeS={snapshot.simTimeS}
        phase={snapshot.phase}
        onSelectPage={setActivePage}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {activePage !== 'overview' && (
          <SimulationToolbar
            phase={snapshot.phase}
            activePreset={activePreset}
            showForceRollover={activePage === 'module3'}
            onSelectPreset={handleSelectPreset}
            onStartImpact={handleStartImpact}
            onPause={handlePause}
            onReset={handleReset}
            onForceRollover={handleForceRollover}
          />
        )}

        {activePage === 'overview' && <OverviewPage onNavigate={setActivePage} />}

        {activePage === 'module1' && (
          <Module1ImpactPage
            snapshot={snapshot}
            onToggleGuard={() => handleToggleSafety('sideUnderrideGuard')}
          />
        )}

        {activePage === 'module2' && (
          <Module2SloshPage
            snapshot={snapshot}
            onChangeFill={handleChangeFill}
            onToggleBaffles={() => handleToggleSafety('internalBaffles')}
            onToggleRSC={() => handleToggleSafety('activeRSC')}
          />
        )}

        {activePage === 'module3' && (
          <Module3ContainmentPage
            snapshot={snapshot}
            onForceRollover={handleForceRollover}
            onToggleValves={() => handleToggleSafety('emergencyShutOffValves')}
          />
        )}

        {activePage === 'module4' && (
          <Module4ExposurePage
            snapshot={snapshot}
            onChangeCorridor={handleChangeCorridor}
          />
        )}

        {/* Academic Prev / Next Page Navigation Footer */}
        <footer className="flex items-center justify-between border-t border-slate-200 pt-5 text-xs">
          <div>
            {prevPage ? (
              <button
                type="button"
                onClick={() => setActivePage(prevPage.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {prevPage.shortLabel}
              </button>
            ) : (
              <span className="font-mono-tabular text-[11px] text-slate-400">
                ADR / DOT-406 Technical Monograph
              </span>
            )}
          </div>

          <div>
            {nextPage && (
              <button
                type="button"
                onClick={() => setActivePage(nextPage.id)}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 font-semibold text-white hover:bg-slate-800"
              >
                Next: {nextPage.shortLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;
