import { useRef, type KeyboardEvent } from 'react';

import type { LifeDashboard } from '../../services/api';
import type { TranslationFunction } from '../../types';

interface LifeDashboardTabsProps {
  readonly dashboards: readonly LifeDashboard[];
  readonly selected: number;
  readonly onSelect: (id: number) => void;
  /** The id of the panel the tabs show. */
  readonly panelId: string;
  /** The id each tab takes, from its dashboard's. */
  readonly tabId: (dashboardId: number) => string;
  readonly t: TranslationFunction;
}

/**
 * The writer's dashboards as tabs, in their order: the arrow keys, Home and End move between them (the one reached is
 * shown), and Tab leaves for the dashboard shown.
 */
function LifeDashboardTabs({ dashboards, selected, onSelect, panelId, tabId, t }: LifeDashboardTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    const index = dashboards.findIndex((dashboard) => dashboard.id === selected);
    const last = dashboards.length - 1;
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = dashboards[(next + dashboards.length) % dashboards.length]!;
    onSelect(target.id);
    listRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(tabId(target.id))}`)?.focus();
  };
  return (
    <div ref={listRef} className="life-dashboard-tabs" role="tablist" aria-label={t('lifeDashboardsTabs')} onKeyDown={onKeyDown}>
      {dashboards.map((dashboard) => {
        const current = dashboard.id === selected;
        return (
          <button
            key={dashboard.id}
            id={tabId(dashboard.id)}
            type="button"
            role="tab"
            className="life-dashboard-tab"
            aria-selected={current}
            aria-controls={panelId}
            tabIndex={current ? 0 : -1}
            onClick={() => onSelect(dashboard.id)}
          >
            {dashboard.name}
          </button>
        );
      })}
    </div>
  );
}

export default LifeDashboardTabs;
