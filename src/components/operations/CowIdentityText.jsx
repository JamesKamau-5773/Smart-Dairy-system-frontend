import { formatCowIdentity, normalizeCowIdentity } from '../../lib/cowIdentity';

/**
 * A cow's name and ear tag ("Nyokabi wa Mlima · SF-009") for text that may wrap. The name can
 * wrap between its words, but the tag never breaks: it stays on one line together with its
 * "·", so a narrow column never shows "SF-" / "009". Reads the same as formatCowIdentity.
 *
 * cow: anything normalizeCowIdentity reads (cowName / cowTag, name / earTag, …)
 */
export default function CowIdentityText({ cow, fallback }) {
  const { name, earTag } = normalizeCowIdentity(cow);
  if (!earTag) return formatCowIdentity(cow, fallback);
  if (!name) return <span className="whitespace-nowrap">{earTag}</span>;
  return (
    <>
      {name}{' '}
      <span className="whitespace-nowrap">· {earTag}</span>
    </>
  );
}
