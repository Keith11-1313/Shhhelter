"""Build the Phase 4 movement grey-box. Run with Blender in background mode."""
import bpy
import math
import os
import sys

out = sys.argv[sys.argv.index("--") + 1]
os.makedirs(out, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version = 0

def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    return mat

stone = material("Greybox walls", (.40, .43, .43))
floor = material("Greybox floor", (.25, .28, .28))
prop = material("Greybox furniture", (.55, .53, .48))

def box(name, location, size, mat, collider=False, side=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Small edge bevel", "BEVEL")
    bevel.width = .035
    bevel.segments = 1
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    if collider:
        obj["collider"] = True
    if side:
        obj["wall_side"] = side
    return obj

# Blender +Y becomes Three.js -Z in the exported GLB.
box("Floor", (0, 0, -.12), (8.4, 8.4, .24), floor)
box("Wall_North", (0, 4.1, 1.5), (8.4, .2, 3), stone, True, "north")
box("Wall_South", (0, -4.1, 1.5), (8.4, .2, 3), stone, True, "south")
box("Wall_East", (4.1, 0, 1.5), (.2, 8, 3), stone, True, "east")
box("Wall_West", (-4.1, 0, 1.5), (.2, 8, 3), stone, True, "west")

# Simple volumes establish clearances for the later finished props.
box("Bed", (-2.8, 2.35, .25), (1.35, 2.15, .5), prop, True)
box("Cooking_Counter", (2.8, 2.8, .48), (1.8, 1.35, .96), prop, True)
box("Workbench", (0, 3.25, .48), (1.8, 1.05, .96), prop, True)
box("Shelves", (-3.55, -.45, .95), (.7, 1.8, 1.9), prop, True)
box("Table", (.35, -.35, .45), (1.5, 1.05, .9), prop, True)
box("Stool_One", (-.8, -.65, .23), (.48, .48, .46), prop, True)
box("Stool_Two", (1.45, -.65, .23), (.48, .48, .46), prop, True)
box("Water_Drum", (3.25, .95, .55), (.85, .85, 1.1), prop, True)

bpy.ops.object.select_all(action="DESELECT")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "shelter.blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(out, "shelter.glb"),
    export_format="GLB", export_yup=True, export_extras=True
)
