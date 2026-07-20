alter table public.orders add column if not exists payment_method text not null default 'Cash'
  check (payment_method in ('Cash', 'BenefitPay', 'Cheque'));
