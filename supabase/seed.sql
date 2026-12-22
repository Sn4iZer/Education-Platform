-- Local development data only. Safe to run more than once.
insert into public.settings (key, value, is_public) values
  ('whatsapp_url', 'null', true),
  ('support_email', 'null', true),
  ('refund_window_days', '7', true),
  ('payment_instructions', '{}', false)
on conflict (key) do nothing;

insert into public.courses (slug, title, summary, level, duration_weeks, sessions_per_week, is_published, position)
values (
  'python-basics',
  '{"fr": "Bases de Python", "en": "Python Basics"}',
  '{"fr": "Cours de démonstration", "en": "Demo course"}',
  'beginner', 8, 1, true, 1
)
on conflict (slug) do nothing;
