CREATE TABLE IF NOT EXISTS daily_passwords (
    id BIGSERIAL PRIMARY KEY,
    valid_date DATE NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_encrypted TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    emailed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS vehicle_records (
    id BIGSERIAL PRIMARY KEY,
    submission_id UUID NOT NULL UNIQUE,
    worker_name VARCHAR(80) NOT NULL,
    ship VARCHAR(20) NOT NULL,
    without_sign INTEGER NOT NULL DEFAULT 0,
    with_sign INTEGER NOT NULL DEFAULT 0,
    special_sign INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_ship CHECK (ship IN ('Balearia', 'AML', 'FRS', 'Trans')),
    CONSTRAINT non_negative_counts CHECK (
        without_sign >= 0 AND
        with_sign >= 0 AND
        special_sign >= 0
    ),
    CONSTRAINT at_least_one_vehicle CHECK (
        without_sign > 0 OR
        with_sign > 0 OR
        special_sign > 0
    )
);

CREATE INDEX IF NOT EXISTS idx_vehicle_records_created_at
    ON vehicle_records (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_vehicle_records_ship
    ON vehicle_records (ship);

CREATE TABLE IF NOT EXISTS coordinator_notifications (
    id BIGSERIAL PRIMARY KEY,
    ship VARCHAR(20) NOT NULL,
    vehicle_count INTEGER NOT NULL DEFAULT 0,
    truck_count INTEGER NOT NULL DEFAULT 0,
    comment VARCHAR(500) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by VARCHAR(80),

    CONSTRAINT valid_notification_ship CHECK (
        ship IN ('Balearia', 'AML', 'FRS', 'Trans')
    ),
    CONSTRAINT non_negative_notification_counts CHECK (
        vehicle_count >= 0 AND truck_count >= 0
    ),
    CONSTRAINT notification_has_vehicles CHECK (
        vehicle_count > 0 OR truck_count > 0
    ),
    CONSTRAINT notification_acknowledgement_consistency CHECK (
        (acknowledged_at IS NULL AND acknowledged_by IS NULL) OR
        (acknowledged_at IS NOT NULL AND acknowledged_by IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_coordinator_notifications_active
    ON coordinator_notifications (expires_at DESC, created_at DESC);

ALTER TABLE vehicle_records DROP CONSTRAINT IF EXISTS valid_ship;
ALTER TABLE coordinator_notifications DROP CONSTRAINT IF EXISTS valid_notification_ship;
ALTER TABLE coordinator_notifications DROP CONSTRAINT IF EXISTS notification_has_vehicles;
ALTER TABLE coordinator_notifications ADD COLUMN IF NOT EXISTS passenger_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS operation TEXT NOT NULL DEFAULT 'desembarque';
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS arrival_at TIMESTAMPTZ;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS notification_id BIGINT REFERENCES coordinator_notifications(id);
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS counted_at TIMESTAMPTZ;
UPDATE vehicle_records SET counted_at=created_at WHERE counted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vehicle_records_operation_counted ON vehicle_records(operation,counted_at);

-- v2.1: versioned snapshots, without changing historical records.
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vehicle_records DROP CONSTRAINT IF EXISTS at_least_one_vehicle;
ALTER TABLE vehicle_records ADD CONSTRAINT at_least_one_vehicle CHECK (
    revision > 0 OR without_sign > 0 OR with_sign > 0 OR special_sign > 0
);

-- v2.2: preserve real arrival independently of completion.
ALTER TABLE coordinator_notifications ADD COLUMN IF NOT EXISTS arrival_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_vehicle_records_notification ON vehicle_records(notification_id);

-- v2.5: shared authoritative counts, atomic operations, reversible audit trail.
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS shared BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE vehicle_records ADD COLUMN IF NOT EXISTS last_worker VARCHAR(80);
CREATE UNIQUE INDEX IF NOT EXISTS shared_open_ship ON vehicle_records(ship) WHERE shared AND operation='desembarque' AND finished_at IS NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS shared_board_hour ON vehicle_records(counted_at) WHERE shared AND operation='embarque' AND deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS count_events (
 event_id UUID PRIMARY KEY, record_id BIGINT NOT NULL REFERENCES vehicle_records(id),
 worker_name VARCHAR(80) NOT NULL, category TEXT NOT NULL, delta INTEGER NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS record_audit (
 id BIGSERIAL PRIMARY KEY, record_id BIGINT NOT NULL REFERENCES vehicle_records(id),
 action TEXT NOT NULL, before_data JSONB NOT NULL, after_data JSONB NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
