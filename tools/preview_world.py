"""Render a Blender workbench preview of a generated world for art review."""
import bpy, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(-7,-15,9))
camera=bpy.context.object
camera.rotation_euler=(Vector((0,1,1.4))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=23
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_cavity=True;scene.display.shading.show_shadows=True
scene.view_settings.view_transform='Standard';scene.view_settings.exposure=0.7
scene.render.resolution_x=1200;scene.render.resolution_y=680;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=out
bpy.ops.render.render(write_still=True)
