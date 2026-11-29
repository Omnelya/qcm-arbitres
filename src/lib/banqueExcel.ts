// Lecture d'un fichier Excel de questions pour la banque.
// Format attendu (une seule feuille, deux colonnes) :
//   colonne A « Q12.  Énoncé de la question »   (colonne B vide)
//   colonne A « [X]  A » ou « [ ]  B »           colonne B : texte de la proposition
// [X] = bonne réponse. Les lignes avant la première question (en-tête) sont ignorées.
// Facultatif, sur la ligne de la question : colonne C = difficulté, colonne D = règle (Règle 1 à 18, RZC), colonne E = explication de la réponse.

export interface QuestionBanque {
  numero: number;
  text: string;
  options: { text: string; is_correct: boolean }[];
  difficulte: string | null; // tres_facile | facile | moyen | difficile
  theme: string | null; // « Règle 1 » à « Règle 18 » ou « RZC »
  explanation: string | null; // colonne E : explication + règles précises
}

export interface ResultatLecture {
  questions: QuestionBanque[];
  // questions inutilisables (moins de 2 propositions ou aucune bonne réponse)
  invalides: string[];
  // valeurs des colonnes C / D non reconnues (la question est importée, sans difficulté ou sans règle)
  avertissements: string[];
}

const sansAccent = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_-]+/g, ' ').trim();
const NIVEAUX: Record<string, string> = { 'tres facile': 'tres_facile', facile: 'facile', moyen: 'moyen', difficile: 'difficile' };

export function niveauDepuisTexte(t: string): string | null {
  return NIVEAUX[sansAccent(t)] ?? null;
}

// « Règle 5 », « regle 5 », « R5 », « 5 » -> « Règle 5 » ; « rzc » -> « RZC » (1 à 18 seulement)
export function regleDepuisTexte(t: string): string | null {
  const v = sansAccent(t);
  if (v === 'rzc') return 'RZC';
  const m = /^(?:regle|r)? ?(\d{1,2})$/.exec(v);
  return m && Number(m[1]) >= 1 && Number(m[1]) <= 18 ? `Règle ${Number(m[1])}` : null;
}

export function lireQuestionsBanque(lignes: unknown[][]): ResultatLecture {
  const brutes: QuestionBanque[] = [];
  let courante: QuestionBanque | null = null;
  const avertissements: string[] = [];

  for (const ligne of lignes) {
    const a = String(ligne[0] ?? '').trim();
    const b = String(ligne[1] ?? '').trim();
    const q = /^Q\s*(\d+)\s*[.)]\s*([\s\S]*)$/i.exec(a);
    if (q) {
      courante = { numero: Number(q[1]), text: q[2].trim(), options: [], difficulte: null, theme: null, explanation: String(ligne[4] ?? '').replace(/\r\n?/g, '\n').trim() || null };
      const c = String(ligne[2] ?? '').trim();
      const d = String(ligne[3] ?? '').trim();
      if (c) {
        courante.difficulte = niveauDepuisTexte(c);
        if (!courante.difficulte) avertissements.push(`Q${q[1]} : difficulté « ${c} » non reconnue`);
      }
      if (d) {
        courante.theme = regleDepuisTexte(d);
        if (!courante.theme) avertissements.push(`Q${q[1]} : règle « ${d} » non reconnue`);
      }
      brutes.push(courante);
    } else if (courante && /^\[\s*[xX]?\s*\]/.test(a)) {
      courante.options.push({ text: b, is_correct: /^\[\s*[xX]\s*\]/.test(a) });
    }
  }

  const questions: QuestionBanque[] = [];
  const invalides: string[] = [];

  for (const q of brutes) {
    const options = q.options.filter((o) => o.text !== '');
    if (!q.text || options.length < 2 || !options.some((o) => o.is_correct)) {
      invalides.push(`Q${q.numero}`);
      continue;
    }
    questions.push({ numero: q.numero, text: q.text, options, difficulte: q.difficulte, theme: q.theme, explanation: q.explanation });
  }

  return { questions, invalides, avertissements };
}

// Contenu du modèle téléchargeable : explications (ignorées à l'import, car avant la première question)
// puis deux questions d'exemple. [X] = bonne réponse, [ ] = mauvaise réponse.
// Colonnes C (difficulté), D (règle) et E (explication) : facultatives, à remplir sur la ligne de la question.
export const LIGNES_MODELE: string[][] = [
  ['Modèle d’import de questions - Banque de questions', '', '', '', ''],
  ['Colonne A : « Q1. » suivi de l’énoncé (colonne B vide). Sous chaque question, une ligne par proposition : « [X] » (bonne réponse) ou « [ ] » (mauvaise) en colonne A, le texte de la proposition en colonne B. Le nombre de propositions n’est pas limité (4, 5, 6… autant que nécessaire).', '', '', '', ''],
  ['Colonnes C, D et E (facultatives, sur la ligne de la question) : C = difficulté (Très facile, Facile, Moyen ou Difficile) ; D = règle (Règle 1 à Règle 18, ou RZC ; « 5 » suffit pour Règle 5) ; E = petite explication de la réponse avec les règles précises associées (affichée aux arbitres dans la correction).', '', '', '', ''],
  ['Au moins 2 propositions et une bonne réponse par question ; plusieurs bonnes réponses possibles. Supprimez les deux exemples ci-dessous avant d’ajouter vos questions (les lignes d’explication, elles, sont ignorées).', '', '', '', ''],
  ['', '', 'Difficulté', 'Règle', 'Explication et règles précises'],
  ['Q1.  Combien de joueurs d’une équipe peuvent être sur le terrain en même temps ?', '', 'Facile', 'Règle 4', 'Sept joueurs au maximum dont un gardien de but, les autres joueurs sont remplaçants (Règle 4:1).'],
  ['[ ]  A', '5 joueurs', '', '', ''],
  ['[X]  B', '7 joueurs dont le gardien', '', '', ''],
  ['[ ]  C', '11 joueurs', '', '', ''],
  ['', '', '', '', ''],
  ['Q2.  Quelles sanctions progressives peuvent s’appliquer à un joueur ? (plusieurs bonnes réponses, ici 5 propositions)', '', 'Moyen', 'Règle 16', 'Les sanctions progressives vont de l’avertissement à la disqualification en passant par l’exclusion de 2 minutes (Règle 16:1 à 16:8).'],
  ['[X]  A', 'Avertissement', '', '', ''],
  ['[X]  B', 'Exclusion temporaire de 2 minutes', '', '', ''],
  ['[ ]  C', 'Remplacement du joueur par l’entraîneur', '', '', ''],
  ['[X]  D', 'Disqualification', '', '', ''],
  ['[ ]  E', 'Changement de gardien de but', '', '', ''],
];
