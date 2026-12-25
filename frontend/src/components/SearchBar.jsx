import { Search } from 'lucide-react';
import { Input } from './shared/Input.jsx';

/**
 * Search input component used across Home and Map & Listings pages.
 */
export function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search business name, category, or area...',
  ariaLabel = 'Search businesses',
}) {
  return (
    <Input
      type="search"
      name="search"
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      leftIcon={<Search size={16} />}
    />
  );
}

export default SearchBar;
