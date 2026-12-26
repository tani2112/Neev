"""Compact glTF writer for our fixed-axis site meshes. KHR_mesh_quantization,
Y up, dimensions in millimetres. All geometry and surface recipes authored here.
"""
import json,struct,array
def glb(path,buffers,mats):
    binary=bytearray()
    doc=dict(asset=dict(version='2.0',generator='Neev courtyard'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
    def accessor(values,kind,count,dim,typ,vert=True):
        while len(binary)%4:binary.append(0)
        packed=array.array(kind,values).tobytes()
        view=dict(buffer=0,byteOffset=len(binary),byteLength=len(packed),target=34962 if vert else 34963)
        if dim==3:view['byteStride']=8
        doc['bufferViews'].append(view)
        binary.extend(packed)
        entry=dict(bufferView=len(doc['bufferViews'])-1,componentType=typ,count=count,type={1:'SCALAR',2:'VEC2',3:'VEC3'}[dim])
        if dim==3:
            entry.update(min=[min(values[i::4]) for i in range(3)],max=[max(values[i::4]) for i in range(3)])
        doc['accessors'].append(entry)
        return len(doc['accessors'])-1
    for (name,_),(verts,faces,uvs) in buffers.items():
        if any(max(abs(x),abs(y))>32 for x,y,z in verts): # cap overscan at signed short range
            verts=[(max(-32,min(32,x)),max(-32,min(32,y)),z) for x,y,z in verts]
        indices=[]
        pos=[]
        def append(v):
            x,y,z=v
            pos.extend([round(x*1000),round(z*1000),round(-y*1000),0])
        if not uvs:
            for v in verts:append(v)
        for f in faces:
            if uvs:
                idx=len(pos)//4
                for i in f:append(verts[i])
                f=range(idx,idx+len(f))
            for i in range(2,len(f)):indices.extend([f[0],f[i-1],f[i]])
        n=len(pos)//4
        attr={'POSITION':accessor(pos,'h',n,3,5122)}
        if uvs:attr['TEXCOORD_0']=accessor([a for u,v in uvs for a in (u,1-v)],'f',n,2,5126)
        ix=accessor(indices,'H' if n<65536 else 'I',len(indices),1,5123 if n<65536 else 5125,False)
        inp=mats[name].node_tree.nodes['Principled BSDF'].inputs
        mat=dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=list(inp['Base Color'].default_value),metallicFactor=inp['Metallic'].default_value,roughnessFactor=inp['Roughness'].default_value))
        key=len(doc['nodes'])
        doc['materials'].append(mat)
        doc['meshes'].append(dict(primitives=[dict(attributes=attr,indices=ix,material=key)]))
        doc['nodes'].append(dict(name=name,mesh=key,scale=[.001]*3))
        doc['scenes'][0]['nodes'].append(key)
    while len(binary)%4:binary.append(0)
    doc['buffers']=[dict(byteLength=len(binary))]
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,len(js)+len(binary)+28,len(js),0x4e4f534a)+js+struct.pack('<II',len(binary),0x004e4942)+binary)
