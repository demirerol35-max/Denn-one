import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const android = 'android/app/src/main/java/com/deenone/prayers/';
const native = read(android+'MainActivity.kt');
const web = read('android-reminders.js');

test('existing Android sound controls have a real native command and a capability response',()=>{
  assert.match(web,/send\('testNotification'\)/);
  assert.match(web,/send\('soundSettings'\)/);
  assert.match(native,/"testNotification"\s*->\s*PrayerNotificationDiagnostics\.sendTest\(this\)/);
  assert.match(native,/"soundSettings"\s*->\s*PrayerNotificationDiagnostics\.openSettings\(this\)/);
  assert.match(native,/\.put\("soundControlsAvailable", true\)/);
  assert.match(native,/\.put\("sound", PrayerNotificationDiagnostics\.soundState\(this\)\)/);
});

test('native diagnostics expose the four fields consumed by the Android screen',()=>{
  const diagnostic=read(android+'PrayerNotificationDiagnostics.kt');
  for(const field of ['channelSoundEnabled','ringerMode','notificationVolume','doNotDisturb']){
    assert.ok(web.includes(field));
    assert.ok(diagnostic.includes('put("'+field+'"'),field);
  }
  assert.match(diagnostic,/getNotificationChannel\(PrayerAlarms\.CHANNEL\)/);
  assert.match(diagnostic,/AudioManager\.STREAM_NOTIFICATION/);
  assert.match(diagnostic,/Settings\.ACTION_CHANNEL_NOTIFICATION_SETTINGS/);
});

test('ordinary sound test is not a request to enable or play full Adhan',()=>{
  const diagnostic=read(android+'PrayerNotificationDiagnostics.kt');
  const body=diagnostic.split('fun sendTest(')[1]?.split('fun openSettings(')[0];
  assert.ok(body);
  assert.match(body,/PrayerAlarms\.notificationsAllowed\(context\)/);
  assert.match(body,/\.notify\(TEST_NOTIFICATION_ID, notification\)/);
  assert.doesNotMatch(body,/setEnabled|scheduleDay|scheduleWeek|startForegroundService|AdhanPlaybackService/);
});

test('actual delivery selects the configured channel, not the ordinary test channel',()=>{
  const alarm=read(android+'PrayerAlarms.kt');
  const receiver=alarm.split('class PrayerAlarmReceiver')[1];
  assert.match(receiver,/val mode = PrayerReminderMode\.mode\(context, prayer\)/);
  assert.match(receiver,/if \(mode == 4\) return/);
  assert.match(receiver,/notificationsAllowed\(context, mode\)/);
  assert.match(receiver,/if \(!PrayerAlarms\.notifyPrayer\(context, prayer, mode\)\) return/);
  assert.match(alarm,/val channel = PrayerReminderMode\.channelId\(mode\) \?: return false/);
  assert.match(alarm,/NotificationChannel\(PrayerReminderMode\.VIBRATION_CHANNEL,/);
  assert.match(native,/\.put\("delivery", PrayerNotificationDiagnostics\.deliveryState\(this\)\)/);
  assert.match(web,/const rawDelivery=data\?\.delivery/);
});
