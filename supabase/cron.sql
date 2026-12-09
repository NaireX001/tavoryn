-- TAVORYN CRM · run automations every minute.
-- Replace svualkjblmvoskjqzkav with your Supabase project reference, then run once in the SQL Editor.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('tavoryn-automation-runner') where exists (select 1 from cron.job where jobname = 'tavoryn-automation-runner');
select cron.schedule('tavoryn-automation-runner', '* * * * *', $$
  select net.http_post(url := 'https://svualkjblmvoskjqzkav.supabase.co/functions/v1/automation-runner', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb);
$$);
