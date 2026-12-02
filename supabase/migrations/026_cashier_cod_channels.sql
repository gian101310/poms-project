-- 026_cashier_cod_channels.sql
-- Records cash collected for cash-on-delivery orders outside Hike cash sales.

begin;

alter table cash_reports add column if not exists instashop_cod numeric(10,2);
alter table cash_reports add column if not exists web_cod numeric(10,2);
alter table cash_reports add column if not exists phone_order_cod numeric(10,2);

commit;
