import {
  getMexicoMinDateTimeLocal, validateBatchDeadline, validateBatchDescription,
  validateBatchName, validateMinimumGoal, validatePackageDraft,
} from '../batchValidators';

const draft = { packageName: 'Bolsa', content: '500 g', price: '19.50', availableQuantity: '4' };

describe('Closed package publication', () => {
  it('accepts a complete package with a positive price and whole units', () => {
    expect(validatePackageDraft(draft, [])).toEqual({});
  });

  it('rejects a duplicate name independently of spaces and case', () => {
    const existing = { ...draft, packageName: ' BOLSA ', price: 19.5, availableQuantity: 4 };
    expect(validatePackageDraft(draft, [existing])).toEqual({
      packageName: 'Ya agregaste un paquete con ese mismo nombre en este lote.',
    });
  });

  it.each([
    ['packageName', ' '], ['packageName', 'a'], ['packageName', 'a'.repeat(151)],
    ['content', ''], ['content', 'x'], ['content', 'x'.repeat(301)],
    ['price', ''], ['price', '0'], ['price', 'Infinity'], ['price', '10000000'],
    ['availableQuantity', ''], ['availableQuantity', '1.5'], ['availableQuantity', '-1'],
  ])('rejects an invalid %s without reporting unrelated errors (%s)', (field, value) => {
    const result = validatePackageDraft({ ...draft, [field]: value }, []);
    expect(result).toEqual({ [field]: expect.any(String) });
  });

  it.each([
    ['', '', false], ['ab', 'short', false], ['abc', '0123456789', true],
    ['x'.repeat(150), 'x'.repeat(600), true], ['x'.repeat(151), 'x'.repeat(601), false],
  ])('enforces the title and description boundaries', (name, description, valid) => {
    expect(validateBatchName(String(name)) === null).toBe(valid);
    expect(validateBatchDescription(String(description)) === null).toBe(valid);
  });

  it.each([['', false], ['0', false], ['1.5', false], ['4', true], ['5', false]])(
    'checks a goal of %s against four available packages', (goal, valid) => {
      expect(validateMinimumGoal(String(goal), 4) === null).toBe(valid);
    },
  );

  it('rejects the current Mexico City minute and accepts the next one across midnight', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T05:59:00Z'));
    try {
      expect(getMexicoMinDateTimeLocal()).toBe('2026-12-03T23:59');
      for (const deadline of ['', 'invalid', '2026-12-03T23:59']) {
        expect(validateBatchDeadline(deadline)).toEqual(expect.any(String));
      }
      expect(validateBatchDeadline('2026-12-04T00:00')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});
