-- ============================================================================
-- Questfall 雲端 schema（Stage 1 + 好友後端）
-- 在 Supabase → SQL Editor 貼上整段執行一次即可。可重複執行（idempotent）。
--
-- 三張表：
--   * saves       — 私人存檔（完整 data，RLS 只有自己能讀寫）
--   * profiles    — 公開身分卡（暱稱 / 好友碼 / 排行榜攤平欄位）
--                   RLS：可讀 = 自己 OR 已成為好友 → 天生就是「好友榜」
--   * friendships — 好友關係（pending / accepted），成對正規化避免重複列
--
-- 加好友：憑「好友碼」透過 send_friend_request()（SECURITY DEFINER），
--         對方看不到你的 profile 直到接受，全程不外洩他人資料。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. 共用：updated_at 自動更新
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===========================================================================
-- 1. 私人存檔表 saves
-- ===========================================================================
-- rev:樂觀鎖版本號。每次成功寫入 +1;客戶端以「我讀到的 rev」為條件更新，
-- 條件不符代表另一台裝置先寫過了 → 前端改跳衝突選擇，避免整份存檔被無聲覆蓋。
create table if not exists public.saves (
  owner      uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null,                 -- 完整存檔
  rev        bigint      not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 既有資料庫升級用(欄位已存在則略過)
alter table public.saves add column if not exists rev bigint not null default 0;

drop trigger if exists trg_saves_touch on public.saves;
create trigger trg_saves_touch
  before update on public.saves
  for each row execute function public.touch_updated_at();

alter table public.saves enable row level security;

drop policy if exists "saves_select_own" on public.saves;
create policy "saves_select_own" on public.saves
  for select using (auth.uid() = owner);
drop policy if exists "saves_insert_own" on public.saves;
create policy "saves_insert_own" on public.saves
  for insert with check (auth.uid() = owner);
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_update_own" on public.saves
  for update using (auth.uid() = owner) with check (auth.uid() = owner);

-- ===========================================================================
-- 2. 公開身分卡 profiles（排行榜資料來源）
-- ===========================================================================
create table if not exists public.profiles (
  owner           uuid primary key references auth.users (id) on delete cascade,
  display_name    text        not null default '冒險者',
  friend_code     text        unique,               -- 分享用好友碼，insert 時自動產生
  level           int         not null default 1,
  exp             int         not null default 0,
  title           text,
  tower_floor     int         not null default 0,
  tasks_completed int         not null default 0,
  bosses_killed   int         not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- §21.4 展示徽章(玩家從已擁有的徽章中挑選,最多 3 枚;純 id 陣列,無自由文字)
alter table public.profiles add column if not exists badges jsonb not null default '[]'::jsonb;

-- 既有資料庫升級用(欄位已存在則略過)
alter table public.profiles add column if not exists exp int not null default 0;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- 好友碼產生（避開易混淆字元 0/O/1/I）
create or replace function public.gen_friend_code()
returns text language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := 'QF-';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where friend_code = code);
  end loop;
  return code;
end;
$$;

create or replace function public.set_friend_code()
returns trigger language plpgsql as $$
begin
  if new.friend_code is null then
    new.friend_code := public.gen_friend_code();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_code on public.profiles;
create trigger trg_profiles_code
  before insert on public.profiles
  for each row execute function public.set_friend_code();

-- ===========================================================================
-- 3. 好友關係 friendships（成對正規化：user_low < user_high）
-- ===========================================================================
create table if not exists public.friendships (
  user_low     uuid not null references auth.users (id) on delete cascade,
  user_high    uuid not null references auth.users (id) on delete cascade,
  status       text not null default 'pending'
                 check (status in ('pending', 'accepted', 'blocked')),
  requested_by uuid not null,                        -- 誰發起的
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  primary key (user_low, user_high),
  check (user_low < user_high)
);

alter table public.friendships enable row level security;

-- 可讀：關係中的雙方。寫入一律走下方 SECURITY DEFINER 函式（不開直接 insert/update）
drop policy if exists "friendships_select_party" on public.friendships;
create policy "friendships_select_party" on public.friendships
  for select using (auth.uid() = user_low or auth.uid() = user_high);

-- 是否為好友（給 profiles 的 RLS 用；SECURITY DEFINER 以繞過 friendships RLS）
create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and f.user_low = least(a, b) and f.user_high = greatest(a, b)
  );
$$;

-- profiles RLS：自己 OR 已成為好友 → 排行榜查詢天生只回「你 + 好友」
drop policy if exists "profiles_select_self_or_friend" on public.profiles;
create policy "profiles_select_self_or_friend" on public.profiles
  for select using (owner = auth.uid() or public.are_friends(auth.uid(), owner));
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (owner = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (owner = auth.uid()) with check (owner = auth.uid());

-- ===========================================================================
-- 4. 好友操作 RPC（前端呼叫；SECURITY DEFINER 安全處理）
-- ===========================================================================

-- 送出好友邀請：憑好友碼。回傳狀態字串。
-- （若對方剛好也邀請過我 → 直接成為好友）
create or replace function public.send_friend_request(target_code text)
returns text language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  target uuid; lo uuid; hi uuid; f record;
begin
  if me is null then raise exception 'not authenticated'; end if;
  select owner into target from public.profiles where friend_code = upper(trim(target_code));
  if target is null then return 'not_found'; end if;
  if target = me then return 'self'; end if;
  lo := least(me, target); hi := greatest(me, target);
  select * into f from public.friendships where user_low = lo and user_high = hi;
  if found then
    if f.status = 'accepted' then return 'already_friends'; end if;
    if f.status = 'blocked'  then return 'blocked'; end if;
    if f.status = 'pending'  then
      if f.requested_by = target then     -- 對方先邀請我 → 成立
        update public.friendships set status = 'accepted', responded_at = now()
          where user_low = lo and user_high = hi;
        return 'accepted';
      end if;
      return 'already_pending';
    end if;
  end if;
  insert into public.friendships (user_low, user_high, status, requested_by)
    values (lo, hi, 'pending', me);
  return 'requested';
end;
$$;

-- 回應好友邀請：accept=true 接受、false 拒絕（刪除）。
create or replace function public.respond_friend_request(other uuid, accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); lo uuid; hi uuid; f record;
begin
  if me is null then raise exception 'not authenticated'; end if;
  lo := least(me, other); hi := greatest(me, other);
  select * into f from public.friendships where user_low = lo and user_high = hi;
  if not found or f.status <> 'pending' then return 'no_request'; end if;
  if f.requested_by = me then return 'cannot_respond_own'; end if;
  if accept then
    update public.friendships set status = 'accepted', responded_at = now()
      where user_low = lo and user_high = hi;
    return 'accepted';
  else
    delete from public.friendships where user_low = lo and user_high = hi;
    return 'declined';
  end if;
end;
$$;

-- 移除好友 / 取消邀請（雙方任一可執行）
create or replace function public.remove_friend(other uuid)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not authenticated'; end if;
  delete from public.friendships
    where user_low = least(me, other) and user_high = greatest(me, other);
  return 'removed';
end;
$$;

-- 列出「收到的」待處理邀請（含對方暱稱/好友碼；pending 時 RLS 看不到對方 profile，故用函式）
create or replace function public.list_friend_requests()
returns table (other uuid, display_name text, friend_code text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.owner, p.display_name, p.friend_code, f.created_at
  from public.friendships f
  join public.profiles p
    on p.owner = case when f.user_low = auth.uid() then f.user_high else f.user_low end
  where (f.user_low = auth.uid() or f.user_high = auth.uid())
    and f.status = 'pending'
    and f.requested_by <> auth.uid();
$$;

grant execute on function
  public.send_friend_request(text),
  public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid),
  public.list_friend_requests()
  to authenticated;

-- ===========================================================================
-- 5. 意見回饋 feedback（§21）
-- ===========================================================================
-- v1.3.0 之前這張表只存在於 Dashboard，沒進版控 → 環境無法重建。這裡補上完整定義。
-- 既有資料庫執行本段是安全的：create/alter 皆為 idempotent，不會動到現有資料列。
--
-- 為什麼要讓客戶端讀得到自己的回饋筆數：
--   徽章進度與冷卻原本只存在本機存檔 save.feedback。存檔是「一整包 jsonb + rev 樂觀鎖」，
--   兩台裝置各送一筆就會撞衝突，玩家二選一之後落選那台的計數直接消失（這就是「手機跟電腦
--   數字不一樣」的真正原因，跟快取無關）。而且每日上限與冷卻都在本機，換台裝置就全部重置。
--   → 計數改以伺服器為準，閘門改由 trigger 強制。
create table if not exists public.feedback (
  id             uuid        primary key default gen_random_uuid(),
  owner          uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  email          text,
  character_name text,
  category       text        not null,
  message        text        not null,
  app_version    text,
  created_at     timestamptz not null default now(),
  client_date    text,       -- v1.3.5:玩家送出當下的本機日期 YYYY-MM-DD(見下方欄位說明)
  client_tz      text        -- v1.3.5:玩家送出當下的 IANA 時區名,如 Asia/Taipei(僅顯示用途)
);

-- 既有資料庫可能是 v1.3.4 以前建的表,create table if not exists 會整段跳過,這裡單獨補欄位。
alter table public.feedback add column if not exists client_date text;
alter table public.feedback add column if not exists client_tz text;

-- v1.3.5:每日上限改跟著玩家本機時區走(§21.3)。
-- client_date/client_tz 是玩家可控值(改系統時鐘就能偽造),因此：
--   - 只能用來計算「每日分類上限」這種 UX 提示,絕不可用於任何安全性判斷。
--   - 冷卻(45 秒)與滾動 24 小時總量上限一律沿用 created_at(伺服器絕對時間),不受影響。
-- 已知取捨:玩家向西跨時區旅行時,本機日期會倒退產生一個新的日期桶,當天實質可能多送一輪
-- 分類額度;方向是對玩家寬鬆,且總量上限仍守得住,不值得為此增加複雜度。

-- 既有那張表建立時沒帶 owner 的外鍵（create table if not exists 會整段跳過，補不到），
-- 這裡單獨補一次；已存在就略過。
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.feedback'::regclass and contype = 'f' and conname = 'feedback_owner_fkey'
  ) then
    alter table public.feedback
      add constraint feedback_owner_fkey foreign key (owner) references auth.users (id) on delete cascade;
  end if;
end
$$;

-- 統計與 rate-limit 都以 (owner, created_at) 掃描
create index if not exists feedback_owner_created_idx on public.feedback (owner, created_at desc);

alter table public.feedback enable row level security;

-- 只能新增自己 owner 的資料；select/update/delete 一律不開給客戶端。
-- 讀取自己的統計走下方 SECURITY DEFINER 函式，客戶端永遠拿不到 message 內容本身。
drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own" on public.feedback
  for insert with check (owner = auth.uid());

-- ---------------------------------------------------------------------------
-- 5.1 自己的回饋統計（徽章進度 / 每日上限的權威來源）
-- ---------------------------------------------------------------------------
-- v1.3.5：today 改依呼叫端傳入的 p_date（玩家本機今天的 YYYY-MM-DD）計算，取代舊版的
-- UTC 日曆日。舊版「today 只是 UI 參考」的說法已不成立——v1.3.5 起前端每日計數(l.counts)
-- 直接改用這個 today 校正，讓多裝置的每日額度也以伺服器為準（此前只有 total 走伺服器，
-- 每日計數仍各裝置各算各的，正是「手機跟電腦數字不一樣」在每日上限這端的殘餘 bug）。
-- p_date 為 null（舊版前端）時 today 一律回 0，僅 total 仍照常正確。
drop function if exists public.feedback_stats();
create or replace function public.feedback_stats(p_date text default null)
returns table (category text, total bigint, today bigint, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select f.category,
         count(*)                                                                  as total,
         count(*) filter (where p_date is not null and f.client_date = p_date)     as today,
         max(f.created_at)                                                         as last_at
  from public.feedback f
  where f.owner = auth.uid()
  group by f.category;
$$;

grant execute on function public.feedback_stats(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5.2 提交閘門（真正的防線；前端那套只擋 UX 與誤按）
-- ---------------------------------------------------------------------------
-- 數值刻意比前端寬鬆：前端是「禮貌」，這裡是「硬上限」。
-- 兩者一致的話，時鐘誤差或跨時區就會讓正常玩家被伺服器打回，體驗很差。
create or replace function public.feedback_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_last  timestamptz;
  v_cat   int;
  v_all   int;
  v_limit int;
begin
  if new.category not in ('bug', 'feature', 'balance', 'other') then
    raise exception 'feedback_bad_category';
  end if;
  if length(btrim(new.message)) < 30 then
    raise exception 'feedback_too_short';
  end if;

  -- 冷卻：前端 60 秒，這裡放寬到 45 秒吸收時鐘誤差（絕對時間，與時區無關，不受本次調整影響）
  select max(created_at) into v_last from public.feedback where owner = new.owner;
  if v_last is not null and now() - v_last < interval '45 seconds' then
    raise exception 'feedback_cooldown';
  end if;

  -- v1.3.5：分類每日上限改依 client_date（玩家本機日）計數，取代舊版的滾動 24 小時。
  -- 前端 bug 7 / 其餘 5，這裡放到 2 倍（14 / 10）。client_date 缺漏（理論上不會，仍防呆）
  -- 時退回伺服器當下的 UTC 日期，效果等同舊版但不影響其他玩家的判定。
  v_limit := case when new.category = 'bug' then 14 else 10 end;
  select count(*) into v_cat from public.feedback
    where owner = new.owner and category = new.category
      and client_date = coalesce(new.client_date, to_char(now(), 'YYYY-MM-DD'));
  if v_cat >= v_limit then
    raise exception 'feedback_daily_limit';
  end if;

  -- 總量上限維持滾動 24 小時（絕對時間，防改本機時鐘灌爆）。分類上限攤開後理論日上限
  -- 14+10+10+10=44，故總量同步由 24 調高到 32，避免正常使用者卡在「伺服器比前端嚴格」。
  select count(*) into v_all from public.feedback
    where owner = new.owner and created_at > now() - interval '24 hours';
  if v_all >= 32 then
    raise exception 'feedback_daily_limit';
  end if;

  -- 重複內容：同帳號 30 天內送過一模一樣的內容就擋
  if exists (
    select 1 from public.feedback
    where owner = new.owner and message = new.message and created_at > now() - interval '30 days'
  ) then
    raise exception 'feedback_duplicate';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_feedback_rate_limit on public.feedback;
create trigger trg_feedback_rate_limit
  before insert on public.feedback
  for each row execute function public.feedback_rate_limit();

-- ============================================================================
-- 完成。前端用法：
--   讀自己存檔：   select data from saves where owner = auth.uid()
--   寫存檔：       upsert saves 一列 + upsert profiles 攤平欄位
--   好友排行榜：   select * from profiles order by level desc, exp desc  （RLS 自動只回你+好友）
--   加好友：       rpc send_friend_request(好友碼)
--   看邀請：       rpc list_friend_requests()
--   回應：         rpc respond_friend_request(對方uid, true/false)
--   回饋統計：     rpc feedback_stats(p_date)   → 每個分類的 total / today(依 p_date=本機日) / last_at
--   送出回饋：     insert into feedback（閘門由 trg_feedback_rate_limit 強制）
-- ============================================================================
