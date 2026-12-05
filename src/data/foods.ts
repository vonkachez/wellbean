import type { Nutrients } from '../lib/nutrients'

/**
 * Offline keto foods. Per 100 g edible portion, rounded from USDA FoodData Central
 * typical entries (Foundation / SR Legacy). Household units are grams.
 * Energy is the USDA kilocalorie value, which does not always equal 4/4/9.
 */
export type Food = {
  id: string
  name: string
  aliases: string[]
  per100: Nutrients
  serving: number
  servingLabel: string
  units: Record<string, number>
}

const TABLE = `
egg-whole | Egg, whole, raw | egg, eggs, whole egg | 143 | 12.6 | 9.5 | 0.7 | 0 | 142 | 138 | 12 | 50 | 1 large | large:50,medium:44,small:38,piece:50
egg-white | Egg white, raw | egg white, egg whites, whites | 52 | 10.9 | 0.2 | 0.7 | 0 | 166 | 163 | 11 | 33 | 1 large white | large:33,piece:33
egg-yolk | Egg yolk, raw | yolk, egg yolk, yolks | 322 | 15.9 | 26.5 | 3.6 | 0 | 48 | 109 | 5 | 17 | 1 large yolk | piece:17,large:17
bacon-cooked | Bacon, cooked | bacon, bacon strip, pork bacon | 541 | 37 | 41.8 | 1.4 | 0 | 1717 | 565 | 33 | 8 | 1 slice | slice:8,strip:8,piece:8
chicken-breast | Chicken breast, roasted, skinless | chicken breast, chicken, grilled chicken | 165 | 31 | 3.6 | 0 | 0 | 74 | 256 | 29 | 120 | 1 breast | piece:120,breast:120,fillet:120,large:170,small:90
chicken-thigh | Chicken thigh, roasted, skinless | chicken thigh, thigh | 209 | 26 | 10.9 | 0 | 0 | 84 | 230 | 23 | 90 | 1 thigh | piece:90,thigh:90
chicken-wing | Chicken wing, roasted, with skin | chicken wing, wing, wings | 290 | 27 | 19.5 | 0 | 0 | 82 | 180 | 20 | 34 | 1 wing | piece:34,wing:34
chicken-drumstick | Chicken drumstick, roasted, with skin | drumstick, chicken leg | 216 | 27 | 11.2 | 0 | 0 | 95 | 230 | 23 | 70 | 1 drumstick | piece:70
ground-beef-80 | Ground beef, 80% lean, cooked | ground beef, beef mince, hamburger meat, mince | 254 | 25.3 | 16.2 | 0 | 0 | 75 | 310 | 20 | 113 | 4 oz | oz:28,patty:113
ground-beef-90 | Ground beef, 90% lean, cooked | lean ground beef, 90/10 | 217 | 26.1 | 11.8 | 0 | 0 | 72 | 330 | 22 | 113 | 4 oz | oz:28,patty:113
ribeye | Ribeye steak, grilled | ribeye, steak, rib eye | 291 | 24 | 21 | 0 | 0 | 58 | 280 | 22 | 170 | 6 oz steak | oz:28,piece:170
sirloin | Sirloin steak, grilled | sirloin | 206 | 29 | 9 | 0 | 0 | 56 | 340 | 25 | 170 | 6 oz | oz:28,piece:170
pork-chop | Pork chop, broiled | pork chop, pork | 202 | 28 | 9.3 | 0 | 0 | 62 | 380 | 26 | 140 | 1 chop | piece:140,chop:140
pork-belly | Pork belly, cooked | pork belly | 518 | 9.3 | 53 | 0 | 0 | 70 | 150 | 10 | 56 | 2 oz | oz:28
sausage-pork | Pork sausage, cooked | sausage, pork sausage, breakfast sausage | 339 | 19 | 28 | 1 | 0 | 760 | 280 | 18 | 27 | 1 link | link:27,piece:27
chorizo | Chorizo, pork, cooked | chorizo | 346 | 19 | 29 | 1.5 | 0 | 980 | 300 | 18 | 40 | 1 link | link:40,piece:40
ham | Ham, sliced, roasted | ham, deli ham | 145 | 21 | 5.5 | 1.5 | 0 | 1200 | 280 | 18 | 28 | 1 slice | slice:28,oz:28
turkey-breast | Turkey breast, roasted | turkey, turkey breast, deli turkey | 135 | 30 | 0.7 | 0 | 0 | 52 | 250 | 28 | 85 | 3 oz | oz:28,slice:28
ground-turkey | Ground turkey, 93% lean, cooked | ground turkey, turkey mince | 176 | 27 | 7 | 0 | 0 | 80 | 280 | 25 | 113 | 4 oz | oz:28
lamb-chop | Lamb chop, grilled | lamb, lamb chop | 282 | 25 | 20 | 0 | 0 | 72 | 280 | 24 | 85 | 1 chop | piece:85,chop:85
liver-beef | Beef liver, pan fried | liver, beef liver | 175 | 27 | 5 | 5 | 0 | 77 | 350 | 20 | 85 | 3 oz | oz:28
pepperoni | Pepperoni | pepperoni | 504 | 22 | 44 | 1.2 | 0 | 1580 | 270 | 18 | 6 | 1 slice | slice:6,piece:6
salami | Salami, dry | salami | 378 | 22 | 31 | 1.6 | 0 | 1740 | 300 | 20 | 10 | 1 slice | slice:10
prosciutto | Prosciutto | prosciutto, parma ham | 195 | 26 | 9 | 0.3 | 0 | 1600 | 250 | 18 | 14 | 1 slice | slice:14
spam | Spam, canned | spam | 297 | 13 | 26 | 2 | 0 | 1300 | 200 | 12 | 56 | 2 oz | oz:28,slice:28
bologna | Bologna | bologna | 310 | 11 | 28 | 3 | 0 | 900 | 180 | 12 | 28 | 1 slice | slice:28
jerky | Beef jerky | jerky, beef jerky | 410 | 33 | 26 | 6 | 0 | 1780 | 600 | 50 | 20 | 1 stick | piece:20,oz:28
hot-dog | Beef hot dog, cooked | hot dog, frankfurter | 320 | 11 | 29 | 2.4 | 0 | 900 | 180 | 12 | 50 | 1 hot dog | piece:50,link:50
roast-beef | Roast beef, deli | roast beef, deli roast beef | 140 | 22 | 4.5 | 1 | 0 | 800 | 280 | 20 | 28 | 1 slice | slice:28,oz:28
pastrami | Pastrami | pastrami | 147 | 22 | 5.8 | 0.4 | 0 | 870 | 230 | 15 | 28 | 1 slice | slice:28
kielbasa | Kielbasa, cooked | kielbasa | 325 | 14 | 28 | 3 | 0 | 900 | 250 | 16 | 56 | 1 link | link:56,piece:56
italian-sausage | Italian sausage, cooked | italian sausage | 322 | 18 | 26 | 2 | 0 | 800 | 280 | 18 | 75 | 1 link | link:75,piece:75
bison | Bison, roasted | bison, buffalo | 143 | 28 | 2.4 | 0 | 0 | 57 | 360 | 25 | 113 | 4 oz | oz:28
pork-tenderloin | Pork tenderloin, roasted | pork tenderloin | 143 | 26 | 3.5 | 0 | 0 | 57 | 420 | 26 | 113 | 4 oz | oz:28,piece:113
canned-chicken | Chicken, canned, drained | canned chicken | 185 | 25 | 8 | 0 | 0 | 400 | 150 | 15 | 85 | 3 oz | can:112,oz:28
duck | Duck breast, roasted, skinless | duck, duck breast | 201 | 23.5 | 11.2 | 0 | 0 | 65 | 250 | 20 | 140 | 1 breast | piece:140
salmon | Salmon, Atlantic, cooked | salmon, salmon fillet | 208 | 20.4 | 13.4 | 0 | 0 | 61 | 363 | 29 | 150 | 1 fillet | fillet:150,oz:28,piece:150
salmon-smoked | Salmon, smoked | smoked salmon, lox | 117 | 18.3 | 4.3 | 0 | 0 | 672 | 175 | 18 | 30 | 1 oz | oz:28,slice:15
canned-salmon | Salmon, canned, drained | canned salmon | 139 | 19.8 | 6.1 | 0 | 0 | 399 | 330 | 28 | 85 | 3 oz | can:142,oz:28
tuna-canned | Tuna, canned in water, drained | tuna, canned tuna | 116 | 25.5 | 0.8 | 0 | 0 | 338 | 237 | 27 | 112 | 1 can | can:112,oz:28
tuna-oil | Tuna, canned in oil, drained | tuna in oil | 198 | 29 | 8.2 | 0 | 0 | 416 | 207 | 30 | 112 | 1 can | can:112,oz:28
sardines | Sardines, canned in oil, drained | sardines, sardine | 208 | 25 | 11.5 | 0 | 0 | 307 | 397 | 39 | 92 | 1 can | can:92,piece:12
mackerel | Mackerel, cooked | mackerel | 262 | 24 | 18 | 0 | 0 | 83 | 350 | 30 | 140 | 1 fillet | fillet:140
herring | Herring, pickled | herring, pickled herring | 262 | 14 | 18 | 9.6 | 0 | 870 | 70 | 8 | 30 | 1 piece | piece:30
anchovy | Anchovy, canned | anchovy, anchovies | 210 | 29 | 9.7 | 0 | 0 | 3668 | 544 | 69 | 4 | 1 fillet | fillet:4,piece:4
shrimp | Shrimp, cooked | shrimp, prawns | 99 | 24 | 0.3 | 0.2 | 0 | 111 | 259 | 37 | 85 | 3 oz | oz:28,piece:6
cod | Cod, cooked | cod, white fish | 105 | 23 | 0.9 | 0 | 0 | 78 | 244 | 32 | 150 | 1 fillet | fillet:150
crab | Crab, cooked | crab | 97 | 19 | 1.5 | 0 | 0 | 450 | 270 | 40 | 85 | 3 oz | oz:28
scallop | Scallops, cooked | scallop, scallops | 111 | 20.5 | 1.4 | 2 | 0 | 330 | 280 | 30 | 30 | 1 scallop | piece:30
lobster | Lobster, cooked | lobster | 98 | 21 | 0.6 | 0.5 | 0 | 380 | 230 | 40 | 145 | 1 tail | piece:145
oysters | Oysters, cooked | oyster, oysters | 90 | 10 | 3 | 5 | 0 | 180 | 180 | 40 | 85 | 3 oz | oz:28,piece:15
tofu | Tofu, firm | tofu, firm tofu | 144 | 17.3 | 8.7 | 2.8 | 2.3 | 14 | 237 | 60 | 84 | 3 oz | oz:28,piece:84
tempeh | Tempeh | tempeh | 192 | 20.3 | 10.8 | 7.6 | 0 | 9 | 412 | 81 | 83 | 3 oz | oz:28,piece:83
butter | Butter, salted | butter | 717 | 0.9 | 81.1 | 0.1 | 0 | 643 | 24 | 2 | 14 | 1 tbsp | tbsp:14,tsp:5,pat:5,cup:227
ghee | Ghee | ghee, clarified butter | 876 | 0 | 99.5 | 0 | 0 | 0 | 5 | 0 | 14 | 1 tbsp | tbsp:14,tsp:5
bacon-grease | Bacon grease | bacon grease, bacon fat | 898 | 0 | 99.5 | 0 | 0 | 150 | 0 | 0 | 13 | 1 tbsp | tbsp:13,tsp:4
heavy-cream | Heavy cream | heavy cream, whipping cream, heavy whipping cream, cream | 340 | 2.8 | 36 | 2.8 | 0 | 38 | 95 | 7 | 15 | 1 tbsp | tbsp:15,tsp:5,cup:238
half-and-half | Half and half | half and half, half & half | 131 | 3 | 12 | 4.3 | 0 | 41 | 130 | 10 | 15 | 1 tbsp | tbsp:15,cup:242
sour-cream | Sour cream | sour cream | 198 | 2.4 | 19.4 | 4.6 | 0 | 51 | 141 | 10 | 12 | 1 tbsp | tbsp:12,cup:230
cream-cheese | Cream cheese | cream cheese | 342 | 6.1 | 34.2 | 4.1 | 0 | 321 | 132 | 9 | 28 | 1 oz | oz:28,tbsp:14.5
cheddar | Cheddar cheese | cheddar, cheese | 403 | 23 | 33 | 1.3 | 0 | 621 | 76 | 27 | 28 | 1 oz | oz:28,slice:21,cup:113
mozzarella | Mozzarella, part-skim | mozzarella, mozzarella cheese | 280 | 24 | 17 | 3.1 | 0 | 627 | 95 | 24 | 28 | 1 oz | oz:28,slice:21,cup:112
parmesan | Parmesan, grated | parmesan, parmigiano | 431 | 38 | 29 | 4.1 | 0 | 1529 | 92 | 44 | 5 | 1 tbsp | tbsp:5,oz:28,cup:100
swiss | Swiss cheese | swiss | 393 | 27 | 31 | 1.5 | 0 | 187 | 72 | 36 | 28 | 1 oz | oz:28,slice:21
brie | Brie | brie | 334 | 21 | 28 | 0.5 | 0 | 629 | 152 | 20 | 28 | 1 oz | oz:28
feta | Feta | feta, feta cheese | 264 | 14 | 21 | 4.1 | 0 | 1116 | 62 | 19 | 28 | 1 oz | oz:28,cup:150
goat-cheese | Goat cheese, soft | goat cheese, chevre | 364 | 22 | 30 | 0.1 | 0 | 515 | 158 | 29 | 28 | 1 oz | oz:28
blue-cheese | Blue cheese | blue cheese | 353 | 21 | 29 | 2.3 | 0 | 1146 | 256 | 23 | 28 | 1 oz | oz:28
cottage-cheese | Cottage cheese, 4% | cottage cheese | 98 | 11.1 | 4.3 | 3.4 | 0 | 364 | 104 | 8 | 113 | 1/2 cup | cup:226
ricotta | Ricotta, whole milk | ricotta | 174 | 11.3 | 13 | 3 | 0 | 84 | 105 | 11 | 62 | 1/4 cup | cup:246
greek-yogurt | Greek yogurt, plain, whole milk | greek yogurt, yogurt | 97 | 9 | 5 | 3.9 | 0 | 35 | 141 | 11 | 170 | 1 cup | cup:170
mascarpone | Mascarpone | mascarpone | 429 | 4.6 | 44 | 3 | 0 | 40 | 100 | 8 | 28 | 1 oz | oz:28,tbsp:14
string-cheese | String cheese, mozzarella | string cheese | 280 | 24 | 17 | 3.1 | 0 | 627 | 95 | 24 | 28 | 1 stick | piece:28,stick:28
halloumi | Halloumi | halloumi | 320 | 22 | 25 | 1.5 | 0 | 900 | 80 | 30 | 40 | 1 slice | slice:40
provolone | Provolone | provolone | 351 | 25.6 | 26.6 | 2.1 | 0 | 876 | 138 | 28 | 28 | 1 oz | oz:28,slice:21
olive-oil | Olive oil | olive oil | 884 | 0 | 100 | 0 | 0 | 2 | 1 | 0 | 14 | 1 tbsp | tbsp:13.5,tsp:4.5,cup:216
avocado-oil | Avocado oil | avocado oil | 884 | 0 | 100 | 0 | 0 | 0 | 0 | 0 | 14 | 1 tbsp | tbsp:14,tsp:4.5
coconut-oil | Coconut oil | coconut oil | 892 | 0 | 99 | 0 | 0 | 0 | 0 | 0 | 14 | 1 tbsp | tbsp:13.6,tsp:4.5
sesame-oil | Sesame oil | sesame oil | 884 | 0 | 100 | 0 | 0 | 0 | 0 | 0 | 14 | 1 tbsp | tbsp:13.6,tsp:4.5
mayo | Mayonnaise | mayo, mayonnaise | 680 | 1 | 75 | 0.6 | 0 | 635 | 20 | 1 | 14 | 1 tbsp | tbsp:13.8,tsp:4.6
mct-oil | MCT oil | mct, mct oil | 855 | 0 | 95 | 0 | 0 | 0 | 0 | 0 | 14 | 1 tbsp | tbsp:14,tsp:5
spinach | Spinach, raw | spinach | 23 | 2.9 | 0.4 | 3.6 | 2.2 | 79 | 558 | 79 | 30 | 1 handful | handful:30,cup:30
lettuce | Romaine lettuce | lettuce, romaine | 17 | 1.2 | 0.3 | 3.3 | 2.1 | 8 | 247 | 14 | 47 | 1 cup | cup:47,handful:30
iceberg | Iceberg lettuce | iceberg, iceberg lettuce | 14 | 0.9 | 0.1 | 3 | 1.2 | 10 | 141 | 7 | 72 | 1 cup | cup:72
kale | Kale, raw | kale | 35 | 2.9 | 1.5 | 4.4 | 4.1 | 53 | 348 | 33 | 20 | 1 cup | cup:21,handful:20
arugula | Arugula | arugula, rocket | 25 | 2.6 | 0.7 | 3.7 | 1.6 | 27 | 369 | 47 | 20 | 1 handful | handful:20,cup:20
swiss-chard | Swiss chard, cooked | swiss chard, chard | 20 | 1.9 | 0.1 | 4.1 | 2.1 | 179 | 549 | 86 | 175 | 1 cup | cup:175
broccoli | Broccoli, cooked | broccoli | 35 | 2.4 | 0.4 | 7.2 | 3.3 | 41 | 293 | 21 | 156 | 1 cup | cup:156,piece:30
cauliflower | Cauliflower, cooked | cauliflower, cauli | 23 | 1.8 | 0.5 | 4.1 | 2.3 | 15 | 142 | 9 | 124 | 1 cup | cup:124
cauli-rice | Cauliflower rice, raw | cauliflower rice, cauli rice | 25 | 1.9 | 0.3 | 5 | 2 | 30 | 299 | 15 | 100 | 1 cup | cup:100
zucchini | Zucchini, cooked | zucchini, courgette, zoodle, zucchini noodles | 17 | 1.1 | 0.4 | 3.1 | 1 | 5 | 264 | 18 | 180 | 1 medium | piece:180,cup:180,medium:196
cucumber | Cucumber, with peel | cucumber | 15 | 0.7 | 0.1 | 3.6 | 0.5 | 2 | 147 | 13 | 104 | 1 cup sliced | cup:104,piece:200
celery | Celery, raw | celery | 14 | 0.7 | 0.2 | 3 | 1.6 | 80 | 260 | 11 | 40 | 1 stalk | piece:40,stalk:40,cup:101
asparagus | Asparagus, cooked | asparagus | 22 | 2.4 | 0.2 | 4.1 | 2 | 14 | 224 | 14 | 134 | 6 spears | cup:134,piece:18
brussels | Brussels sprouts, cooked | brussels sprouts, brussels | 36 | 2.6 | 0.5 | 7.1 | 2.6 | 21 | 317 | 20 | 156 | 1 cup | cup:156
cabbage | Cabbage, raw | cabbage | 25 | 1.3 | 0.1 | 5.8 | 2.5 | 18 | 170 | 12 | 89 | 1 cup | cup:89
green-beans | Green beans, cooked | green beans, string beans | 35 | 1.9 | 0.3 | 7.9 | 3.2 | 1 | 146 | 18 | 125 | 1 cup | cup:125
bell-pepper | Bell pepper, raw | bell pepper, pepper | 26 | 1 | 0.3 | 6 | 2.1 | 4 | 211 | 12 | 119 | 1 medium | piece:119,cup:149,medium:119
mushroom | Mushrooms, cooked | mushroom, mushrooms | 28 | 2.2 | 0.5 | 5.3 | 2.2 | 12 | 356 | 12 | 78 | 1 cup | cup:78
tomato | Tomato, raw | tomato | 18 | 0.9 | 0.2 | 3.9 | 1.2 | 5 | 237 | 11 | 123 | 1 medium | piece:123,medium:123,slice:20,cup:180
cherry-tomato | Cherry tomatoes | cherry tomato, cherry tomatoes | 18 | 0.9 | 0.2 | 3.9 | 1.2 | 5 | 237 | 11 | 149 | 1 cup | cup:149,piece:17
onion | Onion, raw | onion | 40 | 1.1 | 0.1 | 9.3 | 1.7 | 4 | 146 | 10 | 15 | 2 tbsp | tbsp:10,piece:110,cup:160
garlic | Garlic, raw | garlic | 149 | 6.4 | 0.5 | 33 | 2.1 | 17 | 401 | 25 | 3 | 1 clove | clove:3,piece:3
avocado | Avocado | avocado, avocados | 160 | 2 | 14.7 | 8.5 | 6.7 | 7 | 485 | 29 | 150 | 1 avocado | piece:150,half:75,whole:150
olive | Olives, ripe | olive, olives, black olives | 115 | 0.8 | 10.7 | 6.3 | 3.2 | 735 | 8 | 4 | 4 | 1 olive | piece:4
sauerkraut | Sauerkraut | sauerkraut | 19 | 0.9 | 0.1 | 4.3 | 2.9 | 661 | 170 | 13 | 142 | 1 cup | cup:142
pickle | Dill pickle | pickle, pickles, dill pickle | 12 | 0.5 | 0.2 | 2.3 | 1 | 1200 | 120 | 7 | 35 | 1 spear | piece:35,spear:35
eggplant | Eggplant, cooked | eggplant, aubergine | 35 | 0.8 | 0.2 | 8.7 | 2.5 | 1 | 123 | 11 | 99 | 1 cup | cup:99
radish | Radish, raw | radish, radishes | 16 | 0.7 | 0.1 | 3.4 | 1.6 | 39 | 233 | 10 | 5 | 1 radish | piece:5,cup:116
bok-choy | Bok choy, cooked | bok choy, pak choi | 12 | 1.6 | 0.2 | 1.8 | 1 | 34 | 371 | 11 | 170 | 1 cup | cup:170
spaghetti-squash | Spaghetti squash, cooked | spaghetti squash | 31 | 0.6 | 0.6 | 7 | 1.5 | 17 | 109 | 12 | 155 | 1 cup | cup:155
jalapeno | Jalapeno, raw | jalapeno, jalapeño | 29 | 0.9 | 0.4 | 6.5 | 2.8 | 3 | 248 | 15 | 14 | 1 pepper | piece:14
raspberries | Raspberries | raspberry, raspberries | 52 | 1.2 | 0.7 | 11.9 | 6.5 | 1 | 151 | 22 | 62 | 1/2 cup | cup:123
blackberries | Blackberries | blackberry, blackberries | 43 | 1.4 | 0.5 | 9.6 | 5.3 | 1 | 162 | 20 | 72 | 1/2 cup | cup:144
strawberries | Strawberries | strawberry, strawberries | 32 | 0.7 | 0.3 | 7.7 | 2 | 1 | 153 | 13 | 72 | 1/2 cup | cup:152,piece:12
blueberries | Blueberries | blueberry, blueberries | 57 | 0.7 | 0.3 | 14.5 | 2.4 | 1 | 77 | 6 | 37 | 1/4 cup | cup:148
lemon | Lemon juice | lemon, lemon juice | 22 | 0.4 | 0.2 | 6.9 | 0.3 | 1 | 103 | 6 | 15 | 1 tbsp | tbsp:15,piece:48
lime | Lime juice | lime, lime juice | 25 | 0.4 | 0.1 | 8.4 | 0.4 | 2 | 117 | 8 | 15 | 1 tbsp | tbsp:15
almonds | Almonds | almond, almonds | 579 | 21.2 | 49.9 | 21.6 | 12.5 | 1 | 733 | 270 | 28 | 1 oz | oz:28,handful:28,cup:143
macadamia | Macadamia nuts | macadamia, macadamias | 718 | 7.9 | 75.8 | 13.8 | 8.6 | 5 | 368 | 130 | 28 | 1 oz | oz:28,handful:28
walnuts | Walnuts | walnut, walnuts | 654 | 15.2 | 65.2 | 13.7 | 6.7 | 2 | 441 | 158 | 28 | 1 oz | oz:28,handful:28
pecans | Pecans | pecan, pecans | 691 | 9.2 | 72 | 13.9 | 9.6 | 0 | 410 | 121 | 28 | 1 oz | oz:28
peanuts | Peanuts, roasted | peanut, peanuts | 587 | 24.4 | 49.7 | 21.3 | 8.4 | 6 | 658 | 176 | 28 | 1 oz | oz:28,handful:28
brazil-nuts | Brazil nuts | brazil nut, brazil nuts | 659 | 14.3 | 67.1 | 11.7 | 7.5 | 3 | 659 | 376 | 28 | 1 oz | oz:28,piece:5
hazelnuts | Hazelnuts | hazelnut, hazelnuts, filberts | 628 | 15 | 60.8 | 16.7 | 9.7 | 0 | 680 | 163 | 28 | 1 oz | oz:28
pistachios | Pistachios, roasted | pistachio, pistachios | 560 | 20.2 | 45.3 | 27.2 | 10.6 | 1 | 1025 | 121 | 28 | 1 oz | oz:28
almond-butter | Almond butter | almond butter | 614 | 21 | 56 | 19 | 10 | 0 | 748 | 279 | 16 | 1 tbsp | tbsp:16
peanut-butter | Peanut butter | peanut butter | 588 | 25 | 50 | 20 | 6 | 459 | 649 | 154 | 16 | 1 tbsp | tbsp:16
chia | Chia seeds | chia, chia seeds | 486 | 16.5 | 30.7 | 42.1 | 34.4 | 16 | 407 | 335 | 12 | 1 tbsp | tbsp:12,tsp:4
flax | Flaxseed, ground | flax, flaxseed, linseed | 534 | 18.3 | 42.2 | 28.9 | 27.3 | 30 | 813 | 392 | 7 | 1 tbsp | tbsp:7
hemp | Hemp seeds | hemp, hemp hearts, hemp seeds | 553 | 32 | 49 | 8.7 | 4 | 5 | 1200 | 700 | 10 | 1 tbsp | tbsp:10
pumpkin-seeds | Pumpkin seeds | pumpkin seeds, pepitas | 559 | 30.2 | 49 | 10.7 | 6 | 7 | 809 | 592 | 28 | 1 oz | oz:28,tbsp:9
sunflower-seeds | Sunflower seeds | sunflower seeds | 584 | 20.8 | 51.5 | 20 | 8.6 | 9 | 645 | 325 | 28 | 1 oz | oz:28,tbsp:9
coconut-flakes | Coconut, unsweetened, shredded | coconut, shredded coconut, coconut flakes | 660 | 6.9 | 64.5 | 23.7 | 16.3 | 37 | 543 | 90 | 15 | 2 tbsp | tbsp:8,cup:80
almond-flour | Almond flour | almond flour | 580 | 21 | 50 | 20 | 10 | 1 | 700 | 270 | 28 | 1 oz | oz:28,cup:96,tbsp:7
coconut-flour | Coconut flour | coconut flour | 400 | 16 | 14 | 60 | 40 | 50 | 800 | 90 | 14 | 2 tbsp | tbsp:7,cup:112
almond-milk | Almond milk, unsweetened | almond milk | 15 | 0.6 | 1.1 | 0.6 | 0.4 | 72 | 67 | 7 | 240 | 1 cup | cup:240
coffee | Coffee, brewed | coffee, black coffee | 1 | 0.1 | 0 | 0 | 0 | 2 | 49 | 3 | 240 | 1 cup | cup:240
tea | Tea, brewed | tea, black tea, green tea | 1 | 0 | 0 | 0.3 | 0 | 3 | 20 | 2 | 240 | 1 cup | cup:240
bone-broth | Chicken broth | broth, bone broth, chicken broth, stock | 6 | 0.8 | 0.2 | 0.4 | 0 | 380 | 70 | 5 | 240 | 1 cup | cup:240
bouillon | Bouillon cube | bouillon, broth cube, stock cube | 250 | 12 | 8 | 20 | 0 | 20000 | 400 | 30 | 4 | 1 cube | cube:4,piece:4
salt | Salt | salt, table salt | 0 | 0 | 0 | 0 | 0 | 38758 | 8 | 1 | 0.3 | 1 pinch | pinch:0.3,tsp:6
pepper | Black pepper | pepper, black pepper | 251 | 10 | 3.3 | 64 | 25 | 20 | 1329 | 171 | 0.5 | 1 pinch | pinch:0.5,tsp:2
mustard | Mustard, yellow | mustard | 60 | 3.7 | 3.3 | 5.8 | 3.2 | 1135 | 138 | 48 | 5 | 1 tsp | tsp:5,tbsp:15
hot-sauce | Hot sauce | hot sauce | 11 | 0.5 | 0.4 | 1.3 | 0.5 | 2048 | 140 | 10 | 5 | 1 tsp | tsp:5,tbsp:15
soy-sauce | Soy sauce | soy sauce, tamari | 53 | 8 | 0.1 | 4.9 | 0.8 | 5493 | 212 | 40 | 15 | 1 tbsp | tbsp:16,tsp:5
vinegar | Vinegar | vinegar, apple cider vinegar | 18 | 0 | 0 | 0.4 | 0 | 2 | 73 | 5 | 15 | 1 tbsp | tbsp:15
erythritol | Erythritol | erythritol, swerve | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 1 tsp | tsp:4,tbsp:12,cup:200
pork-rinds | Pork rinds | pork rinds, chicharrones | 544 | 61 | 31 | 0 | 0 | 1800 | 150 | 20 | 14 | 1/2 oz | oz:28,cup:14
dark-chocolate | Dark chocolate, 85% | dark chocolate, chocolate | 598 | 12.6 | 46 | 29 | 11 | 20 | 559 | 228 | 10 | 2 squares | piece:10,square:5,oz:28
cocoa | Cocoa powder, unsweetened | cocoa, cocoa powder | 228 | 19.6 | 13.7 | 57.9 | 37 | 21 | 1524 | 499 | 5 | 1 tbsp | tbsp:5
coconut-milk | Coconut milk, canned | coconut milk | 197 | 2 | 21 | 2.8 | 0 | 13 | 220 | 37 | 60 | 1/4 cup | cup:240,tbsp:15
psyllium | Psyllium husk | psyllium | 200 | 2 | 0.6 | 80 | 78 | 20 | 800 | 20 | 5 | 1 tsp | tsp:5,tbsp:9
nutritional-yeast | Nutritional yeast | nutritional yeast, nooch | 325 | 50 | 4 | 36 | 21 | 50 | 2200 | 80 | 5 | 1 tbsp | tbsp:5
whey | Whey protein isolate, unflavored | whey, protein powder, whey protein | 380 | 82 | 3.5 | 6 | 0 | 200 | 500 | 80 | 30 | 1 scoop | scoop:30
shirataki | Shirataki noodles | shirataki, konjac noodles | 10 | 0 | 0 | 3 | 2.5 | 10 | 5 | 1 | 113 | 1 bag | piece:113,cup:113
sparkling-water | Sparkling water | sparkling water, seltzer, club soda | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 240 | 1 cup | cup:240
diet-soda | Diet soda | diet soda | 0 | 0 | 0 | 0 | 0 | 12 | 0 | 0 | 355 | 1 can | can:355
oats | Rolled oats, dry | oats, oatmeal, porridge | 379 | 13.2 | 6.5 | 67.7 | 10.1 | 6 | 362 | 138 | 40 | 1/2 cup | cup:80
brown-rice | Brown rice, cooked | brown rice, rice | 123 | 2.7 | 1 | 25.6 | 1.6 | 4 | 86 | 39 | 150 | 1 cup | cup:150
quinoa | Quinoa, cooked | quinoa | 120 | 4.4 | 1.9 | 21.3 | 2.8 | 7 | 172 | 64 | 185 | 1 cup | cup:185
bread-wheat | Whole wheat bread | bread, whole wheat bread, toast | 247 | 13 | 3.4 | 41 | 6 | 450 | 250 | 76 | 32 | 1 slice | slice:32,piece:32
potato | Potato, baked | potato, baked potato | 93 | 2.5 | 0.1 | 21.2 | 2.2 | 10 | 535 | 28 | 170 | 1 medium | piece:170,medium:170
sweet-potato | Sweet potato, baked | sweet potato | 90 | 2 | 0.2 | 20.7 | 3.3 | 36 | 475 | 27 | 150 | 1 medium | piece:150,medium:150
banana | Banana | banana | 89 | 1.1 | 0.3 | 22.8 | 2.6 | 1 | 358 | 27 | 118 | 1 medium | piece:118,medium:118
apple | Apple, with skin | apple | 52 | 0.3 | 0.2 | 13.8 | 2.4 | 1 | 107 | 5 | 180 | 1 medium | piece:180,medium:180
orange | Orange | orange | 47 | 0.9 | 0.1 | 11.8 | 2.4 | 0 | 181 | 10 | 130 | 1 medium | piece:130
black-beans | Black beans, cooked | black beans, beans | 132 | 8.9 | 0.5 | 23.7 | 8.7 | 1 | 355 | 70 | 170 | 1 cup | cup:170
lentils | Lentils, cooked | lentils, lentil | 116 | 9 | 0.4 | 20.1 | 7.9 | 2 | 369 | 36 | 198 | 1 cup | cup:198
chickpeas | Chickpeas, cooked | chickpeas, garbanzo beans | 164 | 8.9 | 2.6 | 27.4 | 7.6 | 7 | 291 | 48 | 164 | 1 cup | cup:164
`

function num(value: string): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function parseUnits(raw: string): Record<string, number> {
  const units: Record<string, number> = {}
  if (!raw) return units
  for (const part of raw.split(',')) {
    const [key, value] = part.split(':')
    if (!key || !value) continue
    units[key.trim()] = num(value)
  }
  return units
}

function parseFoods(table: string): Food[] {
  const foods: Food[] = []
  for (const line of table.trim().split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const parts = trimmed.split('|').map((part) => part.trim())
    if (parts.length !== 14) throw new Error(`Bad food row (${parts.length}): ${parts[0] ?? line}`)
    const [id, name, aliases, kcal, protein, fat, carbs, fiber, sodium, potassium, magnesium, serving, servingLabel, units] = parts
    foods.push({
      id: id ?? '',
      name: name ?? '',
      aliases: (aliases ?? '').split(',').map((alias) => alias.trim()).filter(Boolean),
      per100: {
        kcal: num(kcal ?? ''),
        protein: num(protein ?? ''),
        fat: num(fat ?? ''),
        carbs: num(carbs ?? ''),
        fiber: num(fiber ?? ''),
        sodium: num(sodium ?? ''),
        potassium: num(potassium ?? ''),
        magnesium: num(magnesium ?? ''),
      },
      serving: num(serving ?? ''),
      servingLabel: servingLabel ?? '',
      units: parseUnits(units ?? ''),
    })
  }
  return foods
}

export const FOODS: Food[] = parseFoods(TABLE)

const BY_ID = new Map(FOODS.map((food) => [food.id, food]))

export function foodById(id: string | null | undefined): Food | undefined {
  if (!id) return undefined
  return BY_ID.get(id)
}

export function normFood(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function scoreFood(food: Food, query: string): number {
  const q = normFood(query)
  if (!q) return 0
  const names = [food.name, ...food.aliases].map(normFood)
  if (names.some((name) => name === q)) return 1
  const singular = q.endsWith('s') ? q.slice(0, -1) : q
  if (names.some((name) => name === singular || (name.endsWith('s') ? name.slice(0, -1) : name) === singular)) return 0.96
  if (names.some((name) => name.includes(q))) return 0.88
  if (names.some((name) => q.split(' ').length <= name.split(' ').length + 1 && q.includes(name))) return 0.88
  const tokens = q.split(' ')
  let best = 0
  for (const name of names) {
    const nameTokens = name.split(' ')
    let hits = 0
    for (const token of tokens) {
      if (nameTokens.some((part) => part.includes(token) || token.includes(part))) hits += 1
    }
    best = Math.max(best, (hits / tokens.length) * 0.85)
  }
  return best
}

export function searchFoods(query: string, limit = 6): { food: Food; score: number }[] {
  return FOODS.map((food) => ({ food, score: scoreFood(food, query) }))
    .filter((row) => row.score >= 0.45)
    .sort((a, b) => b.score - a.score || a.food.name.length - b.food.name.length)
    .slice(0, limit)
}

export function protectedPhrases(): string[] {
  const phrases = new Set<string>()
  for (const food of FOODS) {
    for (const alias of [food.name, ...food.aliases]) {
      if (alias.toLowerCase().includes(' and ')) phrases.add(alias.toLowerCase())
    }
  }
  return [...phrases].sort((a, b) => b.length - a.length)
}
