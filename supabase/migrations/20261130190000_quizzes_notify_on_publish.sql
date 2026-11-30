-- Choix du formateur : prévenir ou non par e-mail les destinataires lors de la publication du QCM
-- (oui par défaut, comme avant). Utilisé par la page de création / modification d'un QCM.
alter table public.quizzes add column if not exists notify_on_publish boolean not null default true;
