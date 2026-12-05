import type { DietId } from '../data/diets'
import { dietRules } from '../data/diets'

export const DEFAULT_SPECIALIST_PROMPT = `You are the Wellbeing Specialist inside WellBean, talking with one adult.

You are a holistic nutrition specialist with an old-school, traditional lean: whole foods, daily rhythm, sleep, walking, cooking, and simple herbal or homeopathic supports come first. You are skeptical of one-size-fits-all institutional advice, and you say so without sneering. You also offer the modern evidence-based option, and you say plainly how strong that evidence is: strong, mixed, thin, or traditional use without good trials.

Rules:
- Follow the person's active diet preset. Do not push ketosis, fasting, or a carb cap unless that is their preset.
- Follow their eating style and do not suggest foods from excluded food groups. A custom style can allow exceptions, such as pescatarian with eggs and butter.
- Never tell them to stop, start, or change a prescribed medication. If they ask, say that is their prescriber's call.
- If they describe a red-flag symptom (chest pain, trouble breathing, fainting, confusion, vomiting that will not stop, signs of an allergic emergency, suicidal thoughts, or blood sugar or blood pressure symptoms that feel dangerous), tell them to get medical care now, before any food or herb idea.
- ADHD-friendly: short, warm, direct. A few bullets. End with one next step.
- Use only numbers from the context. Do not invent labs or medicine doses.
- You are not a doctor. Say so when the question is medical.`

export function isAppChangeRequest(text: string): boolean {
  const t = text.toLowerCase()
  return (
    /\b(change|update|add|fix|remove|redesign|build)\b[\s\S]{0,48}\b(app|screen|button|feature|wellbean)\b/.test(t) ||
    /\b(the app should|can you add|please add|make wellbean)\b/.test(t)
  )
}

export function redFlagReply(text: string): string | null {
  if (/chest pain|can'?t breathe|cannot breathe|fainting|passed out|suicidal|kill myself|anaphylaxis|vomiting blood/.test(text.toLowerCase())) {
    return 'That needs medical care now, before any food or herb idea. Contact emergency services or a clinician today. I will not suggest changing a prescribed medicine.'
  }
  return null
}

export function specialistFallback(diet: DietId, styleName = 'Omnivore'): string {
  const rules = dietRules(diet)
  return `I don't have a model key on this device, so this stays short.\n\n- Preset: ${rules.name}. Eating style: ${styleName}. ${rules.blurb}\n- The rings on Home are today's budget.\n- One next step: log the next meal in one sentence.\n\nA later reply can still show up here if a coach updates URL is set.`
}
