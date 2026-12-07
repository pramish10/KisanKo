export const NOTIFICATIONS_REFRESH_EVENT = "kisanko:notifications-refresh";

export const triggerNotificationsRefresh = () => {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT));
};
