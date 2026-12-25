import { Input } from './shared/Input.jsx';

/**
 * Category dropdown filter for narrowing directory listings.
 */
export function CategoryFilter({
  categories = [],
  value = '',
  onChange,
  label,
  ariaLabel = 'Filter by category',
}) {
  return (
    <Input
      as="select"
      name="category"
      label={label}
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
      aria-label={ariaLabel}
    >
      <option value="">All categories</option>
      {categories.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </Input>
  );
}

export default CategoryFilter;
