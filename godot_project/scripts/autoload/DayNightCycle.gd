extends Node
## Real-Time Day/Night Cycle & Cozy Atmosphere Manager for MathLand 3D.
##
## Balanced ACES lighting, soft Hemisphere/Sky ambient fill (never harsh pitch-black night
## shadows or blown-out white ground), gentle distance horizon fog, selective soft Glow/Bloom
## for lanterns/windows/Harmony Crystals/Si 0, and stylized water shader synchronization.

enum TimePhase {
	MORNING,     ## 05:00 - 10:59
	DAY,         ## 11:00 - 15:59
	GOLDEN_HOUR, ## 16:00 - 18:29
	NIGHT,       ## 18:30 - 04:59
}

signal phase_changed(new_phase: TimePhase, phase_name: String)
signal clock_updated(hour: int, minute: int, second: int, day_progress: float)
signal demo_override_changed(enabled: bool, current_phase: TimePhase)

const PHASE_NAMES: Dictionary = {
	TimePhase.MORNING: "Pagi",
	TimePhase.DAY: "Siang",
	TimePhase.GOLDEN_HOUR: "Sore",
	TimePhase.NIGHT: "Malam",
}

const PHASE_SLUGS: Dictionary = {
	TimePhase.MORNING: "morning",
	TimePhase.DAY: "day",
	TimePhase.GOLDEN_HOUR: "golden_hour",
	TimePhase.NIGHT: "night",
}

const DEMO_PHASE_CLOCKS: Dictionary = {
	TimePhase.MORNING: Vector2i(7, 30),
	TimePhase.DAY: Vector2i(13, 0),
	TimePhase.GOLDEN_HOUR: Vector2i(17, 15),
	TimePhase.NIGHT: Vector2i(21, 0),
}

## Cozy wooden-toy lighting presets: soft shadow fill, never pitch-black, never blown out.
const PHASE_PALETTES: Dictionary = {
	TimePhase.MORNING: {
		"sky_top": Color("#5BA4E6"),
		"sky_horizon": Color("#FDE6B8"),
		"ground_horizon": Color("#F5D7A1"),
		"ground_bottom": Color("#8BB4CE"),
		"sun_color": Color("#FFF5E4"),
		"sun_energy": 0.92,
		"sun_pitch_deg": -34.0,
		"sun_yaw_deg": 35.0,
		"ambient_color": Color("#FDECC8"),
		"ambient_energy": 0.72,
		"fog_color": Color("#F8E5C2"),
		"fog_density": 0.0085,
		"night_factor": 0.0,
	},
	TimePhase.DAY: {
		"sky_top": Color("#4AA3E8"),
		"sky_horizon": Color("#C9ECFD"),
		"ground_horizon": Color("#B8E3F8"),
		"ground_bottom": Color("#7CB6D9"),
		"sun_color": Color("#FFFDF7"),
		"sun_energy": 1.02,
		"sun_pitch_deg": -56.0,
		"sun_yaw_deg": -20.0,
		"ambient_color": Color("#E8F3FA"),
		"ambient_energy": 0.76,
		"fog_color": Color("#C6E8F9"),
		"fog_density": 0.0075,
		"night_factor": 0.0,
	},
	TimePhase.GOLDEN_HOUR: {
		"sky_top": Color("#6366B8"),
		"sky_horizon": Color("#F5A678"),
		"ground_horizon": Color("#E8927C"),
		"ground_bottom": Color("#524C7A"),
		"sun_color": Color("#FDBA88"),
		"sun_energy": 0.90,
		"sun_pitch_deg": -22.0,
		"sun_yaw_deg": -62.0,
		"ambient_color": Color("#FBD6B6"),
		"ambient_energy": 0.68,
		"fog_color": Color("#EEB08F"),
		"fog_density": 0.0095,
		"night_factor": 0.32,
	},
	TimePhase.NIGHT: {
		"sky_top": Color("#1E2450"),      # Cozy twilight indigo (NOT harsh pitch black)
		"sky_horizon": Color("#38437A"),
		"ground_horizon": Color("#2A3361"),
		"ground_bottom": Color("#1B2142"),
		"sun_color": Color("#C7D7FE"),    # Gentle cool moonlight
		"sun_energy": 0.62,
		"sun_pitch_deg": -44.0,
		"sun_yaw_deg": 115.0,
		"ambient_color": Color("#6B7CC4"), # Soft indigo-blue shadow fill -> zero pitch-black faces!
		"ambient_energy": 0.66,
		"fog_color": Color("#313B6E"),
		"fog_density": 0.011,
		"night_factor": 1.0,
	},
}

@export var transition_speed: float = 2.6

var current_phase: TimePhase = TimePhase.DAY
var demo_override_enabled: bool = false
var demo_hour: int = 13
var demo_minute: int = 0
var demo_second: int = 0

var current_hour: int = 12
var current_minute: int = 0
var current_second: int = 0
var current_night_factor: float = 0.0

var _sun_light: DirectionalLight3D = null
var _world_env: WorldEnvironment = null
var _sky_material: ProceduralSkyMaterial = null
var _clock_tick_accum: float = 0.0


func _ready() -> void:
	_refresh_clock(true)


func _process(delta: float) -> void:
	_clock_tick_accum += delta
	if _clock_tick_accum >= 0.5:
		_clock_tick_accum = 0.0
		_refresh_clock(false)

	_update_scene_lighting(delta)


## Registers the active 3D scene's DirectionalLight3D and WorldEnvironment, configuring
## cozy ACES tonemapping, hemisphere sky fill, subtle horizon fog, and selective bloom.
func register_scene_environment(sun_light: DirectionalLight3D, world_env: WorldEnvironment) -> void:
	_sun_light = sun_light
	_world_env = world_env
	_sky_material = null

	if _sun_light:
		_sun_light.shadow_enabled = true
		_sun_light.shadow_opacity = 0.42
		_sun_light.shadow_blur = 2.2
		_sun_light.shadow_bias = 0.04

	if _world_env and _world_env.environment:
		var env := _world_env.environment
		env.tonemap_mode = Environment.TONE_MAPPER_ACES
		env.tonemap_exposure = 0.96
		env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
		env.ambient_light_sky_contribution = 0.62

		# Gentle distance fog blending ocean horizon into the sky
		env.fog_enabled = true
		env.fog_mode = Environment.FOG_MODE_EXPONENTIAL
		env.fog_aerial_perspective = 0.35

		# Subtle bloom strictly for emissive windows, lanterns, crystals, and Si 0 aura
		env.glow_enabled = true
		env.glow_normalized = true
		env.glow_intensity = 0.42
		env.glow_strength = 0.72
		env.glow_bloom = 0.08
		env.glow_hdr_threshold = 1.05
		env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT

		if env.sky and env.sky.sky_material is ProceduralSkyMaterial:
			_sky_material = env.sky.sky_material as ProceduralSkyMaterial

	_apply_palette_instant(current_phase)


func set_demo_override(enabled: bool) -> void:
	demo_override_enabled = enabled
	if enabled:
		var preset: Vector2i = DEMO_PHASE_CLOCKS[current_phase]
		demo_hour = preset.x
		demo_minute = preset.y
		demo_second = 0
	_refresh_clock(true)
	demo_override_changed.emit(demo_override_enabled, current_phase)


func set_demo_phase(phase: TimePhase) -> void:
	demo_override_enabled = true
	var preset: Vector2i = DEMO_PHASE_CLOCKS[phase]
	demo_hour = preset.x
	demo_minute = preset.y
	demo_second = 0
	_refresh_clock(true)
	demo_override_changed.emit(demo_override_enabled, current_phase)


func cycle_demo_phase() -> void:
	if not demo_override_enabled:
		set_demo_phase(TimePhase.MORNING)
		return
	match current_phase:
		TimePhase.MORNING:
			set_demo_phase(TimePhase.DAY)
		TimePhase.DAY:
			set_demo_phase(TimePhase.GOLDEN_HOUR)
		TimePhase.GOLDEN_HOUR:
			set_demo_phase(TimePhase.NIGHT)
		TimePhase.NIGHT:
			set_demo_override(false)


func set_demo_time(hour: int, minute: int, second: int = 0) -> void:
	demo_override_enabled = true
	demo_hour = clampi(hour, 0, 23)
	demo_minute = clampi(minute, 0, 59)
	demo_second = clampi(second, 0, 59)
	_refresh_clock(true)
	demo_override_changed.emit(demo_override_enabled, current_phase)


func get_phase_name(phase: TimePhase = current_phase) -> String:
	return String(PHASE_NAMES.get(phase, "Siang"))


func get_phase_slug(phase: TimePhase = current_phase) -> String:
	return String(PHASE_SLUGS.get(phase, "day"))


func is_night() -> bool:
	return current_phase == TimePhase.NIGHT


func get_formatted_time() -> String:
	return "%02d:%02d" % [current_hour, current_minute]


static func phase_from_hour_minute(hour: int, minute: int) -> TimePhase:
	var total_minutes: int = hour * 60 + minute
	if total_minutes >= 5 * 60 and total_minutes < 11 * 60:
		return TimePhase.MORNING
	elif total_minutes >= 11 * 60 and total_minutes < 16 * 60:
		return TimePhase.DAY
	elif total_minutes >= 16 * 60 and total_minutes < (18 * 60 + 30):
		return TimePhase.GOLDEN_HOUR
	return TimePhase.NIGHT


func _refresh_clock(force_emit: bool) -> void:
	if demo_override_enabled:
		current_hour = demo_hour
		current_minute = demo_minute
		current_second = demo_second
	else:
		var dt: Dictionary = Time.get_datetime_dict_from_system()
		current_hour = int(dt.get("hour", 12))
		current_minute = int(dt.get("minute", 0))
		current_second = int(dt.get("second", 0))

	var day_progress: float = (
		float(current_hour * 3600 + current_minute * 60 + current_second) / 86400.0
	)
	clock_updated.emit(current_hour, current_minute, current_second, day_progress)

	var computed_phase: TimePhase = phase_from_hour_minute(current_hour, current_minute)
	if computed_phase != current_phase or force_emit:
		current_phase = computed_phase
		phase_changed.emit(current_phase, get_phase_name(current_phase))


func _apply_palette_instant(phase: TimePhase) -> void:
	var p: Dictionary = PHASE_PALETTES[phase]
	current_night_factor = float(p["night_factor"])

	if _sun_light:
		_sun_light.light_color = p["sun_color"]
		_sun_light.light_energy = float(p["sun_energy"])
		_sun_light.rotation_degrees = Vector3(float(p["sun_pitch_deg"]), float(p["sun_yaw_deg"]), 0.0)

	if _sky_material:
		_sky_material.sky_top_color = p["sky_top"]
		_sky_material.sky_horizon_color = p["sky_horizon"]
		_sky_material.ground_horizon_color = p["ground_horizon"]
		_sky_material.ground_bottom_color = p["ground_bottom"]

	if _world_env and _world_env.environment:
		var env := _world_env.environment
		env.ambient_light_color = p["ambient_color"]
		env.ambient_light_energy = float(p["ambient_energy"])
		env.fog_light_color = p["fog_color"]
		env.fog_density = float(p["fog_density"])

	_sync_night_scene_groups(current_night_factor)


func _update_scene_lighting(delta: float) -> void:
	var p: Dictionary = PHASE_PALETTES[current_phase]
	var t: float = clampf(delta * transition_speed, 0.0, 1.0)
	current_night_factor = lerpf(current_night_factor, float(p["night_factor"]), t)

	if _sun_light:
		_sun_light.light_color = _sun_light.light_color.lerp(p["sun_color"], t)
		_sun_light.light_energy = lerpf(_sun_light.light_energy, float(p["sun_energy"]), t)
		var target_rot := Vector3(float(p["sun_pitch_deg"]), float(p["sun_yaw_deg"]), 0.0)
		_sun_light.rotation_degrees = _sun_light.rotation_degrees.lerp(target_rot, t)

	if _sky_material:
		_sky_material.sky_top_color = _sky_material.sky_top_color.lerp(p["sky_top"], t)
		_sky_material.sky_horizon_color = _sky_material.sky_horizon_color.lerp(p["sky_horizon"], t)
		_sky_material.ground_horizon_color = _sky_material.ground_horizon_color.lerp(p["ground_horizon"], t)
		_sky_material.ground_bottom_color = _sky_material.ground_bottom_color.lerp(p["ground_bottom"], t)

	if _world_env and _world_env.environment:
		var env := _world_env.environment
		env.ambient_light_color = env.ambient_light_color.lerp(p["ambient_color"], t)
		env.ambient_light_energy = lerpf(env.ambient_light_energy, float(p["ambient_energy"]), t)
		env.fog_light_color = env.fog_light_color.lerp(p["fog_color"], t)
		env.fog_density = lerpf(env.fog_density, float(p["fog_density"]), t)

	_sync_night_scene_groups(current_night_factor)


func _sync_night_scene_groups(night_factor: float) -> void:
	var tree := get_tree()
	if tree == null:
		return

	var show_night_fx: bool = night_factor > 0.22

	for node in tree.get_nodes_in_group("night_lanterns"):
		if node is Light3D:
			(node as Light3D).light_energy = night_factor * 1.9
			(node as Light3D).visible = show_night_fx
		elif node is Node3D:
			(node as Node3D).visible = show_night_fx

	for node in tree.get_nodes_in_group("night_fireflies"):
		if node is CPUParticles3D or node is GPUParticles3D:
			node.emitting = night_factor > 0.40
		if node is Node3D:
			(node as Node3D).visible = night_factor > 0.30

	for group_name in ["sky_stars", "sky_moon"]:
		for node in tree.get_nodes_in_group(group_name):
			if node is Node3D:
				(node as Node3D).visible = night_factor > 0.40

	for group_name in ["night_glow_windows", "giant_clock_glow"]:
		for node in tree.get_nodes_in_group(group_name):
			if node is MeshInstance3D:
				var mesh_node := node as MeshInstance3D
				var mat: Material = mesh_node.get_active_material(0)
				if mat is StandardMaterial3D:
					var std_mat := mat as StandardMaterial3D
					std_mat.emission_enabled = show_night_fx
					std_mat.emission_energy_multiplier = 0.35 + night_factor * 1.95

	for node in tree.get_nodes_in_group("stylized_water"):
		if node is MeshInstance3D:
			var wmat: Material = (node as MeshInstance3D).get_active_material(0)
			if wmat is ShaderMaterial:
				(wmat as ShaderMaterial).set_shader_parameter("night_mix", night_factor)
