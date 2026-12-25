# Builds Otto in Blender and renders him. blender -b -P art/otto.py -- <outdir> <mode> [size] [samples]
import bpy, math, sys, random, os
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--')+1:]; OUT, MODE = argv[0], argv[1]; SIZE = int(argv[2]) if len(argv) > 2 else 480; SAMPLES = int(argv[3]) if len(argv) > 3 else 48
HERE = os.path.dirname(os.path.abspath(__file__)); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def srgb(h): v = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]; return [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in v] + [1]
def mat(name, color, rough=.6, sheen=0, coat=0, metal=0, emit=None, image=None, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04
    if emit: b.inputs['Emission Color'].default_value = srgb(emit[0]); b.inputs['Emission Strength'].default_value = emit[1]
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image); m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if trans: # light passing through thin wings
            tr = m.node_tree.nodes.new('ShaderNodeBsdfTranslucent'); mx = m.node_tree.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; out = m.node_tree.nodes['Material Output']; m.node_tree.links.new(t.outputs['Color'], tr.inputs['Color']); m.node_tree.links.new(b.outputs[0], mx.inputs[1]); m.node_tree.links.new(tr.outputs[0], mx.inputs[2]); m.node_tree.links.new(mx.outputs[0], out.inputs[0])
    return m
CREAM = mat('fur', '#fff6e6', .75); BLACK = mat('eye', '#0a0709', .08, coat=1); BOW = mat('bow', '#15161a', .55, sheen=.6); DARK = mat('dark', '#3a2c26', .7); LEG = mat('leg', '#2a211e', .6)
def hair_mat(color='#fff6ea'): # soft and bright: real hair scattering turns white fur grey at this many bounces
    m = bpy.data.materials.new('hair'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; o = N('ShaderNodeOutputMaterial'); d = N('ShaderNodeBsdfDiffuse'); t = N('ShaderNodeBsdfTranslucent'); e = N('ShaderNodeEmission'); mx = N('ShaderNodeMixShader'); ad = N('ShaderNodeAddShader')
    for n in (d, t, e): n.inputs['Color'].default_value = srgb(color)
    e.inputs['Strength'].default_value = .05; mx.inputs[0].default_value = .42; L = nt.links.new; L(d.outputs[0], mx.inputs[1]); L(t.outputs[0], mx.inputs[2]); L(mx.outputs[0], ad.inputs[0]); L(e.outputs[0], ad.inputs[1]); L(ad.outputs[0], o.inputs[0]); return m
COAT = os.environ.get('COAT', '#fffaf2'); HAIR = hair_mat(COAT); RUFF = hair_mat(os.environ.get('RUFFC', '#ffe3ba'))
root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
def link(o, parent=root): o.parent = parent; return o
def ball(name, loc, scale, m, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2, location=loc); o = bpy.context.object; o.name = name; o.scale = scale; bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m); bpy.ops.object.shade_smooth(); return link(o)
def fur(o, count, length, rad=.0042, clump=.35, rough=.03, vg=None, kids=16, seed=1, mat2=None):
    o.data.materials.append(mat2 or HAIR); o.modifiers.new('fur', 'PARTICLE_SYSTEM'); ps = o.particle_systems[-1]; s = ps.settings; print('fur', o.name, flush=True); ps.seed = seed; s.type = 'HAIR'; s.count = count; s.hair_length = length; s.hair_step = 4; s.material = len(o.data.materials); s.child_type = 'INTERPOLATED'; s.child_percent = 2; s.rendered_child_count = kids; s.clump_factor = clump; s.roughness_1 = rough; s.roughness_2 = rough*1.4; s.roughness_endpoint = rough*1.2; s.root_radius = 1; s.tip_radius = .12; s.radius_scale = rad; s.normal_factor = .017; s.tangent_factor = 0; s.effector_weights.gravity = .18; s.use_advanced_hair = True; s.length_random = .45
    if vg: ps.vertex_group_density = vg
    return ps
# y is towards the camera (negative), z is up
body = ball('body', (0, .02, -.62), (.36, .33, .56), CREAM); head = ball('head', (0, -.06, .16), (.45, .40, .39), CREAM); ruff = ball('ruff', (0, -.02, -.20), (.46, .38, .24), CREAM)
eyes = [ball('eye', (x*.205, -.375, .17), (.148, .118, .160), BLACK) for x in (-1, 1)]
def bald(o, holes): # no fur where the eyes and mouth sit
    vg = o.vertex_groups.new(name='d')
    for v in o.data.vertices:
        p = o.matrix_world @ v.co; w = 1
        for (c, r) in holes: d = (p - Vector(c)).length; w = min(w, max(0, min(1, (d-r)/.05)))
        vg.add([v.index], w, 'REPLACE')
    return 'd'
holes = [((-.205, -.39, .17), .175), ((.205, -.39, .17), .175), ((0, -.46, .02), .035)]
FURS = lambda: (fur(head, 3000, .21, vg=bald(head, holes), seed=2), fur(body, 3000, .25, seed=3), fur(ruff, 3200, .42, clump=.55, rough=.05, mat2=RUFF, seed=5))
nose = ball('nose', (0, -.468, .035), (.030, .022, .020), DARK, 24)
lids = []
for x in (-1, 1):
    l = ball('lid', (x*.205, -.372, .17), (.156, .126, .168), mat('lidm', '#f2e2c8', .7)); lids.append(l); l.hide_render = True
# bow tie: two pinched cushions and a knot
bow = bpy.data.objects.new('bow', None); sc.collection.objects.link(bow); link(bow); bow.location = (0, -.47, -.27)
for x in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20); o = bpy.context.object
    for v in o.data.vertices: t = (v.co.x*x+1)/2; k = .28+.95*t; v.co = Vector((v.co.x*.15+x*.155, v.co.y*.055*k, v.co.z*.135*k))
    o.data.materials.append(BOW); bpy.ops.object.shade_smooth(); o.parent = bow
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12); o = bpy.context.object; o.scale = (.045, .05, .055); o.data.materials.append(BOW); bpy.ops.object.shade_smooth(); o.parent = bow
# feathered antennae
def curve(pts, r, m, taper=True, parent=root):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for i, p in enumerate(pts): b = s.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = 1-.75*i/(len(pts)-1) if taper else 1
    o = bpy.data.objects.new('curve', c); sc.collection.objects.link(o); c.materials.append(m); return link(o, parent)
ants = []; ANT = mat('ant', '#c98a4b', .7, sheen=.5)
for x in (-1, 1):
    a = bpy.data.objects.new('ant', None); sc.collection.objects.link(a); link(a); a.location = (x*.15, -.10, .46); ants.append(a)
    path = [Vector((x*(.50*t+.10*t*t), -.10*t, .74*math.sin(t*1.75))) for t in [i/8 for i in range(9)]]; curve(path, .015, ANT, parent=a)
    for i in range(3, 25):
        t = i/24; p = Vector((x*(.50*t+.10*t*t), -.10*t, .74*math.sin(t*1.75))); d = Vector((x*(.50+.2*t), -.1, .74*1.75*math.cos(t*1.75))).normalized(); n = Vector((-d.z, 0, d.x)).normalized(); L = .155*math.sin(t*2.7+.25)+.015
        for k in (-1, 1): q = p+n*k*L+d*L*.75; curve([p, (p+q)/2+d*.012, q], .0062, ANT, parent=a)
for x in (-1, 1): curve([(x*.12, -.08, -1.12), (x*.15, -.14, -1.27), (x*.16, -.26, -1.31)], .019, LEG, parent=root)
# wings: painted sheets with a gentle bow, a fringe, and a little light passing through
wings = []
def wing(kind, x):
    sys.path.insert(0, HERE); from wingpaint import SHAPES; pts = SHAPES[kind]; me = bpy.data.meshes.new(kind); import bmesh; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((p[0], 0, p[1])) for p in pts]); bmesh.ops.triangulate(bm, faces=[f]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(kind, me); sc.collection.objects.link(o); rm = o.modifiers.new('r', 'REMESH'); rm.mode = 'SHARP'
    o.modifiers.remove(rm); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    for _ in range(4): bpy.ops.mesh.subdivide(number_cuts=1, smoothness=0)
    bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: c = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (c.x/2.2+.05, (c.z+1.35)/2.7)
    for v in o.data.vertices: u = v.co.x/2.0; v.co.y = .16*math.sin(u*2.4)-.10*u*u+.035*math.sin(v.co.z*5+u*3)*u; v.co.x *= x
    if x < 0: o.data.flip_normals()
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .014; o.data.materials.append(mat(kind+'m', '#ffffff', .62, sheen=.35, image=os.path.join(OUT, kind+'.png'), trans=.28)); 
    for p in o.data.polygons: p.use_smooth = True
    piv = bpy.data.objects.new('piv', None); sc.collection.objects.link(piv); link(piv); piv.location = (x*.22, .10, -.12 if kind == 'fore' else -.36); o.parent = piv; wings.append((kind, x, piv)); return o
for k in ('hind', 'fore'):
    for x in (-1, 1): wing(k, x)
print('wings done', flush=True); FURS(); print('fur done', flush=True)
def pose(open_, yaw=0, pitch=0, brow=0, lid=False):
    for kind, x, p in wings: a = (1-open_)*1.28*(1 if kind == 'fore' else .84); p.rotation_euler = (0, 0, x*(a - .10)); p.location.y = .10 if kind == 'fore' else .15
    root.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    for i, a in enumerate(ants): a.rotation_euler = (0, math.radians((-1 if i == 0 else 1)*-brow), 0)
    for l in lids: l.hide_render = not lid
# camera and light: a big soft key, a cool rim, a warm fill
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.location = (0, -11.5, -.05); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.lens = 85; cam.data.sensor_width = 36; sc.camera = cam
def area(loc, size, power, color, aim=(0, 0, 0)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = srgb(color)[:3]; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
area((-3.6, -5, 4.6), 2.6, 640, '#ffeeda'); area((4.4, 2.8, 2.6), 2.2, 760, '#c8dcff'); area((4, -5, -1), 4, 120, '#ffe2c4'); area((-3.5, 3.4, 1), 2, 260, '#ffffff')
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .34
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.render.resolution_x = SIZE; sc.render.resolution_y = int(SIZE*.8); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = float(os.environ.get('EXPO', '.02')); sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 8
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
def shot(name): sc.render.filepath = os.path.join(OUT, name); bpy.ops.render.render(write_still=True)
if MODE == 'test': pose(.95, 0, 4, 0); shot('t0.png'); pose(.45, 32, 4, 8); shot('t1.png')
if MODE == 'big': pose(.98, -14, 6, 6); shot('big.png')
if MODE == 'crowd': # one seat in the audience: from behind, and turned round
    for _, _, p in wings: p.scale = (.001,)*3
    bow.scale = (.001,)*3; cam.location.z = .12; cam.location.y = -5.4; sc.render.resolution_y = SIZE; tag = argv[4]
    root.rotation_euler = (0, 0, math.pi); root.scale.x = float(argv[5]); shot(f'c{tag}_back.png'); root.rotation_euler = (0, 0, .12); shot(f'c{tag}_front.png')
if MODE == 'corn':
    for o in list(root.children_recursive): o.hide_render = True
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=.52, radius2=.72, depth=1.25, location=(0, 0, -.45)); c = bpy.context.object; bpy.ops.object.shade_smooth_by_angle(); W1, W2 = mat('w1', '#ffffff', .45, coat=.3), mat('w2', '#ff7a45', .45, coat=.3); c.data.materials.append(W1); c.data.materials.append(W2)
    for p in c.data.polygons: a = math.atan2(p.center.y, p.center.x); p.material_index = int((a+math.pi)/(2*math.pi)*16) % 2 if abs(p.normal.z) < .9 else 0
    PC = mat('pc', '#fff3cf', .7, sheen=.4); PB = mat('pb', '#ffd373', .6)
    for i in range(70):
        r, a = .64*math.sqrt(random.random()), random.random()*6.283; z = .18+.34*(1-(r/.7)**2)*random.uniform(.5, 1)
        for k in range(5): d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()*.062; bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=random.uniform(.05, .085), location=(r*math.cos(a)+d.x, r*math.sin(a)+d.y, z+d.z)); o = bpy.context.object; o.data.materials.append(PB if k == 0 else PC); bpy.ops.object.shade_smooth()
    sc.render.resolution_y = SIZE; cam.location = (0, -6.4, .85); cam.rotation_euler = (math.radians(80.5), 0, 0); shot('corn.png')
if MODE == 'all':
    N = 12
    for yi, yaw in enumerate((0, 24, 46)):
        for i in range(N): o = .5+.5*math.cos(i/N*2*math.pi); pose(.10+.90*o, yaw, 7, 4); shot(f'f{yi}_{i:02d}.png')
    for yi, yaw in enumerate((0, 24)): pose(.92, yaw, 3, 0); shot(f'p{yi}.png'); pose(.92, yaw, 3, 0, True); shot(f'b{yi}.png')
    pose(.34, 14, 12, -16, True); shot('sleep.png')
if MODE == 'lamp':
    for o in list(root.children_recursive): o.hide_render = True
    G = mat('glass', '#fff1c2', .15, coat=1, emit=('#ffcf6b', 1.5)); BR = mat('brass', '#c9954a', .25, metal=1); CB = mat('cord', '#23242a', .6)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, location=(0, 0, -.9)); o = bpy.context.object
    for v in o.data.vertices: z = v.co.z; k = 1 if z < .2 else 1-.62*((z-.2)/.8)**1.3; v.co = Vector((v.co.x*.44*k, v.co.y*.44*k, z*.52 if z < .2 else z*.72))
    o.data.materials.append(G); bpy.ops.object.shade_smooth()
    for i in range(6): bpy.ops.mesh.primitive_torus_add(major_radius=.165, minor_radius=.026, location=(0, 0, -.30+i*.045)); t = bpy.context.object; t.data.materials.append(BR); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.15, depth=.3, location=(0, 0, -.18)); bpy.context.object.data.materials.append(BR); bpy.ops.object.shade_smooth_by_angle()
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.17, radius2=.04, depth=.22, location=(0, 0, .06)); bpy.context.object.data.materials.append(CB); bpy.ops.object.shade_smooth_by_angle()
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.028, depth=4, location=(0, 0, 2.1)); bpy.context.object.data.materials.append(CB)
    sc.render.resolution_x, sc.render.resolution_y = SIZE, int(SIZE*2.4); cam.data.sensor_fit = 'VERTICAL'; cam.location = (0, -13.2, .25); shot('lamp.png')
