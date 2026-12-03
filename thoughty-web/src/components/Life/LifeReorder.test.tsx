import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { moveItem } from './lifeOrder';
import LifeReorderHandle, { LifeReorderHelp } from './LifeReorder';
import { t } from './life.test-helpers';

function List() {
  const [names, setNames] = useState(['Health', 'Work', 'Friends']);
  const move = (from: number, to: number) => setNames((current) => moveItem(current, from, to));
  return (
    <>
      <LifeReorderHelp t={t} />
      <ul>
        {names.map((name, index) => (
          <li key={name}>{name}<LifeReorderHandle name={name} index={index} count={names.length} onMove={move} t={t} /></li>
        ))}
      </ul>
    </>
  );
}

describe('LifeReorderHandle', () => {
  it('moves its item with the arrow keys and keeps the focus on it once the list is in its new order', () => {
    render(<List />);
    const handle = screen.getByRole('button', { name: 'Move Health' });
    handle.focus();

    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Work', 'Health', 'Friends']);
    expect(screen.getByRole('button', { name: 'Move Health' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('button', { name: 'Move Health' }), { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Move Work' }), { key: 'ArrowUp' });
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Work', 'Health', 'Friends']);
  });
});
