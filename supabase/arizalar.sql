-- Supabase SQL Editor'da ishga tushiring. Jadval avval yaratilgan bo'lsa ham xavfsiz: arizalar o'chmaydi.
create table if not exists public.arizalar (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  ism        text not null check (char_length(trim(ism)) between 1 and 100),
  telefon    text not null check (telefon ~ '^\+998[0-9]{9}$'),
  kim_uchun  text not null check (kim_uchun in ('bola', 'katta')),
  dars_tili  text not null check (dars_tili in ('uz', 'ru')),
  vaqt       text not null check (vaqt in ('3kun', 'dam')),
  izoh       text check (char_length(izoh) <= 2000),
  sayt_tili  text not null default 'uz' check (sayt_tili in ('uz', 'ru')),
  holat      text not null default 'yangi'
             check (holat in ('yangi', 'boglanildi', 'yozildi', 'rad_etildi'))
);

create index if not exists arizalar_created_at_idx on public.arizalar (created_at desc);

-- Jadvalga faqat server (Netlify funksiyasi, secret kalit) kira oladi; brauzerdan kirish yopiq
alter table public.arizalar enable row level security;
drop policy if exists "Saytdan ariza yuborish" on public.arizalar;
revoke all on public.arizalar from anon, authenticated;
revoke insert (ism, telefon, kim_uchun, dars_tili, vaqt, izoh, sayt_tili)
  on public.arizalar from anon, authenticated;
grant select, insert, update, delete on public.arizalar to service_role;
