# WellBean

A single-user nutrition tracker. One daily budget drives the home rings, the portion tool, meal ideas, the specialist chat, and the weekly check. Keto is the starting diet preset. Balanced, Mediterranean, low-carb, high-protein, paleo, and custom are included. Logs stay on the device (IndexedDB).

The site is a static build with relative paths. The intended public URL is [https://vonkachez.github.io/wellbean/](https://vonkachez.github.io/wellbean/), from [https://github.com/vonkachez/wellbean](https://github.com/vonkachez/wellbean). `start_url` and `scope` in the manifest are `./`, so the same build works at that sub-path or at a domain root.

Not medical advice. If you take medicine for blood pressure or blood sugar, check with a doctor before a big change in how you eat. The keto preset uses a higher sodium target because low carbohydrate increases sodium loss. That figure is not the general-population 2,300 mg advice, and it is the wrong target for kidney disease or a diuretic unless a clinician says otherwise. Other presets use 2,300 mg.

## Run it

```bash
npm install
npm test
npm run dev
```

Dev server: [http://127.0.0.1:47321](http://127.0.0.1:47321).

Production build and preview (this is the installable PWA, with the service worker):

```bash
npm run build
npm run preview
```

The first launch is a short onboarding. Nothing personal is seeded.

## Deploy to GitHub Pages

`.github/workflows/pages.yml` builds and deploys on every push to `main`.

1. Push this project to a GitHub repository.
2. In the repo, open Settings → Pages → Build and deployment, and set Source to **GitHub Actions**.
3. The next push to `main` publishes the `dist/` folder.

Paths are relative (`base: './'` in Vite). The web manifest uses `start_url: "./"` and `scope: "./"`, and the service worker is registered as `./sw.js` with scope `./`. That works at a domain root or under `/<repo>/` without editing a base path. After deploy, install it from the browser (Add to Home Screen / Install app). The service worker precaches the shell so a reload works offline. Food search falls back to the built-in table when the network is down.

## What the day is

Profile and activity level set maintenance. A logged walk or “cleaned house 2 hrs” updates **today** immediately: extra calories are mostly fat, a little protein, and the net-carb cap does not move. Electrolyte targets rise on that day. Food logs spend the budget. Plan only prefers meals that fit what is left. Once a week, if there are enough logs and weigh-ins, maintenance nudges toward what your weight trend implies.

Home stays quiet: four rings (net carbs large, then protein, fat, calories), a sodium bar you can open, the day’s lesson, and one other card (a coach note, a nudge, or a next meal). Water, sleep, mood, energy, symptoms, measurements, and the weekly chart live under Progress. Any of those can be hidden in Settings. Hiding removes the screen and its reminder. The data stays in a backup.

The bar on Home and Log accepts a sentence. It treats these differently:

- a meal: `2 eggs, half an avocado, coffee with 2 tbsp heavy cream`
- an activity: `walked 40 min`, `cleaned house 2 hrs`, `ran 5k`
- a question: `how much cheese can I have?`
- a plan: `I have chicken, spinach, eggs`

Parsed foods are shown before they are saved. Quantities are converted to grams with household units (large egg 50 g, tablespoon, cup, ounce, pinch). Common foods come from the offline table (about 150 foods). Anything that does not match well is looked up on USDA FoodData Central when you are online, then you confirm it. If both miss, type the calories and macros for that portion.

“How much fits?” and “how much cheese can I have?” size a portion from whatever runs out first: net carbs, calories, fat, or protein. Raspberries in the table are about 5.4 g net carbs per 100 g, so 12 g of room is about 220 g of berries.

Plan keeps a fridge. “I ate this” logs one serving of a built-in recipe (30+) and subtracts matching ingredients. Favorites and “same as yesterday” copy meals onto today. Every meal, activity, weigh-in, and profile field can be edited.

## Formulas

Numbers a dietitian can check. The published calorie target is protein × 4 + fat × 9 + net carbs × 4 after grams are rounded, so the three macros add up to the calorie ring. Logged food calories are the food’s own energy value, which is not always 4/4/9 (fiber and specific Atwater factors). A small gap between a food’s kilocalories and “4 × grams” is expected.

**Basal metabolic rate.** Mifflin–St Jeor, 1990, kcal/day. Weight in kg, height in cm, age in years.

- Men: `10·kg + 6.25·cm − 5·age + 5`
- Women: `10·kg + 6.25·cm − 5·age − 161`

Citation: Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. *Am J Clin Nutr.* 1990;51(2):241–247.

**Maintenance (TDEE).** BMR times a standard activity factor. These factors are the ones used with Mifflin–St Jeor in practice. They are not part of the 1990 paper.

| Level | Factor | Meaning |
| --- | --- | --- |
| Sedentary | 1.2 | Desk most of the day |
| Light | 1.375 | Some time on your feet, easy walks |
| Moderate | 1.55 | Exercise or a physical job most days |
| Very active | 1.725 | Hard training or a hard physical job |

If you log workouts in the app, pick a lower base. Otherwise the same movement is counted twice.

**Goal.** More than about 1.5 kg above goal weight: eat at maintenance × 1.10. Within about 1.5 kg: maintenance. More than about 1.5 kg below goal: a 15% cut. The cut never goes under BMR, and never under 1,200 kcal for women or 1,500 kcal for men. If BMI is under 20, or age is under 18, the app will not apply a deficit. BMI uses kg/m².

**Protein.** About 1.0 g per pound of goal weight while losing, and about 0.8 g per pound while maintaining (goal weight) or gaining (current weight). It is kept between about 0.7 g per pound of that reference and 1.0 g per pound of current weight. That is the top of the range in the ISSN protein position stand (1.4–2.0 g/kg, roughly 0.6–0.9 g/lb) on purpose during a cut. It is not a prescription for kidney disease.

Citation: Jäger R, et al. International Society of Sports Nutrition position stand: protein and exercise. *J Int Soc Sports Nutr.* 2017;14:20.

**Net carbs.** Your cap (default 20 g, adjustable). Net carbs = total carbohydrate − fiber, floored at 0. The cap does not increase when you exercise. Erythritol is stored as 0 g carbohydrate. Other sugar alcohols are not auto-subtracted, because they are not equivalent.

**Fat.** Whatever calories remain after protein and the carb cap, at 9 kcal/g. If that would fall under 30 g, protein is trimmed toward its floor or calories are raised. You do not have to finish the fat target if you are full and protein is met.

**Exercise.** Compendium MET values. The added calories are **net of rest**, so BMR is not counted twice:

`kcal = (MET − 1) · weightKg · hours`

A walk with no pace is MET 3.5. Housework is 3.3. A run with no pace is 8.3. “Ran 5k” assumes 10 km/h when no time is given. Of those extra calories, about 15% is added as protein and the rest as fat, unless protein would pass 1 g per pound of current weight, in which case the spill stays as fat.

Citation: Ainsworth BE, et al. 2011 Compendium of Physical Activities. *Med Sci Sports Exerc.* 2011;43(8):1575–1581. The MET−1 form is the activity above 1 MET of rest, which this budget already includes.

**Electrolytes and fluid.** Baseline, then a sweat bump capped so a long day cannot run away.

- Sodium: 5,000 mg, inside the 3–5 g/day range used in therapeutic ketogenic practice. Plus up to 2,000 mg from logged effort.
- Potassium: National Academies adequate intake, 3,400 mg (men) or 2,600 mg (women), plus a sweat bump, never above 4,700 mg as a target.
- Magnesium: RDA 420 mg (men) or 320 mg (women), plus a small bump.
- The bump for a normal walk (MET 3.5) is about 400 mg sodium, 150 mg potassium, and 15 mg magnesium per 30 minutes.
- Fiber target: 20 g. The general-population adequate intakes are higher (25 g women, 38 g men) and are a poor fit for a 20 g net-carb cap, so the app uses a realistic keto figure and only nudges very low days.
- Water (optional): about 2.2 L women / 3.0 L men of drinks, plus about 350 ml per 30 minutes of walking-level effort.

Sodium citation for the keto-specific range: Phinney SD, Volek JS. *The Art and Science of Low Carbohydrate Living.* 2011. Potassium and magnesium: National Academies / NIH Office of Dietary Supplements dietary reference intakes.

**Weight trend.** Each weigh-in moves a smoothed trend. A one-day gap moves it 30% of the way (`alpha = 1 − 0.7^days`). Weekly review needs at least 5 logged days in the last week and two weigh-ins at least 5 days apart in the last two weeks.

**Implied expenditure.** Wishnofsky’s 3,500 kcal per pound is about 7,700 kcal per kg:

`expenditure = average logged kcal − (change in trend kg · 7700) / days`

If that disagrees with formula maintenance plus the current offset, the offset moves 25% of the way there, at most 150 kcal in one week, and stays inside ±500 kcal. A thin log is not treated as a slow metabolism. You can undo the latest nudge for seven days.

Predicted change over the same span is `(base target − adjusted maintenance) · days / 7700`.

## USDA

Settings has a FoodData Central API key. It starts as `DEMO_KEY`, which is heavily rate limited. Create your own at [fdc.nal.usda.gov](https://fdc.nal.usda.gov/api-key-signup.html). Lookups use Foundation and SR Legacy foods and read energy, protein, fat, carbohydrate, fiber, sodium, potassium, and magnesium per 100 g. Results are not a substitute for the label on a branded package.

## AI lessons

Home shows one lesson a day. The topic comes from, in order: what you typed yesterday for “tomorrow’s topic”, a recent question from the bar, today’s nudge, week-one electrolytes if you have not read that yet, then the unread basics. The card stores why it was chosen. The long read has fundamentals, how it works, why it matters, and real use. Then a short TL;DR, then a box for tomorrow’s topic. Past lessons are searchable, and can be marked read or favorite.

If no provider is set, or the call fails, a built-in essay is used (keto basics, net carbs, electrolytes, protein, fiber, fat, how the budget is built, plateaus, simple plates, water and sleep). The day’s lesson is cached in IndexedDB.

Settings chooses one provider. The UI does not change when you switch.

| Provider | What you enter | Where it sends |
| --- | --- | --- |
| Off | nothing | built-in essays only |
| Grok | API key, model (default `grok-4.7`) | `POST https://api.x.ai/v1/chat/completions` |
| OpenAI-compatible | base URL, key, model | `POST {base}/chat/completions` |
| Webhook coach | lesson URL, or the coach webhook URL if the lesson URL is blank | `POST` the context JSON, expect the lesson JSON back |

A key typed into Settings stays in IndexedDB on this device. Anyone who can open the app can read it. Prefer a small proxy you control before you treat a client-side key as a secret. xAI also documents a Responses API; this app uses chat completions so the same adapter fits any OpenAI-compatible server.

Questions in the bar use the same provider when one is configured. Portion grams are still computed here, not by the model. If the call fails, a short rule-based answer is used. The question text is saved and can steer tomorrow’s topic.

### Lesson JSON

The model or webhook must return:

```json
{
  "schema_version": "1.0",
  "topic": "Net carbs",
  "why": "One or two sentences that use the context.",
  "body": "Markdown with ### Fundamentals, ### How it works, ### Why it matters, ### In real life.",
  "tldr": ["three to five short bullets"]
}
```

A question webhook may instead return `{ "answer": "plain text" }`.

### Lesson context

`POST` body when the provider is the webhook. The same object is the user message for Grok and OpenAI-compatible calls, with a system prompt that demands the lesson JSON.

```json
{
  "schema_version": "1.0",
  "kind": "lesson",
  "date": "2026-12-05",
  "requested_topic": null,
  "suggested_topic_id": "electrolytes",
  "why_hint": "You are on day 2. Salt and water are the part people underestimate.",
  "profile": {
    "sex": "female",
    "age": 40,
    "height_cm": 165,
    "weight_kg": 80,
    "goal_weight_kg": 70,
    "activity": "light",
    "net_carb_cap_g": 20,
    "days_on_plan": 2
  },
  "budget": {
    "calories": 1600,
    "protein_g": 140,
    "fat_g": 110,
    "net_carb_g": 20,
    "sodium_mg": 5000,
    "potassium_mg": 2600,
    "magnesium_mg": 320,
    "fiber_g": 20
  },
  "recent_days": [
    { "date": "2026-12-05", "kcal": 900, "protein_g": 60, "net_carb_g": 8, "sodium_mg": 1200, "logged": true }
  ],
  "recent_questions": ["how much cheese can I have?"],
  "recent_nudges": ["Sodium is behind"],
  "lessons_already_seen": ["What changes when you eat keto"],
  "symptoms": ["Headache"],
  "eating_style": "pescatarian",
  "eating_style_name": "Pescatarian",
  "eating_style_base": "pescatarian",
  "eating_style_summary": "Pescatarian. Allowed: Fish, Shellfish, Eggs, Dairy, Butter and ghee, Honey, Vegetables, fruit, nuts, oils, Grains, Beans and legumes. Excluded: Red meat, Poultry.",
  "food_groups": { "red_meat": false, "poultry": false, "fish": true, "shellfish": true, "eggs": true, "dairy": true, "butter": true, "honey": true, "plants": true, "grains": true, "legumes": true },
  "allowed_food_groups": ["fish", "shellfish", "eggs", "dairy", "butter", "honey", "plants", "grains", "legumes"],
  "excluded_food_groups": ["red_meat", "poultry"]
}
```

Question context:

```json
{
  "schema_version": "1.0",
  "kind": "question",
  "question": "how much cheese can I have?",
  "remaining": { "calories": 640, "protein_g": 40, "fat_g": 50, "net_carb_g": 12 },
  "profile_summary": "female, 40, cap 20g net carbs",
  "eating_style": "custom",
  "eating_style_name": "Custom",
  "eating_style_base": "pescatarian",
  "eating_style_summary": "Custom, started from Pescatarian. Allowed: Fish, Shellfish, Eggs, Dairy, Butter and ghee, Honey, Vegetables, fruit, nuts, oils, Grains, Beans and legumes. Excluded: Red meat, Poultry.",
  "food_groups": { "red_meat": false, "poultry": false, "fish": true, "shellfish": true, "eggs": true, "dairy": true, "butter": true, "honey": true, "plants": true, "grains": true, "legumes": true },
  "allowed_food_groups": ["fish", "shellfish", "eggs", "dairy", "butter", "honey", "plants", "grains", "legumes"],
  "excluded_food_groups": ["red_meat", "poultry"]
}
```

## Diet presets

The active preset is on the profile. Switching it recomputes the day.

| Preset | Large ring | Carbohydrate | Sodium baseline |
| --- | --- | --- | --- |
| Keto (the default) | Net carbs left | Cap, default 20 g net | 5,000 mg, plus a sweat bump |
| Low-carb | Net carbs left | Cap, default 75 g net | 3,500 mg |
| Balanced | Calories left | About 50% of calories | 2,300 mg |
| Mediterranean | Calories left | Fat is about 35%; carbs fill the rest | 2,300 mg |
| High-protein | Protein left | About 35% of calories | 2,300 mg |
| Paleo | Calories left | About 35%, from plants and tubers. Suggestions skip grains, legumes, and dairy | 2,300 mg |
| Custom | Calories left | Protein, carbs, and optional fat that you set | The number you set, or 2,300 mg |

Keto-flu copy, the 5,000 mg sodium target, and the net-carb ring as the hero live only on the keto preset. Low-carb keeps a net-carb cap and a smaller electrolyte bump, without the keto-flu lesson. Recipes, the portion tool, lessons, nudges, and the Wellbeing Specialist all read the active preset.

## Eating style

The eating style sits next to the diet preset. It does not change calorie or macro math. It says which food groups are in play, and it stacks with the preset (Keto + Pescatarian is a normal setting).

Home shows `Preset · Style` under the date. Tap it. Profile has an Eating style row in the same list as Diet. Onboarding keeps it on the diet step, folded under “Eating style”. The choice is stored on the profile in IndexedDB (`eatingStyle`, `eatingStyleBase`, `foodGroups`) and filled in for older profiles as Omnivore.

| Style | What stays on |
| --- | --- |
| Omnivore | Every group. This is “none”. |
| Flexitarian | Every group. Meal ideas prefer plates without red meat or poultry. |
| Vegetarian | Lacto-ovo. Eggs, dairy, butter, honey, plants, grains, legumes. |
| Lacto-vegetarian | Vegetarian, with eggs off. |
| Ovo-vegetarian | Vegetarian, with dairy and butter off. |
| Vegan | Plants, grains, and legumes. Honey is off. |
| Pescatarian | Fish, shellfish, eggs, dairy, butter, honey, plants, grains, legumes. Red meat and poultry are off. |
| Carnivore | Red meat, poultry, fish, shellfish, eggs, dairy, and butter. Plants, grains, legumes, and honey are off. |
| Custom | Starts from one of the styles above. Each food group is its own on/off switch. |

Food groups: `red_meat`, `poultry`, `fish`, `shellfish`, `eggs`, `dairy`, `butter` (butter and ghee, separate from other dairy), `honey`, `plants` (vegetables, fruit, nuts, oils), `grains`, `legumes` (beans, tofu, peanuts, soy sauce). Salt, coffee, tea, and a few condiments are allowed on every style. Honey is a switch for the coach; the offline food table has no honey row yet.

Saved meals on Home, Plan, and the “what can I cook” sheet skip recipes that use an excluded group. Grocery search on Plan does the same. The meal log still finds every food, and says so when the pick is outside the style, so a real meal can be written down. Flexitarian still shows meat; plant plates sort higher. Offline lesson essays are not rewritten per style. Generated lessons and question answers receive the fields below and are told to skip excluded groups.

The formulas in the next sections are the shared engine (Mifflin–St Jeor, activity factors, floors, exercise as MET minus 1). Macro splits after that depend on the preset.

## Install

The manifest name is WellBean, short name WellBean, `display` is `standalone`, and `start_url` and `scope` are `./`. Icons are PNG at 192 and 512, plus maskable 192 and 512 with the bean inside the safe area, and an apple-touch-icon at 180. iPhone Safari gets `apple-mobile-web-app-capable` and `apple-mobile-web-app-title`.

Home shows Install when the browser fires `beforeinstallprompt`, or, on iPhone, a short Add to Home Screen sheet. The first service worker activates so the app works offline. A later version waits. The app then shows “Update available. Tap to refresh.” That posts `SKIP_WAITING` and reloads. Navigation requests that miss the network fall back to the cached `index.html`.

## Wellbeing Specialist

The Chat tab, and the card on Home, talk to one specialist. The system prompt is editable in Settings. Instant replies use the same AI setting as lessons (Grok by default when a key is saved, any OpenAI-compatible endpoint, or the lesson webhook). The prompt includes the preset, profile, today’s budget, recent meals, and recent chat. Each local reply also gets the current eating-style summary appended, so an older saved prompt still sees excluded foods. History is in IndexedDB, searchable, and included in export and import.

Every user message and every assistant reply is also POSTed to the coach webhook as `chat_message`. If the sentence is asking to change WellBean itself, or you tap Request app change, the app also sends `app_change_request` and writes: “Sent to the specialist. The update goes live after it is published.”

The intended loop for an app change: the external bot receives `app_change_request`, launches a coding agent on `vonkachez/wellbean`, and that agent pushes to `main`. The GitHub Pages workflow redeploys. The installed app notices the new service worker and offers the refresh.

There is no reply channel on the webhook response. Async replies are polled from the coach updates URL (empty until you set one), about every 45 seconds and when you tap Check coach. New `chat_messages` are inserted into the thread and deduped by `id`.

## Coach webhook

Settings prefills this URL, and you can change it. The secret field starts empty. Do not commit a secret. It stays in IndexedDB on the device.

`https://api2.cursor.sh/automations/webhook/bc6363b4-5ce3-5a80-8324-e703dbcddfdd`

The body is JSON with a top-level `type`. Auth is a setting, default HMAC:

- HMAC: `X-Hub-Signature-256: sha256=<hex HMAC-SHA256 of the raw body>`
- Bearer: `Authorization: Bearer <secret>`

The endpoint does not read `X-Signature`. Verify HMAC against the exact bytes of the body.

A browser POST with those headers can be blocked by CORS. WellBean tries a normal `fetch` first. If that throws, it sends again with `mode: 'no-cors'` and `Content-Type: text/plain`. Custom headers cannot be set on that request, so the body becomes:

```json
{
  "payload": { "type": "meal_logged", "schema_version": "1.0", "id": "uuid", "sent_at": "ISO", "app": "wellbean", "payload": {} },
  "signature": "sha256=<hmac of the JSON string of payload>"
}
```

The signature is the HMAC of `JSON.stringify(payload)`, which is the body that the normal request would have sent. A no-cors send cannot be read back, so the app shows “Delivered (unverified).” If both attempts fail, the event stays in IndexedDB and is retried, then dropped after several failures.

```json
{
  "type": "meal_logged",
  "schema_version": "1.0",
  "id": "uuid",
  "sent_at": "2026-12-05T18:00:00.000Z",
  "app": "wellbean",
  "payload": {}
}
```

| `type` | When | What is in `payload` |
| --- | --- | --- |
| `meal_logged` | A meal is saved | `{ meal, day }`. `day.consumed` includes `net_carbs`. |
| `activity_logged` | An activity is saved | `{ activity, budget_after }`. `kcal` is net of rest. |
| `weigh_in` | A weigh-in is saved | `{ date, weight_kg, trend_kg }` |
| `daily_summary` | You tap “Send today to coach” | `{ date, consumed, target, meals, activities, weight_kg, wellness }` plus the eating-style fields below |
| `weekly_review` | A weekly offset is applied | Review fields plus `new_offset`, `previous_offset`, and the eating-style fields below |
| `push_subscribed` | Web Push is connected | `{ endpoint, expirationTime, keys: { p256dh, auth } }` |
| `chat_message` | A chat line is saved | `{ conversation_id, role, text, timestamp, context }`. `context` keeps `diet`, `diet_name`, `profile`, `today`, `recent_meals`, and `recent_chat`, and adds the eating-style fields below. `context.profile` also carries `eatingStyle`, `eatingStyleBase`, and `foodGroups` because the whole profile object is sent. |
| `app_change_request` | The user asks to change WellBean | `{ request, conversation_id }` |

No API keys are included.

Eating-style fields added on `chat_message.context`, `daily_summary`, `weekly_review`, lesson context, and question context. Names already in those payloads are unchanged.

```json
{
  "eating_style": "custom",
  "eating_style_name": "Custom",
  "eating_style_base": "pescatarian",
  "eating_style_summary": "Custom, started from Pescatarian. Allowed: Fish, Shellfish, Eggs, Butter and ghee, Honey, Vegetables, fruit, nuts, oils, Grains, Beans and legumes. Excluded: Red meat, Poultry, Dairy.",
  "food_groups": {
    "red_meat": false,
    "poultry": false,
    "fish": true,
    "shellfish": true,
    "eggs": true,
    "dairy": false,
    "butter": true,
    "honey": true,
    "plants": true,
    "grains": true,
    "legumes": true
  },
  "allowed_food_groups": ["fish", "shellfish", "eggs", "butter", "honey", "plants", "grains", "legumes"],
  "excluded_food_groups": ["red_meat", "poultry", "dairy"]
}
```

`eating_style` is `omnivore`, `flexitarian`, `vegetarian`, `lacto-vegetarian`, `ovo-vegetarian`, `vegan`, `pescatarian`, `carnivore`, or `custom`. `eating_style_base` is the style a custom plate started from, and matches `eating_style` otherwise. `food_groups` is the on/off map. The two lists are the ids that are on and off. `eating_style_summary` is one sentence for a person to read.

### Coach updates feed

Optional. Empty until you paste a URL. Polled for async specialist replies, and on Check coach.

```json
{
  "schema_version": "1.0",
  "generated_at": "2026-12-05T12:00:00Z",
  "messages": [
    { "id": "m1", "title": "Optional", "body": "Shown once on Home until dismissed." }
  ],
  "chat_messages": [
    { "id": "bot-1", "role": "assistant", "text": "Saw the low sodium.", "created_at": "2026-12-05T18:00:00Z" }
  ],
  "adjustments": {
    "calorie_offset": -100,
    "net_carb_cap_g": 25,
    "protein_g": 130,
    "note": "Shown in the profile notes. The carb cap applies on keto and low-carb."
  }
}
```

Adjustments apply on top of the formula and are labeled on the profile. They still cannot push the day under the calorie floor. “Ignore coach number changes” keeps the messages and drops the numbers. Chat lines are deduped by `id`.

## Notifications

Onboarding and Settings can ask for notification permission. Defaults that are on: morning weigh-in (07:30), lesson (09:00), one midday log (12:30), electrolytes (16:00), and at most one smart nudge (17:00) if a real nudge exists that day. Breakfast, dinner, and water are off until you enable them. Quiet hours default to 21:00–07:00. A reminder only fires in the 90 minutes after its time, so a missed afternoon does not arrive at night.

**Local reminders** use the Notifications API. The page checks every 30 seconds while it is open. The service worker also checks on `periodicsync` (tag `wellbean-reminders`, when the browser allows it) and when it receives `{ "type": "CHECK_REMINDERS" }`. Phones will not run this on a perfect schedule with the app closed. iOS only shows notifications for an installed home-screen web app, and local scheduling there is limited.

**Web Push** is ready for a backend you run:

1. Generate a VAPID key pair (`npx web-push generate-vapid-keys`). Put the **public** key in Settings. Keep the private key on the server only.
2. Tap “Connect push”. The app subscribes with `PushManager` (`userVisibleOnly: true`) and POSTs `push_subscribed` to the coach webhook.
3. Your server sends a push. The service worker shows `{ "title", "body", "url" }`. `url` defaults to `./`.

```js
import webpush from 'web-push'

webpush.setVapidDetails('mailto:you@example.com', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE)

await webpush.sendNotification(
  subscription, // the push_subscribed payload
  JSON.stringify({ title: 'WellBean', body: 'Sodium is still behind.', url: './' }),
)
```

The same service worker handles `notificationclick` by focusing an open window or opening `url`.

## Backup

Settings → Download logs (no API keys) or Full backup (includes keys and the webhook secret). Import replaces everything on this device. Treat a full backup file like a password.

## Tests

`npm test` checks Mifflin–St Jeor reference values, the calorie-floor and macro identity, that exercise does not raise the carb cap, activity parsing, the sample breakfast (`2 eggs, half an avocado, coffee with 2 tbsp heavy cream`), raspberry portion math, the weekly expenditure identity, quiet hours, HMAC signing, lesson JSON parsing, and that every recipe’s ingredients exist and stay within a 20 g net-carb serving.
