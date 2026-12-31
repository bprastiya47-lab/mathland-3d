extends Node3D
## District 3 Vertical Slice: Shape Submarine (Akuarium Geometri)
##
## Palette: #38BDF8 (Ocean Blue) & #FDE68A (Golden Sand).
## Child steers the yellow submarine through glowing underwater 2D/3D shape gates
## (Grade 1: 2D shapes; Grade 2: 2D + basic 3D; Grade 3: full 3D shapes & properties).

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const ShellScene = preload("res://scenes/ui/MiniGameShell.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _shell: CanvasLayer
var _submarine: Node3D
var _si0: Node3D
var _gates_root: Node3D
var _gate_positions: Dictionary = {}
var _elapsed: float = 0.0
var _is_animating: bool = false


func _ready() -> void:
	_setup_underwater_sky()
	_build_aquarium_stage()
	if camera:
		var target_pos: Vector3 = camera.position
		camera.position = target_pos + Vector3(0.0, 1.15, 1.85)
		create_tween().tween_property(camera, "position", target_pos, 0.55).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

	_shell = ShellScene.instantiate()
	add_child(_shell)
	_shell.answer_selected.connect(_on_answer_selected)
	_shell.replay_requested.connect(_start_new_session)

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)

	if GameManager:
		GameManager.question_presented.connect(_on_question_presented)
		GameManager.hint_shown.connect(_on_hint_shown)

	_start_new_session()


func _exit_tree() -> void:
	if GameManager:
		if GameManager.question_presented.is_connected(_on_question_presented):
			GameManager.question_presented.disconnect(_on_question_presented)
		if GameManager.hint_shown.is_connected(_on_hint_shown):
			GameManager.hint_shown.disconnect(_on_hint_shown)


func _on_hint_shown(_txt: String) -> void:
	if _si0 and _si0.has_method("trigger_thinking_tilt"):
		_si0.call("trigger_thinking_tilt")


func _process(delta: float) -> void:
	_elapsed += delta
	if _submarine and not _is_animating:
		_submarine.position.y = 1.15 + sin(_elapsed * 2.4) * 0.14
	if _gates_root:
		for gate in _gates_root.get_children():
			if gate is Node3D:
				var shape_holder := gate.get_node_or_null("ShapeHolder")
				if shape_holder is Node3D:
					(shape_holder as Node3D).rotation.y += delta * 1.15


func _start_new_session() -> void:
	if _submarine:
		_submarine.position = Vector3(0.0, 1.15, 3.0)
	if GameManager:
		GameManager.start_minigame("shape_submarine", "teluk_geometri")


func _setup_underwater_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#0284C7")
	sky_mat.sky_horizon_color = Color("#38BDF8")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.65
	env.ambient_light_color = Color("#BAE6FD")
	env.ambient_light_energy = 0.88
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.96
	env.fog_enabled = true
	env.fog_light_color = Color("#38BDF8")
	env.fog_density = 0.012
	env.glow_enabled = true
	env.glow_intensity = 0.40
	env.glow_hdr_threshold = 1.05
	world_env.environment = env


func _build_aquarium_stage() -> void:
	# Golden Sand Ocean Floor (#FDE68A)
	var sand := MeshInstance3D.new()
	var sm := PlaneMesh.new()
	sm.size = Vector2(36.0, 30.0)
	sand.mesh = sm
	sand.material_override = _matte_mat(Color("#FDE68A"), 0.90)
	sand.position = Vector3(0.0, -0.2, 0.0)
	add_child(sand)

	# Rising Aquarium Bubbles
	var bubbles := CPUParticles3D.new()
	bubbles.position = Vector3(0.0, 0.0, -1.0)
	bubbles.amount = 24
	bubbles.lifetime = 3.8
	bubbles.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	bubbles.emission_box_extents = Vector3(6.0, 0.4, 3.0)
	bubbles.gravity = Vector3(0.0, 1.2, 0.0)
	var bm := SphereMesh.new()
	bm.radius = 0.08
	bm.height = 0.16
	bm.material = _matte_mat(Color("#E0F2FE"), 0.2)
	bubbles.mesh = bm
	add_child(bubbles)

	# Yellow Wooden Toy Submarine + Si 0 Co-Pilot
	_submarine = Node3D.new()
	_submarine.position = Vector3(0.0, 1.15, 3.0)
	add_child(_submarine)

	var hull := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.52
	cap.height = 1.9
	hull.mesh = cap
	hull.rotation_degrees.x = 90.0
	hull.material_override = _matte_mat(Color("#FDE047"), 0.62)
	_submarine.add_child(hull)

	var dome := MeshInstance3D.new()
	var dsph := SphereMesh.new()
	dsph.radius = 0.36
	dsph.height = 0.52
	dome.mesh = dsph
	dome.position = Vector3(0.0, 0.46, 0.0)
	dome.material_override = _matte_mat(Color("#38BDF8"), 0.25)
	_submarine.add_child(dome)

	_si0 = Si0MascotScript.new()
	_si0.scale = Vector3(0.45, 0.45, 0.45)
	_si0.position = Vector3(0.0, 0.28, 0.0)
	_si0.interactive_click_enabled = false
	_submarine.add_child(_si0)

	_gates_root = Node3D.new()
	add_child(_gates_root)


func _on_question_presented(question: Dictionary) -> void:
	for child in _gates_root.get_children():
		child.queue_free()
	_gate_positions.clear()

	if _submarine:
		var tw := create_tween()
		tw.tween_property(_submarine, "position", Vector3(0.0, 1.15, 3.0), 0.35)

	var payload: Dictionary = question.get("payload", {})
	var options: Array = payload.get("options", [])
	var count: int = options.size()

	for i in range(count):
		var opt: Dictionary = options[i]
		var ans_id: int = int(opt.get("answer_id", i))
		var slug: String = String(opt.get("shape_slug", "kubus"))
		var label_txt: String = String(opt.get("label", slug))
		var col := Color(String(opt.get("color_hex", "#FB923C")))

		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 2.9
		var gate_pos := Vector3(x_pos, 1.6, -1.6)
		_gate_positions[ans_id] = gate_pos

		var gate := Node3D.new()
		gate.position = gate_pos
		_gates_root.add_child(gate)

		# Glowing Ring Arch
		var ring := MeshInstance3D.new()
		var torus := TorusMesh.new()
		torus.inner_radius = 0.92
		torus.outer_radius = 1.12
		ring.mesh = torus
		ring.rotation_degrees.x = 90.0
		ring.material_override = _matte_mat(Color("#FEF3C7"), 0.55)
		gate.add_child(ring)

		# Rotating 2D/3D Geometric Shape inside Gate
		var shape_holder := Node3D.new()
		shape_holder.name = "ShapeHolder"
		gate.add_child(shape_holder)
		shape_holder.add_child(_build_shape_mesh(slug, col))

		# Label below gate
		var lbl := Label3D.new()
		lbl.text = label_txt
		lbl.font_size = 44
		lbl.modulate = Color("#FFFBEB")
		lbl.outline_modulate = Color("#0C4A6E")
		lbl.outline_size = 10
		lbl.position = Vector3(0.0, -1.35, 0.0)
		gate.add_child(lbl)

		# Clickable Area3D
		var area := Area3D.new()
		area.input_ray_pickable = true
		var col_shape := CollisionShape3D.new()
		var sph := SphereShape3D.new()
		sph.radius = 1.15
		col_shape.shape = sph
		area.add_child(col_shape)
		gate.add_child(area)
		area.input_event.connect(func(_c: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				_on_answer_selected(ans_id)
		)


func _on_answer_selected(answer_id: int) -> void:
	if _is_animating or GameManager == null:
		return
	_is_animating = true
	_shell.set_inputs_locked(true)

	var target_pos: Vector3 = _gate_positions.get(answer_id, Vector3(0.0, 1.5, -1.6))
	var tw := create_tween()
	tw.tween_property(
		_submarine, "position", Vector3(target_pos.x, target_pos.y, 0.4), 0.35
	).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await tw.finished

	var result: Dictionary = GameManager.submit_answer(answer_id)
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))

	if is_correct:
		var pass_tw := create_tween()
		pass_tw.tween_property(_submarine, "position:z", -3.2, 0.38)
		await pass_tw.finished
	else:
		if _si0 and _si0.has_method("trigger_thinking_tilt"):
			_si0.call("trigger_thinking_tilt")
		# Gentle bounce back on wrong gate
		var back_tw := create_tween()
		back_tw.tween_property(_submarine, "position", Vector3(0.0, 1.15, 3.0), 0.30)
		await back_tw.finished

	_is_animating = false
	if not bool(eval_dict.get("session_finished", false)):
		_shell.set_inputs_locked(false)


func _build_shape_mesh(slug: String, color: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var mat := _matte_mat(color, 0.65)
	match slug:
		"lingkaran":
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.56
			cyl.bottom_radius = 0.56
			cyl.height = 0.14
			m.mesh = cyl
			m.rotation_degrees.x = 90.0
		"segitiga":
			var prism := PrismMesh.new()
			prism.size = Vector3(0.95, 0.85, 0.16)
			m.mesh = prism
		"persegi":
			var sq := BoxMesh.new()
			sq.size = Vector3(0.85, 0.85, 0.16)
			m.mesh = sq
		"persegi_panjang":
			var rect := BoxMesh.new()
			rect.size = Vector3(1.18, 0.62, 0.16)
			m.mesh = rect
		"kubus":
			var cube := BoxMesh.new()
			cube.size = Vector3(0.82, 0.82, 0.82)
			m.mesh = cube
		"balok":
			var blk := BoxMesh.new()
			blk.size = Vector3(1.12, 0.64, 0.68)
			m.mesh = blk
		"bola":
			var sph := SphereMesh.new()
			sph.radius = 0.50
			sph.height = 1.0
			m.mesh = sph
		"tabung":
			var tb := CylinderMesh.new()
			tb.top_radius = 0.42
			tb.bottom_radius = 0.42
			tb.height = 0.96
			m.mesh = tb
		"kerucut":
			var cone := CylinderMesh.new()
			cone.top_radius = 0.02
			cone.bottom_radius = 0.52
			cone.height = 1.0
			m.mesh = cone
		"limas":
			var pyr := CylinderMesh.new()
			pyr.top_radius = 0.02
			pyr.bottom_radius = 0.56
			pyr.height = 0.95
			pyr.radial_segments = 4
			m.mesh = pyr
		_:
			var fallback := BoxMesh.new()
			fallback.size = Vector3(0.8, 0.8, 0.8)
			m.mesh = fallback
	m.material_override = mat
	return m


func _matte_mat(col: Color, roughness: float = 0.78) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
