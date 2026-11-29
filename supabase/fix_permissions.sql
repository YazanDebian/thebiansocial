-- Lets signed-in users read and save the Studio data (run once)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.studio_docs to authenticated;
