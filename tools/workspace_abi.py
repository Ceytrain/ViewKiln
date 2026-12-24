"""Record target sizeof in slice order straight from C. No target execution."""
from pathlib import Path
import subprocess as sp, re, json, sys, os
root = Path(__file__).resolve().parents[1]
src = (root/'runtime/src/workspace/vk_workspace.c').read_text(encoding='utf8')
fields = re.findall(r'vk_ws_step\(base, &cursor, (?:plan->)?(\w+), sizeof\((\w+)\)',src)
assert fields and fields[-1][0]=='state_capacity'
data = []
for name,typ in fields:
    data.append(dict(name='asset_capacity' if name=='asset_ov_cap' else name, type=typ))
for key,cmd in [('armM7',['arm-none-eabi-gcc','-mcpu=cortex-m7','-mthumb','-mfloat-abi=soft']),
                ('win64',['gcc','-m64'])]:
    code = '#include "viewkiln/workspace/vk_app.h"\nunsigned int sizes[] = {' + ','.join(
        'sizeof('+row['type']+')' for row in data) + '};'
    asm = sp.check_output(cmd+['-DVK_ENABLE_SERIES=1','-Iruntime/include', '-Iruntime','-x','c','-S','-o','-','-'],
                          cwd=root,input=code,text=True)
    sizes = re.findall(r'\.(?:word|long)\s+(\d+)',asm.split('sizes:')[-1])
    assert len(sizes)==len(data),asm
    for row,size in zip(data,sizes):
        row[key] = int(size)
# Keep cross builds optional. Never infer a new Xtensa layout from ARM.
p = root/'protocol/schemas/workspace-layout.json'
old = {r['name']: r for r in json.loads(p.read_bytes())}
if os.getenv('VK_XTENSA_CC'):
    asm = sp.check_output([os.environ['VK_XTENSA_CC'],'-DVK_ENABLE_SERIES=1','-Iruntime/include', '-Iruntime',
                           '-x','c','-S','-o','-','-'],cwd=root,input=code,text=True)
    sizes = re.findall(r'\.(?:word|long)\s+(\d+)',asm.split('sizes:')[-1])
    assert len(sizes)==len(data)
    for row,size in zip(data,sizes):
        row['xtensa32'] = int(size)
else:
    for row in data:
        assert old[row['name']]['type']==row['type']
        row['xtensa32'] = old[row['name']]['xtensa32']
text = json.dumps(data,indent=2)+'\n'
if '--write' in sys.argv:
    p.write_bytes(text.encode())
elif p.read_text()!=text:
    sys.exit('Stale workspace layout, run tools/workspace_abi.py --write')
print('Verified',len(data),'workspace types')
