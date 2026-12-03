-- Up Migration
ALTER TABLE allocations ADD COLUMN IF NOT EXISTS workspace_id uuid REFERENCES workspaces(id);
CREATE INDEX IF NOT EXISTS idx_allocations_ws ON allocations (workspace_id);

UPDATE allocations al SET workspace_id = a.workspace_id
FROM accounts a WHERE a.id = al.account_id AND al.workspace_id IS NULL;

CREATE OR REPLACE FUNCTION fill_allocation_workspace()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.workspace_id IS NULL THEN
    SELECT workspace_id INTO NEW.workspace_id FROM accounts WHERE id = NEW.account_id;
  END IF;
  IF NEW.workspace_id IS NULL AND NEW.user_id IS NOT NULL THEN
    NEW.workspace_id := personal_workspace_id(NEW.user_id::text);
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_allocations_ws BEFORE INSERT ON allocations
  FOR EACH ROW EXECUTE FUNCTION fill_allocation_workspace();

-- Down Migration
DROP TRIGGER IF EXISTS trg_allocations_ws ON allocations;
DROP FUNCTION IF EXISTS fill_allocation_workspace();