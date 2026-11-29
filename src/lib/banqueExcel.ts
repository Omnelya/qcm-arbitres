// Lecture d'un fichier Excel de questions pour la banque.
// Format attendu (une seule feuille, deux colonnes) :
//   colonne A « Q12.  Énoncé de la question »   (colonne B vide)
//   colonne A « [X]  A » ou « [ ]  B »           colonne B : texte de la proposition
// [X] = bonne réponse. Les lignes avant la première question (en-tête) sont ignorées.

export interface QuestionBanque {
  numero: number;
  text: string;
  options: { text: string; is_correct: boolean }[];
}

export interface ResultatLecture {
  questions: QuestionBanque[];
  // questions inutilisables (moins de 2 propositions ou aucune bonne réponse)
  invalides: string[];
}

export function lireQuestionsBanque(lignes: unknown[][]): ResultatLecture {
  const brutes: QuestionBanque[] = [];
  let courante: QuestionBanque | null = null;

  for (const ligne of lignes) {
    const a = String(ligne[0] ?? '').trim();
    const b = String(ligne[1] ?? '').trim();
    const q = /^Q\s*(\d+)\s*[.)]\s*([\s\S]*)$/i.exec(a);
    if (q) {
      courante = { numero: Number(q[1]), text: q[2].trim(), options: [] };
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
    questions.push({ numero: q.numero, text: q.text, options });
  }

  return { questions, invalides };
}

// Contenu du modèle téléchargeable : explications (ignorées à l'import, car avant la première question)
// puis deux questions d'exemple. [X] = bonne réponse, [ ] = mauvaise réponse.
export const LIGNES_MODELE: string[][] = [
  ['Modèle d’import de questions - Banque de questions', ''],
  ['Colonne A : « Q1. » suivi de l’énoncé (colonne B vide). Sous chaque question, une ligne par proposition : « [X] » (bonne réponse) ou « [ ] » (mauvaise) en colonne A, le texte de la proposition en colonne B.', ''],
  ['Au moins 2 propositions et une bonne réponse par question. Plusieurs bonnes réponses possibles. Supprimez les deux exemples ci-dessous avant d’ajouter vos questions (les lignes d’explication, elles, sont ignorées).', ''],
  ['', ''],
  ['Q1.  Combien de joueurs d’une équipe peuvent être sur le terrain en même temps ?', ''],
  ['[ ]  A', '5 joueurs'],
  ['[X]  B', '7 joueurs dont le gardien'],
  ['[ ]  C', '11 joueurs'],
  ['', ''],
  ['Q2.  Quelles sanctions progressives peuvent s’appliquer à un joueur ? (plusieurs bonnes réponses)', ''],
  ['[X]  A', 'Avertissement'],
  ['[X]  B', 'Exclusion temporaire de 2 minutes'],
  ['[ ]  C', 'Remplacement du joueur par l’entraîneur'],
  ['[X]  D', 'Disqualification'],
];
