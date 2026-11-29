-- Import de banque : lit en plus, pour chaque question, la difficulté (colonne C de l'Excel) et la règle (colonne D).
-- Le site envoie « difficulte » (tres_facile | facile | moyen | difficile) et « theme » (nom d'un thème de la banque,
-- ex. « Règle 5 » ou « RZC »). Valeur absente ou inconnue : la question est importée sans difficulté / sans thème.
-- Nécessite 20261129130000_banque_themes_standard.sql (thèmes créés à l'import).

create or replace function public.banque_importer(p_nom text, p_structures uuid[], p_questions jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_banque uuid;
  v_q jsonb;
  v_qid uuid;
  v_o jsonb;
  v_pos integer;
begin
  if not public.has_role('admin') then
    raise exception 'Non autorisé.';
  end if;
  if p_nom is null or length(btrim(p_nom)) = 0 then
    raise exception 'Le nom de la banque est obligatoire.';
  end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) = 0 then
    raise exception 'Aucune question à importer.';
  end if;

  insert into public.banques (name) values (btrim(p_nom)) returning id into v_banque;

  -- thèmes standard
  insert into public.banque_themes (banque_id, name)
  select v_banque, 'Règle ' || n from generate_series(1, 18) as n;
  insert into public.banque_themes (banque_id, name) values (v_banque, 'RZC');

  insert into public.banque_structures (banque_id, structure_id)
  select v_banque, s from unnest(coalesce(p_structures, '{}'::uuid[])) as s;

  for v_q in select * from jsonb_array_elements(p_questions) loop
    if coalesce(btrim(v_q->>'text'), '') = ''
       or jsonb_typeof(v_q->'options') is distinct from 'array'
       or jsonb_array_length(v_q->'options') < 2
       or not exists (select 1 from jsonb_array_elements(v_q->'options') o where (o->>'is_correct')::boolean)
    then
      raise exception 'Question invalide (numéro %) : texte vide, moins de 2 propositions ou aucune bonne réponse.', coalesce(v_q->>'numero', '?');
    end if;

    insert into public.banque_questions (banque_id, numero, text, difficulte, theme_id)
    values (
      v_banque,
      nullif(v_q->>'numero', '')::integer,
      btrim(v_q->>'text'),
      case when v_q->>'difficulte' in ('tres_facile', 'facile', 'moyen', 'difficile') then v_q->>'difficulte' end,
      (select t.id from public.banque_themes t
        where t.banque_id = v_banque and lower(btrim(t.name)) = lower(btrim(coalesce(v_q->>'theme', ''))))
    )
    returning id into v_qid;

    v_pos := 0;
    for v_o in select * from jsonb_array_elements(v_q->'options') loop
      insert into public.banque_options (question_id, text, is_correct, position)
      values (v_qid, v_o->>'text', coalesce((v_o->>'is_correct')::boolean, false), v_pos);
      v_pos := v_pos + 1;
    end loop;
  end loop;

  return v_banque;
end;
$$;
