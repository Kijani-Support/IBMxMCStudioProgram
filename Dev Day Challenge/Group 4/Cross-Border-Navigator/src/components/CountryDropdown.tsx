import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { CountryDossier } from '../lib/types';

interface CountryDropdownProps {
  id: string;
  label: string;
  value: string;
  dossiers: CountryDossier[];
  onChange: (id: string) => void;
  accent?: 'home' | 'target';
}

export function CountryDropdown({
  id,
  label,
  value,
  dossiers,
  onChange,
  accent = 'home',
}: CountryDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxId = useId();

  const selected = dossiers.find((d) => d.id === value) || dossiers[0];

  const filtered = dossiers.filter((d) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      d.countryName.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.overview.capital.value.toLowerCase().includes(q) ||
      d.overview.regionalBlocs.value.some((b) => b.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [isOpen]);

  const handleSelect = (dossierId: string) => {
    onChange(dossierId);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1.5">
        {label}
      </label>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full h-11 px-3 bg-slate-50 border rounded-lg text-sm font-medium text-slate-900 flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-700 ${
          isOpen ? 'border-emerald-700 bg-white ring-2 ring-emerald-700/20' : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className="truncate text-left">
          {selected ? `${selected.countryName} (${selected.fileName})` : 'Select country...'}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-emerald-800' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          style={{ top: '100%' }}
          className="absolute left-0 mt-1.5 w-full sm:min-w-[260px] z-40 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
        >
          <div className="p-2 border-b border-slate-200 bg-slate-50">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filtered.length > 0) {
                    e.preventDefault();
                    handleSelect(filtered[0].id);
                  }
                }}
                placeholder={`Filter ${dossiers.length} countries...`}
                aria-label={`Search ${label}`}
                className="w-full h-8 pl-8 pr-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-700 focus:border-emerald-700"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="max-h-64 overflow-y-auto divide-y divide-slate-100 py-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-xs text-slate-500 text-center">
                No country matches &ldquo;{query}&rdquo;
              </li>
            ) : (
              filtered.map((d) => {
                const isSelected = d.id === value;
                return (
                  <li key={d.id} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(d.id)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? accent === 'target'
                            ? 'bg-emerald-50 text-emerald-950'
                            : 'bg-slate-100 text-slate-950'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                          <span>{d.countryName}</span>
                          <span className="font-mono font-normal text-slate-400">
                            {d.fileName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate tabular-nums">
                          {d.overview.capital.value} · {d.overview.regionalBlocs.value.join(', ')} · VAT {d.tax.vatRaw}
                        </p>
                      </div>
                      {isSelected && (
                        <Check
                          className={`w-4 h-4 shrink-0 ${
                            accent === 'target' ? 'text-emerald-700' : 'text-slate-700'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
