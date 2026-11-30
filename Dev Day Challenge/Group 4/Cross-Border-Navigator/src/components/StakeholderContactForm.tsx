import { FormEvent, useState } from 'react';
import {
  createCustomStakeholder,
  STAKEHOLDER_STATUS_LABELS,
  StakeholderContact,
  StakeholderStatus,
} from '../lib/stakeholderMatrix';
import { LaunchBrief } from '../lib/types';
import { BTN_PRIMARY_EMERALD, BTN_SECONDARY } from './uiButton';

interface StakeholderContactFormProps {
  brief: LaunchBrief;
  statusKeys: StakeholderStatus[];
  onAdd: (contact: StakeholderContact) => void;
  onCancel: () => void;
}

export function StakeholderContactForm({
  brief,
  statusKeys,
  onAdd,
  onCancel,
}: StakeholderContactFormProps) {
  const [agencyName, setAgencyName] = useState('');
  const [jurisdiction, setJurisdiction] =
    useState<StakeholderContact['jurisdiction']>('Target');
  const [roleMandate, setRoleMandate] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactDetails, setContactDetails] = useState('');
  const [status, setStatus] = useState<StakeholderStatus>('not-contacted');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!agencyName.trim()) return;
    onAdd(
      createCustomStakeholder({
        agencyName,
        jurisdiction,
        roleMandate,
        contactName,
        contactDetails,
        status,
        notes,
      }),
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 sm:p-6 bg-slate-50 border-b border-slate-200 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          Add Custom Regulatory / Agency Contact
        </h3>
        <span className="text-xs text-slate-500">Saved automatically to local storage</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Agency / Regulator Name *</span>
          <input
            type="text"
            required
            value={agencyName}
            onChange={(e) => setAgencyName(e.target.value)}
            placeholder={`e.g., ${brief.target.centralBank.name}`}
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Jurisdiction</span>
          <select
            value={jurisdiction}
            onChange={(e) =>
              setJurisdiction(e.target.value as StakeholderContact['jurisdiction'])
            }
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="Target">Target ({brief.target.countryName})</option>
            <option value="Home">Home ({brief.home.countryName})</option>
            <option value="Corridor">Cross-Border / Bloc</option>
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Initial Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StakeholderStatus)}
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            {statusKeys.map((key) => (
              <option key={key} value={key}>
                {STAKEHOLDER_STATUS_LABELS[key]}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Role / Permit Mandate</span>
          <input
            type="text"
            value={roleMandate}
            onChange={(e) => setRoleMandate(e.target.value)}
            placeholder="e.g., Sandbox approval or local counsel"
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Contact Person / Desk</span>
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="e.g., Licensing Desk / Jane Doe"
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </label>

        <label className="space-y-1 text-xs">
          <span className="font-medium text-slate-700 block">Email / Phone / Portal</span>
          <input
            type="text"
            value={contactDetails}
            onChange={(e) => setContactDetails(e.target.value)}
            placeholder="e.g., licensing@authority.gov · +260..."
            className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </label>
      </div>

      <label className="space-y-1 text-xs block">
        <span className="font-medium text-slate-700 block">Outreach Notes</span>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Next steps, fee quote, or meeting follow-up..."
          className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
        />
      </label>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
        <button type="button" onClick={onCancel} className={`${BTN_SECONDARY} w-full sm:w-auto`}>
          Cancel
        </button>
        <button type="submit" className={`${BTN_PRIMARY_EMERALD} w-full sm:w-auto`}>
          Save Stakeholder
        </button>
      </div>
    </form>
  );
}
