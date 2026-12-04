-- Your Social Dost: edit and add Instagram bot keywords from /admin
-- Run once in Supabase → SQL Editor. Safe to run again.
-- Only the owner (Gmail + password login, see public.is_admin) can do this.

-- Edit a keyword's link, button, messages and follow rule (switching on/off was already allowed)
grant update (active, link, button_text, dm_intro, deliver_text, comment_replies, require_follow, follow_prompt)
  on public.dm_keywords to authenticated;

-- Add new keywords (one word, capital letters and numbers, like OFFER or REEL5)
drop policy if exists "Owner adds bot keywords" on public.dm_keywords;
create policy "Owner adds bot keywords" on public.dm_keywords for insert to authenticated
  with check (public.is_admin() and keyword ~ '^[A-Z0-9]{2,30}$');
grant insert (keyword, active, link, button_text, dm_intro, deliver_text, comment_replies, require_follow, follow_prompt)
  on public.dm_keywords to authenticated;

-- Keep edits sane: link must be a web link, texts not too long
alter table public.dm_keywords drop constraint if exists dm_keywords_link_ok;
alter table public.dm_keywords add constraint dm_keywords_link_ok
  check (link is null or (link ~* '^https?://' and char_length(link) <= 500)) not valid;
alter table public.dm_keywords drop constraint if exists dm_keywords_text_len;
alter table public.dm_keywords add constraint dm_keywords_text_len
  check (char_length(coalesce(dm_intro, '')) <= 900 and char_length(coalesce(deliver_text, '')) <= 900
     and char_length(coalesce(follow_prompt, '')) <= 900 and char_length(coalesce(button_text, '')) <= 20) not valid;

select keyword, active from public.dm_keywords order by keyword;
