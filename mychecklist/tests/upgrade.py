"""Install an actual newer signed APK over a populated test installation."""
import sys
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
    assert find(label,True).get('checked')==expected,label
find('Kemeja putih')
find('Baki 4')
print('PASS: Android in-place upgrade, retained mixed checks and counts')
