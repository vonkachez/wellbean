export type OfflineLesson = {
  id: string
  topic: string
  defaultWhy: string
  tldr: string[]
  body: string
}

export const OFFLINE_LESSONS: OfflineLesson[] = [
  {
    id: 'keto-basics',
    topic: 'What changes when you eat keto',
    defaultWhy: 'This is the base idea the rest of the budget sits on.',
    tldr: [
      'Carbs are a cap, protein is a target, fat fills the remaining calories.',
      'The first week on the scale is mostly water, not fat.',
      'Ketosis and fat loss are different jobs.',
      'A useful plate is protein, low-starch vegetables, and enough fat to taste good.',
    ],
    body: `### Fundamentals
A ketogenic pattern is a very low carbohydrate way of eating. With the cap in this app, most of your energy comes from fat, and protein stays high enough for muscle and ordinary repair. When carbohydrate stays low for a few days, the liver makes ketones from fat. Ketones are a fuel, including for the brain, alongside the small amount of glucose your body still makes on its own.

This is not a high-protein diet, and it is not "eat fat until you are full with no numbers." Protein is a target. Carbs are a cap. Fat fills the calories that are left.

### How it works
Carbohydrate is the part of an ordinary meal that raises insulin the most. Lower insulin, over days, tells the kidneys to let go of sodium and water. That is why the first week on the scale often looks dramatic, and why salt, potassium, and magnesium suddenly matter. Fat loss, if that is the goal, is slower than the water shift. The weight trend in this app smooths that noise so one morning does not rewrite the budget.

Being in ketosis is not the same thing as losing fat. You can be in ketosis and hold your weight, or gain, if the calories are there. The carb cap is the metabolic setup. The calorie budget is the direction of your weight.

### Why it matters
People get into trouble when they cut carbs and also cut sodium by accident, or when they treat the fat target as something they must finish even after they are full. You do not need to force fat up to the gram if hunger is quiet and protein is met. You do need the carb cap to mean something. A drift to 50 or 80 grams changes the setup this budget assumes.

### In real life
A plate that fits: a palm or two of meat, fish, eggs, or tofu; a pile of low-starch vegetables; fat from cooking and from foods like avocado, olive oil, or cheese, sized to the calories you have left. Fruit, if you want it, is berries in the amount the portion tool allows. Bread, rice, pasta, juice, and most sweet sauces spend the whole cap in one serving.

If you take medicine for blood pressure or blood sugar, the water and glucose shifts can change how that medicine feels. That is a doctor conversation, not an app setting.`,
  },
  {
    id: 'net-carbs',
    topic: 'Net carbs',
    defaultWhy: 'The cap on this app is net carbs, and the number is easy to misread.',
    tldr: [
      'Net carbs here are total carbohydrate minus fiber.',
      'On a US label, fiber is already inside total carbohydrate. Subtract it once.',
      'Raspberries are about 5.4 g net carbs per 100 g, so 12 g net is a little over 200 g of berries.',
      'Check the confirm line. Nuts, yogurt, berries, and sauces are the usual surprises.',
    ],
    body: `### Fundamentals
Total carbohydrate on a label includes fiber and, sometimes, sugar alcohols. Fiber is mostly not digested into blood glucose. Net carbs, in this app, are total carbohydrate minus fiber. That is the number the cap uses.

Raspberries are a clean example. About 11.9 grams of carbohydrate and 6.5 grams of fiber in 100 grams leaves about 5.4 grams of net carbs. Twelve grams of room in the cap is a little over 200 grams of raspberries, not a small handful. The portion tool does this division for whatever food you pick, and it also stops at calories, fat, or protein if one of those runs out first.

### How it works
Labels differ by country. In the United States, fiber is listed separately and is already included inside total carbohydrate, so you subtract it once. Sugar alcohols are not subtracted automatically, because they are not equal. Erythritol is close to zero for most people. Maltitol is not. Erythritol in the offline table is stored as zero carbohydrate. If you use a different sweetener, the confirm screen is where you check the grams.

Whole foods in the offline table already carry carbohydrate and fiber. Net carbs are computed from those, so the cap and the log use the same rule. When a food comes from USDA instead, the same subtraction is applied to the numbers USDA returns.

### Why it matters
Counting total carbs punishes high-fiber foods a ketogenic pattern is built from: broccoli, avocado, chia, flax. Counting nothing but "foods I think of as keto" lets nuts, yogurt, and berries stack past the cap with nobody noticing. Net carbs are the middle path.

### In real life
Read the confirm line before you save. If a food shows more net carbs than you expected, shrink the grams. A tablespoon is a small spoon and a real number. Sauces, nut butters, and packaged "keto" snacks are the usual leaks.`,
  },
  {
    id: 'electrolytes',
    topic: 'Electrolytes and the first week',
    defaultWhy: 'Low carbohydrate changes how the kidneys handle sodium.',
    tldr: [
      'Sodium target is 5,000 mg, a keto-specific target, not the general 2,300 mg label advice.',
      'Potassium follows the National Academies intake: 3,400 mg for men, 2,600 mg for women, plus a sweat bump.',
      'Magnesium follows the RDA: 420 mg for men, 320 mg for women.',
      'Broth and a measured pinch of salt are the practical sodium tools. Do not start high-dose potassium pills from an app.',
    ],
    body: `### Fundamentals
On a ketogenic diet the kidneys excrete more sodium in the first weeks, and for as long as carbohydrate stays low. Sodium loss drags water with it, and potassium and magnesium shift too. The headache, fatigue, cramps, and lightheadedness people call "keto flu" are often this shift.

The targets in this app are diet-specific:
Sodium is 5,000 mg a day, inside the 3,000 to 5,000 mg range used in therapeutic ketogenic practice. It is higher than the 2,300 mg figure on ordinary food labels, and it is not advice for the general public.
Potassium starts at the National Academies adequate intake, 3,400 mg for men and 2,600 mg for women, and rises a little on days you log a real effort. The target is capped at 4,700 mg.
Magnesium starts at the RDA, 420 mg for men and 320 mg for women, plus a small bump after activity.

### How it works
Food logs add the sodium, potassium, and magnesium from the table or from USDA. Activity raises the target. It does not pretend you already ate the salt. A cup of the canned chicken broth in the table is on the order of 900 mg of sodium. A pinch of salt, about 0.3 g, is about 120 mg. A teaspoon of salt is about 2,300 mg. Cheese and deli meat contribute too, and they also spend calories.

The extra on an active day is scaled to time and effort: about 400 mg sodium, 150 mg potassium, and 15 mg magnesium per 30 minutes at a normal walking effort, with a ceiling so a long day cannot push the target into nonsense. It is a rough sweat adjustment, not a lab test.

Potassium is a poor candidate for casual pills. High-dose potassium supplements can be dangerous. It mostly has to come from food: avocado, spinach, meat, salmon, broccoli, yogurt. Magnesium can come from food, or from a supplement you already use and tolerate. This app will not tell you to start one.

### Why it matters
A low-sodium day with a headache is a broth day, not a willpower day. If you are on blood pressure medication, a diuretic, or an SGLT2 inhibitor, do not chase 5,000 mg of sodium without your doctor. The same is true if your kidneys are not healthy.

### In real life
Salt the food. If you feel washed out, try a cup of broth and a glass of water before you change anything else, and log it so the bar moves. Cramps that keep happening are a reason to look at magnesium-rich foods and to ask a clinician, not to keep adding salt forever.`,
  },
  {
    id: 'protein',
    topic: 'Protein',
    defaultWhy: 'Protein is set from your goal weight so the loss looks more like fat.',
    tldr: [
      'While losing, the budget uses about 1 g of protein per pound of goal weight.',
      'While maintaining or gaining, it uses about 0.8 g per pound.',
      'It will not go above 1 g per pound of your current weight.',
      'Anchor meals with a protein you can name, then add vegetables, then fat.',
    ],
    body: `### Fundamentals
Protein maintains the tissue you do not want to lose while the scale goes down: muscle, connective tissue, immune cells, and the enzymes that run the rest. On a deficit, a higher protein intake is what makes the loss look more like fat.

This budget uses goal weight as the reference, because that is closer to the body you are eating for when today and the goal are far apart.
While losing: about 1.0 gram per pound of goal weight.
While maintaining: about 0.8 gram per pound of goal weight.
While gaining: about 0.8 gram per pound of current weight.
It will not drop below about 0.7 gram per pound of that reference, and it will not rise above 1.0 gram per pound of current weight.

That sits at the upper end of the International Society of Sports Nutrition range of 1.4 to 2.0 grams per kilogram, which is about 0.6 to 0.9 grams per pound, for people who train. Using the top of the range during a cut is deliberate. It is not a prescription for kidney disease. If you have kidney disease, take the number to your doctor before you follow it.

### How it works
Protein is counted at 4 calories per gram. It is spent after the small calorie cost of the carb cap. Fat gets what remains. Logged exercise adds calories that are mostly fat, about 85 percent, and a little protein, about 15 percent. The carb cap does not rise because you walked.

If protein would push fat under 30 grams, the budget trims protein back toward its floor or raises calories. Fat that low is a poor trade.

### Why it matters
A day of cheese and cream can hit the calories and miss the protein. The protein ring is there so that pattern is visible before evening. Filling it does not require a second dinner. Eggs, tuna, deli turkey, or a scoop of whey usually fit under the cap.

### In real life
Put a protein you can name on the plate first. Then vegetables. Then fat, if you are still hungry and the calorie ring has room. "How much chicken can I have?" is a question the bar can answer from what is left today, without guessing.`,
  },
  {
    id: 'fiber',
    topic: 'Fiber on a low-carb diet',
    defaultWhy: 'Fiber is the carbohydrate you subtracted, and it still matters.',
    tldr: [
      'The general target is 25 g for women and 38 g for men. A 20 g net-carb day often cannot hit that.',
      'This app uses 20 g as a realistic keto target and only flags days under about 10 g.',
      'Avocado, broccoli, berries, chia, and flax are the dense options.',
      'Logged calories come from the food itself. The budget worksheet uses 4 calories per gram of net carbs.',
    ],
    body: `### Fundamentals
Fiber is the carbohydrate subtracted to get net carbs. It still matters. It feeds gut bacteria, it slows a meal down, and for many people it is the difference between a comfortable week and a constipated one. The National Academies figure for the general population is 25 grams for women and 38 grams for men. A 20 gram net-carb diet often cannot reach 38 grams without a pile of seeds and vegetables that still carry some net carbs. This app uses 20 grams as a realistic target and only nudges you if the day is under about 10 grams late on.

### How it works
Fiber is tracked from the same foods as net carbs. Avocado, broccoli, raspberries, chia, flax, almonds, and leafy greens are the dense options that do not blow the cap when the portion is sane. Psyllium husk is in the table: a teaspoon is almost all fiber and almost no net carbs. If you add a fiber supplement, increase water with it, and treat it as a supplement, not as food you forgot to discuss.

The calorie side of the budget uses net carbs at 4 calories per gram and does not also bill you for fiber. Logged food calories come from the food's own energy value. A small gap between "4 times the grams" and the food's calorie number is normal. USDA energy and the 4/4/9 worksheet are not the same formula.

### Why it matters
A zero-fiber pattern of only meat and cheese works for some people for a while and feels bad for others. You do not have to max out fiber. You do want to notice a long run of single-digit days.

### In real life
Add one high-fiber food you actually like, most days. Half an avocado, a cup of broccoli, a tablespoon of chia in yogurt, or a handful of raspberries if the cap allows. Log it. The fiber line in Progress is where you see whether that habit stuck.`,
  },
  {
    id: 'fat-budget',
    topic: 'Fat fills the rest',
    defaultWhy: 'Fat is the calorie filler, not a quota you have to finish.',
    tldr: [
      'A loss budget is about 15 percent under estimated maintenance.',
      'It will not go under your basal metabolic rate, or under 1,200 kcal for women and 1,500 kcal for men.',
      'Stopping under the fat ring because you are full, with protein met, is a success.',
      'Exercise calories are added mostly as fat. The carb cap does not move.',
    ],
    body: `### Fundamentals
After protein and the carb cap are set, fat is the calorie filler. It is not a food you are required to finish. The gram target means "this much fat lands on the calorie budget," not "eat fat after you have stopped being hungry."

If you are losing weight, the budget is about 15 percent under estimated maintenance, and never under your basal metabolic rate or under 1,200 calories for women and 1,500 for men. That is a moderate cut. The app will not draw a lower number because a faster loss looks tempting on paper. If your BMI is already under 20, it will not draw a deficit at all.

### How it works
Maintenance starts from Mifflin–St Jeor, multiplied by an activity factor: 1.2 sedentary, 1.375 light, 1.55 moderate, 1.725 very active. A weekly review can nudge that maintenance up or down from what you logged and how your weight trend moved, in small steps. Logged exercise adds extra calories that day, mostly as fat. Those are the calories above rest. Rest is already inside the day, so it is not added twice.

If you also pick "very active" and then log every workout, you can count the same movement twice. If you log workouts, choose a lower base activity.

### Why it matters
Two misses are common. One is forcing butter and cream to "hit fat" after hunger is gone, which erases the deficit. The other is fearing fat so much that the day is a pile of lean protein and you are ravenous at night. The ring is a guide and a ceiling. Stopping a bit under it, satisfied, with protein in, is a success.

### In real life
Cook in enough fat for the food to taste good. Add cheese, avocado, or cream when you are still hungry and the calorie ring has room. If the fat ring is full and you are still hungry, look at protein and salt before a second round of cheese. Thirst, low sodium, and a low-protein day all disguise themselves as a fat craving.`,
  },
  {
    id: 'how-budget-works',
    topic: 'How this daily budget is built',
    defaultWhy: 'Every screen is reading the same number. This is the order it is built in.',
    tldr: [
      'One function builds the day. Home, the portion tool, and meal ideas all use it.',
      'Exercise updates calories, fat, a little protein, and electrolytes. Net carbs stay capped.',
      'Weekly reviews move maintenance slowly, at most about 150 kcal a week.',
      'Your specialist can set calories, the carb cap, or protein, and the profile says so in plain words.',
    ],
    body: `### Fundamentals
Every screen reads one budget. Your profile and activity level set the base. A walk or a cleaned house updates today's numbers immediately. Food logs spend the budget. The plan screen prefers meals that fit what is left. The weekly review can change the base if your weight trend disagrees with the formula.

Nothing here is stored on a server. The budget is recomputed on this device from your profile, today's activity, and any specialist adjustment you have allowed.

### How it works
The order is fixed.
First, basal metabolic rate from Mifflin–St Jeor, using current weight, height, age, and the female or male equation you chose.
Second, multiply by the activity factor to estimate maintenance.
Third, add the learned offset from weekly reviews, if there is one. That offset is capped and moves by at most about 150 calories a week.
Fourth, if your goal is meaningfully below your current weight, take a 15 percent cut. Near the goal, use maintenance. Above the goal, add about 10 percent. Then apply the floors.
Fifth, set net carbs to your cap and protein from goal weight. Give the remaining calories to fat.
Sixth, add today's logged activity on top. Calories go up, fat takes most of them, protein takes a little, net carbs stay capped, and electrolyte targets rise.
Seventh, if your specialist has set a calorie offset, a carb cap, or a protein target, apply it and show it on your profile.

### Why it matters
If the rings move after a walk, that is the design. If two screens disagreed, one of them would be wrong. There is one function that builds the day.

### In real life
You should be able to say the day in one breath: about this many calories, this much protein, this carb cap, the rest fat. If the profile screen does not match that story, tap the field that is off. The formula reruns.`,
  },
  {
    id: 'plateau',
    topic: 'When the scale stalls',
    defaultWhy: 'One morning is mostly water. The trend over a week is the comparison that counts.',
    tldr: [
      'The trend moves part of the way toward each weigh-in, so a salty dinner cannot impersonate a week of fat.',
      'Predicted change uses about 7,700 kcal per kilogram.',
      'Expenditure is estimated from what you logged and how the trend moved.',
      'A half-empty log looks like a lower metabolism. The review will say when the week is too thin to trust.',
    ],
    body: `### Fundamentals
Body weight jumps with salt, carbohydrate, a hard workout, constipation, and sleep. A ketogenic diet adds a water shift on top. One morning is not a result. This app keeps a smoothed trend: a weigh-in the day after the last one moves the trend about 30 percent of the way toward the scale. A longer gap is allowed to move it more, so the line can catch up without treating every spike as the new truth.

The comparison that matters is the trend over several days versus the change the budget predicted. Predicted change uses the calorie gap and about 7,700 calories per kilogram of body tissue, the old 3,500 calories per pound converted. It is an approximation. Bodies are not closed labs.

### How it works
Once there are enough logged days and at least two weigh-ins spread across several days, the review estimates what you actually expended: average logged calories, minus the change in trend weight times 7,700, divided by the days between those weigh-ins. If weight fell, expenditure was higher than intake. If that number disagrees with the formula, next week's maintenance moves a quarter of the way toward it, and never more than about 150 calories in one week, inside a fence of plus or minus 500.

A missed log looks like a lower expenditure, and the budget would drop for the wrong reason. The review says so when logging has been spotty, and it will not treat a half-empty week as truth.

### Why it matters
Chasing a stall by crashing calories is how people end up under the floor this app refuses to cross. Adapting from a week of evidence is slower and kinder. If the loss is fast, the suggestions will say the cut is steeper than intended rather than cheering it on.

### In real life
Weigh in the morning, after the bathroom, before food, a few days a week. The same conditions beat more data taken at random hours. Read the review once a week. Change one thing it actually suggested.`,
  },
  {
    id: 'simple-meals',
    topic: 'Building a plate without a new recipe',
    defaultWhy: 'Most days do not need a new idea. They need a plate you can assemble while tired.',
    tldr: [
      'Protein first, vegetables second, fat third, inside what is left today.',
      'The plan screen prefers meals that fit the budget and use what is in the fridge.',
      '"I ate this" logs the meal and subtracts what it can from the fridge.',
      'A rough log after eating out beats a blank day.',
    ],
    body: `### Fundamentals
You do not need a new recipe to eat this way. You need a plate you can assemble when you are tired. Protein first, vegetables second, fat third, within the numbers that are left today.

The plan screen uses a built-in set of simple meals and your fridge list. "I ate this" writes the meal onto today and subtracts matching ingredients from the fridge. Favorites and "same as yesterday" exist so a good day can be repeated without retyping.

### How it works
A suggested meal fits when one serving's net carbs and calories fit what is left, with protein preferred if you are behind on it. If the fridge is empty, you still get ideas that fit the budget. If the fridge has chicken and spinach, meals that use them rise to the top. Ingredients you do not have stay in the recipe. The app does not pretend you bought them.

Typing "I have chicken, spinach, eggs" into the bar is the same idea without opening the fridge first. You can save those foods into the fridge from the results.

### Why it matters
Decision fatigue is how a fine morning becomes a random evening. A short list of foods you will actually cook removes the decision. The budget removes the argument about whether it fits.

### In real life
Stock eggs, a hard cheese, a meat or fish you will cook, a leafy green, a frozen vegetable, olive oil or butter, salt, and one fast protein such as tuna or deli turkey. Log in one sentence. Edit the grams if the guess is off. The confirm step is the moment you are supposed to look.

Eating out: meat or fish, vegetables instead of the starch, sauce on the side, and a best-effort portion when you get home. A rough log beats a blank day. The weekly math treats blank days as missing, not as zero.`,
  },
  {
    id: 'water-sleep',
    topic: 'Water, sleep, and noisy days',
    defaultWhy: 'Hunger and a wild scale morning are often sleep or water wearing a food costume.',
    tldr: [
      'Water, sleep, mood, energy, and symptoms are optional. Hide any of them in Settings.',
      'Drink targets are about 2.2 L for women and 3.0 L for men, plus a bump for logged activity.',
      'These do not change the calorie budget. They change which nudge and lesson make sense.',
      'The home screen stays on the rings, one lesson, and one other card.',
    ],
    body: `### Fundamentals
Hunger, cravings, and a noisy scale morning are often sleep and water wearing a food costume. This app can track water, sleep hours, mood, energy, and symptoms. On a keto preset, the first-week salt note still applies. All of them are optional. Hide any of them in Settings and they leave the screen and the reminders.

Water targets follow adequate daily fluid, aimed at drinks rather than every drop hiding in food: about 2.2 liters for women and 3.0 liters for men, plus about 350 ml for each 30 minutes of logged activity around a normal walking effort. You do not have to hit it. It is there so a dry day is visible.

### How it works
Sleep, mood, and energy are once a day. They do not change the calorie math. They do change which lesson and which nudge are relevant. A week of short sleep plus a stall is a different story from a week of complete logs and a stall. Symptoms in the first week, headache, fatigue, cramps, nausea, brain fog, irritability, point the nudge toward salt and fluid.

### Why it matters
The home screen stays quiet on purpose. Rings, one lesson, and one other card. Everything else lives in Progress, behind sections you open when you want them. Tracking is useful only if opening the app does not feel like a form.

### In real life
If you track nothing but food, weight, and the occasional walk, the app still works. Add a symptom check in week one if you feel off. Add sleep for a week if hunger is loud. Turn it back off when you have your answer.`,
  },
  {
    id: 'balanced-plate',
    topic: 'A balanced plate',
    defaultWhy: 'This preset splits the day across carbohydrate, protein, and fat instead of capping carbs.',
    tldr: ['About half the calories are planned as carbohydrate.', 'Protein is about 0.7 g per pound of current weight.', 'Fat fills the rest, with a floor so it does not vanish.', 'Fiber follows the general 25 g and 38 g targets.'],
    body: `### Fundamentals
A balanced preset uses the usual adult ranges: carbohydrate around half of calories, protein high enough to cover repair, and fat in the middle rather than as the filler for a carb cap. It is not a ketogenic day.

### How it works
The rings show calories as the large number, then protein, total carbohydrate, and fat. Going over the carb number means you passed the plan. Net carbs are still stored on the log. They are not the hero.

### Why it matters
People who do not want a carb cap still need one budget. The same log, portion tool, and weekly review work on this preset.

### In real life
A plate can be oats and yogurt, chicken with rice and broccoli, or lentils and vegetables. The portion tool stops at calories, carbohydrate, fat, or protein, whichever runs out first.`,
  },
  {
    id: 'mediterranean-pattern',
    topic: 'The Mediterranean pattern',
    defaultWhy: 'This preset puts more of the calories in fat from olive oil and fish, and asks for more fiber.',
    tldr: ['Fat is about 35% of calories.', 'Plants and fish are what the suggestions prefer.', 'Fiber target is 30 g.', 'Processed meat is left out of the suggested meals.'],
    body: `### Fundamentals
Mediterranean eating, in the form used in nutrition research, is a pattern: vegetables, fruit, legumes, whole grains, fish, and olive oil, with less processed meat. WellBean turns that into a calorie split and a recipe filter.

### How it works
The large ring is calories. The smaller rings are fat, fiber, and protein. Suggestions look for olive oil or fish plus vegetables, and they skip processed meats.

### Why it matters
The evidence for this pattern and heart health is stronger than for most named diets. That does not make it a medical treatment.

### In real life
Cook in olive oil. Put vegetables on the plate. Fish a few times a week matches what the suggestions are aiming at.`,
  },
  {
    id: 'paleo-plate',
    topic: 'A paleo plate',
    defaultWhy: 'Suggestions for this preset skip grains, legumes, and dairy.',
    tldr: ['Protein is about 0.8 g per pound.', 'Carbohydrate is about 35% of calories, from plants and tubers.', 'Recipes with grains, beans, or dairy are hidden.', 'You can still log a food that sits outside the pattern.'],
    body: `### Fundamentals
Paleo here means meals built from meat, fish, eggs, vegetables, fruit, nuts, and tubers. Grains, legumes, and dairy are left out of the suggestions. The evidence that this pattern beats other whole-food patterns is mixed.

### How it works
Calories are the large ring. Carbohydrate is a planned amount, not a keto cap. You can still log bread. The app will not pretend it matches the preset.

### Why it matters
Hiding the foods you are not using makes the plan screen usable. It does not make those foods dangerous.

### In real life
Steak and sweet potato, salmon and asparagus, eggs and vegetables. If you want yogurt, switch presets or log it anyway.`,
  },
  {
    id: 'high-protein-plate',
    topic: 'When protein is the point',
    defaultWhy: 'This preset sets protein at about 1 gram per pound of current weight.',
    tldr: ['The large ring is protein left to eat.', 'The target is about 1 g per pound of current weight.', 'Carbohydrate is about 35% of calories. Fat fills the rest.', 'Eggs, tuna, meat, or a whey scoop close a gap.'],
    body: `### Fundamentals
One gram of protein per pound of body weight is about 2.2 grams per kilogram. That sits at the top of the range used for people who train. It is the wrong target to chase if a clinician has limited your protein.

### How it works
The hero ring is protein still to eat. Calories, carbohydrate, and fat are the smaller rings. Carbohydrate is allowed to rise when you log activity. This is not a keto cap.

### Why it matters
A day of oats and fruit can hit calories and miss protein. The ring makes that visible before evening.

### In real life
Anchor meals with a named protein. If you are short at dinner, ask how much chicken or yogurt still fits.`,
  },
]

const BY_ID = new Map(OFFLINE_LESSONS.map((lesson) => [lesson.id, lesson]))

export function offlineLesson(id: string): OfflineLesson {
  return BY_ID.get(id) ?? OFFLINE_LESSONS[0]!
}

export const LESSON_ORDER = OFFLINE_LESSONS.map((lesson) => lesson.id)

export const TOPIC_KEYWORDS: { id: string; keys: string[] }[] = [
  { id: 'electrolytes', keys: ['sodium', 'salt', 'potassium', 'magnesium', 'electrolyte', 'keto flu', 'cramp', 'headache', 'broth'] },
  { id: 'net-carbs', keys: ['net carb', 'carbs', 'carb', 'sugar', 'raspberry', 'berries', 'berry'] },
  { id: 'protein', keys: ['protein', 'chicken', 'tuna', 'whey'] },
  { id: 'fiber', keys: ['fiber', 'constipat', 'vegetable', 'psyllium'] },
  { id: 'fat-budget', keys: ['fat', 'calorie', 'deficit', 'cream', 'cheese', 'butter'] },
  { id: 'plateau', keys: ['plateau', 'stall', 'weight', 'scale'] },
  { id: 'simple-meals', keys: ['recipe', 'fridge', 'restaurant', 'meal', 'cook'] },
  { id: 'water-sleep', keys: ['water', 'sleep', 'tired', 'mood', 'energy'] },
  { id: 'how-budget-works', keys: ['budget', 'tdee', 'bmr', 'macro'] },
  { id: 'keto-basics', keys: ['keto', 'ketosis', 'ketone'] },
  { id: 'balanced-plate', keys: ['balanced', 'amdr'] },
  { id: 'mediterranean-pattern', keys: ['mediterranean', 'olive oil'] },
  { id: 'paleo-plate', keys: ['paleo'] },
  { id: 'high-protein-plate', keys: ['high protein', 'whey'] },
]

export function matchTopicId(text: string): string | null {
  const lower = text.toLowerCase()
  let best: { id: string; len: number } | null = null
  for (const topic of TOPIC_KEYWORDS) {
    for (const key of topic.keys) {
      if (lower.includes(key) && (!best || key.length > best.len)) best = { id: topic.id, len: key.length }
    }
  }
  return best?.id ?? null
}
