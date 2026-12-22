-- Local development settings only. Courses and products come from `pnpm db:content`.
insert into public.settings (key, value, is_public) values
  ('whatsapp_number', '"212600000000"', true),
  ('refund_window_days', '7', true),
  ('payment_instructions', '{}', false)
on conflict (key) do nothing;
