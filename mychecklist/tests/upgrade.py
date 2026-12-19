"""Install an actual newer signed APK over a populated test installation."""
import sys,subprocess as sp
from android import adb, launch, find, tap, tree, checkbox, package, check_install

check_install(legacy=True)
# The first launch test unchecks MyKad. Save a non-empty mixed selection.
tap(find('MyKad', True))
tap(find('Kemeja putih', True))
find('2/6')
adb('shell','input','keyevent','KEYCODE_HOME')
adb('shell','am','force-stop',package)
print(adb('install','-r',sys.argv[1]))
launch()
find('2/6')
if not any(checkbox(n) for n in tree().iter('node')):
    tap(find('2/6'))
for label,expected in [('MyKad','true'),('Kemeja putih','true'),('Surat tawaran','false')]:
    item=find(label,True)
    assert (item.get('checked')=='true' or 'sudah siap' in (item.get('text','')+' '+item.get('content-desc','')).lower())==(expected=='true'),item.attrib
find('Kemeja putih')
find('Baki 4')
with open('build/upgrade.png','wb') as screen:
    sp.run(['adb','exec-out','screencap','-p'],stdout=screen,check=True,timeout=15)
find('33%')
print('PASS: Android in-place upgrade, retained mixed checks and counts')
