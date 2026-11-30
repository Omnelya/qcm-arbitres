-- Correction détaillée immédiate : nouvel interrupteur formateur « afficher la correction détaillée
-- immédiatement après validation ». Si activé, l'arbitre voit la correction dès l'envoi, sans attendre la fin de la période.
alter table public.quizzes add column if not exists show_correction_immediate boolean not null default false;

create or replace function public.get_exam_results(p_attempt_id uuid)
returns table(question_id uuid, question_type question_type, media_url text, question_text text, explanation text, question_score numeric, option_id uuid, option_text text, is_correct boolean, was_selected boolean)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_quiz_id uuid;
  v_show_correction boolean;
  v_immediate boolean;
  v_period_end timestamptz;
  v_retention_days integer;
begin
  select qa.quiz_id into v_quiz_id
  from public.quiz_attempts qa
  where qa.id = p_attempt_id
    and qa.user_id = auth.uid()
    and qa.status in ('submitted', 'auto_submitted');

  if v_quiz_id is null then
    raise exception 'Non autorisé.';
  end if;

  select q.show_correction, q.show_correction_immediate, q.period_end
  into v_show_correction, v_immediate, v_period_end
  from public.quizzes q where q.id = v_quiz_id;

  if not (v_show_correction or v_immediate) then
    raise exception 'La correction n''est pas activée pour ce QCM.';
  end if;

  if not v_immediate and now() <= v_period_end then
    raise exception 'La correction détaillée sera consultable après la fin de la période du QCM.';
  end if;

  select coalesce((select value from public.app_settings where key = 'arbitre_retention_days')::integer, 30)
  into v_retention_days;

  if now() > v_period_end + (v_retention_days || ' days')::interval then
    raise exception 'Le délai de consultation de la correction est dépassé.';
  end if;

  return query
  with attendu as (
    select ao.question_id, count(*) as nb_attendu
    from public.answer_options ao
    join public.questions qu on qu.id = ao.question_id
    where qu.quiz_id = v_quiz_id and ao.is_correct
    group by ao.question_id
  ),
  coche as (
    select sa.question_id, count(*) as nb_coche
    from public.selected_answers sa
    where sa.attempt_id = p_attempt_id
    group by sa.question_id
  ),
  coche_correct as (
    select sa.question_id, count(*) as nb_coche_correct
    from public.selected_answers sa
    join public.answer_options ao on ao.id = sa.option_id
    where sa.attempt_id = p_attempt_id and ao.is_correct
    group by sa.question_id
  ),
  scores as (
    select qu.id as question_id,
      case
        when coalesce(a.nb_attendu, 0) = 0 then 0
        when coalesce(c.nb_coche, 0) > a.nb_attendu then 0
        else round((coalesce(cc.nb_coche_correct, 0)::numeric / a.nb_attendu::numeric) * 100, 2)
      end as score
    from public.questions qu
    left join attendu a on a.question_id = qu.id
    left join coche c on c.question_id = qu.id
    left join coche_correct cc on cc.question_id = qu.id
    where qu.quiz_id = v_quiz_id
  )
  select
    qu.id, qu.type, qu.media_url, qu.text, qu.explanation, s.score,
    ao.id, ao.text, ao.is_correct,
    exists(select 1 from public.selected_answers sa where sa.attempt_id = p_attempt_id and sa.option_id = ao.id)
  from public.questions qu
  join public.answer_options ao on ao.question_id = qu.id
  join scores s on s.question_id = qu.id
  where qu.quiz_id = v_quiz_id
  order by qu.order_index, ao.id;
end;
$$;

create or replace function public.dupliquer_qcm(p_quiz_id uuid)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_nouveau_id uuid;
  v_question record;
  v_nouvelle_question_id uuid;
begin
  if not exists (
    select 1 from public.quizzes q
    where q.id = p_quiz_id and (q.formateur_id = auth.uid() or public.has_role('admin'))
  ) then
    raise exception 'Non autorisé.';
  end if;

  insert into public.quizzes (
    formateur_id, title, status, time_limit_minutes,
    show_score, show_correction, show_correction_immediate, show_expected_count, period_start, period_end
  )
  select
    auth.uid(), title || ' (copie)', 'draft', time_limit_minutes,
    show_score, show_correction, show_correction_immediate, show_expected_count, now(), now() + make_interval(days => public.ma_duree_periode())
  from public.quizzes
  where id = p_quiz_id
  returning id into v_nouveau_id;

  insert into public.quiz_groups (quiz_id, group_id)
  select v_nouveau_id, group_id from public.quiz_groups where quiz_id = p_quiz_id;

  for v_question in select * from public.questions where quiz_id = p_quiz_id order by order_index loop
    insert into public.questions (quiz_id, type, media_url, text, explanation, order_index)
    values (v_nouveau_id, v_question.type, v_question.media_url, v_question.text, v_question.explanation, v_question.order_index)
    returning id into v_nouvelle_question_id;

    insert into public.answer_options (question_id, text, is_correct)
    select v_nouvelle_question_id, text, is_correct
    from public.answer_options where question_id = v_question.id;
  end loop;

  return v_nouveau_id;
end;
$$;
