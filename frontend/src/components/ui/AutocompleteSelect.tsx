"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";
import {
  AutocompleteOption,
  AutocompleteSelectModel,
} from "@/lib/models/AutocompleteSelectModel";

interface AutocompleteSelectProps {
  model: AutocompleteSelectModel;
}

export function AutocompleteSelect({ model }: AutocompleteSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(model.selectedValue);

  const filtered = useMemo(() => model.filterOptions(query), [model, query]);
  const activeOption = model.options.find((o) => o.value === selected);

  const handleSelect = (opt: AutocompleteOption) => {
    model.select(opt);
    setSelected(opt.value);
    setQuery("");
    setOpen(false);
  };

  return (
    <div className="relative w-full">
      <label className="mb-1.5 block text-sm font-medium text-primary">
        {model.label}
        {model.required && <span className="ml-1 text-danger">*</span>}
      </label>

      <button
        type="button"
        disabled={model.disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-lg border border-subtle bg-surface px-3 py-2 text-left text-sm text-primary shadow-sm transition hover:bg-elevated disabled:opacity-50"
      >
        <span className={activeOption ? "text-primary" : "text-secondary"}>
          {activeOption ? activeOption.label : model.placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-secondary" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-subtle bg-surface shadow-lg">
          <div className="flex items-center border-b border-subtle px-3 py-2">
            <Search className="mr-2 h-4 w-4 text-secondary" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik untuk mencari..."
              className="w-full bg-transparent text-sm text-primary outline-none placeholder:text-secondary"
              autoFocus
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-secondary">Tidak ada hasil</li>
            ) : (
              filtered.map((opt) => (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-primary hover:bg-elevated"
                  >
                    <div>
                      <div className="font-medium">{opt.label}</div>
                      {opt.description && (
                        <div className="text-xs text-secondary">{opt.description}</div>
                      )}
                    </div>
                    {opt.value === selected && <Check className="h-4 w-4 text-accent" />}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
