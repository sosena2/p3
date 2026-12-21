import { describe, expect, it } from 'vitest';
import SearchBar from '../components/SearchBar.jsx';

describe('SearchBar', () => {
  it('is defined as a component', () => {
    expect(typeof SearchBar).toBe('function');
  });
});
