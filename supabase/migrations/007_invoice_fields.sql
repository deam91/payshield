-- Profile: business address + tax ID
ALTER TABLE profiles ADD COLUMN address_line1 TEXT;
ALTER TABLE profiles ADD COLUMN address_line2 TEXT;
ALTER TABLE profiles ADD COLUMN country TEXT;
ALTER TABLE profiles ADD COLUMN phone TEXT;
ALTER TABLE profiles ADD COLUMN tax_id TEXT;

-- Client: address
ALTER TABLE clients ADD COLUMN address_line1 TEXT;
ALTER TABLE clients ADD COLUMN address_line2 TEXT;
ALTER TABLE clients ADD COLUMN country TEXT;

-- Invoice: tax, discount, supply date
ALTER TABLE invoices ADD COLUMN tax_rate DECIMAL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN tax_amount DECIMAL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN discount_amount DECIMAL DEFAULT 0;
ALTER TABLE invoices ADD COLUMN supply_date DATE;
