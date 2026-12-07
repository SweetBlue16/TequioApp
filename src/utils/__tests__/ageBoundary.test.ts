import { validateLegalAdultAge } from '../formValidators';

describe('Adult registration boundary', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date(2026, 4, 10, 12)));
  afterEach(() => jest.useRealTimers());

  it.each([
    ['2008-05-10', true], ['2008-05-11', false], ['2008-05-09', true],
    ['1999-02-29', false], ['1900-01-01', false], ['', false],
  ] as const)('evaluates the calendar date %s in local time', (birthDate, expected) => {
    expect(validateLegalAdultAge(birthDate).isValid).toBe(expected);
  });
});
