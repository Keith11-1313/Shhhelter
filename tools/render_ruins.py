"""Render an atmospheric illustration of a Blender ruin for the game menu."""
import bpy, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]
scene=bpy.context.scene
def aim(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.87))
ground=bpy.context.object
mat=bpy.data.materials.new('Surrounding earth');mat.diffuse_color=(.16,.19,.13,1);mat.use_nodes=True
mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.16,.19,.13,1)
ground.data.materials.append(mat)
bpy.ops.object.camera_add(location=(-5,-11,4.8))
cam=bpy.context.object;aim(cam,(0,2,1.7));cam.data.lens=30;scene.camera=cam
if '--wide' in sys.argv:
 cam.location=(13,-22,17)
 aim(cam,(0,0,1.1))
 cam.data.type='ORTHO';cam.data.ortho_scale=25
bpy.ops.object.light_add(type='SUN',location=(-12,-8,16))
sun=bpy.context.object;sun.data.energy=3.2;sun.data.color=(1,.79,.51);sun.data.angle=.08;aim(sun,(0,0,0))
bpy.ops.object.light_add(type='AREA',location=(1,0,12))
fill=bpy.context.object;fill.data.energy=1100;fill.data.shape='DISK';fill.data.size=10;fill.data.color=(.65,.79,1);aim(fill,(0,1,0))
scene.world.color=(.35,.35,.35)
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.40,.48,.43,1)
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.55
# Weathering for the menu illustration. The runtime uses a lightweight texture shader.
for material in bpy.data.materials:
 if not material.use_nodes:continue
 nodes=material.node_tree.nodes;links=material.node_tree.links
 bsdf=nodes.get('Principled BSDF')
 if not bsdf:continue
 base=tuple(bsdf.inputs['Base Color'].default_value)
 geo=nodes.new('ShaderNodeNewGeometry')
 noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3.6;noise.inputs['Detail'].default_value=4
 links.new(geo.outputs['Position'],noise.inputs['Vector'])
 ramp=nodes.new('ShaderNodeValToRGB')
 ramp.color_ramp.elements[0].position=.22;ramp.color_ramp.elements[0].color=tuple(c*.42 for c in base[:3])+(1,)
 ramp.color_ramp.elements[1].position=.78;ramp.color_ramp.elements[1].color=tuple(c*1.22 for c in base[:3])+(1,)
 links.new(noise.outputs['Fac'],ramp.inputs['Fac']);links.new(ramp.outputs['Color'],bsdf.inputs['Base Color'])
 fine=nodes.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=38
 links.new(geo.outputs['Position'],fine.inputs['Vector'])
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.045
 links.new(fine.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=True
scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100
if '--wide' in sys.argv:
 scene.cycles.samples=12
 scene.render.resolution_x=960;scene.render.resolution_y=540
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG';scene.render.filepath=out
bpy.ops.render.render(write_still=True)
