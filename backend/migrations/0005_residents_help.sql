-- "Fix it yourself": a resident clears the place and sends a photo. A reviewer
-- decides whether it is clean, so a photo alone never closes a report.
create table resident_clean_ups (
    id          uuid primary key default gen_random_uuid(),
    report_id   uuid not null references reports (id) on delete cascade,
    photo_key   text not null,               -- path in private photo storage
    sent_at     timestamptz not null default now(),
    decision    text check (decision in ('confirmed', 'not_enough')),
    decided_at  timestamptz,
    decided_by  uuid references staff (id),
    check ((decision is null) = (decided_at is null))
);

create index resident_clean_ups_report_idx on resident_clean_ups (report_id, sent_at);
-- One photo at a time waits for a reviewer.
create unique index resident_clean_ups_waiting_idx on resident_clean_ups (report_id) where decision is null;

alter table resident_clean_ups enable row level security;

-- Several people can report the same place. The later reports point to one main
-- report, which is the only one staff work on.
alter table reports
    add column duplicate_of uuid references reports (id),
    add constraint reports_not_duplicate_of_itself check (duplicate_of <> id);

create index reports_duplicate_idx on reports (duplicate_of) where duplicate_of is not null;
