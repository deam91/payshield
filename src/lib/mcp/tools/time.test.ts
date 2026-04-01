import { describe, expect, it } from "vitest";
import {
  handleTimeCreate,
  handleTimeDelete,
  handleTimeGet,
  handleTimeList,
  handleTimeStartTimer,
  handleTimeStopTimer,
  handleTimeUpdate,
} from "./time";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_ENTRY = {
  id: "time-1",
  user_id: "test-user-id",
  project_id: "proj-1",
  task_id: null,
  description: "Frontend work",
  start_time: "2026-01-15T09:00:00Z",
  end_time: "2026-01-15T11:00:00Z",
  duration_minutes: 120,
  is_running: false,
  is_billable: true,
  created_at: "2026-01-15T09:00:00Z",
};

describe("time_list", () => {
  it("returns time entries", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [MOCK_ENTRY], error: null },
    });
    const result = await handleTimeList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("time_start_timer", () => {
  it("starts a timer on a project", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: MOCK_ENTRY, error: null },
      projects: { data: { id: "proj-1" }, error: null },
    });
    const result = await handleTimeStartTimer(supabase as any, TEST_PROFILE, {
      project_id: "proj-1",
      description: "Working on feature",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("time_stop_timer", () => {
  it("stops the running timer", async () => {
    const running = {
      ...MOCK_ENTRY,
      is_running: true,
      end_time: null,
      duration_minutes: null,
    };
    const supabase = createMockSupabase({
      time_entries: { data: running, error: null },
    });
    const result = await handleTimeStopTimer(supabase as any);
    expect(result.isError).toBeUndefined();
  });

  it("returns error when no timer is running", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: null, error: { code: "PGRST116" } },
    });
    const result = await handleTimeStopTimer(supabase as any);
    expect(result.isError).toBe(true);
  });
});
