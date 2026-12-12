-- MoshaMukto initial schema: areas, staff, reports, status history, actions
-- and AI assessments.
--
-- Allowed values match frontend/src/utils/constants.js and app/domain.py
-- (tests/test_domain.py checks that all three agree).

create table areas (
    id          text primary key,           -- short slug, also the translation key in the frontend
    created_at  timestamptz not null default now()
);

-- Areas the app already offers. They are labels for grouping reports, not
-- official ward boundaries.
insert into areas (id) values
    ('mirpur'), ('dhanmondi'), ('mohammadpur'), ('uttara'), ('gulshan'), ('lalbagh');

-- Reviewers, officers and admins. Residents report without an account.
create table staff (
    id            uuid primary key,         -- the same id as the Supabase Auth user
    role          text not null check (role in ('reviewer', 'officer', 'admin')),
    display_name  text not null,
    is_active     boolean not null default true,
    created_at    timestamptz not null default now()
);

create sequence report_number start 1001;

create table reports (
    id             uuid primary key default gen_random_uuid(),
    reference      text not null unique default 'DW-' || nextval('report_number'),
    -- Hash of the resident's private tracking code. The code itself is never stored.
    tracking_hash  text not null unique,
    -- Exact position: staff only. Public responses must use rounded values.
    lat            double precision not null check (lat between -90 and 90),
    lng            double precision not null check (lng between -180 and 180),
    site_type      text not null check (site_type in
                       ('container', 'tyre', 'construction', 'drain', 'rooftop', 'other')),
    description    text not null default '' check (char_length(description) <= 500),
    status         text not null default 'submitted' check (status in
                       ('submitted', 'under_review', 'verified', 'rejected',
                        'needs_follow_up', 'action_assigned', 'resolved')),
    area_id        text references areas (id),
    photo_key      text,                    -- path in private photo storage
    -- Marks synthetic demo rows so they can never be mistaken for real reports.
    is_sample      boolean not null default false,
    created_at     timestamptz not null default now()
);

create index reports_status_created_idx on reports (status, created_at desc);
create index reports_area_idx on reports (area_id);
create index reports_position_idx on reports (lat, lng);

-- One row per status change. Response times are calculated from this table.
create table status_history (
    id           bigint generated always as identity primary key,
    report_id    uuid not null references reports (id) on delete cascade,
    from_status  text,                      -- null when the report is first submitted
    to_status    text not null,
    changed_by   uuid references staff (id), -- null when the resident submitted it
    note         text not null default '',
    changed_at   timestamptz not null default now()
);

create index status_history_report_idx on status_history (report_id, changed_at);

create table actions (
    id            uuid primary key default gen_random_uuid(),
    report_id     uuid not null references reports (id) on delete cascade,
    action_type   text not null check (action_type in ('clean_up', 'larvicide', 'follow_up', 'other')),
    assigned_to   uuid not null references staff (id),
    status        text not null default 'assigned' check (status in ('assigned', 'in_progress', 'done')),
    created_at    timestamptz not null default now(),
    completed_at  timestamptz,
    -- An action has a completion time exactly when it is done.
    check ((status = 'done') = (completed_at is not null))
);

create index actions_report_idx on actions (report_id);
create index actions_assigned_idx on actions (assigned_to, status);

-- Machine suggestions, kept apart from human decisions on purpose.
create table ai_assessments (
    id               uuid primary key default gen_random_uuid(),
    report_id        uuid not null references reports (id) on delete cascade,
    model_version    text not null,
    predicted_label  text check (predicted_label in
                         ('container', 'tyre', 'construction', 'drain', 'rooftop', 'other',
                          'not_a_breeding_site', 'unclear_image')),
    confidence       real check (confidence between 0 and 1),
    abstained        boolean not null,
    quality_flags    jsonb not null default '[]',
    created_at       timestamptz not null default now(),
    -- The model either gives a label with a confidence, or abstains.
    check (abstained or (predicted_label is not null and confidence is not null))
);

create index ai_assessments_report_idx on ai_assessments (report_id, created_at desc);

-- Supabase can expose these tables through its own public API. Row level
-- security with no policies blocks that route, so all access goes through our
-- FastAPI server, which connects as the table owner.
alter table areas enable row level security;
alter table staff enable row level security;
alter table reports enable row level security;
alter table status_history enable row level security;
alter table actions enable row level security;
alter table ai_assessments enable row level security;
