// /api/chat/...  Messaging for customers, sellers and admins.
// Who may see which conversation is checked in services/chat.service.ts.
import { Router } from "express";
import * as chat from "../controllers/chat.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { messageLimiter } from "../middleware/rateLimit.js";
import { messageSchema } from "../validators/chat.schemas.js";

const router = Router();
router.use(requireAuth); // every chat route needs a logged-in user

router.get("/socket-ticket", chat.socketTicket);
router.get("/unread-count", chat.unreadCount);

// Starting chats: shoppers only (admins answer, they don't start chats)
router.post("/product/:productId", requireRole("CUSTOMER", "SELLER"), chat.startProductChat);
router.post("/order/:orderId", requireRole("CUSTOMER", "SELLER"), chat.startOrderChat);

router.get("/conversations", chat.listConversations);
router.get("/conversations/:id", chat.getConversation);
router.get("/conversations/:id/messages", chat.listMessages);
router.post("/conversations/:id/messages", messageLimiter, validateBody(messageSchema), chat.sendMessage);
router.post("/conversations/:id/read", chat.markRead);

export default router;
