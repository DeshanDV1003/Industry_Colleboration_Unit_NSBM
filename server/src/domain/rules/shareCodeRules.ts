import { randomInt } from 'node:crypto'

// No 0/O or 1/I, so codes read back without mistakes.
const Alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomString(length: number): string {
  let result = ''
  for (let i = 0; i < length; i++) result += Alphabet[randomInt(Alphabet.length)]
  return result
}

/** Short, unguessable codes people type or share: team join codes and certificate numbers. */
export const ShareCodeRules = {
  TeamJoinCodeLength: 6,
  CertificateCodeLength: 10,
  CertificatePrefix: 'ICU-',
  BadgePrefix: 'BDG-',
  BadgeCodeLength: 8,
  ProfileSlugLength: 12,
  newTeamJoinCode: () => randomString(6),
  newCertificateCode: () => 'ICU-' + randomString(10),
  newBadgeCode: () => 'BDG-' + randomString(8),
  /** Lower-case so profile links read naturally in a URL. */
  newProfileSlug: () => randomString(12).toLowerCase(),
  normalise: (code: string) => code.trim().toUpperCase(),
}
