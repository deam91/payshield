-- Enable Supabase Realtime for all tables that need live updates
alter publication supabase_realtime add table invoices;
alter publication supabase_realtime add table contracts;
alter publication supabase_realtime add table time_entries;
alter publication supabase_realtime add table tasks;
alter publication supabase_realtime add table reminder_stages;
alter publication supabase_realtime add table expenses;
alter publication supabase_realtime add table clients;
alter publication supabase_realtime add table projects;
alter publication supabase_realtime add table notifications;
