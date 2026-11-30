import {
  Activity,
  ClipboardCheck,
  Compass,
  FileCheck2,
  Globe2,
  MapPinned,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceTab } from '../lib/briefHelpers';

interface WorkspaceTabBarProps {
  activeTab: WorkspaceTab;
  verifyFlagsCount: number;
  marketsCount: number;
  requiredDocsCount: number;
  onSelectTab: (tab: WorkspaceTab) => void;
}

export function WorkspaceTabBar({
  activeTab,
  verifyFlagsCount,
  marketsCount,
  requiredDocsCount,
  onSelectTab,
}: WorkspaceTabBarProps) {
  const tabs: Array<{
    key: WorkspaceTab;
    label: string;
    Icon: typeof Compass;
  }> = [
    { key: 'brief', label: `Launch Brief (${verifyFlagsCount})`, Icon: Compass },
    { key: 'risk', label: 'Risk Assessment', Icon: Activity },
    { key: 'map', label: 'Strategy Map', Icon: MapPinned },
    { key: 'markets', label: `Compare Markets (${marketsCount})`, Icon: Globe2 },
    { key: 'documents', label: `Documents (${requiredDocsCount})`, Icon: FileCheck2 },
    { key: 'checklist', label: 'Checklist & Playbook', Icon: ClipboardCheck },
    { key: 'security', label: 'Security Audit', Icon: ShieldCheck },
  ];

  return (
    <div
      role="tablist"
      aria-label="Founder workspace sections"
      className="no-print flex items-center gap-1 p-1.5 bg-white border border-slate-200 rounded-xl overflow-x-auto md:flex-wrap"
    >
      {tabs.map(({ key, label, Icon }) => {
        const selected = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelectTab(key)}
            className={`min-h-[38px] sm:min-h-[36px] px-3 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
              selected
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
