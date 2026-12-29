"""Every setting that can be saved is still there afterwards. A new one is easily forgotten in one of the two lists."""
import unittest
from test_intelligent_household import planner


class PreferencesKept(unittest.TestCase):
    CHOICES={'progress_mode':'family','household_type':'couple','home_type':'apartment','wall_keyboard':'own','currency':'SEK','units':'us','streak_frequency':'monthly','holiday_region':'DE-BY','recall_region':'','forecast_entity':'weather.home','wall_weather_entity':'weather.home','ai_text_entity':'ai_task.a','ai_image_entity':'ai_task.b','recall_recipient':'alex','wall_photos':'media-source://media_source/local/x'}

    def test_every_switch_and_choice_survives_saving(self):
        blank=planner.preferences({}); lost=[]
        for key,default in blank.items():
            if type(default) is bool: wanted=not default
            elif key in self.CHOICES: wanted=self.CHOICES[key]
            else: self.assertNotIsInstance(default,str,key+' needs a value in CHOICES'); continue
            extra={'holiday_region':'DE-BY'} if key.startswith('holiday_') else {}
            saved=planner.clean_preferences({**blank,**extra,key:wanted}); again=planner.preferences({'settings':saved})
            if saved.get(key)!=wanted or again.get(key)!=wanted: lost.append((key,wanted,saved.get(key),again.get(key)))
        self.assertEqual(lost,[])


if __name__=='__main__': unittest.main()
