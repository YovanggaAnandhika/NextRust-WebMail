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
      <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {model.label}
        {model.required && <span className="ml-1 text-rose-500">*</span>}
      </label>

      <button
        type="button"
        disabled={model.disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 shadow-sm transition hover:border-slate-400 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <span className={activeOption ? "" : "text-slate-400"}>
          {activeOption ? activeOption.label : model.placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center border-b border-slate-200 px-3 py-2 dark:border-slate-800">
            <Search className="mr-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik untuk mencari..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              autoFocus
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-slate-500">
                Tidak ada hasil
              </li>
            ) : (
              filtered.map((opt) => (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <div>
                      <div className="font-medium">{opt.label}</div>
                      {opt.description && (
                        <div className="text-xs text-slate-500">
                          {opt.description}
                        </div>
                      )}
                    </div>
                    {opt.value === selected && (
                      <Check className="h-4 w-4 text-blue-600" />
                    )}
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
