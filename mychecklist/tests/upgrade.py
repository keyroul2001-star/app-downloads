"""Install an actual newer signed APK over a populated test installation."""
import sys,subprocess as sp,re,time
from android import adb, launch, find, tap, tree, checkbox, package, check_install, invalidate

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

# Exercise the native WebView on the upgraded, offline list. The label
# beside the first checkbox opens the editor even if Android merges text.
def bounds(n):
    return list(map(int,re.findall(r'\d+',n.get('bounds'))))
def press(x,y):
    invalidate()
    adb('shell','input','tap',x,y)
    time.sleep(0.6)
def visible(label):
    for n in tree().iter('node'):
        if label in (n.get('text','')+' '+n.get('content-desc','')):
            x,y,u,v=bounds(n)
            if u>x and v>y:
                return n

x,y,u,v=bounds(find('MyKad',True))
width,height=map(int,adb('shell','wm','size').split()[-1].split('x'))
press(width//2,(y+v)//2)
find('Sunting barang')
tap(find('Dokumen',fold=True))
find('Pilih kategori')
find('144')
tap(find('Kad pengenalan',fold=True))
find('Sunting barang')
find('Kad pengenalan',fold=True)
for _ in range(3):
    save=visible('Simpan perubahan')
    if save is not None:
        break
    adb('shell','input','swipe',width//2,height*7//10,width//2,height*4//10,420)
    invalidate()
    time.sleep(0.6)
tap(find('Simpan perubahan'))
find('Kad pengenalan',fold=True)
find('2/6')
adb('shell','am','force-stop',package)
launch()
# A forced stop can reopen the folder overview. Open the populated folder
# before checking the group header, as in the post-upgrade check above.
find('2/6')
if not any(checkbox(n) for n in tree().iter('node')):
    tap(find('2/6'))
find('Kad pengenalan',fold=True)
find('2/6')
checked=find('MyKad',True)
assert checked.get('checked')=='true' or 'sudah siap' in (checked.get('text','')+' '+checked.get('content-desc','')).lower(),checked.attrib
print('PASS: changed a category from 144 choices offline and kept the tick and category across a cold start')
