import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CodeInput from '../CodeInput';

function Challenge() {
  const [value, setValue] = useState('');
  return <CodeInput value={value} onChange={setValue} />;
}

describe('Security code keyboard navigation', () => {
  it('preserves leading zeroes and allows correcting digits with arrows and backspace', async () => {
    const user = userEvent.setup();
    render(<Challenge />);
    const digits = screen.getAllByLabelText(/^Dígito/);
    await user.click(digits[0]);
    await user.keyboard('x01');
    expect(digits[0]).toHaveValue('0');
    expect(digits[1]).toHaveValue('1');
    expect(digits[2]).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(digits[1]).toHaveFocus();
    await user.keyboard('{ArrowRight}{Backspace}');
    expect(digits[1]).toHaveFocus();
    expect(digits[1]).toHaveValue('');
    await user.keyboard('23456');
    expect(digits[5]).toHaveFocus();
    expect(digits.map(input => (input as HTMLInputElement).value).join('')).toBe('023456');
  });
});
