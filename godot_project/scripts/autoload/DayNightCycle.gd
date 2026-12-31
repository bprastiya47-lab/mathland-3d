extends Node
## Real-Time Day/Night Cycle Manager for MathLand 3D.
##
## Reads local device time via `Time.get_datetime_dict_from_system()` and smoothly drives
## 3D sky, sunlight/moonlight, district lanterns, fireflies, glowing Giant Clock numerals,
## and Pattern Train window lights. Includes a Demo Override toggle for live presentations.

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
	TimePhase.GOLDEN_HOUR: "Sore Emas",
	TimePhase.NIGHT: "Malam",
}

const PHASE_SLUGS: Dictionary = {
	TimePhase.MORNING: "morning",
	TimePhase.DAY: "day",
	TimePhase.GOLDEN_HOUR: "golden_hour",
	TimePhase.NIGHT: "night",
}

## Representative clock times used when cycling Demo Mode manually.
const DEMO_PHASE_CLOCKS: Dictionary = {
	TimePhase.MORNING: Vector2i(7, 30),
	TimePhase.DAY: Vector2i(13, 0),
	TimePhase.GOLDEN_HOUR: Vector2i(17, 15),
	TimePhase.NIGHT: Vector2i(21, 0),
}

## Visual lighting presets (matte wooden-toy warm lighting + soft indigo night sky).
const PHASE_PALETTES: Dictionary = {
	TimePhase.MORNING: {
		"sky_top": Color("#60A5FA"),
		"sky_horizon": Color("#FDE68A"),
		"ground_horizon": Color("#FCD34D"),
		"sun_color": Color("#FFF7ED"),
		"sun_energy": 1.15,
		"sun_pitch_deg": -28.0,
		"sun_yaw_deg": 35.0,
		"ambient_color": Color("#FEF3C7"),
		"ambient_energy": 0.65,
		"night_factor": 0.0,
	},
	TimePhase.DAY: {
		"sky_top": Color("#38BDF8"),
		"sky_horizon": Color("#BAE6FD"),
		"ground_horizon": Color("#E0F2FE"),
		"sun_color": Color("#FFFFFF"),
		"sun_energy": 1.35,
		"sun_pitch_deg": -62.0,
		"sun_yaw_deg": -15.0,
		"ambient_color": Color("#E0F2FE"),
		"ambient_energy": 0.78,
		"night_factor": 0.0,
	},
	TimePhase.GOLDEN_HOUR: {
		"sky_top": Color("#6366F1"),
		"sky_horizon": Color("#FB923C"),
		"ground_horizon": Color("#F472B6"),
		"sun_color": Color("#FDBA74"),
		"sun_energy": 1.05,
		"sun_pitch_deg": -18.0,
		"sun_yaw_deg": -65.0,
		"ambient_color": Color("#FED7AA"),
		"ambient_energy": 0.58,
		"night_factor": 0.35,
	},
	TimePhase.NIGHT: {
		"sky_top": Color("#1E1B4B"),     # Soft indigo sky (not harsh pitch black)
		"sky_horizon": Color("#312E81"),
		"ground_horizon": Color("#1E293B"),
		"sun_color": Color("#C7D2FE"),   # Gentle moonlight
		"sun_energy": 0.52,
		"sun_pitch_deg": -42.0,
		"sun_yaw_deg": 120.0,
		"ambient_color": Color("#4338CA"),
		"ambient_energy": 0.42,
		"night_factor": 1.0,
	},
}

@export var transition_speed: float = 2.5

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


## Registers the active 3D scene's sun light and world environment so the cycle drives them.
func register_scene_environment(sun_light: DirectionalLight3D, world_env: WorldEnvironment) -> void:
	_sun_light = sun_light
	_world_env = world_env
	_sky_material = null

	if _world_env and _world_env.environment and _world_env.environment.sky:
		var mat := _world_env.environment.sky.sky_material
		if mat is ProceduralSkyMaterial:
			_sky_material = mat

	_apply_palette_instant(current_phase)


## Toggles manual Demo Mode for presenting all 4 time phases regardless of real wall clock.
func set_demo_override(enabled: bool) -> void:
	demo_override_enabled = enabled
	if enabled:
		var preset: Vector2i = DEMO_PHASE_CLOCKS[current_phase]
		demo_hour = preset.x
		demo_minute = preset.y
		demo_second = 0
	_refresh_clock(true)
	demo_override_changed.emit(demo_override_enabled, current_phase)


## Jumps directly to a specific phase in Demo Mode.
func set_demo_phase(phase: TimePhase) -> void:
	demo_override_enabled = true
	var preset: Vector2i = DEMO_PHASE_CLOCKS[phase]
	demo_hour = preset.x
	demo_minute = preset.y
	demo_second = 0
	_refresh_clock(true)
	demo_override_changed.emit(demo_override_enabled, current_phase)


## Cycles Morning -> Day -> Golden Hour -> Night -> Real-Time Clock.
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


## Sets an explicit demo clock time (e.g., to test Giant Clock hands or phase transitions).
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


## Pure helper implementing the exact specification time boundaries:
## Morning: 05:00-10:59 | Day: 11:00-15:59 | Golden Hour: 16:00-18:29 | Night: 18:30-04:59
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

	if _world_env and _world_env.environment:
		_world_env.environment.ambient_light_color = p["ambient_color"]
		_world_env.environment.ambient_light_energy = float(p["ambient_energy"])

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
		_sky_material.ground_horizon_color = _sky_material.ground_horizon_color.lerp(
			p["ground_horizon"], t
		)

	if _world_env and _world_env.environment:
		_world_env.environment.ambient_light_color = (
			_world_env.environment.ambient_light_color.lerp(p["ambient_color"], t)
		)
		_world_env.environment.ambient_light_energy = lerpf(
			_world_env.environment.ambient_light_energy, float(p["ambient_energy"]), t
		)

	_sync_night_scene_groups(current_night_factor)


## Automatically updates scene nodes tagged into night-reactive groups:
## - `night_lanterns` (Light3D / Node3D)
## - `night_fireflies` (GPUParticles3D / CPUParticles3D / Node3D)
## - `sky_stars`, `sky_moon` (Node3D)
## - `night_glow_windows`, `giant_clock_glow` (MeshInstance3D with StandardMaterial3D)
func _sync_night_scene_groups(night_factor: float) -> void:
	var tree := get_tree()
	if tree == null:
		return

	var show_night_fx: bool = night_factor > 0.25

	for node in tree.get_nodes_in_group("night_lanterns"):
		if node is Light3D:
			node.light_energy = night_factor * 1.8
			node.visible = show_night_fx
		elif node is Node3D:
			node.visible = show_night_fx

	for node in tree.get_nodes_in_group("night_fireflies"):
		if node is CPUParticles3D or node is GPUParticles3D:
			node.emitting = night_factor > 0.45
		if node is Node3D:
			node.visible = night_factor > 0.35

	for group_name in ["sky_stars", "sky_moon"]:
		for node in tree.get_nodes_in_group(group_name):
			if node is Node3D:
				node.visible = night_factor > 0.45

	for group_name in ["night_glow_windows", "giant_clock_glow"]:
		for node in tree.get_nodes_in_group(group_name):
			if node is MeshInstance3D:
				var mesh_node := node as MeshInstance3D
				var mat: Material = mesh_node.get_active_material(0)
				if mat is StandardMaterial3D:
					var std_mat := mat as StandardMaterial3D
					std_mat.emission_enabled = show_night_fx
					std_mat.emission_energy_multiplier = night_factor * 2.2
