"""Read the public scene graph of V69 and partition the active meshes across episodes.
Usage: python tools/import_v69.py /path/to/LIHUA_World_V69.html (requires numpy)
Coordinates are metres. X east, Y north, Z up. The first patch follows V69's binary layout.
"""
import base64, gzip, json, re, struct, sys, collections, hashlib
from pathlib import Path
import numpy as np

out=Path(__file__).resolve().parents[1]/'assets'
out.mkdir(exist_ok=True)
text=Path(sys.argv[1]).read_text(encoding='utf8')
raw64=base64.b64decode
home=raw64(text.split('const residentialSource="')[1].split('"')[0]).decode()
def extract(src,key):
    return json.JSONDecoder().raw_decode(src.split(key+'=',1)[1])[0]
def jbytes(x):
    return json.dumps(x,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def decompress(data):
    return gzip.decompress(raw64(data))
def unpack(b):
    end=20+struct.unpack_from('<I',b,12)[0]
    return json.loads(b[20:end]),memoryview(b)[end+8:]

meta={k:extract(text,k) for k in ['walkRoutes','walkLabels','phases','journeys','phaseRouteKeys','auditInfo']}
meta['homeRoutes']=extract(home,'homeRoutes')
meta['order']=list(meta['phases'])
for k,v in meta['journeys'].items():
    meta['walkRoutes'].setdefault(k,v.pop('points'))
    meta['walkLabels'].setdefault(k,v['label'])
# V69 has a decimal in one camera table that is legal JS but not JSON.
cams=extract(text,'cameras')['shots']
shots={}
for k,a,label,mode in [('hero','v36_arrival','到站 · 外观','orbit'),('platform','v36_platform','站台 · 看向舱内','look')]:
    c=cams[a];shots[k]=[label,c['position'],c['target'],c['vertical_fov_deg'],mode]
for k,lab,p,t,f in [('forward','舱内 · 正打',[2.2,-.2,1.22],[-3.3,-.2,.92],48),('reverse','舱内 · 反打',[-2.5,-.28,1.4],[1.35,-.68,.98],60),('leg58','前排腿部空间',[.5,.05,1.48],[-2.3,0,.68],60)]:
    shots[k]=[lab,p,t,f,'look']
for k,lab,p,t,f in [('right','车身 · 门侧',[0,10,2.1],[0,0,1],45),('left','车身 · 货仓侧',[0,-10,2.1],[0,0,1],45),('top','车身 · 俯视',[0,-.02,10],[0,0,.6],47),('seat','四座 · 结构核对',[5,-6,6],[0,0,.7],45)]:
    shots[k]=[lab,p,t,f,'orbit']
for k,lab,p,t,f,m in re.findall(r"""add\(['"](\w+)['"],['"]([^'"]+)['"],cvt\((\[.*?\])\),cvt\((\[.*?\])\),(\d+)(?:,['"](\w+)['"])?\)""",text.split('function buildPresets()')[1].split('const groupTitle')[0]):
    if k not in ['museum','trial','shop51','hall51']:
        shots[k]=[lab,*[[float(x) for x in v[1:-1].split(',')] for v in [p,t]],int(f),m or 'orbit']
meta['shots']=shots
meta['episode']=extract(text,'firstEpisode')
(out/'story.json').write_bytes(jbytes(meta))
print('cameras',len(shots),'routes',len(meta['walkRoutes']),'phases',len(meta['order']))
# New parametric geometry takes the place of these exterior assemblies. Keep original
# flight vehicles, gate, shop, floor paths, cabin, rooms, rocket, atrium, roof & gardens.
retire=re.compile(r'^(?:city\d+_|skyline_|near_|distant_|V32_|V33_horizon|V34_near|V35_green|green_\d+_|land54_(shop_)?tree|research55_|hall55_|station5[14]_|station44_shell_support|V40_|campus_research_[AB]_|campus_research_roof)')
base,common=unpack(decompress(text.split("arrival:'")[1].split("'")[0]))
patches=extract(text,'stagePatches')
houses=extract(home,'payload')
catalog={}
def import_set(label,keys):
    geom={};tex={};materials={};instances={};stats={}
    for bit,key in enumerate(keys):
        if label=='rooms':
            j,b=unpack(decompress(houses[key]))
        elif key=='early':
            j,b=base,common
        else:
            j,extra=unpack(decompress(patches[key]))
            b=memoryview(bytes(common[:106893820])+bytes(extra))
        def view(i):
            v=j['bufferViews'][i];start=v.get('byteOffset',0)
            return b[start:start+v['byteLength']]
        def acc(i):
            a=j['accessors'][i]
            assert not j['bufferViews'][a['bufferView']].get('byteStride')
            return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
        texMap={}
        def texture(i):
            if i is None:return -1
            if i not in texMap:
                data=bytes(view(j['images'][j['textures'][i]['source']]['bufferView']))
                texMap[i]=tex.setdefault(data,len(tex))
            return texMap[i]
        def material(i):
            m=j['materials'][i];p=m.get('pbrMetallicRoughness',{})
            val=[m.get('name',''),p.get('baseColorFactor',[1]*4),p.get('metallicFactor',0),p.get('roughnessFactor',.7),texture(p.get('baseColorTexture',{}).get('index')),m.get('emissiveFactor',[0]*3)]
            return materials.setdefault(jbytes(val),len(materials))
        count=collections.Counter()
        def visit(i,parent):
            n=j['nodes'][i]
            assert not ('scale' in n or 'rotation' in n or 'translation' in n)
            m=np.asarray(n.get('matrix',np.eye(4))).reshape(4,4)@parent
            for c in n.get('children',[]):visit(c,m)
            if 'mesh' not in n:return
            name=n.get('name','')
            if label!='rooms' and retire.search(name):return
            for p in j['meshes'][n['mesh']]['primitives']:
                at=p['attributes']
                xyz=acc(at['POSITION']);index=acc(p['indices']).ravel()
                assert len(xyz)<65536 and index.max()<len(xyz)
                uv=acc(at['TEXCOORD_0']) if 'TEXCOORD_0'in at else None
                normal=acc(at['NORMAL']) if 'NORMAL' in at else None
                mat=material(p['material'])
                # Share identical geometry between patches, including UVs.
                token=hashlib.sha256(m.tobytes()+xyz.tobytes()+index.tobytes()+(uv.tobytes() if uv is not None else b'')+(normal.tobytes() if normal is not None else b'')).digest()
                if token not in geom:
                    pos=(xyz@m[:3,:3]+m[3,:3])[:,[0,2,1]]*[1,-1,1]
                    if normal is None:
                        a,c,d=pos[index.reshape(-1,3)].transpose(1,0,2)
                        norm=np.zeros_like(pos)
                        np.add.at(norm,index,np.repeat(np.cross(c-a,d-a),3,axis=0))
                    else:
                        norm=(normal@np.linalg.inv(m[:3,:3]).T)[:,[0,2,1]]*[1,-1,1]
                    norm/=np.maximum(1e-8,np.linalg.norm(norm,axis=1)[:,None])
                    # Store transformed positions as float32, not a decimated proxy.
                    # Planar byte streams keep the raw data relatively compressible.
                    stream=pos.astype('<f4').T.copy().view('u1').reshape(3,-1,4).transpose(0,2,1).tobytes()
                    stream+=np.rint(norm.T*32767).astype('<i2').tobytes()
                    if uv is not None: stream+=uv.astype('<f4').T.copy().view('u1').reshape(2,-1,4).transpose(0,2,1).tobytes()
                    stream+=np.diff(index.astype('<u2'),prepend=np.uint16(0)).astype('<u2').tobytes()
                    geom[token]=(len(geom),len(pos),len(index),int(uv is not None),stream)
                g=geom[token][0]
                sk=(name,g,mat)
                instances[sk]=instances.get(sk,0)|(1<<bit)
                count['parts']+=1
                count['triangles']+=len(index)//3
                if name.startswith(('shop45_','pod_','meeting47_','gallery66_')):count[name.split('_')[0]]+=1
        for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4))
        stats[key]=dict(count)
        print(label,key,dict(count),flush=True)
    header=dict(keys=keys,materials=[json.loads(k) for k in materials],maps=[len(k) for k in tex],geometries=[(a,c,d) for _,a,c,d,_ in geom.values()],nodes=[[*k,v] for k,v in instances.items()])
    js=jbytes(header)
    raw=struct.pack('<I',len(js))+js+b''.join(tex)+b''.join(g[-1] for g in geom.values())
    packed=gzip.compress(raw,compresslevel=6,mtime=0)
    step=480*1024
    files=[]
    for i in range(0,len(packed),step):
        p=out/(label+'.%02d.bin'%(i//step))
        p.write_bytes(packed[i:i+step]);files.append(p.name)
    catalog[label]=dict(files=files,bytes=len(packed),sha256=hashlib.sha256(packed).hexdigest(),stats=stats)
    print(label,len(packed),'bytes',len(files),'files')
import_set('campus',meta['order'])
import_set('rooms',list(houses))
(out/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False)+'\n')
