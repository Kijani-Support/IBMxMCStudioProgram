import { Fragment, useMemo } from 'react';
import { InlineToken, parseMarkdownBlocks } from '../lib/markdownFormat';

interface FormattedAdvisorTextProps {
  text: string;
}

function renderInline(tokens: InlineToken[]) {
  return tokens.map((tok, idx) => {
    if (tok.type === 'bold') {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {tok.value}
        </strong>
      );
    }
    if (tok.type === 'italic') {
      return (
        <em key={idx} className="italic text-slate-700">
          {tok.value}
        </em>
      );
    }
    if (tok.type === 'code') {
      return (
        <code
          key={idx}
          className="font-mono text-[12px] bg-slate-200/70 text-slate-900 px-1.5 py-0.5 rounded"
        >
          {tok.value}
        </code>
      );
    }
    if (tok.type === 'citation') {
      return (
        <span
          key={idx}
          className="font-mono text-[11px] font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"
        >
          {tok.value}
        </span>
      );
    }
    return <Fragment key={idx}>{tok.value}</Fragment>;
  });
}

export function FormattedAdvisorText({ text }: FormattedAdvisorTextProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-800">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          const sizeClass =
            block.level <= 2
              ? 'text-sm font-bold text-slate-900 pt-1 border-b border-slate-200 pb-1'
              : 'text-xs font-semibold uppercase tracking-wide text-emerald-900 pt-1';
          return (
            <h4 key={idx} className={sizeClass}>
              {renderInline(block.tokens)}
            </h4>
          );
        }

        if (block.type === 'divider') {
          return <hr key={idx} className="border-slate-200 my-2" />;
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700"
            >
              {renderInline(block.tokens)}
            </blockquote>
          );
        }

        if (block.type === 'code-block') {
          return (
            <pre
              key={idx}
              className="bg-slate-900 text-slate-100 rounded-lg p-3 text-xs font-mono overflow-x-auto"
            >
              <code>{block.code}</code>
            </pre>
          );
        }

        if (block.type === 'unordered-list') {
          return (
            <ul key={idx} className="space-y-1.5 pl-4 list-disc marker:text-emerald-700">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="text-slate-800">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered-list') {
          return (
            <ol key={idx} className="space-y-1.5 pl-5 list-decimal marker:font-mono marker:text-xs marker:font-semibold marker:text-emerald-800">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="text-slate-800 pl-0.5">
                  {renderInline(item)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                    {block.headers.map((header, hIdx) => (
                      <th key={hIdx} className="py-2 px-3 font-semibold">
                        {renderInline(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="align-top">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-2 px-3 text-slate-700">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="text-slate-800">
            {renderInline(block.tokens)}
          </p>
        );
      })}
    </div>
  );
}
