import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getTranslation } from '../../utils/translations';
import TagOrganizationSection from './TagOrganizationSection';

describe('TagOrganizationSection', () => {
  it.each([
    ['en', ['Unused', '1 entry', '2 entries']],
    ['fr', ['Inutilisé', '1 entrée', '2 entrées']],
  ] as const)('counts how many entries use each tag in %s', (language, labels) => {
    render(
      <TagOrganizationSection
        allTags={['alpha', 'beta', 'gamma']}
        localConfig={{ language }}
        setLocalConfig={vi.fn()}
        renameDrafts={{}}
        setRenameDrafts={vi.fn()}
        tagUsage={{ alpha: 0, beta: 1, gamma: 2 }}
        isDark={false}
        t={(key, params) => getTranslation(language, key, params)}
      />,
    );

    for (const label of labels) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it.each([
    ['en', '1 entry · 2 entries by co-writers', '1 entry by co-writers', 'Only co-writers of your shared diaries use this tag'],
    ['fr', '1 entrée · 2 entrées de coauteurs', '1 entrée de coauteurs', 'Seuls les coauteurs de vos journaux partagés utilisent ce tag'],
  ] as const)('counts the co-writers’ entries apart in %s, and leaves a tag only they use to them', (language, both, theirs, note) => {
    const onDeleteTag = vi.fn();
    render(
      <TagOrganizationSection
        allTags={['kite', 'repair']}
        localConfig={{ language }}
        setLocalConfig={vi.fn()}
        renameDrafts={{}}
        setRenameDrafts={vi.fn()}
        tagUsage={{ kite: 1 }}
        sharedTagUsage={{ kite: 2, repair: 1 }}
        onDeleteTag={onDeleteTag}
        isDark
        t={(key, params) => getTranslation(language, key, params)}
      />,
    );

    expect(screen.getByText(both)).toBeInTheDocument();
    expect(screen.getByText(theirs)).toBeInTheDocument();
    const names = screen.getAllByRole('textbox').filter((field) => field.getAttribute('name')?.startsWith('tag-name-'));
    expect(names.map((field) => field.hasAttribute('readonly'))).toEqual([false, true]);
    expect(names[1]).toHaveAccessibleDescription(expect.stringContaining(note));
    const deletes = screen.getAllByRole('button').filter((button) => button.classList.contains('tag-manager-delete'));
    expect(deletes).toHaveLength(1);
  });

  it.each([
    ['en', '1 entry · 2 log items · 1 entry by co-writers', '1 log item'],
    ['es', '1 entrada · 2 elementos de registro · 1 entrada de coautores', '1 elemento de registro'],
  ] as const)('counts the writer’s log items with their entries in %s, a tag only items carry being theirs', (language, both, items) => {
    render(
      <TagOrganizationSection
        allTags={['kite', 'trip']}
        localConfig={{ language }}
        setLocalConfig={vi.fn()}
        renameDrafts={{}}
        setRenameDrafts={vi.fn()}
        tagUsage={{ kite: 1 }}
        sharedTagUsage={{ kite: 1, trip: 3 }}
        lifeItemUsage={{ kite: 2, trip: 1 }}
        isDark
        t={(key, params) => getTranslation(language, key, params)}
      />,
    );

    expect(screen.getByText(both)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`^${items}`))).toBeInTheDocument();
    const names = screen.getAllByRole('textbox').filter((field) => field.getAttribute('name')?.startsWith('tag-name-'));
    expect(names.map((field) => field.hasAttribute('readonly'))).toEqual([false, false]);
  });
});
