-- Create leads table
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('wedding_organizer', 'event_organizer', 'dinas_government', 'corporate', 'school', 'family')),
  address TEXT,
  city VARCHAR(50) NOT NULL CHECK (city IN ('Surabaya', 'Sidoarjo', 'Gresik')),
  phone VARCHAR(20) NOT NULL,
  instagram VARCHAR(100),
  email VARCHAR(100),
  status VARCHAR(20) DEFAULT 'new' NOT NULL CHECK (status IN ('new', 'contacted', 'interested', 'deal', 'rejected')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create canvassing_logs table
CREATE TABLE IF NOT EXISTS canvassing_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE NOT NULL,
  message_sent TEXT NOT NULL,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('whatsapp', 'instagram_dm', 'email')),
  sent_by VARCHAR(100) DEFAULT 'admin' NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
