extends Node3D
## District 2 Vertical Slice: Balance Scale (Timbangan Ajaib)
##
## Palette: #A78BFA (Lavender) & #FEF3C7 (Warm Cream).
## Physics-style tilting 3D wooden beam scale teaching numerical equivalence (=).
## Dropping the right weight levels the beam to 0° with a joyful glow; wrong weights
## tilt heavier or stay lighter so the child sees concrete visual feedback.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const ShellScene = preload("res://scenes/ui/MiniGameShell.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _shell: CanvasLayer
var _si0: Node3D
var _beam_pivot: Node3D
var _left_pan_items: Node3D
var _right_pan_items: Node3D
var _choice_weights_root: Node3D
var _equation_lbl: Label3D

var _left_total: int = 0
var _right_known_total: int = 0
var _is_animating: bool = false


func _ready() -> void:
	_setup_sky()
	_build_scale_stage()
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
	if GameManager:
		GameManager.start_minigame("balance_scale", "menara_logika")


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#A78BFA")
	sky_mat.sky_horizon_color = Color("#FEF3C7")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.62
	env.ambient_light_color = Color("#FEF3C7")
	env.ambient_light_energy = 0.84
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.96
	env.fog_enabled = true
	env.fog_light_color = Color("#FEF3C7")
	env.fog_density = 0.007
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_hdr_threshold = 1.08
	world_env.environment = env


func _build_scale_stage() -> void:
	# Lavender Courtyard Floor (#A78BFA)
	var floor_mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 7.5
	cyl.bottom_radius = 8.0
	cyl.height = 0.6
	floor_mesh.mesh = cyl
	floor_mesh.material_override = _matte_mat(Color("#A78BFA"), 0.85)
	floor_mesh.position = Vector3(0.0, -0.3, 0.0)
	add_child(floor_mesh)

	# Wooden Balance Fulcrum Pillar (#FEF3C7 & #7C3AED)
	var pillar := MeshInstance3D.new()
	var p_cyl := CylinderMesh.new()
	p_cyl.top_radius = 0.28
	p_cyl.bottom_radius = 0.55
	p_cyl.height = 2.4
	pillar.mesh = p_cyl
	pillar.material_override = _matte_mat(Color("#FEF3C7"), 0.78)
	pillar.position = Vector3(0.0, 1.2, 0.0)
	add_child(pillar)

	# Tilting Beam Pivot
	_beam_pivot = Node3D.new()
	_beam_pivot.position = Vector3(0.0, 2.35, 0.0)
	add_child(_beam_pivot)

	var beam := MeshInstance3D.new()
	var b_box := BoxMesh.new()
	b_box.size = Vector3(5.6, 0.22, 0.36)
	beam.mesh = b_box
	beam.material_override = _matte_mat(Color("#7C3AED"), 0.72)
	_beam_pivot.add_child(beam)

	# Left & Right Scale Pans
	for side_cfg in [[-2.4, "LeftPan"], [2.4, "RightPan"]]:
		var pan_root := Node3D.new()
		pan_root.name = String(side_cfg[1])
		pan_root.position = Vector3(float(side_cfg[0]), 0.18, 0.0)
		_beam_pivot.add_child(pan_root)

		var dish := MeshInstance3D.new()
		var d_cyl := CylinderMesh.new()
		d_cyl.top_radius = 1.05
		d_cyl.bottom_radius = 0.78
		d_cyl.height = 0.18
		dish.mesh = d_cyl
		dish.material_override = _matte_mat(Color("#FEF3C7"), 0.76)
		pan_root.add_child(dish)

		if float(side_cfg[0]) < 0.0:
			_left_pan_items = Node3D.new()
			pan_root.add_child(_left_pan_items)
		else:
			_right_pan_items = Node3D.new()
			pan_root.add_child(_right_pan_items)

	_equation_lbl = Label3D.new()
	_equation_lbl.text = "3 + 4 = 2 + ?"
	_equation_lbl.font_size = 70
	_equation_lbl.modulate = Color("#4C1D95")
	_equation_lbl.outline_modulate = Color("#FFFBEB")
	_equation_lbl.outline_size = 12
	_equation_lbl.position = Vector3(0.0, 3.65, -0.6)
	add_child(_equation_lbl)

	_choice_weights_root = Node3D.new()
	add_child(_choice_weights_root)

	_si0 = Si0MascotScript.new()
	_si0.position = Vector3(-4.2, 0.0, 1.5)
	add_child(_si0)


func _on_question_presented(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	_left_total = int(payload.get("left_total", 10))
	_right_known_total = int(payload.get("right_known_total", 4))

	if _equation_lbl:
		_equation_lbl.text = String(payload.get("equation_display", ""))

	_rebuild_pan_blocks(_left_pan_items, payload.get("left_weights", []), Color("#7C3AED"))
	_rebuild_pan_blocks(_right_pan_items, payload.get("right_known_weights", []), Color("#F59E0B"))
	_spawn_choice_weights(question.get("choices", []))

	# Start tilted down on the left (heavier) side
	_tilt_beam_for_totals(_left_total, _right_known_total)


func _rebuild_pan_blocks(container: Node3D, weights: Array, color: Color) -> void:
	for child in container.get_children():
		child.queue_free()

	var count: int = weights.size()
	for i in range(count):
		var val: int = int(weights[i])
		var x_off: float = (float(i) - float(count - 1) * 0.5) * 0.65
		var y_off: float = 0.42 + float(i / 3) * 0.55
		var blk := _make_weight_block(val, color)
		blk.position = Vector3(clampf(x_off, -0.65, 0.65), y_off, 0.0)
		container.add_child(blk)


func _spawn_choice_weights(choices: Array) -> void:
	for child in _choice_weights_root.get_children():
		child.queue_free()

	var count: int = choices.size()
	for i in range(count):
		var val: int = int(choices[i])
		var x_off: float = (float(i) - float(count - 1) * 0.5) * 1.85
		var holder := _make_weight_block(val, Color("#10B981"))
		holder.position = Vector3(x_off, 0.45, 2.75)
		holder.scale = Vector3(1.25, 1.25, 1.25)
		_choice_weights_root.add_child(holder)

		var area := Area3D.new()
		area.input_ray_pickable = true
		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(0.9, 0.9, 0.9)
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

	# Visually drop candidate weight onto the right pan and tilt physics beam
	var temp_weight := _make_weight_block(answer_val, Color("#10B981"))
	temp_weight.position = Vector3(0.45, 0.45, 0.0)
	_right_pan_items.add_child(temp_weight)
	_tilt_beam_for_totals(_left_total, _right_known_total + answer_val)

	await get_tree().create_timer(0.42).timeout

	var result: Dictionary = GameManager.submit_answer(answer_val)
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))

	if is_correct:
		if _si0:
			_si0.trigger_360_jump()
		await get_tree().create_timer(0.45).timeout
	else:
		if _si0 and _si0.has_method("trigger_thinking_tilt"):
			_si0.call("trigger_thinking_tilt")
		temp_weight.queue_free()
		_tilt_beam_for_totals(_left_total, _right_known_total)

	_is_animating = false
	if not bool(eval_dict.get("session_finished", false)):
		_shell.set_inputs_locked(false)


func _tilt_beam_for_totals(left_sum: int, right_sum: int) -> void:
	var diff: float = float(left_sum - right_sum)
	var target_deg: float = clampf(diff * 2.4, -18.0, 18.0)
	var tw := create_tween()
	tw.tween_property(
		_beam_pivot, "rotation_degrees:z", target_deg, 0.36
	).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)


func _make_weight_block(val: int, color: Color) -> Node3D:
	var root := Node3D.new()
	var m := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.62, 0.62, 0.62)
	m.mesh = box
	m.material_override = _matte_mat(color, 0.72)
	root.add_child(m)

	var lbl := Label3D.new()
	lbl.text = str(val)
	lbl.font_size = 56
	lbl.modulate = Color("#FFFBEB")
	lbl.position = Vector3(0.0, 0.0, 0.34)
	root.add_child(lbl)
	return root


func _matte_mat(col: Color, roughness: float = 0.80) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
