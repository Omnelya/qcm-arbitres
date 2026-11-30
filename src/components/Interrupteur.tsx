// Interrupteur Oui / Non (remplace une case à cocher) : le texte à gauche, le bouton à glisser à droite.
export default function Interrupteur({
  libelle,
  valeur,
  onChange,
  desactive = false,
}: {
  libelle: string;
  valeur: boolean;
  onChange: (v: boolean) => void;
  desactive?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="text-sm">{libelle}</span>
      <button
        type="button"
        role="switch"
        aria-checked={valeur}
        aria-label={libelle}
        disabled={desactive}
        onClick={() => onChange(!valeur)}
        className={
          'relative shrink-0 w-[72px] h-8 min-h-0 rounded-full transition-colors disabled:opacity-60 ' + (valeur ? 'bg-pitch' : 'bg-border')
        }
      >
        <span aria-hidden="true" className={'absolute top-1/2 -translate-y-1/2 text-xs font-semibold ' + (valeur ? 'left-3 text-white' : 'right-3 text-muted')}>
          {valeur ? 'Oui' : 'Non'}
        </span>
        <span
          aria-hidden="true"
          className={'absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ' + (valeur ? 'left-[44px]' : 'left-1')}
        />
      </button>
    </div>
  );
}
