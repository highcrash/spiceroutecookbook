// Common ingredients the NeatEat recipe map never met (seafood, game birds, fruit, baking,
// Western / Asian pantry, Bangladeshi regional items). Merged into data/seed by build-seed.mjs.
//
// One row per ingredient:
//   id | English | Banglish | বাংলা | category | measures | extra aliases | per 100 g: kcal,protein,carbs,fat,fibre,sugar,sodium(mg)
// A leading ! lets the row take over names an older ingredient had by mistake (e.g. "red bell pepper" on black pepper).
// measures: pw=<g> piece weight (counted in pcs), tsp=<g>, cup=<g>, d=<density>, e=<edible %>
// Nutrition: typical USDA FoodData Central values, rounded; regional items from the closest USDA food.
export const ROWS = `
crab|Crab|Kakra|কাঁকড়া|fish|e=30|kankra,kakra,mud crab,sea crab,crabs,কাকড়া|87,18,0,1.1,0,0,293
crab_meat|Crab meat|Crab meat|ক্র্যাব মিট|fish||lump crab|87,18,0,1.1,0,0,395
crab_stick|Crab stick|Crab stick|ক্র্যাব স্টিক|fish|pw=17|imitation crab,surimi,kani|95,7.6,15,0.5,0.5,5,529
squid|Squid|Squid|স্কুইড|fish|e=80|calamari,squids,sea squid|92,15.6,3.1,1.4,0,0,44
octopus|Octopus|Octopus|অক্টোপাস|fish|e=85||82,14.9,2.2,1,0,0,230
lobster|Lobster|Lobster|লবস্টার|fish|e=35|lobsters,rock lobster|89,19,0,0.9,0,0,296
!golda_chingri|Giant river prawn|Golda chingri|গলদা চিংড়ি|fish|e=50|golda,golda icha,scampi|90,18.8,0,1.4,0,0,190
bagda_chingri|Tiger prawn|Bagda chingri|বাগদা চিংড়ি|fish|e=55|bagda,tiger shrimp,black tiger prawn|85,20,0,0.5,0,0,120
horina_chingri|Small shrimp|Horina chingri|হরিণা চিংড়ি|fish|e=55|horina,kucho chingri,gura chingri,small prawn|85,20,0,0.5,0,0,120
dried_shrimp|Dried shrimp|Chingri shutki|চিংড়ি শুঁটকি|fish||shutki chingri,dry shrimp|260,60,0,2.5,0,0,1800
mussel|Mussel|Jhinuk|ঝিনুক|fish|e=40|mussels,green mussel|86,12,3.7,2.2,0,0,286
clam|Clam|Clam|ক্ল্যাম|fish|e=30|clams|86,14.7,3.6,1,0,0,601
oyster|Oyster|Oyster|অয়েস্টার|fish|e=30|oysters|81,9.5,4.7,2.3,0,0,106
scallop|Scallop|Scallop|স্ক্যালপ|fish||scallops|69,12,3.2,0.5,0,0,392
snail|Snail|Shamuk|শামুক|fish|e=30|shamuk,shamok|90,16,2,1.4,0,0,70
salmon|Salmon|Salmon|স্যামন|fish||salmon fillet,smoked salmon|208,20,0,13,0,0,59
sardine|Sardine|Sardine|সার্ডিন|fish||sardines,canned sardine|208,25,0,11.5,0,0,307
mackerel|Mackerel|Mackerel|ম্যাকেরেল|fish|e=60|bangra,mackarel|205,19,0,13.9,0,0,90
anchovy|Anchovy|Anchovy|অ্যাঞ্চোভি|fish||anchovies|131,20,0,4.8,0,0,104
cod|Cod fish|Cod|কড মাছ|fish||cod fillet|82,17.8,0,0.7,0,0,54
basa|Basa fish|Basa|বাসা মাছ|fish||basa fillet,dory|90,15,0,3.4,0,0,50
surimi_fishball|Fish ball|Fish ball|ফিশ বল|fish|pw=12|fishball,fish balls|110,9,10,3,0,2,600
fish_fillet|Fish fillet|Fish fillet|ফিশ ফিলে|fish||fillet|90,18,0,1.5,0,0,60
parshe|Grey mullet|Parshe|পার্শে মাছ|fish|e=60|parse,parsha,mullet|117,19.4,0,3.8,0,0,65
baim|Eel|Baim|বাইম মাছ|fish|e=70|bain,baim mach,eel fish|184,18.4,0,11.7,0,0,51
kajoli|Kajoli fish|Kajoli|কাজলি মাছ|fish|e=70|kajli,bashpata|97,17,0,3,0,0,60
chapila|Gizzard shad|Chapila|চাপিলা মাছ|fish|e=60|chapla|140,18,0,7,0,0,70
foli|Featherback|Foli|ফলি মাছ|fish|e=60|foli mach|97,18,0,2.5,0,0,60
lakkha|Indian salmon|Lakkha|লাক্ষা মাছ|fish|e=65|lakha,lakkha mach|125,20,0,5,0,0,60
surma|King mackerel|Surma|সুরমা মাছ|fish|e=70|surmai,kingfish|105,20,0,2,0,0,158
poa|Poa fish|Poa|পোয়া মাছ|fish|e=60|poya|90,18,0,1.5,0,0,60
gojar|Giant snakehead|Gojar|গজার মাছ|fish|e=65|gajar mach,gozar|97,18,0,2.5,0,0,60
!taki|Spotted snakehead|Taki|টাকি মাছ|fish|e=60|taki mach|97,18,0,2.5,0,0,60
bele|Bele fish|Bele|বেলে মাছ|fish|e=60|bele mach,baila|90,17,0,2,0,0,60
batashi|Batashi fish|Batashi|বাতাসি মাছ|fish|e=70|batasi|110,16,0,5,0,0,70
kakila|Freshwater garfish|Kakila|কাকিলা মাছ|fish|e=60|kakla|100,18,0,3,0,0,60
chanda|Glass fish|Chanda|চান্দা মাছ|fish|e=60|chanda mach,chela|100,16,0,4,0,0,70
gulsha|Gulsha tengra|Gulsha|গুলশা মাছ|fish|e=60|golsha|110,17,0,4.5,0,0,70
rita|Rita fish|Rita|রিটা মাছ|fish|e=65|rita mach|120,17,0,6,0,0,60
bacha|Bacha fish|Bacha|বাচা মাছ|fish|e=65|bacha mach|120,17,0,6,0,0,60
kalibaush|Kalibaush|Kalibaush|কালিবাউশ মাছ|fish|e=60|kalbasu,kalibaus|97,17,0,3,0,0,60
grass_carp|Grass carp|Grass carp|গ্রাস কার্প|fish|e=60|grass carp mach|112,18,0,4,0,0,50
silver_carp|Silver carp|Silver carp|সিলভার কার্প|fish|e=55|silver carp mach|110,18,0,4,0,0,50
common_carp|Common carp|Carpu|কার্পু মাছ|fish|e=55|carp,karpu,mirror carp|127,17.8,0,5.6,0,0,49
sharputi|Sharputi|Sharputi|সরপুঁটি মাছ|fish|e=55|sar puti,shorputi|106,18,0,3.5,0,0,60
datina|Datina fish|Datina|দাতিনা মাছ|fish|e=60|datina mach,sea bream|100,20,0,2,0,0,60
lamb|Lamb|Bhera|ভেড়ার মাংস|meat||lamb meat,bhera,vera,mutton lamb|282,16.6,0,23.4,0,0,59
lamb_chop|Lamb chop|Lamb chop|ল্যাম্ব চপ|meat|pw=90|lamb chops,mutton chop|282,16.6,0,23.4,0,0,59
raan|Leg of mutton|Raan|খাসির রান|meat||mutton leg,khashir raan,leg of lamb|201,19,0,13.5,0,0,66
beef_bone|Beef bones|Gorur har|গরুর হাড়|meat||beef bone,soup bone,gorur haddi|150,10,0,12,0,0,60
mutton_bone|Mutton bones|Khashir har|খাসির হাড়|meat||mutton bone,khasir har|150,10,0,12,0,0,60
nolli|Bone marrow|Nolli|নলি|meat||nalli,marrow bone,bone marrow|786,7,0,84,0,0,10
paya|Trotters|Paya|পায়া|meat||gorur paya,khashir paya,trotter,feet|200,20,0,13,0,0,70
beef_steak|Beef steak|Beef steak|বিফ স্টেক|meat||steak,beef tenderloin,sirloin,ribeye|217,19,0,15,0,0,55
beef_brisket|Beef brisket|Brisket|বিফ ব্রিসকেট|meat||brisket|251,18,0,20,0,0,70
beef_rib|Beef ribs|Beef ribs|গরুর পাঁজর|meat||ribs,short ribs,gorur pajor|291,16,0,25,0,0,55
beef_tongue|Beef tongue|Gorur jib|গরুর জিভ|meat||tongue|224,14.7,3.7,16,0,0,69
kidney|Kidney|Kidney|কিডনি|meat||gurda,kidneys|99,17,0,3.1,0,0,182
brain|Brain|Mogoj|মগজ|meat||mogoz,maghaz|143,10.9,0,10.3,0,0,105
beef_sausage|Sausage|Sausage|সসেজ|meat|pw=40|sausages,chicken sausage,beef sausage,frankfurter|260,12,4,22,0,1,850
salami|Salami|Salami|সালামি|meat||beef salami,chicken salami,pepperoni|336,22,1,26,0,1,1740
meatball|Meatball|Meatball|মিটবল|meat|pw=25|meatballs,kofta|240,15,8,16,0.5,1,500
chicken_breast|Chicken breast|Chicken breast|মুরগির বুকের মাংস|poultry|pw=200|breast,breast piece,boneless chicken,chicken fillet,buker mangsho|120,22.5,0,2.6,0,0,45
chicken_thigh|Chicken thigh|Chicken thigh|মুরগির রান|poultry|pw=120|thigh,murgir raan,leg piece,chicken leg|144,19,0,7,0,0,84
chicken_drumstick|Chicken drumstick|Chicken drumstick|মুরগির ড্রামস্টিক|poultry|pw=110|chicken drumsticks,chicken leg drumstick|161,19,0,9,0,0,90
chicken_wing|Chicken wings|Chicken wing|মুরগির ডানা|poultry|pw=45|wings,wing,murgir dana|191,17.5,0,12.8,0,0,73
!chicken_liver|Chicken liver|Murgir kolija|মুরগির কলিজা|poultry||chicken livers|119,17,0.7,4.8,0,0,71
chicken_gizzard|Chicken gizzard|Gila|মুরগির গিলা|poultry||gizzard,gila kolija,gila koliza|94,17.7,0,2.1,0,0,69
!chicken_keema|Chicken mince|Chicken keema|মুরগির কিমা|poultry||minced chicken,ground chicken,chicken qeema|143,17.4,0,8.1,0,0,60
chicken_nugget|Chicken nuggets|Nugget|চিকেন নাগেট|poultry|pw=18|nuggets,nugget|296,15,16,19,1,0.5,560
pigeon|Pigeon|Kobutor|কবুতর|poultry|e=60|kobutor,kabutar,squab,pigeons|294,18.5,0,23.8,0,0,54
quail|Quail|Koel|কোয়েল পাখি|poultry|e=65|koyel,koel pakhi,quails|192,19.6,0,12,0,0,53
turkey|Turkey|Turkey|টার্কি|poultry||turkey meat,turkey breast|160,20,0,8.3,0,0,70
goose|Goose|Rajhash|রাজহাঁস|poultry|e=65|rajhans,raj hash,goose meat|161,22.8,0,7.1,0,0,87
quail_egg|Quail egg|Koel dim|কোয়েলের ডিম|dairy|pw=10|quail eggs,koyel dim|158,13,0.4,11,0,0.4,141
duck_egg|Duck egg|Hasher dim|হাঁসের ডিম|dairy|pw=70|duck eggs,haser dim|185,12.8,1.5,13.8,0,0.9,146
!egg_white|Egg white|Dimer shada|ডিমের সাদা অংশ|dairy|pw=33|egg whites|52,10.9,0.7,0.2,0,0.7,166
!egg_yolk|Egg yolk|Dimer kusum|ডিমের কুসুম|dairy|pw=17|egg yolks,yolk|322,15.9,3.6,26.5,0,0.6,48
zucchini|Zucchini|Zucchini|জুকিনি|vegetables|pw=200|courgette,zuchini|17,1.2,3.1,0.3,1,2.5,8
red_cabbage|Red cabbage|Lal badhakopi|লাল বাঁধাকপি|vegetables|pw=800|purple cabbage|31,1.4,7.4,0.2,2.1,3.8,27
chinese_cabbage|Chinese cabbage|Chinese badhakopi|চাইনিজ বাঁধাকপি|vegetables|pw=700|napa cabbage,wombok|16,1.2,3.2,0.2,1.2,1.4,9
bok_choy|Bok choy|Bok choy|বক চয়|vegetables|pw=120|pak choi,pakchoi|13,1.5,2.2,0.2,1,1.2,65
kale|Kale|Kale|কেল|vegetables||kale leaves|35,2.9,4.4,1.5,4.1,1,53
leek|Leek|Leek|লিক|vegetables|pw=90|leeks|61,1.5,14,0.3,1.8,3.9,20
asparagus|Asparagus|Asparagus|অ্যাসপারাগাস|vegetables|pw=16|asparagus spear|20,2.2,3.9,0.1,2.1,1.9,2
baby_corn|Baby corn|Baby corn|বেবি কর্ন|vegetables|pw=10|babycorn|26,2,4.5,0.2,1.5,1,10
bean_sprouts|Bean sprouts|Mug ankur|মুগ অঙ্কুর|vegetables||sprouts,mung bean sprouts,ankurito mug|30,3,5.9,0.2,1.8,4.1,6
snow_peas|Snow peas|Snow peas|স্নো পিস|vegetables||mangetout,sugar snap|42,2.8,7.6,0.2,2.6,4,4
!cherry_tomato|Cherry tomato|Cherry tomato|চেরি টমেটো|vegetables|pw=15|cherry tomatoes|18,0.9,3.9,0.2,1.2,2.6,5
green_tomato|Green tomato|Kacha tomato|কাঁচা টমেটো|vegetables|pw=90|raw tomato|23,1.2,5.1,0.2,1.1,4,13
!red_capsicum|Red bell pepper|Lal capsicum|লাল ক্যাপসিকাম|vegetables|pw=160|red pepper,red bell pepper,red capsicum|31,1,6,0.3,2.1,4.2,4
!yellow_capsicum|Yellow bell pepper|Holud capsicum|হলুদ ক্যাপসিকাম|vegetables|pw=160|yellow pepper,yellow bell pepper|27,1,6.3,0.2,0.9,4,2
jalapeno|Jalapeño|Jalapeno|হ্যালাপিনো|vegetables|pw=14|jalapenos,jalapeño pepper|29,0.9,6.5,0.4,2.8,4.1,3
bird_eye_chili|Bird's eye chili|Dhani morich|ধানী মরিচ|vegetables|pw=1|thai chili,dhani lanka|40,1.9,8.8,0.4,1.5,5.3,9
!bombay_chili|Naga chili|Naga morich|নাগা মরিচ|vegetables|pw=8|naga,bombai morich,ghost pepper|40,1.9,8.8,0.4,1.5,5.3,9
!shallot|Shallot|Shallot|শ্যালট|vegetables|pw=25|shallots,small onion|72,2.5,16.8,0.1,3.2,7.9,12
white_onion|White onion|Shada peyaj|সাদা পেঁয়াজ|vegetables|pw=110|white onions|40,1.1,9.3,0.1,1.7,4.2,4
green_garlic|Green garlic|Kacha roshun|কাঁচা রসুন|vegetables||spring garlic,garlic greens|149,6.4,33,0.5,2.1,1,17
kacha_holud|Fresh turmeric|Kacha holud|কাঁচা হলুদ|vegetables||raw turmeric,turmeric root|312,9.7,67,3.3,22.7,3.2,27
lemongrass|Lemongrass|Lemongrass|লেমনগ্রাস|vegetables|pw=20|lemon grass,citronella|99,1.8,25.3,0.5,0,0,6
galangal|Galangal|Galangal|গ্যালাঙ্গাল|vegetables||thai ginger,kha|71,1.2,15,0.6,2,1.7,14
!kaffir_lime_leaf|Kaffir lime leaves|Kaffir lime pata|কাফির লাইম পাতা|vegetables|pw=0.5|lime leaves,makrut lime leaf|40,1,8,0.5,4,0,5
thai_basil|Thai basil|Thai basil|থাই বেসিল|vegetables||holy basil,tulsi pata|23,3.2,2.7,0.6,1.6,0.3,4
dill|Dill|Shulfa|শুলফা|vegetables||dill leaves,shulpha,suva|43,3.5,7,1.1,2.1,0,61
rocket|Rocket leaves|Rocket|রকেট পাতা|vegetables||arugula,roquette|25,2.6,3.7,0.7,1.6,2.1,27
iceberg|Iceberg lettuce|Iceberg|আইসবার্গ লেটুস|vegetables|pw=500|iceberg lettuce|14,0.9,3,0.1,1.2,2,10
pat_shak|Jute leaves|Pat shak|পাট শাক|vegetables||paat shak,jute leaf,mulukhiyah|34,4.7,5.8,0.3,2,0,8
shorisha_shak|Mustard greens|Shorisha shak|সরিষা শাক|vegetables||mustard leaves,sarson saag|27,2.9,4.7,0.4,3.2,1.3,20
!methi_shak|Fenugreek leaves|Methi shak|মেথি শাক|vegetables||fresh methi,methi leaves|49,4.4,6,0.9,1.1,0,76
helencha|Helencha greens|Helencha shak|হেলেঞ্চা শাক|vegetables||helencha,hinche|30,3,4,0.5,2,0,30
bathua|Bathua greens|Bathua shak|বথুয়া শাক|vegetables||chandan bathua,goosefoot|43,4.2,7.3,0.8,4,0,43
sajna_pata|Drumstick leaves|Sajna pata|সজনে পাতা|vegetables||moringa leaves,shojne pata|64,9.4,8.3,1.4,2,0,9
!kumra_ful|Pumpkin flower|Kumra ful|কুমড়া ফুল|vegetables|pw=10|pumpkin flowers,kumro phool|15,1,3.3,0.1,0.5,0,5
kumra_shak|Pumpkin leaves|Kumra shak|কুমড়া শাক|vegetables||pumpkin leaf,kumro pata|19,3.2,2.3,0.4,0,0,11
olkopi|Kohlrabi|Olkopi|ওলকপি|vegetables|pw=250|kohlrabi,ol kopi|27,1.7,6.2,0.1,3.6,2.6,20
mete_alu|Yam|Mete alu|মেটে আলু|vegetables||yam,gach alu|118,1.5,27.9,0.2,4.1,0.5,9
!mankochu|Giant taro|Mankochu|মানকচু|vegetables||man kochu,arum|112,1.5,26.5,0.2,4.1,0.4,11
!ol|Elephant foot yam|Ol|ওল|vegetables||ol kochu,elephant yam,jimikand|118,1.5,27.9,0.2,4.1,0.5,9
kochur_mukhi|Taro corms|Kochur mukhi|কচুর মুখী|vegetables||mukhi kochu,arbi|112,1.5,26.5,0.2,4.1,0.4,11
shaluk|Lotus root|Shaluk|শালুক|vegetables||lotus stem,kamal kakdi|74,2.6,17,0.1,4.9,0,40
paniphol|Water chestnut|Paniphol|পানিফল|vegetables|pw=15|singhara,water chestnuts|97,1.4,23.9,0.1,3,4.8,14
bamboo_shoot|Bamboo shoot|Bamboo shoot|বাঁশের কোড়ল|vegetables||banshkorol,bamboo shoots|27,2.6,5.2,0.3,2.2,3,4
telakucha|Ivy gourd|Telakucha|তেলাকুচা|vegetables|pw=12|tindora,kundru,ivy gourd|18,1.2,3.1,0.1,1.6,0,5
!kathal|Ripe jackfruit|Kathal|কাঁঠাল|vegetables|e=35|jackfruit,paka kathal|95,1.7,23.3,0.6,1.5,19,2
button_mushroom|Button mushroom|Button mushroom|বাটন মাশরুম|vegetables|pw=12|white mushroom,champignon|22,3.1,3.3,0.3,1,2,5
oyster_mushroom|Oyster mushroom|Oyster mushroom|অয়েস্টার মাশরুম|vegetables||oyster mushrooms|33,3.3,6.1,0.4,2.3,1.1,18
shiitake|Shiitake mushroom|Shiitake|শিতাকে মাশরুম|vegetables|pw=15|shitake,dried shiitake|34,2.2,6.8,0.5,2.5,2.4,9
avocado|Avocado|Avocado|অ্যাভোকাডো|vegetables|pw=200,e=74|avocados,butter fruit|160,2,8.5,14.7,6.7,0.7,7
strawberry|Strawberry|Strawberry|স্ট্রবেরি|vegetables|pw=12|strawberries|32,0.7,7.7,0.3,2,4.9,1
blueberry|Blueberry|Blueberry|ব্লুবেরি|vegetables||blueberries|57,0.7,14.5,0.3,2.4,10,1
!cherry|Cherry|Cherry|চেরি|vegetables|pw=8|cherries|63,1.1,16,0.2,2.1,12.8,0
!komola|Orange|Komola|কমলা|vegetables|pw=150,e=73|orange,oranges,komla|47,0.9,11.8,0.1,2.4,9.4,0
malta|Malta orange|Malta|মাল্টা|vegetables|pw=180,e=70|malta lebu,sweet orange|47,0.9,11.8,0.1,2.4,9.4,0
!kagoji_lebu|Lime|Kagoji lebu|কাগজি লেবু|vegetables|pw=45|lime,limes,kagzi lebu|30,0.7,10.5,0.2,2.8,1.7,2
jara_lebu|Citron|Jara lebu|জারা লেবু|vegetables|pw=400|citron,jora lebu|29,1.1,9.3,0.3,2.8,2.5,2
!angur|Grapes|Angur|আঙুর|vegetables||grape,grapes,green grapes,black grapes|69,0.7,18.1,0.2,0.9,15.5,2
!tormuj|Watermelon|Tormuj|তরমুজ|vegetables|e=55|watermelon,tarmuj|30,0.6,7.6,0.2,0.4,6.2,1
bangi|Melon|Bangi|বাঙ্গি|vegetables|e=60|melon,muskmelon,cantaloupe|34,0.8,8.2,0.2,0.9,7.9,16
!peyara|Guava|Peyara|পেয়ারা|vegetables|pw=150|guava,guavas|68,2.6,14.3,1,5.4,8.9,2
dalim|Pomegranate|Dalim|ডালিম|vegetables|pw=250,e=55|pomegranate,bedana,anar|83,1.7,18.7,1.2,4,13.7,3
!lichu|Lychee|Lichu|লিচু|vegetables|pw=20,e=65|lychee,litchi,lichi|66,0.8,16.5,0.4,1.3,15.2,1
nashpati|Pear|Nashpati|নাশপাতি|vegetables|pw=180|pear,pears|57,0.4,15.2,0.1,3.1,9.8,1
peach|Peach|Peach|পীচ|vegetables|pw=150|peaches|39,0.9,9.5,0.3,1.5,8.4,0
kiwi|Kiwi|Kiwi|কিউই|vegetables|pw=75|kiwifruit,kiwi fruit|61,1.1,14.7,0.5,3,9,3
dragon_fruit|Dragon fruit|Dragon fruit|ড্রাগন ফল|vegetables|pw=350|pitaya,dragonfruit|60,1.2,13,0,3,8,0
green_apple|Green apple|Sobuj apple|সবুজ আপেল|vegetables|pw=180|granny smith|58,0.4,13.6,0.2,2.8,9.6,1
!dab|Green coconut water|Dab|ডাব|vegetables|d=1|daber pani,coconut water,tender coconut|19,0.7,3.7,0.2,1.1,2.6,105
boroi|Jujube|Boroi|বরই|vegetables|pw=15|kul,jujube|79,1.2,20.2,0.2,0,0,3
kamranga|Star fruit|Kamranga|কামরাঙা|vegetables|pw=90|carambola,starfruit|31,1,6.7,0.3,2.8,4,2
!amra|Hog plum|Amra|আমড়া|vegetables|pw=40|hog plum,ambarella|46,0.6,11,0.2,1.5,0,2
bel|Wood apple|Bel|বেল|vegetables|e=50|bael,stone apple|137,1.8,31.8,0.3,2.9,0,7
sofeda|Sapodilla|Sofeda|সফেদা|vegetables|pw=100|sapota,chikoo|83,0.4,20,1.1,5.3,0,12
ata|Custard apple|Ata|আতা|vegetables|pw=200,e=55|sugar apple,sitaphal|101,1.7,25.2,0.6,2.4,0,4
kalojam|Black plum|Kalojam|কালোজাম|vegetables|pw=6|jamun,java plum|62,0.7,15.6,0.2,0.6,0,14
dumur|Fig|Dumur|ডুমুর|vegetables|pw=50|fig,figs,dried fig,anjeer|74,0.8,19.2,0.3,2.9,16.3,1
prune|Prunes|Prune|প্রুন|grocery|pw=9|dried plum,prunes|240,2.2,63.9,0.4,7.1,38.1,2
dried_apricot|Dried apricot|Dried apricot|শুকনো খোবানি|grocery|pw=8|apricot,khubani,khobani|241,3.4,62.6,0.5,7.3,53.4,10
dried_cranberry|Dried cranberries|Cranberry|ক্র্যানবেরি|grocery||cranberries,craisins|308,0.2,82.4,1.1,5.3,65,3
oats|Oats|Oats|ওটস|grocery|cup=80|rolled oats,oatmeal,quaker oats|389,16.9,66.3,6.9,10.6,0,2
quinoa|Quinoa|Quinoa|কিনোয়া|grocery|cup=170|kinwa|368,14.1,64.2,6.1,7,0,5
cornflakes|Cornflakes|Cornflakes|কর্নফ্লেক্স|grocery|cup=28|corn flakes|357,7.5,84,0.4,3.3,9.5,729
muesli|Muesli|Muesli|মুসলি|grocery|cup=85|granola|340,9.7,66,5.6,7.3,26,200
!basmati|Basmati rice|Basmati chal|বাসমতি চাল|grocery|cup=185|basmati,basmoti|360,8,78,0.6,1.3,0.1,1
!atop_chal|Sunned rice|Atop chal|আতপ চাল|grocery|cup=185|atap chal,atop|360,6.8,79,0.6,1.3,0,1
!kalijira_chal|Kalijira rice|Kalijira chal|কালিজিরা চাল|grocery|cup=185|kalizira chal,kalijira rice|360,7,79,0.6,1.3,0,1
brown_rice|Brown rice|Lal chal|লাল চাল|grocery|cup=190|red rice,brown rice,dheki chal|370,7.9,77.2,2.9,3.5,0.9,7
sticky_rice|Sticky rice|Binni chal|বিন্নি চাল|grocery|cup=190|glutinous rice,binni,sushi rice|370,6.8,81.7,0.6,2.8,0,7
arborio|Arborio rice|Arborio|আরবোরিও চাল|grocery|cup=190|risotto rice|349,6.5,79,0.6,1.4,0,1
pasta|Pasta|Pasta|পাস্তা|grocery|cup=100|spaghetti,penne,fusilli,linguine,fettuccine|371,13,74.7,1.5,3.2,2.7,6
macaroni|Macaroni|Macaroni|ম্যাকারনি|grocery|cup=105|elbow macaroni|371,13,74.7,1.5,3.2,2.7,6
lasagna_sheet|Lasagna sheets|Lasagna|লাজানিয়া শিট|grocery|pw=20|lasagne,lasagna sheet|371,13,74.7,1.5,3.2,2.7,6
rice_noodle|Rice noodles|Rice noodle|রাইস নুডলস|grocery||rice vermicelli,flat rice noodle,pho noodle|364,6,80,0.6,1.6,0.1,182
glass_noodle|Glass noodles|Glass noodle|গ্লাস নুডলস|grocery||cellophane noodles,bean thread|351,0.2,86.1,0.1,0.5,0,10
egg_noodle|Egg noodles|Egg noodle|এগ নুডলস|grocery||chow mein noodles,hakka noodles|384,14.2,71.3,4.4,3.3,1.9,21
ramen|Instant noodles|Instant noodles|ইনস্ট্যান্ট নুডলস|grocery|pw=70|ramen,maggi,cup noodles|436,9,60,17,2.5,2,1160
couscous|Couscous|Couscous|কুসকুস|grocery|cup=175||376,12.8,77.4,0.6,5,0,10
bulgur|Bulgur wheat|Bulgur|বুলগুর|grocery|cup=140|burghul,dalia,broken wheat|342,12.3,75.9,1.3,12.5,0.4,17
tortilla|Tortilla|Tortilla|টরটিয়া|grocery|pw=45|tortillas,wrap,paratha wrap|312,8.3,51.6,8,3.5,2,600
pita|Pita bread|Pita|পিটা রুটি|grocery|pw=60|pita bread,pitta|275,9.1,55.7,1.2,2.2,1.3,536
burger_bun|Burger bun|Burger bun|বার্গার বান|grocery|pw=55|bun,burger buns|279,9.5,49,4.3,2.4,6.4,486
naan|Naan|Naan|নান রুটি|grocery|pw=90|nan,naan bread|291,9.6,50.4,5.7,2.2,3.6,465
brown_bread|Brown bread|Brown bread|ব্রাউন ব্রেড|grocery|pw=28|whole wheat bread,atta bread|252,12.5,42.7,3.5,6,4.4,450
puff_pastry|Puff pastry|Puff pastry|পাফ পেস্ট্রি|grocery||pastry sheet,puff sheet|558,7.4,45.7,38.5,1.5,0.7,253
filo|Filo pastry|Filo|ফিলো পেস্ট্রি|grocery|pw=20|phyllo,fillo|299,7.1,52.6,6,1.9,0.2,483
spring_roll_sheet|Spring roll sheets|Spring roll sheet|স্প্রিং রোল শিট|grocery|pw=12|samosa sheet,samosa patti,spring roll wrapper|291,9,60,1.5,2,0,500
wonton_wrapper|Wonton wrappers|Wonton sheet|ওয়ান্টন শিট|grocery|pw=8|wonton,dumpling wrapper,momo sheet|291,9.8,57.9,1.5,1.8,0,572
rice_paper|Rice paper|Rice paper|রাইস পেপার|grocery|pw=9|rice paper wrapper|331,6,81,0.3,1,0,300
panko|Panko breadcrumbs|Panko|প্যাঙ্কো|grocery|cup=50|panko crumbs|395,12,78,3.5,4,4,300
cornmeal|Cornmeal|Bhutta gura|ভুট্টার আটা|grocery|cup=150|maize flour,polenta,makki atta|362,8.1,76.9,3.6,7.3,0.6,35
almond_flour|Almond flour|Almond flour|আমন্ড ফ্লাওয়ার|grocery|cup=96|almond meal|571,21,21,50,10,4,0
!brown_sugar|Brown sugar|Brown sugar|ব্রাউন সুগার|grocery|tsp=4.6,cup=220|demerara|380,0.1,98.1,0,0,97,28
!icing_sugar|Icing sugar|Icing sugar|আইসিং সুগার|grocery|tsp=2.5,cup=120|powdered sugar,confectioners sugar,caster sugar|389,0,99.8,0,0,97.8,2
palm_sugar|Palm sugar|Talmishri|তালমিছরি|grocery|tsp=4.5|tal misri,coconut sugar,khejur gur|375,0.5,94,0.5,0,90,30
!misri|Rock sugar|Misri|মিছরি|grocery|tsp=4.5|rock candy,mishri|387,0,100,0,0,100,0
maple_syrup|Maple syrup|Maple syrup|ম্যাপল সিরাপ|grocery|tsp=6.6,d=1.32|maple|260,0,67,0.1,0,60,12
golden_syrup|Golden syrup|Golden syrup|গোল্ডেন সিরাপ|grocery|tsp=7,d=1.4|corn syrup,glucose syrup|325,0,81,0,0,80,320
!dark_chocolate|Dark chocolate|Dark chocolate|ডার্ক চকলেট|grocery||chocolate,cooking chocolate,compound chocolate|546,4.9,61,31,7,48,24
milk_chocolate|Milk chocolate|Milk chocolate|মিল্ক চকলেট|grocery||dairy milk|535,7.7,59.4,29.7,3.4,51.5,79
white_chocolate|White chocolate|White chocolate|হোয়াইট চকলেট|grocery||white compound|539,5.9,59.2,32.1,0.2,59,90
choc_chips|Chocolate chips|Chocolate chips|চকলেট চিপস|grocery|cup=170|choco chips|479,4.2,63.9,30,5.9,54.5,11
chocolate_spread|Chocolate spread|Nutella|চকলেট স্প্রেড|grocery|tsp=6|nutella,hazelnut spread|539,6.3,57.5,30.9,3.4,56.3,41
vanilla|Vanilla extract|Vanilla|ভ্যানিলা|grocery|tsp=4.2|vanilla essence,vanilla pod,vanilla bean|288,0.1,12.7,0.1,0,12.7,9
!gelatin|Gelatin|Gelatin|জেলাটিন|grocery|tsp=3|gelatine,jello powder|335,85.6,0,0.1,0,0,196
agar|Agar agar|Agar|আগার আগার|grocery|tsp=2|agar,china grass|306,6.2,80.9,0.3,7.7,0,102
cream_of_tartar|Cream of tartar|Cream of tartar|ক্রিম অফ টারটার|grocery|tsp=3||258,0,61.5,0,0.2,0,52
sprinkles|Sprinkles|Sprinkles|স্প্রিংকলস|grocery|tsp=4|hundreds and thousands,sugar sprinkles|459,1.4,88,10,0,80,40
!evaporated_milk|Evaporated milk|Evaporated milk|ইভাপোরেটেড মিল্ক|dairy|d=1.07|evap milk|134,6.8,10,7.6,0,10,106
!whipping_cream|Whipping cream|Whipping cream|হুইপিং ক্রিম|dairy|d=1|heavy cream,double cream,whipped cream|340,2.8,2.7,36,0,2.9,27
cream_cheese|Cream cheese|Cream cheese|ক্রিম চিজ|dairy|tsp=5|philadelphia|342,6,4.1,34,0,3.2,321
!cheddar|Cheddar cheese|Cheddar|চেডার চিজ|dairy|cup=113|cheddar cheese|403,24.9,1.3,33.1,0,0.5,621
!cheese_slice|Cheese slice|Cheese slice|চিজ স্লাইস|dairy|pw=20|processed cheese,cheese slices,sliced cheese|330,18,7,26,0,4,1500
!paneer|Paneer|Paneer|পনির|dairy||cottage cheese,ponir|265,18.3,1.2,20.8,0,1.2,18
ricotta|Ricotta|Ricotta|রিকোটা|dairy||ricotta cheese|174,11.3,3,13,0,0.3,84
mascarpone|Mascarpone|Mascarpone|মাস্কারপোনে|dairy||mascarpone cheese|429,4.6,4.8,44,0,4,40
datshi|Bhutanese cheese|Datshi|দাতশি চিজ|dairy||datse,bhutan cheese,ema datshi cheese|300,20,3,23,0,1,600
!greek_yogurt|Greek yogurt|Greek yogurt|গ্রিক ইয়োগার্ট|dairy|cup=245|hung curd,strained yogurt|97,9,3.6,5,0,3.2,35
!mishti_doi|Sweet yogurt|Mishti doi|মিষ্টি দই|dairy||mishti dahi,sweet curd|150,4,23,4.5,0,22,50
sour_cream|Sour cream|Sour cream|সাওয়ার ক্রিম|dairy|tsp=5|soured cream,crème fraîche|198,2.4,4.6,19.4,0,3.4,31
ghol|Buttermilk|Ghol|ঘোল|dairy|d=1.03|matha,buttermilk,lassi|40,3.3,4.8,0.9,0,4.8,105
!malai|Milk cream|Malai|মালাই|dairy||dudher shor,shor|340,2.8,3,36,0,3,30
margarine|Margarine|Margarine|মার্জারিন|dairy|tsp=4.7|marjarin|717,0.2,0.7,80.7,0,0,700
ice_cream|Ice cream|Ice cream|আইসক্রিম|dairy|cup=132|vanilla ice cream|207,3.5,23.6,11,0.7,21.2,80
walnut|Walnut|Akhrot|আখরোট|grocery|pw=4|walnuts,akhrot|654,15.2,13.7,65.2,6.7,2.6,2
hazelnut|Hazelnut|Hazelnut|হ্যাজেলনাট|grocery||hazelnuts,filbert|628,15,16.7,60.8,9.7,4.3,0
pine_nut|Pine nuts|Pine nut|পাইন নাট|grocery||chilgoza,pine kernels|673,13.7,13.1,68.4,3.7,3.6,2
macadamia|Macadamia|Macadamia|ম্যাকাডামিয়া|grocery||macadamia nuts|718,7.9,13.8,75.8,8.6,4.6,5
chia|Chia seeds|Chia|চিয়া সিড|grocery|tsp=4|chia seed,tokma|486,16.5,42.1,30.7,34.4,0,16
flax|Flax seeds|Tisi|তিসি|grocery|tsp=3.5|flaxseed,linseed,tishi|534,18.3,28.9,42.2,27.3,1.6,30
sunflower_seed|Sunflower seeds|Sunflower seed|সূর্যমুখী বীজ|grocery|tsp=3|sunflower seeds|584,20.8,20,51.5,8.6,2.6,9
pumpkin_seed|Pumpkin seeds|Kumra bichi|কুমড়ার বিচি|grocery|tsp=3|pepitas,pumpkin seeds|559,30.2,10.7,49,6,1.4,7
black_sesame|Black sesame|Kalo til|কালো তিল|spices|tsp=3|black sesame seeds,kalo teel|573,17.7,23.5,49.7,11.8,0.3,11
!desiccated_coconut|Desiccated coconut|Narkel kuchi (shukna)|শুকনো নারকেল কুচি|grocery|cup=80|coconut powder,dried coconut,coconut flakes|660,6.9,23.7,64.5,16.3,7.4,37
coconut_cream|Coconut cream|Coconut cream|নারকেলের ক্রিম|grocery|d=1|coconut cream|330,3.6,6.7,34.7,2.2,3.3,4
coconut_oil|Coconut oil|Narkel tel|নারকেল তেল|grocery|tsp=4.5,d=0.92|narikel tel|892,0,0,99.1,0,0,0
!sesame_oil|Sesame oil|Til tel|তিলের তেল|grocery|tsp=4.5,d=0.92|til er tel,gingelly oil|884,0,0,100,0,0,0
sunflower_oil|Sunflower oil|Sunflower oil|সূর্যমুখী তেল|grocery|tsp=4.5,d=0.92|sunflower oil|884,0,0,100,0,0,0
rice_bran_oil|Rice bran oil|Rice bran oil|রাইস ব্রান অয়েল|grocery|tsp=4.5,d=0.92|rice bran|884,0,0,100,0,0,0
canola_oil|Canola oil|Canola oil|ক্যানোলা অয়েল|grocery|tsp=4.5,d=0.92|canola,rapeseed oil|884,0,0,100,0,0,0
chili_oil|Chili oil|Chili oil|চিলি অয়েল|grocery|tsp=4.5,d=0.92|chilli oil,la you|800,1,5,88,1,1,50
!rajma|Kidney beans|Rajma|রাজমা|grocery|cup=185|kidney bean,red kidney beans,red beans|333,23.6,60,0.8,24.9,2.2,24
black_bean|Black beans|Black bean|কালো শিম বিচি|grocery|cup=195|black turtle beans|341,21.6,62.4,1.4,15.5,2.1,5
baked_beans|Baked beans|Baked beans|বেকড বিনস|grocery||canned beans,beans in tomato sauce|94,4.8,21,0.4,4.1,8,376
soybean_dry|Dry soybeans|Soybean dana|সয়াবিন দানা|grocery|cup=186|dry soybeans,soy beans,soya bean seeds|446,36.5,30.2,19.9,9.3,7.3,2
soya_chunk|Soya chunks|Soya chunk|সয়া চাঙ্ক|grocery|cup=50|soya bori,nutrela,meal maker,soy chunks|345,52,33,0.5,13,0,20
!arhar_dal|Pigeon pea lentils|Arhar dal|অড়হর ডাল|grocery|cup=200|toor dal,tur dal,arhar|343,21.7,62.8,1.5,15,0,17
masoor_whole|Whole red lentils|Khosha masoor|খোসা মসুর|grocery|cup=190|whole masoor,sabut masoor|352,24.6,63.4,1.1,10.7,2,6
tofu|Tofu|Tofu|টফু|grocery||bean curd,soya paneer|76,8.1,1.9,4.8,0.3,0.6,7
!peanut_butter|Peanut butter|Peanut butter|পিনাট বাটার|grocery|tsp=5.3|peanut paste|588,25.1,20,50.4,6,9.2,459
tahini|Tahini|Tahini|তাহিনি|grocery|tsp=5|sesame paste,til paste|595,17,21.2,53.8,9.3,0.5,115
hummus|Hummus|Hummus|হুমুস|grocery|tsp=5|houmous|166,7.9,14.3,9.6,6,0.3,379
!fish_sauce|Fish sauce|Fish sauce|ফিশ সস|grocery|tsp=6,d=1.2|nam pla|35,5.1,3.6,0,0,3.6,7851
hoisin|Hoisin sauce|Hoisin|হয়সিন সস|grocery|tsp=5.3|hoisin sauce|220,3.3,44.1,3.4,2.8,27.3,1615
worcestershire|Worcestershire sauce|Worcestershire|ওরচেস্টারশায়ার সস|grocery|tsp=5.7,d=1.1|worcester sauce,lea and perrins|78,0,19.5,0,0,10,980
!bbq_sauce|BBQ sauce|BBQ sauce|বারবিকিউ সস|grocery|tsp=6|barbecue sauce|172,0.8,40.8,0.6,0.9,33,1027
sweet_chili_sauce|Sweet chili sauce|Sweet chili sauce|সুইট চিলি সস|grocery|tsp=6|thai sweet chilli|240,0.5,58,0.5,1,50,1300
teriyaki|Teriyaki sauce|Teriyaki|তেরিয়াকি সস|grocery|tsp=6|teriyaki marinade|89,5.9,15.6,0,0.1,14.2,3833
hot_sauce|Hot sauce|Hot sauce|হট সস|grocery|tsp=5|sriracha,tabasco,peri peri sauce|93,1.9,19,0.9,2.2,15,2124
gochujang|Gochujang|Gochujang|গোচুজাং|grocery|tsp=6|korean chili paste,red pepper paste|199,5.7,40,1.6,2.6,22,2600
miso|Miso paste|Miso|মিসো|grocery|tsp=6|miso paste,white miso,red miso|199,12.8,25.4,6,5.4,6.2,3728
mirin|Mirin|Mirin|মিরিন|grocery|tsp=5,d=1.1|sweet rice wine|241,0.2,43,0,0,43,4
rice_vinegar|Rice vinegar|Rice vinegar|রাইস ভিনেগার|grocery|tsp=5,d=1|rice wine vinegar|18,0,0.8,0,0,0,2
apple_cider_vinegar|Apple cider vinegar|Apple cider vinegar|অ্যাপল সাইডার ভিনেগার|grocery|tsp=5,d=1|acv,cider vinegar|21,0,0.9,0,0,0.4,5
balsamic|Balsamic vinegar|Balsamic|বালসামিক ভিনেগার|grocery|tsp=5.3,d=1.06|balsamic vinegar|88,0.5,17,0,0,15,23
!kasundi|Kasundi|Kasundi|কাসুন্দি|grocery|tsp=5|shorshe kasundi,bengali mustard sauce,kashundi|150,6,10,9,4,4,1500
!achar|Pickle|Achar|আচার|grocery|tsp=5|pickle,mango pickle,amer achar|180,1.5,12,14,2,8,1800
gherkin|Gherkins|Gherkin|ঘেরকিন|grocery|pw=15|pickled cucumber,dill pickle|11,0.3,2.4,0.2,1.2,1.3,800
jam|Fruit jam|Jam|জ্যাম|grocery|tsp=7|jam,mixed fruit jam,marmalade|278,0.4,68.9,0.1,1.1,48.5,32
!tomato_paste|Tomato paste|Tomato paste|টমেটো পেস্ট|grocery|tsp=5.3|tomato concentrate|82,4.3,18.9,0.5,4.1,12.2,59
!tomato_puree|Tomato puree|Tomato puree|টমেটো পিউরি|grocery|tsp=5,d=1.05|passata,tomato passata|38,1.7,9,0.2,1.9,4.8,28
!canned_tomato|Canned tomatoes|Canned tomato|টিনের টমেটো|grocery||chopped tomatoes,diced tomatoes,tinned tomatoes|32,1.6,7.3,0.3,1.9,4.4,143
sundried_tomato|Sun-dried tomatoes|Sun-dried tomato|সান-ড্রায়েড টমেটো|grocery||sun dried tomato,sundried tomatoes|258,14.1,55.8,3,12.3,37.6,247
pizza_sauce|Pizza sauce|Pizza sauce|পিজা সস|grocery|tsp=5|pizza sauce|54,2,10,1,2,6,500
pasta_sauce|Pasta sauce|Pasta sauce|পাস্তা সস|grocery|tsp=5|marinara,arrabbiata,spaghetti sauce|50,1.4,8,1.5,1.8,5,420
pesto|Pesto|Pesto|পেস্টো|grocery|tsp=5|basil pesto,pesto sauce|418,5,6,42,1.5,1,800
salsa|Salsa|Salsa|সালসা|grocery|tsp=5|tomato salsa,pico de gallo|36,1.5,7,0.2,1.9,4,700
curry_paste|Thai curry paste|Curry paste|থাই কারি পেস্ট|grocery|tsp=5|red curry paste,green curry paste,tom yum paste|120,2.5,12,7,3,4,4000
nori|Nori sheets|Nori|নরি|grocery|pw=3|seaweed sheet,laver|35,5.8,5.1,0.3,0.3,0.5,48
wasabi|Wasabi|Wasabi|ওয়াসাবি|grocery|tsp=5|wasabi paste|292,2.2,46,10.9,6.1,0,3200
kimchi|Kimchi|Kimchi|কিমচি|grocery||kimchee|15,1.1,2.4,0.5,1.6,1.1,498
stock_cube|Stock cube|Stock cube|স্টক কিউব|grocery|pw=10|maggi cube,chicken cube,bouillon cube,knorr cube,chicken powder,stock powder|267,16.7,18,13.9,0,8,23875
rooh_afza|Rooh Afza|Rooh afza|রুহ আফজা|grocery|tsp=7,d=1.3|ruh afza,sharbat syrup|330,0,82,0,0,80,10
pink_salt|Pink salt|Pink salt|পিংক সল্ট|spices|tsp=5.7|himalayan salt,rock salt,sendha namak|0,0,0,0,0,0,38000
sea_salt|Sea salt|Sea salt|সি সল্ট|spices|tsp=5|flaky salt,kosher salt|0,0,0,0,0,0,38000
!boro_elach|Black cardamom|Boro elach|বড় এলাচ|spices|pw=2|black elaichi,badi elaichi,kalo elach|311,10.8,68.5,6.7,28,0,18
!white_pepper|White pepper|Shada golmorich|সাদা গোলমরিচ|spices|tsp=2.4|white pepper powder,shada morich|296,10.4,68.6,2.1,26.2,0.6,5
!chili_flakes|Chili flakes|Chili flakes|চিলি ফ্লেক্স|spices|tsp=1.8|red pepper flakes,crushed chili|314,12,56,17,27,10,30
!kashmiri_chili|Kashmiri chili powder|Kashmiri morich|কাশ্মীরি মরিচ গুঁড়া|spices|tsp=2.7|kashmiri mirch,kashmiri lal mirch|282,13.5,49.7,14.3,34.8,7,2867
!cayenne|Cayenne pepper|Cayenne|কেয়েন পেপার|spices|tsp=1.8|cayenne pepper|318,12,56.6,17.3,27.2,10.3,30
smoked_paprika|Smoked paprika|Smoked paprika|স্মোকড পাপরিকা|spices|tsp=2.3|pimenton|282,14.1,54,12.9,34.9,10.3,68
!garlic_powder|Garlic powder|Roshun gura|রসুন গুঁড়া|spices|tsp=3.1|dried garlic,garlic granules|331,16.6,72.7,0.7,9,2.4,60
onion_powder|Onion powder|Peyaj gura|পেঁয়াজ গুঁড়া|spices|tsp=2.4|dried onion|341,10.4,79.1,1,15.2,6.6,73
!ginger_powder|Ginger powder|Shukna ada gura|শুকনো আদা গুঁড়া|spices|tsp=1.8|dry ginger,soth,sonth|335,9,71.6,4.2,14.1,3.4,27
!kasuri_methi|Dried fenugreek leaves|Kasuri methi|কসুরি মেথি|spices|tsp=1|kasoori methi,dried methi|323,23,58,6.4,24.6,0,67
dried_mint|Dried mint|Shukna pudina|শুকনো পুদিনা|spices|tsp=0.5|mint powder|285,19.9,52,6,29.8,0,344
!amchur|Mango powder|Amchur|আমচুর|spices|tsp=2.2|dry mango powder,amchoor|319,2.5,77,2,12,30,50
chaat_masala|Chaat masala|Chaat masala|চাট মসলা|spices|tsp=2.5|chat masala|250,10,45,5,15,2,12000
biryani_masala|Biryani masala|Biryani masala|বিরিয়ানি মসলা|spices|tsp=2.5|biriyani masala,kacchi masala,tehari masala|330,12,50,12,25,2,1500
meat_masala|Meat masala|Mangsher masala|মাংসের মসলা|spices|tsp=2.5|beef masala,mutton masala,chicken masala,gorur mangsher masala|330,12,50,12,25,2,1500
tandoori_masala|Tandoori masala|Tandoori masala|তন্দুরি মসলা|spices|tsp=2.5|tikka masala powder|330,12,50,12,25,2,3000
curry_powder|Curry powder|Curry powder|কারি পাউডার|spices|tsp=2|curry masala,madras curry powder|325,14.3,58.2,14,53.2,2.8,52
five_spice|Five-spice powder|Five spice|ফাইভ স্পাইস|spices|tsp=2|chinese five spice|350,10,60,10,30,2,50
sichuan_pepper|Sichuan pepper|Sichuan pepper|সিচুয়ান পেপার|spices|tsp=1.5|szechuan pepper|330,11,66,9,25,0,30
allspice|Allspice|Allspice|অলস্পাইস|spices|tsp=1.9|pimento|263,6.1,72.1,8.7,21.6,0,77
!radhuni|Radhuni|Radhuni|রাঁধুনি|spices|tsp=2.5|wild celery seed,randhuni,ajmod|392,18.1,41.4,25.3,11.8,0.7,160
chui_jhal|Chui jhal|Chui jhal|চুইঝাল|spices||chuijhal,choi jhal,chui,piper chaba|300,10,60,3,30,0,30
!pipul|Long pepper|Pipul|পিপুল|spices|tsp=2|pippali,long pepper|300,10,65,3,30,0,30
joyotri|Mace|Joyotri|জয়িত্রী|spices|tsp=1.7|javitri,mace|475,6.7,50.5,32.4,20.2,0,80
jayfol|Nutmeg|Jayfol|জায়ফল|spices|tsp=2.2|nutmeg,jaiphal|525,5.8,49.3,36.3,20.8,3,16
mustard_powder|Mustard powder|Shorisha gura|সরিষা গুঁড়া|spices|tsp=2.6|dry mustard,yellow mustard powder|508,26,28,36,12,6.8,13
celery_seed|Celery seed|Celery seed|সেলারি বীজ|spices|tsp=2|celery seeds|392,18.1,41.4,25.3,11.8,0.7,160
italian_seasoning|Italian seasoning|Italian seasoning|ইতালিয়ান সিজনিং|spices|tsp=1|pizza seasoning,dried herbs|265,9,64,4,40,4,50
zaatar|Za'atar|Zaatar|জাতার|spices|tsp=1.5|zatar,zahtar|300,10,50,10,30,2,300
peri_peri|Peri peri seasoning|Peri peri|পেরি পেরি|spices|tsp=2|piri piri,peri peri powder|280,10,50,8,25,5,6000
dried_basil|Dried basil|Shukna basil|শুকনো বেসিল|spices|tsp=0.7|dried basil|233,23,47.8,4.1,37.7,1.7,76
dried_parsley|Dried parsley|Shukna parsley|শুকনো পার্সলে|spices|tsp=0.5|parsley flakes|292,26.6,50.6,5.5,26.7,7.3,452
cooking_wine|Cooking wine|Cooking wine|কুকিং ওয়াইন|grocery|tsp=5,d=1|shaoxing wine,rice wine,chinese cooking wine|130,0.5,5,0,0,1,1200
soda_water|Soda water|Soda water|সোডা ওয়াটার|other|d=1|club soda,sparkling water|0,0,0,0,0,0,21
ice|Ice|Borof|বরফ|other|d=0.92|ice cubes,borf|0,0,0,0,0,0,0
`;
