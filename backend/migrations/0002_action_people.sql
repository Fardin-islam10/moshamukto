-- Record who moved an action forward, not only who assigned it.
alter table actions
    add column started_at    timestamptz,
    add column started_by    uuid references staff (id),
    add column completed_by  uuid references staff (id);
