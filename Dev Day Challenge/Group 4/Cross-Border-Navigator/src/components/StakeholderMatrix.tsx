import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  buildDefaultStakeholders,
  exportStakeholdersToCsv,
  getStakeholderStorageKey,
  mergeStakeholdersWithDefaults,
  STAKEHOLDER_STATUS_LABELS,
  StakeholderContact,
  StakeholderStatus,
} from '../lib/stakeholderMatrix';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';
import { StakeholderContactForm } from './StakeholderContactForm';
import { BTN_FILTER, BTN_PRIMARY_DARK, BTN_SECONDARY } from './uiButton';

interface StakeholderMatrixProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

const STATUS_KEYS: StakeholderStatus[] = [
  'not-contacted',
  'pending-response',
  'meeting-scheduled',
  'cleared',
];

const STATUS_TEXT_STYLE: Record<StakeholderStatus, string> = {
  'not-contacted': 'text-slate-700',
  'pending-response': 'text-amber-800',
  'meeting-scheduled': 'text-sky-800',
  cleared: 'text-emerald-800',
};

export function StakeholderMatrix({ brief, onInspectSource }: StakeholderMatrixProps) {
  const storageKey = getStakeholderStorageKey(brief);
  const defaultContacts = useMemo(() => buildDefaultStakeholders(brief), [brief]);

  const [contacts, setContacts] = useState<StakeholderContact[]>(defaultContacts);
  const [statusFilter, setStatusFilter] = useState<'All' | StakeholderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(storageKey);
      const saved = savedRaw ? (JSON.parse(savedRaw) as StakeholderContact[]) : null;
      setContacts(mergeStakeholdersWithDefaults(defaultContacts, saved));
    } catch {
      setContacts(defaultContacts);
    }
  }, [storageKey, defaultContacts]);

  const persistContacts = (next: StakeholderContact[]) => {
    setContacts(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleUpdateField = (
    id: string,
    patch: Partial<Pick<StakeholderContact, 'contactName' | 'contactDetails' | 'status' | 'notes'>>,
  ) => {
    const next = contacts.map((item) =>
      item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
    );
    persistContacts(next);
  };

  const handleAddContact = (created: StakeholderContact) => {
    persistContacts([...contacts, created]);
    setShowAddForm(false);
  };

  const handleDeleteCustom = (id: string) => {
    persistContacts(contacts.filter((c) => c.id !== id));
  };

  const counts = useMemo(() => {
    const map: Record<StakeholderStatus, number> = {
      'not-contacted': 0,
      'pending-response': 0,
      'meeting-scheduled': 0,
      cleared: 0,
    };
    for (const c of contacts) {
      map[c.status] += 1;
    }
    return map;
  }, [contacts]);

  const visibleContacts = contacts.filter((c) => {
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.agencyName.toLowerCase().includes(q) ||
      c.roleMandate.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.notes.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleExportCsv = () => {
    const csv = exportStakeholdersToCsv(brief, visibleContacts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stakeholders-${brief.home.id}-to-${brief.target.id}-${brief.sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="stakeholder-matrix"
      aria-labelledby="heading-stakeholder-matrix"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 id="heading-stakeholder-matrix" className="text-base font-semibold text-slate-900">
              Stakeholder Matrix &amp; Engagement Tracker — {brief.home.countryName} → {brief.target.countryName}
            </h2>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            Track regulatory &amp; agency contacts, meeting statuses, and outreach notes for {brief.sector} · Persisted locally per corridor
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleContacts.length === 0}
            className={`${BTN_SECONDARY} w-full sm:w-auto`}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() => persistContacts(defaultContacts)}
            className={`${BTN_SECONDARY} w-full sm:w-auto`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className={`${BTN_PRIMARY_DARK} col-span-2 sm:col-span-1 w-full sm:w-auto`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'Add Contact'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 border-b border-slate-200 text-xs">
        <div className="bg-white px-4 py-3.5">
          <p className="text-slate-500">Not Contacted</p>
          <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
            {counts['not-contacted']}
          </p>
        </div>
        <div className="bg-white px-4 py-3.5">
          <p className="text-slate-500">Pending Response</p>
          <p className="font-mono text-lg font-semibold text-amber-800 tabular-nums mt-0.5">
            {counts['pending-response']}
          </p>
        </div>
        <div className="bg-white px-4 py-3.5">
          <p className="text-slate-500">Meeting Scheduled</p>
          <p className="font-mono text-lg font-semibold text-sky-800 tabular-nums mt-0.5">
            {counts['meeting-scheduled']}
          </p>
        </div>
        <div className="bg-white px-4 py-3.5">
          <p className="text-slate-500">Cleared / Approved</p>
          <p className="font-mono text-lg font-semibold text-emerald-800 tabular-nums mt-0.5">
            {counts.cleared}
          </p>
        </div>
      </div>

      {showAddForm && (
        <StakeholderContactForm
          brief={brief}
          statusKeys={STATUS_KEYS}
          onAdd={handleAddContact}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      <div className="px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-0.5 sm:pb-0">
          {(['All', ...STATUS_KEYS] as const).map((st) => {
            const count = st === 'All' ? contacts.length : counts[st];
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`${BTN_FILTER} ${
                  active
                    ? 'bg-white text-slate-900 border-slate-300 shadow-xs'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {st === 'All' ? 'All' : STAKEHOLDER_STATUS_LABELS[st]} ({count})
              </button>
            );
          })}
        </div>

        <label className="relative block w-full md:w-64">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter agencies, contacts, notes..."
            aria-label="Filter stakeholders"
            className="w-full h-8 pl-8 pr-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </label>
      </div>

      <div className="divide-y divide-slate-200" data-testid="stakeholder-matrix-list">
        {visibleContacts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No stakeholders match the current filter. Clear the filter or click &ldquo;Add Contact&rdquo;.
          </div>
        ) : (
          visibleContacts.map((item) => (
            <div key={item.id} className="p-4 sm:px-6 sm:py-5 space-y-3 hover:bg-slate-50/50">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                      <Building2 className="w-3.5 h-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
                      <span>{item.jurisdiction} Jurisdiction</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${STATUS_TEXT_STYLE[item.status]}`}>
                      {STAKEHOLDER_STATUS_LABELS[item.status]}
                    </span>
                    {item.source && (
                      <>
                        <span aria-hidden="true">·</span>
                        <SourceTag source={item.source} onInspect={onInspectSource} compact />
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.agencyName}</h3>
                  <p className="text-xs text-slate-600">{item.roleMandate}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
                  <select
                    aria-label={`Engagement status for ${item.agencyName}`}
                    value={item.status}
                    onChange={(e) =>
                      handleUpdateField(item.id, { status: e.target.value as StakeholderStatus })
                    }
                    className="flex-1 sm:flex-initial h-10 sm:h-9 px-3 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {STATUS_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {STAKEHOLDER_STATUS_LABELS[key]}
                      </option>
                    ))}
                  </select>

                  {!item.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(item.id)}
                      aria-label={`Remove ${item.agencyName}`}
                      title={`Remove ${item.agencyName}`}
                      className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="space-y-1 text-[11px]">
                  <span className="font-medium text-slate-500 block">Contact Person / Desk</span>
                  <input
                    type="text"
                    value={item.contactName}
                    onChange={(e) =>
                      handleUpdateField(item.id, { contactName: e.target.value })
                    }
                    placeholder="Add officer or desk name..."
                    className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="font-medium text-slate-500 block">Email / Phone / Portal</span>
                  <input
                    type="text"
                    value={item.contactDetails}
                    onChange={(e) =>
                      handleUpdateField(item.id, { contactDetails: e.target.value })
                    }
                    placeholder="Add email, phone or portal URL..."
                    className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="font-medium text-slate-500 block">Engagement Notes</span>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => handleUpdateField(item.id, { notes: e.target.value })}
                    placeholder="Meeting notes, reference # or next follow-up..."
                    className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </label>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
