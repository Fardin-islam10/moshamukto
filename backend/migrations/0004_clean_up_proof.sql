-- Proof of a clean-up, and the resident's answer to "Is it clean now?".
-- Both belong to one action, so a site that is cleaned twice keeps both.
alter table actions
    add column after_photo_key  text,        -- path in private photo storage
    add column resident_answer  text check (resident_answer in ('clean', 'not_clean')),
    add column answered_at      timestamptz,
    add constraint actions_answer_after_done check (resident_answer is null or status = 'done'),
    add constraint actions_answer_has_date check ((resident_answer is null) = (answered_at is null));
