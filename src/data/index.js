import morning from './morning.json';
import evening from './evening.json';
import sleep from './sleep.json';
import afterPrayer from './other_after_prayer.json';
import prayer from './other_prayer.json';
import wakingUp from './other_waking_up.json';
import wuduMosque from './other_wudu_mosque.json';
import home from './other_home.json';
import foodClothing from './other_food_clothing.json';
import travelMarket from './other_travel_market.json';
import adhanAnimals from './other_adhan_animals.json';
import weatherCrescent from './other_weather_crescent.json';
import sneezeSalamIllness from './other_sneeze_salam_illness.json';
import distressCalamity from './other_distress_calamity.json';
import gatheringIstikhara from './other_gathering_istikhara.json';
import taawudh from './other_taawudh.json';
import baqiyatSalihat from './other_baqiyat.json';

const adhkarData = [
  ...morning,
  ...evening,
  ...sleep,
  ...afterPrayer,
  ...prayer,
  ...wakingUp,
  ...wuduMosque,
  ...home,
  ...foodClothing,
  ...travelMarket,
  ...adhanAnimals,
  ...weatherCrescent,
  ...sneezeSalamIllness,
  ...distressCalamity,
  ...gatheringIstikhara,
  ...taawudh,
  ...baqiyatSalihat,
];

export default adhkarData;
