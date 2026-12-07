import { Request, Response } from "express";
import Notification, {
    type INotification,
    type NotificationRole,
    type NotificationType,
} from "../models/Notification.js";

export interface CreateNotificationInput {
    recipientRole: NotificationRole;
    recipientId: string;
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
}

export const createNotification = async (
    input: CreateNotificationInput
): Promise<INotification | null> => {
    try {
        return await Notification.create({
            recipientRole: input.recipientRole,
            recipientId: String(input.recipientId),
            title: input.title,
            message: input.message,
            type: input.type || "system",
            link: input.link || "",
        });
    } catch (error) {
        console.error("Failed to create notification:", error);
        return null;
    }
};

const getActorIdentity = (
    req: Request,
    role: NotificationRole
): { actorKey: string; directIds: string[] } => {
    if (role === "customer") {
        const id = String(req.body?.userId || "");
        return { actorKey: id, directIds: id ? [id] : [] };
    }
    if (role === "seller") {
        const sellerId = req.body?.sellerId ? String(req.body.sellerId) : "";
        const sellerEmail = req.body?.sellerEmail
            ? String(req.body.sellerEmail).toLowerCase()
            : "";
        const directIds = [sellerId, sellerEmail].filter(Boolean);
        return { actorKey: sellerId || sellerEmail || "primary-seller", directIds };
    }
    const deliveryId = req.body?.deliveryId ? String(req.body.deliveryId) : "";
    const deliveryEmail = req.body?.deliveryEmail
        ? String(req.body.deliveryEmail).toLowerCase()
        : "";
    const directIds = [deliveryId, deliveryEmail].filter(Boolean);
    return { actorKey: deliveryId || deliveryEmail || "primary-delivery", directIds };
};

const formatNotification = (notif: INotification, actorKey: string) => {
    const isRead =
        notif.recipientId === "broadcast"
            ? notif.readBy.includes(actorKey)
            : Boolean(notif.isRead);

    return {
        _id: notif._id,
        recipientRole: notif.recipientRole,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        link: notif.link,
        isRead,
        createdAt: notif.createdAt,
    };
};

const ensureWelcomeNotification = async (
    role: NotificationRole,
    actorKey: string,
    directIds: string[]
) => {
    if (!actorKey || directIds.length === 0) return;

    const existingAny = await Notification.exists({
        recipientRole: role,
        recipientId: { $in: directIds },
    });

    if (existingAny) return;

    const welcomeMap: Record<
        NotificationRole,
        { title: string; message: string; link: string }
    > = {
        customer: {
            title: "Welcome to KisanKo!",
            message:
                "Order fresh local groceries and get live updates here whenever your order status changes.",
            link: "/products",
        },
        seller: {
            title: "Seller Portal Ready",
            message:
                "You'll receive alerts here for new customer orders, cancellations, and account updates.",
            link: "/seller/orders",
        },
        delivery: {
            title: "Delivery Portal Ready",
            message:
                "You'll receive alerts here when orders are packed or ready for delivery, plus account updates.",
            link: "/delivery",
        },
    };

    const meta = welcomeMap[role];
    await createNotification({
        recipientRole: role,
        recipientId: actorKey,
        title: meta.title,
        message: meta.message,
        type: "system",
        link: meta.link,
    });
};

const buildGetHandler =
    (role: NotificationRole) =>
    async (req: Request, res: Response): Promise<void> => {
        try {
            const { actorKey, directIds } = getActorIdentity(req, role);
            if (!actorKey) {
                res.json({ success: false, message: "Not Authorized" });
                return;
            }

            await ensureWelcomeNotification(role, actorKey, directIds);

            const matchRecipientIds = [...directIds, "broadcast"];
            const docs = await Notification.find({
                recipientRole: role,
                recipientId: { $in: matchRecipientIds },
                dismissedBy: { $ne: actorKey },
            })
                .sort({ createdAt: -1 })
                .limit(30);

            const notifications = docs.map((doc) => formatNotification(doc, actorKey));
            const unreadCount = notifications.filter((n) => !n.isRead).length;

            res.json({
                success: true,
                notifications,
                unreadCount,
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            res.json({ success: false, message });
        }
    };

const buildMarkReadHandler =
    (role: NotificationRole) =>
    async (req: Request, res: Response): Promise<void> => {
        try {
            const { id } = req.params;
            const { actorKey, directIds } = getActorIdentity(req, role);

            const notif = await Notification.findOne({
                _id: id,
                recipientRole: role,
                recipientId: { $in: [...directIds, "broadcast"] },
            });

            if (!notif) {
                res.json({ success: false, message: "Notification not found" });
                return;
            }

            if (notif.recipientId === "broadcast") {
                if (!notif.readBy.includes(actorKey)) {
                    notif.readBy.push(actorKey);
                    await notif.save();
                }
            } else if (!notif.isRead) {
                notif.isRead = true;
                await notif.save();
            }

            res.json({ success: true, message: "Marked as read" });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            res.json({ success: false, message });
        }
    };

const buildMarkAllReadHandler =
    (role: NotificationRole) =>
    async (req: Request, res: Response): Promise<void> => {
        try {
            const { actorKey, directIds } = getActorIdentity(req, role);

            await Promise.all([
                Notification.updateMany(
                    {
                        recipientRole: role,
                        recipientId: { $in: directIds },
                        isRead: false,
                    },
                    { $set: { isRead: true } }
                ),
                Notification.updateMany(
                    {
                        recipientRole: role,
                        recipientId: "broadcast",
                        readBy: { $ne: actorKey },
                    },
                    { $addToSet: { readBy: actorKey } }
                ),
            ]);

            res.json({ success: true, message: "All notifications marked as read" });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            res.json({ success: false, message });
        }
    };

const buildDismissHandler =
    (role: NotificationRole) =>
    async (req: Request, res: Response): Promise<void> => {
        try {
            const { id } = req.params;
            const { actorKey, directIds } = getActorIdentity(req, role);

            const notif = await Notification.findOne({
                _id: id,
                recipientRole: role,
                recipientId: { $in: [...directIds, "broadcast"] },
            });

            if (!notif) {
                res.json({ success: false, message: "Notification not found" });
                return;
            }

            if (notif.recipientId === "broadcast") {
                if (!notif.dismissedBy.includes(actorKey)) {
                    notif.dismissedBy.push(actorKey);
                    await notif.save();
                }
            } else {
                await Notification.findByIdAndDelete(notif._id);
            }

            res.json({ success: true, message: "Notification removed" });
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            res.json({ success: false, message });
        }
    };

export const getCustomerNotifications = buildGetHandler("customer");
export const markCustomerNotificationRead = buildMarkReadHandler("customer");
export const markAllCustomerNotificationsRead = buildMarkAllReadHandler("customer");
export const dismissCustomerNotification = buildDismissHandler("customer");

export const getSellerNotifications = buildGetHandler("seller");
export const markSellerNotificationRead = buildMarkReadHandler("seller");
export const markAllSellerNotificationsRead = buildMarkAllReadHandler("seller");
export const dismissSellerNotification = buildDismissHandler("seller");

export const getDeliveryNotifications = buildGetHandler("delivery");
export const markDeliveryNotificationRead = buildMarkReadHandler("delivery");
export const markAllDeliveryNotificationsRead = buildMarkAllReadHandler("delivery");
export const dismissDeliveryNotification = buildDismissHandler("delivery");
