import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createAppStatusService, type Announcement, type AppStatus } from '../../services/api';
import { setAppLimits } from '../../utils/appLimits';
import { APP_STATUS_CHECK_EVENT } from '../../utils/appStatusCheck';

/** Whether an answer reads as the app status (a proxy's page or an older server's answer does not). */
function isAppStatus(data: unknown): data is AppStatus {
  const candidate = data as Partial<AppStatus> | null;
  return Boolean(candidate && typeof candidate === 'object' && candidate.maintenance && candidate.limits);
}

/** How often the signed-in app asks again, besides when the tab comes back and when a request answers `503`. */
export const APP_STATUS_REFRESH_MS = 5 * 60_000;

export interface AppStatusState {
  /** Read-only maintenance while it is on, else null. */
  readonly maintenance: AppStatus['maintenance'] | null;
  /** The announcement to show: published, not past its end, and not dismissed by this writer. */
  readonly announcement: Announcement | null;
  readonly dismiss: (id: string) => void;
}

/**
 * The deployment's app-wide settings as the signed-in app needs them: read on sign-in, every five minutes, when the
 * tab comes back, and as soon as a request answers `503` (maintenance may have just started). Each read keeps the
 * limits in effect for the app (`setAppLimits`). Dismissing hides the announcement at once, and for good once the API
 * keeps it (during maintenance it cannot: it then stays hidden until the page reloads).
 */
export function useAppStatus(): AppStatusState {
  const service = useAuthenticatedService(createAppStatusService);
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const loading = useRef(false);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      const result = await service.status();
      if (isAppStatus(result.data)) {
        setStatus(result.data);
        setAppLimits(result.data.limits);
      }
    } finally {
      loading.current = false;
    }
  }, [service]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), APP_STATUS_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    const onCheck = () => void load();
    document.addEventListener('visibilitychange', onVisible);
    globalThis.addEventListener(APP_STATUS_CHECK_EVENT, onCheck);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      globalThis.removeEventListener(APP_STATUS_CHECK_EVENT, onCheck);
    };
  }, [load]);

  const dismiss = useCallback((id: string) => {
    setHiddenId(id);
    void service.dismissAnnouncement(id);
  }, [service]);

  const announcement = status?.announcement;
  return {
    maintenance: status?.maintenance.readOnly ? status.maintenance : null,
    announcement: announcement && !announcement.dismissed && announcement.id !== hiddenId ? announcement : null,
    dismiss,
  };
}
