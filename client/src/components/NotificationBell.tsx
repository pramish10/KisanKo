import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangleIcon,
    BellIcon,
    CheckCheckIcon,
    PackageIcon,
    ShieldCheckIcon,
    TruckIcon,
    XIcon,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import type { NotificationItem, NotificationRole } from "../types";
import { NOTIFICATIONS_REFRESH_EVENT } from "../utils/notifications";

interface NotificationBellProps {
    role: NotificationRole;
}

const formatRelativeTime = (isoDate: string): string => {
    const timestamp = new Date(isoDate).getTime();
    if (Number.isNaN(timestamp)) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(isoDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
};

const getNotificationIcon = (type: NotificationItem["type"]) => {
    switch (type) {
        case "order":
            return {
                icon: PackageIcon,
                wrapClass: "bg-orange-50 text-app-orange",
            };
        case "delivery":
            return {
                icon: TruckIcon,
                wrapClass: "bg-emerald-50 text-app-green",
            };
        case "account":
            return {
                icon: ShieldCheckIcon,
                wrapClass: "bg-app-cream text-app-green",
            };
        case "product":
            return {
                icon: AlertTriangleIcon,
                wrapClass: "bg-amber-50 text-amber-600",
            };
        default:
            return {
                icon: BellIcon,
                wrapClass: "bg-app-cream text-app-green",
            };
    }
};

export default function NotificationBell({ role }: NotificationBellProps) {
    const { axios } = useAppContext();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);

    const fetchNotifications = useCallback(async () => {
        try {
            const { data } = await axios.get(`/api/notification/${role}`);
            if (data.success) {
                setNotifications(data.notifications || []);
                setUnreadCount(Number(data.unreadCount ?? 0));
            }
        } catch {
            // ignore background fetch errors
        } finally {
            setLoading(false);
        }
    }, [axios, role]);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const { data } = await axios.get(`/api/notification/${role}`);
                if (active && data.success) {
                    setNotifications(data.notifications || []);
                    setUnreadCount(Number(data.unreadCount ?? 0));
                }
            } catch {
                // ignore background fetch errors
            } finally {
                if (active) setLoading(false);
            }
        };

        load();
        const interval = window.setInterval(load, 30000);
        const handleRefresh = () => {
            load();
        };
        window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh);

        return () => {
            active = false;
            window.clearInterval(interval);
            window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh);
        };
    }, [axios, role]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleToggle = () => {
        setOpen((prev) => {
            const next = !prev;
            if (next) {
                fetchNotifications();
            }
            return next;
        });
    };

    const handleMarkRead = async (item: NotificationItem) => {
        if (!item.isRead) {
            setNotifications((prev) =>
                prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
            try {
                await axios.patch(`/api/notification/${role}/${item._id}/read`);
            } catch {
                // revert on next refresh
            }
        }
        setOpen(false);
        if (item.link) {
            navigate(item.link);
        }
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0) return;
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        try {
            await axios.patch(`/api/notification/${role}/read-all`);
        } catch {
            fetchNotifications();
        }
    };

    const handleDismiss = async (e: React.MouseEvent, item: NotificationItem) => {
        e.stopPropagation();
        setNotifications((prev) => prev.filter((n) => n._id !== item._id));
        if (!item.isRead) {
            setUnreadCount((prev) => Math.max(0, prev - 1));
        }
        try {
            await axios.delete(`/api/notification/${role}/${item._id}`);
        } catch {
            fetchNotifications();
        }
    };

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={handleToggle}
                aria-label="Notifications"
                aria-expanded={open}
                className="relative p-1.5 rounded-lg text-app-text hover:text-app-green hover:bg-app-cream/70 transition-colors"
            >
                <BellIcon className="size-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-1 min-w-4.5 h-4.5 px-1 rounded-sm bg-app-orange text-white text-[10px] font-bold flex-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-lg border border-app-border z-50 overflow-hidden animate-fade-in">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-app-border flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-app-green">Notifications</h3>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-orange-50 text-app-orange text-[11px] font-semibold">
                                    {unreadCount} new
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="inline-flex items-center gap-1 text-xs font-medium text-app-green hover:text-app-orange transition-colors"
                            >
                                <CheckCheckIcon className="size-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Notification List */}
                    <div className="max-h-96 overflow-y-auto divide-y divide-app-border">
                        {loading && notifications.length === 0 ? (
                            <div className="px-4 py-8 text-center text-xs text-app-text-light">
                                Loading notifications...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-4 py-10 text-center">
                                <div className="size-10 rounded-full bg-app-cream flex-center mx-auto mb-2.5">
                                    <BellIcon className="size-5 text-app-text-light" />
                                </div>
                                <p className="text-sm font-medium text-app-text">
                                    You&apos;re all caught up
                                </p>
                                <p className="text-xs text-app-text-light mt-0.5">
                                    New updates will appear here.
                                </p>
                            </div>
                        ) : (
                            notifications.map((item) => {
                                const { icon: Icon, wrapClass } = getNotificationIcon(item.type);
                                return (
                                    <div
                                        key={item._id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleMarkRead(item)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.preventDefault();
                                                handleMarkRead(item);
                                            }
                                        }}
                                        className={`group px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                                            item.isRead
                                                ? "bg-white hover:bg-app-cream/40"
                                                : "bg-orange-50/40 hover:bg-orange-50/75"
                                        }`}
                                    >
                                        <div
                                            className={`size-8 rounded-lg flex-center shrink-0 mt-0.5 ${wrapClass}`}
                                        >
                                            <Icon className="size-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p
                                                    className={`text-xs leading-snug ${
                                                        item.isRead
                                                            ? "font-medium text-app-text"
                                                            : "font-semibold text-app-green"
                                                    }`}
                                                >
                                                    {item.title}
                                                </p>
                                                <span className="text-[10px] text-app-text-light shrink-0 mt-0.5">
                                                    {formatRelativeTime(item.createdAt)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-app-text-light mt-0.5 line-clamp-2 leading-relaxed">
                                                {item.message}
                                            </p>
                                        </div>
                                        <div className="flex flex-col items-center gap-1.5 shrink-0">
                                            {!item.isRead && (
                                                <span
                                                    className="size-2 rounded-full bg-app-orange mt-1"
                                                    aria-label="Unread"
                                                />
                                            )}
                                            <button
                                                type="button"
                                                onClick={(e) => handleDismiss(e, item)}
                                                aria-label="Dismiss notification"
                                                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded text-app-text-light hover:text-app-error transition-opacity"
                                            >
                                                <XIcon className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
