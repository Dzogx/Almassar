import { router } from "./trpc";
import { usersRouter } from "./routers/users";
import { ticketsRouter } from "./routers/tickets";
import { documentsRouter } from "./routers/documents";
import { aiRouter } from "./routers/ai";
import { analyticsRouter } from "./routers/analytics";
import { notificationsRouter } from "./routers/notifications";
import { invitationsRouter } from "./routers/invitations";
import { exportRouter } from "./routers/export";

export const appRouter = router({
  users: usersRouter,
  tickets: ticketsRouter,
  documents: documentsRouter,
  ai: aiRouter,
  analytics: analyticsRouter,
  notifications: notificationsRouter,
  invitations: invitationsRouter,
  export: exportRouter,
});

export type AppRouter = typeof appRouter;
