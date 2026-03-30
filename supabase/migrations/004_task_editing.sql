-- Task-level time tracking
ALTER TABLE time_entries ADD COLUMN task_id UUID REFERENCES tasks(id) ON DELETE SET NULL;

-- Task editing support
ALTER TABLE tasks ADD COLUMN description TEXT;
ALTER TABLE tasks ADD COLUMN status_changed_at TIMESTAMPTZ;
