import subprocess as sp, re, time, xml.etree.ElementTree as ET
package='my.kai.mychecklist'
def adb(*a):
    return sp.check_output(['adb', *map(str,a)],timeout=25).decode(errors='replace').strip()
def launch():
    print(adb('shell','am','start','-W','-n',package+'/.MainActivity'))
    time.sleep(3)
def tree(attempt=0):
    adb('shell','uiautomator','dump','/sdcard/checklist.xml')
    raw=adb('exec-out','cat','/sdcard/checklist.xml')
    open('build/ui.xml','w').write(raw)
    root=ET.fromstring(raw)
    if 'Pixel Launcher' in raw and "isn" in raw and "responding" in raw and attempt<2:
        # A slow initial boot can leave the stock launcher warning over the app.
        control=root.find(".//node[@resource-id='android:id/aerr_close']")
        if control is not None:
            print("Dismissing emulator launcher warning")
            tap(control)
            return tree(attempt+1)
    return root
def find(label,check=False):
    for _ in range(5):
        t=tree()
        for n in t.iter('node'):
            if label in (n.get('text','')+' '+n.get('content-desc','')) and (not check or n.get('checkable')=='true'):
                print('Found',label,n.get('checked'),n.get('bounds'))
                return n
        time.sleep(1)
    raise AssertionError('Missing '+label)
def tap(n):
    x,y,u,v=map(int,re.findall(r'\d+',n.get('bounds')))
    adb('shell','input','tap',(x+u)//2,(y+v)//2)
    time.sleep(1)
launch()
find('Folder saya')
tap(find('Guna templat'))
find('0/6')
tap(find('MyKad',True))
find('1/6')
adb('shell','am','force-stop',package)
launch()
find('1/6')
t=tree()
if not any(n.get('checkable')=='true' for n in t.iter('node')):tap(find('1/6'))
assert find('MyKad',True).get('checked')=='true'
print('PASS: launch / template / tick / SQLite persistence after force-stop')

