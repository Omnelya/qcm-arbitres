-- QCM sans limite de temps : time_limit_minutes devient facultatif (NULL = pas de compte à rebours).
-- La copie part alors à la fin de la période du QCM. Les fonctions submit_exam_attempt,
-- controler_reponse_dans_les_temps et cloturer_tentatives_expirees gèrent déjà ce cas :
-- elles combinent la durée avec least(...) / une comparaison NULL, qui retombent sur la fin de la période.
alter table public.quizzes alter column time_limit_minutes drop not null;
