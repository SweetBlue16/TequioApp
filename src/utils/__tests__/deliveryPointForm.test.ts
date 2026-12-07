import {
  validateBusinessHoursRange, validateDeliveryPointForm, matchAllowedMunicipality,
} from '../deliveryPointValidators';

const point = {
  name: 'Mercado local', street: 'Calle Juárez', number: 'Km 2.5',
  neighborhood: 'Centro', zipCode: '91000', city: 'Xalapa',
  latitude: 19.54, longitude: -96.91, businessHours: '09:00 - 17:00',
};

describe('Delivery point form', () => {
  it.each(['91000', '91699'])('accepts the regional postal code boundary %s', zipCode => {
    expect(validateDeliveryPointForm({ ...point, zipCode })).toEqual({});
  });

  it.each([
    ['name', ''], ['street', 'ab'], ['name', 'x'.repeat(151)], ['name', '!!!!'],
    ['number', ''], ['number', 'x'.repeat(51)], ['number', 'XYZ'],
    ['zipCode', ''], ['zipCode', '9100'], ['zipCode', '90999'], ['zipCode', '91700'],
    ['city', ''], ['city', 'Monterrey'], ['references', 'ab'], ['references', 'x'.repeat(401)],
  ])('flags the invalid %s field (%s)', (field, value) => {
    expect(validateDeliveryPointForm({ ...point, [field]: value })).toEqual({ [field]: expect.any(String) });
  });

  it('recognizes an accented municipality with surrounding whitespace', () => {
    expect(matchAllowedMunicipality('  COATÉPEC  ')).toBe('Coatepec');
    expect(matchAllowedMunicipality(' ')).toBeNull();
  });

  it.each([
    ['09:00', '17:00', true], ['09:00', '09:00', false], ['18:00', '09:00', false],
    ['24:00', '17:00', false], ['09:00', '17:60', false],
  ])('validates the business interval %s to %s', (open, close, valid) => {
    expect(validateBusinessHoursRange(String(open), String(close)) === null).toBe(valid);
  });
});
