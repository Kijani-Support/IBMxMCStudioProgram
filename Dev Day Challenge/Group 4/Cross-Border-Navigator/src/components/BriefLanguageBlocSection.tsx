import { Globe2, Languages } from 'lucide-react';
import { LaunchBrief, SourceRef } from '../lib/types';
import { SourceTag } from './SourceTag';

interface BriefLanguageBlocSectionProps {
  brief: LaunchBrief;
  onInspectSource: (source: SourceRef) => void;
}

export function BriefLanguageBlocSection({
  brief,
  onInspectSource,
}: BriefLanguageBlocSectionProps) {
  const { home, target, languages, blocs } = brief;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* 4. Language & Legal Operations */}
      <section
        id="language"
        aria-labelledby="heading-language"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col justify-between gap-5 print-break-inside-avoid"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <Languages className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-language" className="text-base font-semibold text-slate-900">
                04. Language &amp; Business Operations
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-600">
              {languages.differs ? 'Language Shift' : 'No Shift'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">{home.countryName} Official</p>
              <p className="font-semibold text-slate-900">
                {languages.homeOfficial.value.join(', ')}
              </p>
              <p className="text-xs text-slate-500">
                Spoken: {languages.homeSpoken.value.join(', ')}
              </p>
              <SourceTag source={languages.homeOfficial.source} onInspect={onInspectSource} compact />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">{target.countryName} Official</p>
              <p className="font-semibold text-emerald-900">
                {languages.targetOfficial.value.join(', ')}
              </p>
              <p className="text-xs text-slate-500">
                Spoken: {languages.targetSpoken.value.join(', ')}
              </p>
              <SourceTag source={languages.targetOfficial.source} onInspect={onInspectSource} compact />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2 text-sm text-slate-700 leading-relaxed">
            <p className="font-medium text-slate-900">{languages.shiftSummary}</p>
            <p>{languages.operationalImpact}</p>
          </div>
        </div>

        {languages.targetNoteSource && (
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Legal &amp; contractual language note</span>
            <SourceTag source={languages.targetNoteSource} onInspect={onInspectSource} compact />
          </div>
        )}
      </section>

      {/* 5. Regional Blocs & Cross-Border Corridor */}
      <section
        id="blocs"
        aria-labelledby="heading-blocs"
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col justify-between gap-5 print-break-inside-avoid"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <Globe2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
              <h2 id="heading-blocs" className="text-base font-semibold text-slate-900">
                05. Shared Regional Blocs &amp; Trade Corridor
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">{home.countryName} Blocs</p>
              <p className="font-medium text-slate-900">
                {blocs.homeBlocs.value.join(' · ')}
              </p>
              <SourceTag source={blocs.homeBlocs.source} onInspect={onInspectSource} compact />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">{target.countryName} Blocs</p>
              <p className="font-medium text-emerald-900">
                {blocs.targetBlocs.value.join(' · ')}
              </p>
              <SourceTag source={blocs.targetBlocs.source} onInspect={onInspectSource} compact />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-3">
            {blocs.implications.map((imp, idx) => (
              <div key={idx} className="space-y-1">
                <p className="text-xs font-semibold text-slate-900">
                  <span
                    className={
                      imp.kind === 'shared'
                        ? 'text-emerald-800'
                        : imp.kind === 'exit'
                          ? 'text-amber-800'
                          : 'text-slate-900'
                    }
                  >
                    {imp.title}
                  </span>
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{imp.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {blocs.targetNoteSource && (
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Customs, data flows &amp; recognition note</span>
            <SourceTag source={blocs.targetNoteSource} onInspect={onInspectSource} compact />
          </div>
        )}
      </section>
    </div>
  );
}
