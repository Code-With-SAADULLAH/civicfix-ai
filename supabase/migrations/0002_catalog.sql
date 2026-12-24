-- Starting departments and categories. Safe to run again: existing rows are kept.

insert into public.departments (id, name, name_ur) values
  ('works', 'Roads & Works', 'شعبہ تعمیرات'),
  ('waste', 'Solid Waste Management', 'شعبہ صفائی'),
  ('water', 'Water & Sanitation', 'شعبہ آب و نکاسی'),
  ('electrical', 'Street Lighting', 'شعبہ برقیات'),
  ('horticulture', 'Parks & Horticulture', 'شعبہ باغبانی'),
  ('enforcement', 'Enforcement', 'شعبہ انفورسمنٹ'),
  ('services', 'Citizen Services', 'شہری خدمات')
on conflict (id) do nothing;

insert into public.categories
  (id, name, name_ur, department_id, default_priority, sla_hours, sort_order) values
  ('roads', 'Roads & potholes', 'سڑکیں اور گڑھے', 'works', 'medium', 168, 1),
  ('waste', 'Garbage & waste', 'کچرا اور صفائی', 'waste', 'medium', 48, 2),
  ('water', 'Water supply', 'پانی کی فراہمی', 'water', 'high', 48, 3),
  ('drainage', 'Sewerage & drainage', 'سیوریج اور نکاسی آب', 'water', 'high', 72, 4),
  ('lighting', 'Street lighting', 'اسٹریٹ لائٹس', 'electrical', 'medium', 96, 5),
  ('parks', 'Parks & trees', 'پارک اور درخت', 'horticulture', 'low', 168, 6),
  ('encroachment', 'Encroachment', 'تجاوزات', 'enforcement', 'low', 240, 7),
  ('other', 'Other', 'دیگر', 'services', 'low', 168, 8)
on conflict (id) do nothing;
