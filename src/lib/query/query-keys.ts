export const queryKeys = {
  invoices: {
    all: ["invoices"] as const,
    list: () => ["invoices", "list"] as const,
    detail: (id: string) => ["invoices", "detail", id] as const,
    overdue: () => ["invoices", "overdue"] as const,
  },
  clients: {
    all: ["clients"] as const,
    list: () => ["clients", "list"] as const,
    detail: (id: string) => ["clients", "detail", id] as const,
    scores: (ids: string[]) => ["clients", "scores", ...ids] as const,
  },
  projects: {
    all: ["projects"] as const,
    list: (status?: string) => ["projects", "list", status] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
    count: () => ["projects", "count"] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    list: () => ["tasks", "list"] as const,
    detail: (id: string) => ["tasks", "detail", id] as const,
    byProject: (projectId: string) => ["tasks", "project", projectId] as const,
    pendingCount: () => ["tasks", "pending-count"] as const,
  },
  timeEntries: {
    all: ["time_entries"] as const,
    weekly: (weekStart: string) => ["time_entries", "weekly", weekStart] as const,
    running: () => ["time_entries", "running"] as const,
    byProject: (projectId: string) => ["time_entries", "project", projectId] as const,
    weeklyByProject: (projectId: string, weekStart: string) => ["time_entries", "weekly", "project", projectId, weekStart] as const,
    totalByProject: (projectId: string) => ["time_entries", "total", "project", projectId] as const,
    byTask: (taskId: string) => ["time_entries", "task", taskId] as const,
  },
  reminderStages: {
    all: ["reminder_stages"] as const,
    byInvoice: (invoiceId: string) => ["reminder_stages", invoiceId] as const,
    sent: () => ["reminder_stages", "sent"] as const,
    pending: () => ["reminder_stages", "pending"] as const,
  },
  expenses: {
    all: ["expenses"] as const,
    list: () => ["expenses", "list"] as const,
    byProject: (projectId: string) => ["expenses", "project", projectId] as const,
  },
  contracts: {
    all: ["contracts"] as const,
    list: () => ["contracts", "list"] as const,
    detail: (id: string) => ["contracts", "detail", id] as const,
  },
  profiles: {
    all: ["profiles"] as const,
    current: () => ["profiles", "current"] as const,
  },
  profileDetails: {
    current: () => ["profile", "details"] as const,
  },
  specialtyStack: {
    current: () => ["profile", "specialty-stack"] as const,
  },
  caseStudies: {
    current: () => ["profile", "case-studies"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
  },
  promotions: {
    active: (userId: string) => ["promotions", "active", userId] as const,
  },
  milestones: {
    all: ["milestones"] as const,
    byProject: (projectId: string) => ["milestones", "project", projectId] as const,
    detail: (id: string) => ["milestones", "detail", id] as const,
  },
  changeOrders: {
    all: ["change_orders"] as const,
    byProject: (projectId: string) => ["change_orders", "project", projectId] as const,
  },
  proposals: {
    all: ["proposals"] as const,
    list: (status?: string) => ["proposals", "list", status] as const,
    detail: (id: string) => ["proposals", "detail", id] as const,
  },
  usage: {
    tier: () => ["usage", "tier"] as const,
    counts: () => ["usage", "counts"] as const,
  },
} as const;
