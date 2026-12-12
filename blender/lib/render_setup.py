"""Render settings: where and how to render.

  preview  - this cloud machine (CPU, Cycles, few samples): for checking
  eevee    - the final episode on a graphics card (RTX 2060 Super): Blender's real-time renderer, ~1 s a frame
  cycles   - the final episode, path traced on the graphics card (OptiX): slower, the same look as the previews

All of them get a soft glow (bloom) on the brightest things, so Elsa's magic shines.
"""
import bpy


def gpu_cycles(scene):
    """Use the graphics card for Cycles (OptiX on RTX cards, else CUDA). Returns the device type used, or None."""
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        devs = [d for d in prefs.devices if d.type == kind]
        if devs:
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = 'GPU'
            return kind
    return None


def bloom(scene, strength=0.55, threshold=1.0, size=7):
    """A soft glow around bright things (the magic, the windows at night), in the compositor."""
    ng = bpy.data.node_groups.new('glow', 'CompositorNodeTree')
    scene.compositing_node_group = ng
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = ng.nodes.new('CompositorNodeRLayers')
    gl = ng.nodes.new('CompositorNodeGlare')
    gl.inputs['Type'].default_value = 'Bloom'
    gl.inputs['Quality'].default_value = 'High'
    gl.inputs['Threshold'].default_value = threshold
    gl.inputs['Strength'].default_value = strength
    try:
        gl.inputs['Size'].default_value = size
    except (TypeError, ValueError):
        pass
    out = ng.nodes.new('NodeGroupOutput')
    ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
    ng.links.new(gl.outputs['Image'], out.inputs[0])
    scene.render.use_compositing = True


def setup(scene, mode='preview', samples=None, glow=True):
    """mode: preview | eevee | cycles (see the module doc). Returns a short description."""
    r = scene.render
    r.use_persistent_data = True
    note = mode
    if mode == 'eevee':
        r.engine = 'BLENDER_EEVEE'
        e = scene.eevee
        e.taa_render_samples = samples or 64
        e.use_raytracing = True  # reflections in the ice, light through it
        e.ray_tracing_method = 'SCREEN'
        e.ray_tracing_options.resolution_scale = '2'
        e.use_shadows = True
        e.shadow_ray_count = 2
        e.shadow_step_count = 6
        # room for every lamp's shadows (the night cabin's window lights and lantern overflow the
        # default 512 MB in a long animation, and shadows then come and go: a flicker on the wall)
        e.shadow_pool_size = '1024'
        e.use_fast_gi = True  # soft bounce light off the snow
        e.fast_gi_method = 'GLOBAL_ILLUMINATION'
    else:
        r.engine = 'CYCLES'
        c = scene.cycles
        c.use_denoising = True
        if mode == 'cycles':
            kind = gpu_cycles(scene)
            note = f'cycles on {kind}' if kind else 'cycles on CPU (no graphics card found)'
            c.samples = samples or 96
            c.denoiser = 'OPTIX' if kind == 'OPTIX' else 'OPENIMAGEDENOISE'
        else:
            c.device = 'CPU'
            c.samples = samples or 12
        c.max_bounces = 6
        c.transmission_bounces = 6
    # the compositor (for the glow) runs on the graphics card when there is one; here on the CPU
    scene.render.compositor_device = 'CPU' if mode == 'preview' else 'GPU'
    if glow:
        bloom(scene)
    return note
