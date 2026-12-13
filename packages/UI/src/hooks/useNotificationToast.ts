import { agent } from '@devlaunchers/utility';
import { useRouter } from 'next/router';
import * as React from 'react';
import { toast } from 'react-toastify';
import Toast from '../components/molecules/Toast';
import { useUserDataContext } from '../context/UserDataContext';

const pollIntervalMs = 30_000;
const autoCloseMs = 6_000;
const maxCommentPreview = 120;
// Wider than react-toastify's 320px column; never wider than the screen
const toastWidth = 'min(480px, calc(100vw - 2rem))';

/*
 * Module-level state, shared by every component that uses this hook
 * (NotificationPopover renders in both the desktop and mobile navigation),
 * so notifications are fetched by one poller and each one is toasted once.
 */
let seenIds = new Set<number>();
let seededForUserId: number | null = null;
let isFetching = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let activeHooks = 0;
let latest: {
  userId: number | null;
  ownedIdeaIds: Set<number>;
  onNew?: () => void;
} = { userId: null, ownedIdeaIds: new Set() };

function openIdea(ideaId: number) {
  window.location.assign(`/ideaspace/workshop/${ideaId}`);
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** The parts of a /notifications?populate=deep item this hook reads */
interface NotificationEventAttributes {
  action?: string;
  entityName?: string;
  entityId?: number | string;
  content?: string;
  eventUser?: { data?: { attributes?: { username?: string } } };
}
interface NotificationItem {
  id: number;
  attributes: {
    readDateTime?: string | null;
    event?: { data?: { attributes?: NotificationEventAttributes } };
  };
}

const ignoreError = () => undefined;

function showCommentToast(
  notification: NotificationItem,
  event: NotificationEventAttributes,
  isIdeaOwner: boolean
) {
  const { entityName, entityId, content } = event;
  const commenter = event.eventUser?.data?.attributes?.username;

  const title = isIdeaOwner
    ? 'New comment on your idea'
    : 'New comment on an idea you participated in';

  const body = React.createElement(
    React.Fragment,
    null,
    commenter ? React.createElement('strong', null, commenter) : 'Someone',
    ' commented on ',
    React.createElement('strong', null, `"${entityName}"`),
    content ? `: ${truncate(content, maxCommentPreview)}` : ''
  );

  toast(
    ({ closeToast }) =>
      React.createElement(Toast, {
        variant: 'info',
        title,
        onClose: closeToast,
        children: body,
      }),
    {
      toastId: `comment-notification-${notification.id}`,
      position: 'top-right',
      autoClose: autoCloseMs,
      hideProgressBar: true,
      closeButton: false,
      closeOnClick: true,
      pauseOnHover: true,
      // Let the Toast component draw the whole card
      style: {
        background: 'transparent',
        boxShadow: 'none',
        padding: 0,
        minHeight: 0,
        cursor: 'pointer',
        width: toastWidth,
        // The toast column is pinned to the right edge of the screen: pull
        // the wider toast left so its right edge stays lined up with it
        marginLeft: `calc(100% - ${toastWidth})`,
      },
      bodyStyle: { padding: 0, margin: 0 },
      onClick: () => {
        agent.Notifications.markRead(notification.id).catch(ignoreError);
        openIdea(Number(entityId));
      },
    }
  );
}

async function fetchNotifications() {
  const { userId, ownedIdeaIds, onNew } = latest;
  if (isFetching || !userId) return;
  isFetching = true;

  try {
    const response: unknown = await agent.Notifications.getRecent();
    if (!Array.isArray(response)) return;
    const data = response as NotificationItem[];

    // First fetch for this user: remember what already exists so only
    // notifications created from now on produce a toast.
    if (seededForUserId !== userId) {
      seenIds = new Set(data.map((n) => n.id));
      seededForUserId = userId;
      return;
    }

    const fresh = data.filter((n) => !seenIds.has(n.id));
    if (fresh.length === 0) return;
    fresh.forEach((n) => seenIds.add(n.id));

    // Oldest first, so the newest toast ends up on top
    [...fresh].reverse().forEach((n) => {
      const event = n.attributes?.event?.data?.attributes;
      if (!event || n.attributes.readDateTime) return;
      if (event.action !== 'Commented') return;
      showCommentToast(n, event, ownedIdeaIds.has(Number(event.entityId)));
    });

    onNew?.();
  } catch (error) {
    console.error('Notification fetch error:', error);
  } finally {
    isFetching = false;
  }
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') fetchNotifications();
  }, pollIntervalMs);
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') fetchNotifications();
}

/**
 * Shows a toast when a new comment notification arrives for the signed-in
 * user (idea owner or previous commenter). Polls while the tab is visible
 * and also checks on route changes.
 *
 * @param onNewNotifications called after new notifications were found,
 *   e.g. to refresh the notification popover's list and badge.
 */
export default function useNotificationToast(onNewNotifications?: () => void) {
  const { isAuthenticated, userData } = useUserDataContext();
  const router = useRouter();

  // ownedCards / idea_cards are filled in from /users/me but are not part of
  // the context's DEFAULT_USER type
  const cards = userData as typeof userData &
    Partial<Record<'ownedCards' | 'idea_cards', { id: number }[]>>;
  const ownedCards = cards.ownedCards;
  const authoredCards = cards.idea_cards;
  const userId: number | null = userData?.id || null;
  const ownedIdeaIds = React.useMemo(() => {
    const ids = new Set<number>();
    [...(ownedCards ?? []), ...(authoredCards ?? [])].forEach(
      (card) => card?.id && ids.add(Number(card.id))
    );
    return ids;
  }, [ownedCards, authoredCards]);

  // Keep the shared poller pointed at the current user's data
  React.useEffect(() => {
    latest = {
      userId: isAuthenticated ? userId : null,
      ownedIdeaIds,
      onNew: onNewNotifications,
    };
  }, [isAuthenticated, userId, ownedIdeaIds, onNewNotifications]);

  React.useEffect(() => {
    if (!isAuthenticated || !userId) return;

    activeHooks += 1;
    fetchNotifications();
    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      activeHooks -= 1;
      if (activeHooks === 0) {
        stopPolling();
        document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange
        );
      }
    };
  }, [isAuthenticated, userId]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    const handleRouteChange = () => fetchNotifications();
    router.events.on('routeChangeComplete', handleRouteChange);
    return () => router.events.off('routeChangeComplete', handleRouteChange);
  }, [isAuthenticated, router.events]);
}
