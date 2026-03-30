-- Add pdf_url to invoices for stored PDF references
ALTER TABLE invoices ADD COLUMN pdf_url TEXT;
