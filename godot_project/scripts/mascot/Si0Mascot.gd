class_name Si0Mascot
extends Node3D
## Si 0 (Nol) — Main Mascot of MathLand 3D.
##
## Design & Educational Psychology:
## - Thick rounded 3D torus/donut (`#FFFBEB` warm off-white matte wooden-toy finish)
##   with rosy cheeks and minimal expressive eyes/mouth.
## - Fights the "zero = failure" stigma by acting as a warm, joyful growth-mindset buddy.
## - Signature moves: rolling, squash-and-stretch 360° jump on click (`boing` SFX),
##   gentle floating when happy, and soft warm glow at night.

signal clicked(mascot: Si0Mascot)

const BODY_COLOR := Color("#FFFBEB")
const CHEEK_COLOR := Color("#FDA4AF")
const EYE_COLOR := Color("#1F2937")
const NIGHT_GLOW_COLOR := Color("#FDE68A")

@export var interactive_click_enabled: bool = true
@export var hover_amplitude: float = 0.14
@export var hover_speed: float = 2.6

var current_mood: String = "idle"

var _visual_root: Node3D
var _body_mesh: MeshInstance3D
var _body_material: StandardMaterial3D
var _left_eye: MeshInstance3D
var _right_eye: MeshInstance3D
var _mouth_mesh: MeshInstance3D
var _night_light: OmniLight3D
var _sparkle_particles: CPUParticles3D
var _click_area: Area3D
var _accessory_socket: Node3D
var _companion_anchor: Node3D

var _base_visual_y: float = 0.62
var _time_accum: float = 0.0
var _blink_timer: float = 2.4
var _is_jumping: bool = false
var _jump_tween: Tween = null
var _roll_tween: Tween = null


func _ready() -> void:
	_build_procedural_si0()
	_connect_systems()
	set_mood("idle")


func _process(delta: float) -> void:
	_time_accum += delta
	_update_idle_motion(delta)
	_update_eye_blink(delta)
	_update_night_glow(delta)


## Signature Move 1: Squash-and-stretch 360° celebratory jump (`boing` SFX + particles).
func trigger_360_jump() -> void:
	if _is_jumping:
		return
	_is_jumping = true

	if AudioManager:
		AudioManager.play_sfx("boing")

	if _sparkle_particles:
		_sparkle_particles.restart()
		_sparkle_particles.emitting = true

	if _jump_tween and _jump_tween.is_valid():
		_jump_tween.kill()

	var start_rot_y: float = _visual_root.rotation.y
	_jump_tween = create_tween()

	# 1. Anticipation squash
	_jump_tween.tween_property(
		_visual_root, "scale", Vector3(1.22, 0.76, 1.22), 0.10
	).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

	# 2. Launch stretch + upward arc + full 360° spin
	var up := _jump_tween.parallel()
	up.tween_property(_visual_root, "scale", Vector3(0.84, 1.24, 0.84), 0.16)
	up.tween_property(
		_visual_root, "position:y", _base_visual_y + 1.15, 0.28
	).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	up.tween_property(
		_visual_root, "rotation:y", start_rot_y + TAU, 0.54
	).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)

	# 3. Gravity fall back to pier
	_jump_tween.tween_property(
		_visual_root, "position:y", _base_visual_y, 0.26
	).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)

	# 4. Landing squash-and-recover
	_jump_tween.tween_property(
		_visual_root, "scale", Vector3(1.25, 0.74, 1.25), 0.09
	).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_jump_tween.tween_property(
		_visual_root, "scale", Vector3.ONE, 0.18
	).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)

	_jump_tween.tween_callback(func() -> void:
		_visual_root.rotation.y = fmod(_visual_root.rotation.y, TAU)
		_is_jumping = false
	)


## Signature Move 2: Playful wooden-donut rolling movement across the island or bridge.
func roll_to(target_pos: Vector3, duration: float = 1.0) -> void:
	if _roll_tween and _roll_tween.is_valid():
		_roll_tween.kill()

	var dist: float = global_position.distance_to(target_pos)
	var roll_turns: float = maxf(1.0, dist / (TAU * 0.54))
	var start_roll_z: float = _visual_root.rotation.z

	_roll_tween = create_tween().set_parallel(true)
	_roll_tween.tween_property(
		self, "global_position", target_pos, duration
	).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_roll_tween.tween_property(
		_visual_root, "rotation:z", start_roll_z - (roll_turns * TAU), duration
	).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)


## Updates Si 0's emotional posture & facial expression (`idle`, `happy`, `curious`, `encouraging`, `celebrate`).
func set_mood(mood: String) -> void:
	current_mood = mood
	match mood:
		"happy", "celebrate":
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3(1.25, 1.25, 1.0)
			if mood == "celebrate":
				trigger_360_jump()
		"encouraging":
			# Gentle supportive head tilt (never sad or scolding!)
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3(1.05, 0.9, 1.0)
			var tw := create_tween()
			tw.tween_property(_visual_root, "rotation:z", deg_to_rad(10.0), 0.18)
			tw.tween_property(_visual_root, "rotation:z", 0.0, 0.30)
		"curious":
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3(0.75, 1.15, 1.0)
		_:
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3.ONE


## Returns the 3D socket for attaching purchased MathMart Si 0 accessories (hats/glasses).
func get_accessory_socket() -> Node3D:
	return _accessory_socket


## Returns the anchor around Si 0 where purchased floating companions orbit.
func get_companion_anchor() -> Node3D:
	return _companion_anchor


func _build_procedural_si0() -> void:
	_visual_root = Node3D.new()
	_visual_root.name = "VisualRoot"
	_visual_root.position = Vector3(0.0, _base_visual_y, 0.0)
	add_child(_visual_root)

	# 1. Thick rounded torus body (#FFFBEB matte wooden toy)
	var torus := TorusMesh.new()
	torus.inner_radius = 0.24
	torus.outer_radius = 0.58
	torus.rings = 28
	torus.ring_segments = 18

	_body_material = StandardMaterial3D.new()
	_body_material.albedo_color = BODY_COLOR
	_body_material.roughness = 0.72
	_body_material.metallic = 0.0
	_body_material.emission = NIGHT_GLOW_COLOR
	_body_material.emission_enabled = false
	_body_material.emission_energy_multiplier = 0.0

	_body_mesh = MeshInstance3D.new()
	_body_mesh.name = "TorusBody"
	_body_mesh.mesh = torus
	_body_mesh.material_override = _body_material
	# Stand upright like the numeral "0" facing +Z
	_body_mesh.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	_body_mesh.scale = Vector3(0.90, 1.0, 1.12)
	_visual_root.add_child(_body_mesh)

	# 2. Expressive minimal eyes
	var eye_mat := StandardMaterial3D.new()
	eye_mat.albedo_color = EYE_COLOR
	eye_mat.roughness = 0.25

	var eye_sphere := SphereMesh.new()
	eye_sphere.radius = 0.055
	eye_sphere.height = 0.11

	_left_eye = MeshInstance3D.new()
	_left_eye.mesh = eye_sphere
	_left_eye.material_override = eye_mat
	_left_eye.position = Vector3(-0.15, 0.36, 0.18)
	_visual_root.add_child(_left_eye)

	_right_eye = MeshInstance3D.new()
	_right_eye.mesh = eye_sphere
	_right_eye.material_override = eye_mat
	_right_eye.position = Vector3(0.15, 0.36, 0.18)
	_visual_root.add_child(_right_eye)

	# 3. Rosy wooden-toy cheeks
	var cheek_mat := StandardMaterial3D.new()
	cheek_mat.albedo_color = CHEEK_COLOR
	cheek_mat.roughness = 0.85

	var cheek_mesh := SphereMesh.new()
	cheek_mesh.radius = 0.068
	cheek_mesh.height = 0.08

	for x_sign in [-1.0, 1.0]:
		var cheek := MeshInstance3D.new()
		cheek.mesh = cheek_mesh
		cheek.material_override = cheek_mat
		cheek.position = Vector3(0.28 * x_sign, 0.26, 0.17)
		cheek.scale = Vector3(1.15, 0.72, 0.45)
		_visual_root.add_child(cheek)

	# 4. Warm minimal smile
	var smile_mesh := CapsuleMesh.new()
	smile_mesh.radius = 0.022
	smile_mesh.height = 0.14
	_mouth_mesh = MeshInstance3D.new()
	_mouth_mesh.mesh = smile_mesh
	_mouth_mesh.material_override = eye_mat
	_mouth_mesh.position = Vector3(0.0, 0.29, 0.19)
	_mouth_mesh.rotation_degrees = Vector3(0.0, 0.0, 90.0)
	_visual_root.add_child(_mouth_mesh)

	# 5. Soft warm night glow
	_night_light = OmniLight3D.new()
	_night_light.name = "Si0NightGlow"
	_night_light.light_color = NIGHT_GLOW_COLOR
	_night_light.light_energy = 0.0
	_night_light.omni_range = 3.8
	_night_light.position = Vector3(0.0, 0.1, 0.25)
	_visual_root.add_child(_night_light)

	# 6. Joyful sparkle burst particles on click / celebration
	_sparkle_particles = CPUParticles3D.new()
	_sparkle_particles.name = "JoySparkles"
	_sparkle_particles.emitting = false
	_sparkle_particles.one_shot = true
	_sparkle_particles.explosiveness = 0.85
	_sparkle_particles.amount = 14
	_sparkle_particles.lifetime = 0.65
	_sparkle_particles.direction = Vector3(0, 1, 0)
	_sparkle_particles.spread = 80.0
	_sparkle_particles.initial_velocity_min = 2.0
	_sparkle_particles.initial_velocity_max = 3.8
	_sparkle_particles.gravity = Vector3(0, -4.5, 0)
	var particle_mesh := SphereMesh.new()
	particle_mesh.radius = 0.06
	particle_mesh.height = 0.12
	var particle_mat := StandardMaterial3D.new()
	particle_mat.albedo_color = Color("#FDE047")
	particle_mat.emission_enabled = true
	particle_mat.emission = Color("#FDE047")
	particle_mat.emission_energy_multiplier = 1.4
	particle_mesh.material = particle_mat
	_sparkle_particles.mesh = particle_mesh
	_visual_root.add_child(_sparkle_particles)

	# 7. MathMart attachment sockets
	_accessory_socket = Node3D.new()
	_accessory_socket.name = "AccessorySocket"
	_accessory_socket.position = Vector3(0.0, 0.64, 0.0)
	_visual_root.add_child(_accessory_socket)

	_companion_anchor = Node3D.new()
	_companion_anchor.name = "CompanionAnchor"
	_companion_anchor.position = Vector3(0.95, 0.72, -0.15)
	add_child(_companion_anchor)

	# 8. Clickable collider for micro-interaction on Title Screen & Hub
	_click_area = Area3D.new()
	_click_area.name = "ClickArea"
	_click_area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var sphere_shape := SphereShape3D.new()
	sphere_shape.radius = 0.75
	col.shape = sphere_shape
	col.position = Vector3(0.0, _base_visual_y, 0.0)
	_click_area.add_child(col)
	add_child(_click_area)
	_click_area.input_event.connect(_on_click_area_input_event)


func _connect_systems() -> void:
	if GameManager:
		GameManager.answer_evaluated.connect(_on_answer_evaluated)


func _on_click_area_input_event(
	_camera: Node, event: InputEvent, _pos: Vector3, _normal: Vector3, _shape_idx: int
) -> void:
	if not interactive_click_enabled:
		return
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		trigger_360_jump()
		clicked.emit(self)


func _on_answer_evaluated(result: Dictionary) -> void:
	var evaluation: Dictionary = result.get("evaluation", {})
	var mood: String = String(evaluation.get("mascot_mood", "idle"))
	set_mood(mood)


func _update_idle_motion(_delta: float) -> void:
	if _is_jumping:
		return

	# Gentle floating when happy/celebrating; warm breathing bob otherwise
	var is_floating: bool = current_mood == "happy" or current_mood == "celebrate"
	var amp: float = hover_amplitude if is_floating else 0.035
	var spd: float = hover_speed if is_floating else 1.8
	var extra_lift: float = 0.18 if is_floating else 0.0
	_visual_root.position.y = _base_visual_y + extra_lift + sin(_time_accum * spd) * amp

	# Subtle playful sway
	if not (_roll_tween and _roll_tween.is_valid()):
		_visual_root.rotation.z = sin(_time_accum * 1.4) * 0.04


func _update_eye_blink(delta: float) -> void:
	_blink_timer -= delta
	if _blink_timer <= 0.0:
		_blink_timer = randf_range(2.6, 5.2)
		var tw := create_tween().set_parallel(true)
		tw.tween_property(_left_eye, "scale:y", 0.12, 0.06)
		tw.tween_property(_right_eye, "scale:y", 0.12, 0.06)
		tw.chain().set_parallel(true)
		tw.tween_property(_left_eye, "scale:y", 1.0, 0.08)
		tw.tween_property(_right_eye, "scale:y", 1.0, 0.08)


func _update_night_glow(delta: float) -> void:
	var night_factor: float = DayNightCycle.current_night_factor if DayNightCycle else 0.0
	var pulse: float = 0.88 + 0.12 * sin(_time_accum * 2.2)
	var target_energy: float = night_factor * 1.35 * pulse

	_night_light.light_energy = lerpf(_night_light.light_energy, target_energy, clampf(delta * 4.0, 0.0, 1.0))
	_body_material.emission_enabled = night_factor > 0.25
	_body_material.emission_energy_multiplier = night_factor * 0.45 * pulse
