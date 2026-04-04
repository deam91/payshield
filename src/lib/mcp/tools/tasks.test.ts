import { describe, expect, it } from "vitest";
import {
  handleTasksCreate,
  handleTasksDelete,
  handleTasksGet,
  handleTasksList,
  handleTasksStartTimer,
  handleTasksUpdate,
} from "./tasks";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_TASK = {
  id: "task-1",
  user_id: "test-user-id",
  project_id: "proj-1",
  title: "Build landing page",
  description: "Design and implement the landing page",
  status: "todo",
  priority: "high",
  due_date: "2026-02-01",
  estimated_hours: 8,
  status_changed_at: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("tasks_list", () => {
  it("returns tasks with filters", async () => {
    const supabase = createMockSupabase({
      tasks: { data: [MOCK_TASK], error: null },
    });
    const result = await handleTasksList(supabase as any, { status: "todo" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("tasks_create", () => {
  it("creates a task", async () => {
    const supabase = createMockSupabase({
      tasks: { data: MOCK_TASK, error: null },
    });
    const result = await handleTasksCreate(supabase as any, TEST_PROFILE, {
      project_id: "proj-1",
      title: "Build landing page",
      status: "todo",
      priority: "medium",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("tasks_update", () => {
  it("updates task status", async () => {
    const supabase = createMockSupabase({
      tasks: { data: { ...MOCK_TASK, status: "in_progress" }, error: null },
    });
    const result = await handleTasksUpdate(supabase as any, {
      id: "task-1",
      status: "in_progress",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.status).toBe("in_progress");
  });
});
