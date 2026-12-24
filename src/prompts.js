// Prompt bank: the original categories plus hint lines and extra word-rule prompts.
import LEGACY from './legacy.js'
import { HINTS, EXTRA } from './hints.js'
export default [...LEGACY.prompts.map(p => ({ ...p, hint: HINTS[p.id] || '' })), ...EXTRA]
