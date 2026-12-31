extends Node3D
## District 1 Vertical Slice: Bridge Crossing (Jembatan Angka)
##
## Palette: #4ADE80 (Grass Green) & #B45309 (Wood Brown).
## Si 0 rolls across a 5-plank wooden bridge as the child picks the right numbered plank
## to repair each missing gap. Wired end-to-end to Rust `question_engine.rs` & `MiniGameShell`.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const ShellScene = preload("res://scenes/ui/MiniGameShell.tscn")
const CozyProps = preload("res://scripts/world/CozyProps3D.gd")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _shell: CanvasLayer
var _si0: Node3D
var _equation_sign: Label3D
var _planks_placed_root: Node3D
var _choice_planks_root: Node3D
var _current_plank_index: int = 0
var _is_animating: bool = false


func _ready() -> void:
	_setup_sky()
	_build_river_stage()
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


func _start_new_session() -> void:
	_current_plank_index = 0
	for child in _planks_placed_root.get_children():
		child.queue_free()
	if _si0:
		_si0.position = Vector3(-4.2, 0.55, 0.0)
	if GameManager:
		GameManager.start_minigame("bridge_crossing", "desa_angka")


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#38BDF8")
	sky_mat.sky_horizon_color = Color("#BAE6FD")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.62
	env.ambient_light_color = Color("#E0F2FE")
	env.ambient_light_energy = 0.84
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.96
	env.fog_enabled = true
	env.fog_light_color = Color("#BAE6FD")
	env.fog_density = 0.007
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_hdr_threshold = 1.08
	world_env.environment = env


func _build_river_stage() -> void:
	# Stylized Animated River Water
	var river := CozyProps.build_stylized_ocean(40.0, 24)
	river.position = Vector3(0.0, -0.35, 0.0)
	add_child(river)

	# Left & Right Green Grass Riverbanks (#4ADE80)
	for x_pos in [-5.4, 5.4]:
		var bank := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(4.2, 1.2, 7.0)
		bank.mesh = box
		bank.material_override = _matte_mat(Color("#4ADE80"), 0.86)
		bank.position = Vector3(x_pos, 0.0, 0.0)
		add_child(bank)

	# Bridge side ropes / rails (#B45309)
	for z_pos in [-0.95, 0.95]:
		var rail := MeshInstance3D.new()
		var rbox := BoxMesh.new()
		rbox.size = Vector3(7.0, 0.14, 0.14)
		rail.mesh = rbox
		rail.material_override = _matte_mat(Color("#B45309"), 0.85)
		rail.position = Vector3(0.0, 0.65, z_pos)
		add_child(rail)

	# Equation Signpost across the river
	var post := MeshInstance3D.new()
	var pbox := BoxMesh.new()
	pbox.size = Vector3(3.8, 1.15, 0.22)
	post.mesh = pbox
	post.material_override = _matte_mat(Color("#FEF3C7"), 0.80)
	post.position = Vector3(0.0, 2.35, -2.2)
	add_child(post)

	_equation_sign = Label3D.new()
	_equation_sign.text = "2 + 3 = ?"
	_equation_sign.font_size = 76
	_equation_sign.modulate = Color("#7C2D12")
	_equation_sign.position = Vector3(0.0, 2.35, -2.06)
	add_child(_equation_sign)

	_planks_placed_root = Node3D.new()
	_planks_placed_root.name = "PlacedPlanks"
	add_child(_planks_placed_root)

	_choice_planks_root = Node3D.new()
	_choice_planks_root.name = "ChoicePlanks"
	add_child(_choice_planks_root)

	# Si 0 ready to cross from left bank
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = Vector3(-4.2, 0.55, 0.0)
	add_child(_si0)


func _on_question_presented(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	_current_plank_index = int(question.get("question_index", 0))
	if _equation_sign:
		_equation_sign.text = String(payload.get("expression", question.get("prompt_text", "")))
	_spawn_3d_choice_planks(question.get("choices", []))


func _spawn_3d_choice_planks(choices: Array) -> void:
	for child in _choice_planks_root.get_children():
		child.queue_free()

	var count: int = choices.size()
	for i in range(count):
		var val: int = int(choices[i])
		var x_offset: float = (float(i) - float(count - 1) * 0.5) * 2.15
		var holder := Node3D.new()
		holder.position = Vector3(x_offset, 0.55, 2.55)
		_choice_planks_root.add_child(holder)

		var plank := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(1.55, 0.24, 1.05)
		plank.mesh = box
		plank.material_override = _matte_mat(Color("#B45309"), 0.80)
		holder.add_child(plank)

		var lbl := Label3D.new()
		lbl.text = str(val)
		lbl.font_size = 72
		lbl.modulate = Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.16, 0.0)
		lbl.rotation_degrees.x = -90.0
		holder.add_child(lbl)

		var area := Area3D.new()
		area.input_ray_pickable = true
		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(1.6, 0.5, 1.1)
		col.shape = shape
		area.add_child(col)
		holder.add_child(area)
		area.input_event.connect(func(_c: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				_on_answer_selected(val)
		)


func _on_answer_selected(answer_val: int) -> void:
	if _is_animating or GameManager == null:
		return
	_is_animating = true
	_shell.set_inputs_locked(true)

	var result: Dictionary = GameManager.submit_answer(answer_val)
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))

	if is_correct:
		_place_repaired_plank(_current_plank_index, answer_val)
		var step_x: float = -2.6 + float(_current_plank_index) * 1.3
		if _si0:
			_si0.roll_to(Vector3(step_x, 0.65, 0.0), 0.55)
		await get_tree().create_timer(0.60).timeout
	else:
		if _si0 and _si0.has_method("trigger_thinking_tilt"):
			_si0.call("trigger_thinking_tilt")
		# Gentle wobble on wrong choice planks
		var tw := create_tween()
		tw.tween_property(_choice_planks_root, "position:x", 0.16, 0.08)
		tw.tween_property(_choice_planks_root, "position:x", -0.16, 0.08)
		tw.tween_property(_choice_planks_root, "position:x", 0.0, 0.08)
		await tw.finished

	_is_animating = false
	if not bool(eval_dict.get("session_finished", false)):
		_shell.set_inputs_locked(false)


func _place_repaired_plank(slot_idx: int, value: int) -> void:
	var x_pos: float = -2.6 + float(slot_idx) * 1.3
	var plank := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.18, 0.22, 1.85)
	plank.mesh = box
	plank.material_override = _matte_mat(Color("#D97706"), 0.78)
	plank.position = Vector3(x_pos, 1.8, 0.0)
	_planks_placed_root.add_child(plank)

	var lbl := Label3D.new()
	lbl.text = str(value)
	lbl.font_size = 54
	lbl.modulate = Color("#FFFBEB")
	lbl.position = Vector3(0.0, 0.14, 0.0)
	lbl.rotation_degrees.x = -90.0
	plank.add_child(lbl)

	var tw := create_tween()
	tw.tween_property(plank, "position:y", 0.45, 0.28).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)


func _matte_mat(col: Color, roughness: float = 0.82) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
