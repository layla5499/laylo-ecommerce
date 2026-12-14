import { describe, expect, it } from 'vitest';
import { couponDiscount, shippingFeeFor, lineKeyOf } from '../src/services/pricing.service.js';
import { detectImageType } from '../src/middleware/upload.js';

const settings = { freeShippingThreshold: 10000, standardShippingFee: 799, expressShippingFee: 1999 };

describe('pricing rules', () => {
  it('applies percentage coupons with a cap', () => {
    expect(couponDiscount({ type: 'PERCENTAGE', value: 10, maxDiscount: null }, 20000)).toBe(2000);
    expect(couponDiscount({ type: 'PERCENTAGE', value: 25, maxDiscount: 5000 }, 40000)).toBe(5000);
  });

  it('never discounts more than the subtotal', () => {
    expect(couponDiscount({ type: 'FIXED', value: 5000 }, 3000)).toBe(3000);
    expect(couponDiscount(null, 3000)).toBe(0);
  });

  it('gives free standard shipping above the threshold only', () => {
    expect(shippingFeeFor(settings, 'STANDARD', 9999)).toBe(799);
    expect(shippingFeeFor(settings, 'STANDARD', 10000)).toBe(0);
    expect(shippingFeeFor(settings, 'EXPRESS', 50000)).toBe(1999);
    expect(shippingFeeFor(settings, 'STANDARD', 0)).toBe(0);
  });

  it('builds stable cart line keys', () => {
    expect(lineKeyOf('p1', null)).toBe('p1:base');
    expect(lineKeyOf('p1', 'v1')).toBe('p1:v1');
  });
});

describe('upload validation', () => {
  it('detects real image signatures and rejects others', () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('jpg');
    expect(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe('png');
    expect(detectImageType(Buffer.from('<?php echo "hi"; ?>'))).toBeNull();
  });
});
