export interface AutocompleteOption {
  value: string;
  label: string;
  description?: string;
}

export interface AutocompleteSelectConfig {
  label: string;
  placeholder?: string;
  options: AutocompleteOption[];
  selectedValue?: string;
  required?: boolean;
  disabled?: boolean;
  onSelect?: (option: AutocompleteOption) => void;
}

export class AutocompleteSelectModel {
  readonly label: string;
  readonly placeholder: string;
  readonly options: AutocompleteOption[];
  readonly required: boolean;
  readonly disabled: boolean;
  selectedValue: string;
  searchQuery = "";
  private readonly onSelectCallback?: (option: AutocompleteOption) => void;

  constructor(config: AutocompleteSelectConfig) {
    this.label = config.label;
    this.placeholder = config.placeholder ?? "Cari atau pilih...";
    this.options = config.options;
    this.selectedValue = config.selectedValue ?? "";
    this.required = config.required ?? false;
    this.disabled = config.disabled ?? false;
    this.onSelectCallback = config.onSelect;
  }

  get selectedOption(): AutocompleteOption | undefined {
    return this.options.find((opt) => opt.value === this.selectedValue);
  }

  filterOptions(query: string): AutocompleteOption[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return this.options;
    }
    return this.options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(normalized) ||
        opt.value.toLowerCase().includes(normalized) ||
        (opt.description?.toLowerCase().includes(normalized) ?? false),
    );
  }

  select(option: AutocompleteOption): void {
    this.selectedValue = option.value;
    this.searchQuery = option.label;
    this.onSelectCallback?.(option);
  }
}
