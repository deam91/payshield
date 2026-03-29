-- Add pricing model support to projects
ALTER TABLE projects ADD COLUMN rate_type TEXT DEFAULT 'hourly' CHECK (rate_type IN ('hourly', 'fixed'));
ALTER TABLE projects ADD COLUMN budget DECIMAL;
