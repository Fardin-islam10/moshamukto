-- What the photo screening model saw, so staff can check its suggestion.
-- A report without a row here was not screened (for example, the AI service was down).
alter table ai_assessments
    -- Objects found: [{"object", "confidence", "box": [left, top, right, bottom]}],
    -- with box positions as fractions of the photo's width and height.
    add column detections jsonb not null default '[]',
    -- The confidence that was needed for a flag when this photo was screened.
    add column threshold  real check (threshold between 0 and 1);
