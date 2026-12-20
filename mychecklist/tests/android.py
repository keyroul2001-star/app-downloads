import subprocess as sp, re, time, xml.etree.ElementTree as ET
package='my.kai.mychecklist'
def adb(*a):
    return sp.check_output(['adb', *map(str,a)],timeout=25).decode(errors='replace').strip()
snapshot=None
def invalidate():
    global snapshot
    snapshot=None
def launch():
    invalidate()
    status=adb('shell','am','start','-W','-n',package+'/.MainActivity')
    print(status)
    assert 'Status: ok' in status
    time.sleep(3)
def tree():
    global snapshot
    if snapshot is not None:
        return snapshot
    # Android can return "null root" and a zero exit code while the foreground
    # window is changing. Never parse ADB error text or reuse a stale dump.
    path='/data/local/tmp/checklist.xml'
    issue='no focused window'
    for attempt in range(8):
        try:
            adb('shell','rm','-f',path)
            adb('shell','uiautomator','dump',path)
            raw=adb('exec-out','cat',path)
            root=ET.fromstring(raw)
            if root.tag!='hierarchy' or root.find('node') is None:
                raise ValueError('No UI hierarchy')
        except (sp.SubprocessError, ET.ParseError, ValueError) as error:
            issue=str(error)
            print('Window not ready',attempt+1,issue)
            time.sleep(1)
            continue
        with open('build/ui.xml','w') as fp:
            fp.write(raw)
        control=root.find(".//node[@resource-id='android:id/aerr_close']")
        if control is not None:
            if 'Pixel Launcher' not in raw or attempt>=3:
                raise AssertionError('Unexpected system error dialog')
            print('Dismissing emulator launcher warning')
            tap(control)
            continue
        snapshot=root
        return root
    raise AssertionError('Could not inspect Android UI: '+issue)
def checkbox(n):
    # WebView may expose an ARIA checkbox by widget class only.
    return n.get('class')=='android.widget.CheckBox' or n.get('checkable')=='true'
def find(label,check=False,*,fold=False):
    for _ in range(5):
        t=tree()
        for n in t.iter('node'):
            text=n.get('text','')+' '+n.get('content-desc','')
            matches=label.casefold() in text.casefold() if fold else label in text
            if matches and (not check or checkbox(n)):
                print('Found',label,n.get('checked'),n.get('bounds'))
                return n
        invalidate()
        time.sleep(1)
    raise AssertionError('Missing '+label)
def tap(n):
    invalidate()
    x,y,u,v=map(int,re.findall(r'\d+',n.get('bounds')))
    adb('shell','input','tap',(x+u)//2,(y+v)//2)
    time.sleep(0.5)


def check_install(*,legacy=False):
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
    if not any(n.get('class')=='android.widget.CheckBox' for n in t.iter('node')):tap(find('1/6'))
    # 'Siap' must include exactly the selected item after the process restart.
    tap(find('Siap'))
    checked=find('MyKad',True)
    assert not any('Surat tawaran' in n.get('text','') for n in tree().iter('node'))
    if not legacy:
        assert checked.get('checked')=='true' or 'sudah siap' in (checked.get('text','')+' '+checked.get('content-desc','')).lower(),checked.attrib
        find('17%')
    tap(checked)
    find('0/6')
    find('Belum ada barang siap')
    tap(find('Semua'))
    assert find('MyKad',True).get('checked')=='false'
    print('PASS: launch / template / tick / SQLite persistence after force-stop')


if __name__=='__main__':
    import sys
    check_install(legacy='--legacy' in sys.argv)
