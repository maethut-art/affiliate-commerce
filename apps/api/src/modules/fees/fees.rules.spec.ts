import { calculateFees, totalFees } from './fees.rules';

describe('calculateFees', () => {
  it('charges GP per item, a transaction fee on the total, a flat order fee, and VAT on all three', () => {
    const fees = calculateFees(
      [
        { lineTotal: 90_000, gpBps: 1000 }, // ฿900 beauty at 10%
        { lineTotal: 69_000, gpBps: 300 }, // ฿690 electronics at 3%
      ],
      { paymentFeeBps: 300, orderFee: 100, vatBps: 700 },
    );
    expect(fees).toEqual({
      gpAmount: 9_000 + 2_070, // ฿90 + ฿20.70
      paymentFeeBps: 300,
      paymentFeeAmount: 4_770, // 3% of ฿1,590
      orderFeeAmount: 100,
      vatBps: 700,
      vatAmount: 1_115, // 7% of ฿159.40 = ฿11.158 -> ฿11.15
    });
    expect(totalFees(fees)).toBe(17_055);
  });

  it('charges nothing extra when the settings are zero', () => {
    expect(totalFees(calculateFees([{ lineTotal: 10_000, gpBps: 0 }], { paymentFeeBps: 0, orderFee: 0, vatBps: 0 }))).toBe(0);
  });
});
