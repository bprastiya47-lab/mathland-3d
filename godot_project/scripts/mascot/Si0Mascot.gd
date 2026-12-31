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
	if GameManager:
		apply_loadout(GameManager.get_loadout())


func _process(delta: float) -> void:
	_time_accum += delta
	_update_idle_motion(delta)
	_update_eye_blink(delta)
	_update_night_glow(delta)
	_update_companion_orbit(delta)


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


## Drives continuous rolling + cheerful bounce animation during Hub free-roam movement.
func apply_roam_motion(velocity_xz: Vector3, delta: float) -> void:
	var speed: float = velocity_xz.length()
	if speed < 0.05:
		return
	var target_yaw: float = atan2(velocity_xz.x, velocity_xz.z)
	rotation.y = lerp_angle(rotation.y, target_yaw, clampf(delta * 9.0, 0.0, 1.0))
	if not _is_jumping:
		_visual_root.rotation.x += speed * delta * 2.2
		_visual_root.position.y = _base_visual_y + abs(sin(_time_accum * 9.5)) * 0.14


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
			trigger_thinking_tilt()
		"curious":
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3(0.75, 1.15, 1.0)
			trigger_thinking_tilt()
		_:
			if _mouth_mesh:
				_mouth_mesh.scale = Vector3.ONE


## Signature Move 3: Gentle curious thinking tilt + soft squish on wrong answer or hint request.
func trigger_thinking_tilt() -> void:
	if _visual_root == null or _is_jumping:
		return
	if _mouth_mesh:
		_mouth_mesh.scale = Vector3(1.05, 0.92, 1.0)
	var tw := create_tween()
	tw.tween_property(_visual_root, "rotation:z", deg_to_rad(11.0), 0.14).set_trans(Tween.TRANS_SINE)
	tw.parallel().tween_property(_visual_root, "scale", Vector3(1.06, 0.94, 1.06), 0.14)
	tw.tween_property(_visual_root, "rotation:z", deg_to_rad(-8.0), 0.16).set_trans(Tween.TRANS_SINE)
	tw.tween_property(_visual_root, "rotation:z", 0.0, 0.18).set_trans(Tween.TRANS_SINE)
	tw.parallel().tween_property(_visual_root, "scale", Vector3.ONE, 0.18)


## Returns the 3D socket for attaching purchased MathMart Si 0 accessories (hats/glasses).
func get_accessory_socket() -> Node3D:
	return _accessory_socket


## Returns the anchor around Si 0 where purchased floating companions orbit.
func get_companion_anchor() -> Node3D:
	return _companion_anchor


## Immediately equips purchased 3D Si 0 accessories and floating companions from MathMart.
func apply_loadout(loadout: Dictionary) -> void:
	if _accessory_socket:
		for child in _accessory_socket.get_children():
			child.queue_free()
		var acc_id: Variant = loadout.get("si0_accessory", null)
		if acc_id is String and not acc_id.is_empty():
			_spawn_accessory_mesh(acc_id)

	if _companion_anchor:
		for child in _companion_anchor.get_children():
			child.queue_free()
		var comp_id: Variant = loadout.get("floating_companion", null)
		if comp_id is String and not comp_id.is_empty():
			_spawn_companion_mesh(comp_id)


func _build_procedural_si0() -> void:
	_visual_root = Node3D.new()
	_visual_root.name = "VisualRoot"
	_visual_root.position = Vector3(0.0, _base_visual_y, 0.0)
	add_child(_visual_root)

	# Soft ground contact shadow disc grounding Si 0 visually
	var contact_shadow := MeshInstance3D.new()
	contact_shadow.name = "GroundContactShadow"
	var sh_cyl := CylinderMesh.new()
	sh_cyl.top_radius = 0.56
	sh_cyl.bottom_radius = 0.56
	sh_cyl.height = 0.02
	sh_cyl.radial_segments = 24
	contact_shadow.mesh = sh_cyl
	var sh_mat := StandardMaterial3D.new()
	sh_mat.albedo_color = Color(0.06, 0.08, 0.16, 0.34)
	sh_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sh_mat.roughness = 1.0
	contact_shadow.material_override = sh_mat
	contact_shadow.position = Vector3(0.0, 0.02, 0.0)
	add_child(contact_shadow)

	# 1. Smooth high-segment thick rounded torus body (#FFFBEB cozy matte clay)
	var torus := TorusMesh.new()
	torus.inner_radius = 0.23
	torus.outer_radius = 0.59
	torus.rings = 48
	torus.ring_segments = 28

	_body_material = StandardMaterial3D.new()
	_body_material.albedo_color = BODY_COLOR
	_body_material.roughness = 0.78
	_body_material.metallic = 0.0
	_body_material.rim_enabled = true
	_body_material.rim = 0.35
	_body_material.rim_tint = 0.45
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

	# 2. Glossy expressive eyes with crisp white catchlight dots
	var eye_mat := StandardMaterial3D.new()
	eye_mat.albedo_color = EYE_COLOR
	eye_mat.roughness = 0.12
	eye_mat.metallic_specular = 0.9

	var catch_mat := StandardMaterial3D.new()
	catch_mat.albedo_color = Color("#FFFFFF")
	catch_mat.emission_enabled = true
	catch_mat.emission = Color("#FFFFFF")
	catch_mat.emission_energy_multiplier = 1.2

	var eye_sphere := SphereMesh.new()
	eye_sphere.radius = 0.060
	eye_sphere.height = 0.12
	eye_sphere.radial_segments = 16
	eye_sphere.rings = 10

	var catch_sphere := SphereMesh.new()
	catch_sphere.radius = 0.020
	catch_sphere.height = 0.04

	_left_eye = MeshInstance3D.new()
	_left_eye.mesh = eye_sphere
	_left_eye.material_override = eye_mat
	_left_eye.position = Vector3(-0.15, 0.37, 0.185)
	var left_catch := MeshInstance3D.new()
	left_catch.mesh = catch_sphere
	left_catch.material_override = catch_mat
	left_catch.position = Vector3(0.022, 0.024, 0.046)
	_left_eye.add_child(left_catch)
	_visual_root.add_child(_left_eye)

	_right_eye = MeshInstance3D.new()
	_right_eye.mesh = eye_sphere
	_right_eye.material_override = eye_mat
	_right_eye.position = Vector3(0.15, 0.37, 0.185)
	var right_catch := MeshInstance3D.new()
	right_catch.mesh = catch_sphere
	right_catch.material_override = catch_mat
	right_catch.position = Vector3(0.022, 0.024, 0.046)
	_right_eye.add_child(right_catch)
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
		GameManager.loadout_changed.connect(apply_loadout)


func _on_click_area_input_event(
	_camera: Node, event: InputEvent, _pos: Vector3, _normal: Vector3, _shape_idx: int
) -> void:
	if not interactive_click_enabled:
		return
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		trigger_360_jump()
		if GameManager:
			GameManager.record_si0_interaction()
		clicked.emit(self)


func _on_answer_evaluated(result: Dictionary) -> void:
	var evaluation: Dictionary = result.get("evaluation", {})
	var mood: String = String(evaluation.get("mascot_mood", "idle"))
	set_mood(mood)


func _update_idle_motion(_delta: float) -> void:
	if _is_jumping:
		return

	# Gentle floating when happy/celebrating; cozy squash-and-stretch breathing otherwise
	var is_floating: bool = current_mood == "happy" or current_mood == "celebrate"
	var amp: float = hover_amplitude if is_floating else 0.035
	var spd: float = hover_speed if is_floating else 1.8
	var extra_lift: float = 0.18 if is_floating else 0.0
	_visual_root.position.y = _base_visual_y + extra_lift + sin(_time_accum * spd) * amp

	var breath: float = sin(_time_accum * 2.2) * 0.032
	_visual_root.scale = Vector3(1.0 - breath, 1.0 + breath * 1.15, 1.0 - breath)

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


func _update_companion_orbit(_delta: float) -> void:
	if _companion_anchor == null or _companion_anchor.get_child_count() == 0:
		return
	var angle: float = _time_accum * 1.7
	_companion_anchor.position = Vector3(
		cos(angle) * 0.95,
		0.85 + sin(_time_accum * 3.1) * 0.16,
		sin(angle) * 0.65
	)
	_companion_anchor.rotation.y = -angle


func _spawn_accessory_mesh(acc_id: String) -> void:
	var root := Node3D.new()
	match acc_id:
		"acc_ribbon_bow":
			var mat := _toy_mat(Color("#F43F5E"))
			for s in [-1.0, 1.0]:
				var wing := MeshInstance3D.new()
				var box := BoxMesh.new()
				box.size = Vector3(0.24, 0.14, 0.08)
				wing.mesh = box
				wing.material_override = mat
				wing.position = Vector3(0.14 * s, 0.08, 0.08)
				wing.rotation_degrees.z = -18.0 * s
				root.add_child(wing)
		"acc_star_glasses":
			var mat := _toy_mat(Color("#FACC15"))
			for s in [-1.0, 1.0]:
				var ring := MeshInstance3D.new()
				var t := TorusMesh.new()
				t.inner_radius = 0.06
				t.outer_radius = 0.11
				ring.mesh = t
				ring.material_override = mat
				ring.rotation_degrees.x = 90.0
				ring.position = Vector3(0.15 * s, -0.28, 0.22)
				root.add_child(ring)
		"acc_chef_hat":
			var mat := _toy_mat(Color("#FFFFFF"))
			var brim := MeshInstance3D.new()
			var c := CylinderMesh.new()
			c.top_radius = 0.24
			c.bottom_radius = 0.22
			c.height = 0.16
			brim.mesh = c
			brim.material_override = mat
			brim.position = Vector3(0.0, 0.08, 0.0)
			root.add_child(brim)
			var puff := MeshInstance3D.new()
			var sph := SphereMesh.new()
			sph.radius = 0.28
			sph.height = 0.34
			puff.mesh = sph
			puff.material_override = mat
			puff.position = Vector3(0.0, 0.26, 0.0)
			root.add_child(puff)
		"acc_explorer_hat":
			var mat := _toy_mat(Color("#D97706"))
			var brim := MeshInstance3D.new()
			var bc := CylinderMesh.new()
			bc.top_radius = 0.42
			bc.bottom_radius = 0.44
			bc.height = 0.05
			brim.mesh = bc
			brim.material_override = mat
			brim.position = Vector3(0.0, 0.05, 0.0)
			root.add_child(brim)
			var dome := MeshInstance3D.new()
			var dc := CylinderMesh.new()
			dc.top_radius = 0.20
			dc.bottom_radius = 0.26
			dc.height = 0.22
			dome.mesh = dc
			dome.material_override = mat
			dome.position = Vector3(0.0, 0.16, 0.0)
			root.add_child(dome)
		"acc_golden_crown":
			var mat := _toy_mat(Color("#FACC15"))
			mat.metallic = 0.35
			mat.roughness = 0.35
			var band := MeshInstance3D.new()
			var c := CylinderMesh.new()
			c.top_radius = 0.24
			c.bottom_radius = 0.20
			c.height = 0.20
			c.radial_segments = 6
			band.mesh = c
			band.material_override = mat
			band.position = Vector3(0.0, 0.12, 0.0)
			root.add_child(band)
	_accessory_socket.add_child(root)


func _spawn_companion_mesh(comp_id: String) -> void:
	var root := Node3D.new()
	match comp_id:
		"comp_butterfly":
			var mat := _toy_mat(Color("#F472B6"))
			for s in [-1.0, 1.0]:
				var wing := MeshInstance3D.new()
				var box := BoxMesh.new()
				box.size = Vector3(0.24, 0.18, 0.04)
				wing.mesh = box
				wing.material_override = mat
				wing.position = Vector3(0.14 * s, 0.0, 0.0)
				wing.rotation_degrees.z = 22.0 * s
				root.add_child(wing)
		"comp_bluebird":
			var body := MeshInstance3D.new()
			var sph := SphereMesh.new()
			sph.radius = 0.16
			sph.height = 0.28
			body.mesh = sph
			body.material_override = _toy_mat(Color("#38BDF8"))
			root.add_child(body)
		"comp_firefly":
			var orb := MeshInstance3D.new()
			var sph := SphereMesh.new()
			sph.radius = 0.11
			sph.height = 0.22
			orb.mesh = sph
			var mat := _toy_mat(Color("#FDE047"))
			mat.emission_enabled = true
			mat.emission = Color("#FDE047")
			mat.emission_energy_multiplier = 2.0
			orb.material_override = mat
			root.add_child(orb)
		"comp_mini_paper_dragon":
			var body := MeshInstance3D.new()
			var prism := BoxMesh.new()
			prism.size = Vector3(0.22, 0.16, 0.38)
			body.mesh = prism
			body.material_override = _toy_mat(Color("#A78BFA"))
			root.add_child(body)
	_companion_anchor.add_child(root)


func _toy_mat(col: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = 0.72
	return m
