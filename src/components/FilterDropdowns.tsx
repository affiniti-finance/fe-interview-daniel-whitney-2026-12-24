import { NO_FILTERS, type TransactionFilters } from '../lib/filters';
import { CATEGORIES, STATUSES, TYPES } from '../lib/options';

interface FilterDropdownsProps {
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
}

export function FilterDropdowns({ filters, onChange }: FilterDropdownsProps) {
  const hasFilters = Object.values(filters).some((value) => value !== null);

  return (
    <div className="filters">
      {hasFilters && (
        <button
          type="button"
          className="clear-filters"
          onClick={() => onChange(NO_FILTERS)}
        >
          Clear filters
        </button>
      )}
      <Dropdown
        label="Filter by status"
        allLabel="All statuses"
        options={STATUSES}
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
      />
      <Dropdown
        label="Filter by type"
        allLabel="All types"
        options={TYPES}
        value={filters.type}
        onChange={(type) => onChange({ ...filters, type })}
      />
      <Dropdown
        label="Filter by category"
        allLabel="All categories"
        options={CATEGORIES}
        value={filters.category}
        onChange={(category) => onChange({ ...filters, category })}
      />
    </div>
  );
}

interface DropdownProps<T extends string> {
  label: string;
  allLabel: string;
  options: T[];
  value: T | null;
  onChange: (value: T | null) => void;
}

function Dropdown<T extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
}: DropdownProps<T>) {
  return (
    <select
      className="filter-select"
      aria-label={label}
      value={value ?? ''}
      onChange={(event) =>
        onChange(options.find((option) => option === event.target.value) ?? null)
      }
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
