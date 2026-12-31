extends Node3D
## Shared lightweight 3D stage helpers for MathLand 3D mini-games.
## Subclasses override `_build_stage()`, `_render_question(question)`, and `_animate_answer(answer_val, eval_dict)`.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const ShellScene = preload("res://scenes/ui/MiniGameShell.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var minigame_id: String = ""
var district_slug: String = "desa_angka"
var sky_top_color: Color = Color("#38BDF8")
var sky_horizon_color: Color = Color("#BAE6FD")
var ambient_color: Color = Color("#E0F2FE")

var _shell: CanvasLayer
var _si0: Node3D
var _is_animating: bool = false


func _ready() -> void:
	_configure_game()
	_setup_sky()
	_build_stage()

	_shell = ShellScene.instantiate()
	add_child(_shell)
	_shell.answer_selected.connect(_on_answer_selected)
	_shell.replay_requested.connect(_start_new_session)

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)

	if GameManager:
		GameManager.question_presented.connect(_on_question_presented)

	_start_new_session()


func _configure_game() -> void:
	pass


func _build_stage() -> void:
	pass


func _render_question(_question: Dictionary) -> void:
	pass


func _on_before_session_start() -> void:
	pass


func _play_correct_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	if _si0:
		_si0.trigger_360_jump()
	await get_tree().create_timer(0.42).timeout


func _play_wrong_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	await get_tree().create_timer(0.24).timeout


func _start_new_session() -> void:
	_on_before_session_start()
	if GameManager and not minigame_id.is_empty():
		GameManager.start_minigame(minigame_id, district_slug)


func _on_question_presented(question: Dictionary) -> void:
	_render_question(question)


func _on_answer_selected(answer_val: int) -> void:
	if _is_animating or GameManager == null:
		return
	_is_animating = true
	_shell.set_inputs_locked(true)

	var result: Dictionary = GameManager.submit_answer(answer_val)
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))

	if is_correct:
		await _play_correct_animation(answer_val, eval_dict)
	else:
		await _play_wrong_animation(answer_val, eval_dict)

	_is_animating = false
	if not bool(eval_dict.get("session_finished", false)):
		_shell.set_inputs_locked(false)


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = sky_top_color
	sky_mat.sky_horizon_color = sky_horizon_color
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = ambient_color
	env.ambient_light_energy = 0.80
	world_env.environment = env


func matte_mat(col: Color, roughness: float = 0.82) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m


func spawn_si0(pos: Vector3) -> Node3D:
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = pos
	add_child(_si0)
	return _si0


func attach_click_box(parent: Node3D, size: Vector3, answer_val: int) -> Area3D:
	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	area.add_child(col)
	parent.add_child(area)
	area.input_event.connect(func(_c: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			_on_answer_selected(answer_val)
	)
	return area
