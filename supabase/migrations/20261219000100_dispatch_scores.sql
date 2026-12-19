-- Game states and scores were only refreshed by the daily job, so a game caught mid-play stayed
-- LIVE until its next run. The scores workflow refreshes them every 10 minutes while games are on.

create function ops.dispatch_workflow(p_workflow text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_token text;
begin
    if p_workflow not in ('daily.yml', 'scores.yml') then
        raise exception 'unknown workflow %', p_workflow;
    end if;
    select decrypted_secret into v_token
    from vault.decrypted_secrets
    where name = 'github_dispatch_token';
    if v_token is null then
        return null;
    end if;
    return net.http_post(
        url := 'https://api.github.com/repos/shaynelachapelle/nhl-forecast/actions/workflows/'
            || p_workflow || '/dispatches',
        body := jsonb_build_object('ref', 'main'),
        headers := jsonb_build_object(
            'Authorization', 'Bearer ' || v_token,
            'Accept', 'application/vnd.github+json',
            'X-GitHub-Api-Version', '2022-11-28',
            'User-Agent', 'nhl-forecast-scheduler'
        )
    );
end;
$$;

revoke all on function ops.dispatch_workflow(text) from public, anon, authenticated;

create or replace function ops.dispatch_daily_workflow()
returns bigint
language sql
security definer
set search_path = ''
as $$ select ops.dispatch_workflow('daily.yml') $$;

do $$
begin
    if exists (select from pg_available_extensions where name = 'pg_cron')
       and exists (select from pg_available_extensions where name = 'pg_net')
       and current_database() = coalesce(current_setting('cron.database_name', true), 'postgres') then
        -- Only while a game is on or about to start: no runs on off days or in the off-season.
        perform cron.schedule('dispatch-scores', '*/10 * * * *', $cmd$
            select ops.dispatch_workflow('scores.yml')
            where exists (
                select from public.games
                where game_state not in ('OFF', 'FINAL')
                  and start_time_utc between now() - interval '6 hours' and now() + interval '10 minutes'
            )
        $cmd$);
    end if;
end;
$$;
