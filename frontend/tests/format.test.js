import { describe, expect, it } from 'vitest';
import { money, toCents, toDollars, lineKey, titleCase } from '../src/utils/format';

describe('format helpers', () => {
  it('formats cents as currency', () => {
    expect(money(19999)).toBe('$199.99');
    expect(money(0)).toBe('$0.00');
  });
  it('converts between dollars and cents without float errors', () => {
    expect(toCents('19.99')).toBe(1999);
    expect(toCents('0.1')).toBe(10);
    expect(toDollars(1999)).toBe('19.99');
    expect(toDollars(null)).toBe('');
  });
  it('builds cart line keys and readable labels', () => {
    expect(lineKey('p', null)).toBe('p:base');
    expect(titleCase('PARTIALLY_REFUNDED')).toBe('Partially Refunded');
  });
});
