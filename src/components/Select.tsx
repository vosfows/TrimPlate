import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export type SelectOption = { value: string; label: string; description?: string };

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  id?: string;
  'aria-label'?: string;
  className?: string;
}

export function Select({ value, onChange, options, id, 'aria-label': ariaLabel, className }: SelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', onDocClick);
      return () => document.removeEventListener('mousedown', onDocClick);
    }
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className={`select-wrap ${className ?? ''}`}>
      <button
        type="button"
        id={id}
        className={`select-trigger ${open ? 'open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="select-trigger-label">
          {selected ? (
            <>
              <span className="select-trigger-main">{selected.label}</span>
              {selected.description ? (
                <span className="select-trigger-desc">{selected.description}</span>
              ) : null}
            </>
          ) : (
            <span className="select-placeholder">Select…</span>
          )}
        </span>
        <ChevronDown size={18} className={`select-chevron ${open ? 'rot' : ''}`} />
      </button>
      {open && (
        <div className="select-menu" role="listbox">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`select-option ${active ? 'active' : ''}`}
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span className="select-option-text">
                  <span className="select-option-label">{opt.label}</span>
                  {opt.description ? (
                    <span className="select-option-desc">{opt.description}</span>
                  ) : null}
                </span>
                {active ? <Check size={16} className="select-option-check" /> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
