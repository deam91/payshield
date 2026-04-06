-- Add duration_seconds column to time_entries for sub-minute tracking
ALTER TABLE time_entries ADD COLUMN duration_seconds INTEGER DEFAULT 0;
