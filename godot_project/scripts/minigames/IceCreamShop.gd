extends Node3D
## District 4 Vertical Slice: Ice Cream Shop (Toko Es Krim)
##
## Palette: #FB923C (Coral/Orange) & #F472B6 (Pastel Pink).
## Child calculates ice cream scoop totals (Grade 1-2) and coin change (Grade 2-3)
## at a lively wooden-toy market stall with stacked 3D pastel scoops and Si 0 as shopkeeper.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const ShellScene = preload("res://scenes/ui/MiniGameShell.tscn")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _shell: CanvasLayer
var _si0: Node3D
var _cone_root: Node3D
var _order_board: Label3D
var _paid_board: Label3D
var _is_animating: bool = false


func _ready() -> void:
	_setup_sky()
	_build_shop_stage()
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
		GameManager.start_minigame("ice_cream_shop", "pasar_dunia_nyata")


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#FB923C")
	sky_mat.sky_horizon_color = Color("#FEF3C7")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.62
	env.ambient_light_color = Color("#FFF7ED")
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


func _build_shop_stage() -> void:
	# Market Courtyard Floor
	var floor_m := MeshInstance3D.new()
	var pl := PlaneMesh.new()
	pl.size = Vector2(28.0, 22.0)
	floor_m.mesh = pl
	floor_m.material_override = _matte_mat(Color("#FEF3C7"), 0.88)
	floor_m.position = Vector3(0.0, -0.1, 0.0)
	add_child(floor_m)

	# Coral Wooden Ice Cream Counter (#FB923C)
	var counter := MeshInstance3D.new()
	var cbox := BoxMesh.new()
	cbox.size = Vector3(6.4, 1.4, 1.9)
	counter.mesh = cbox
	counter.material_override = _matte_mat(Color("#FB923C"), 0.78)
	counter.position = Vector3(0.0, 0.7, 0.0)
	add_child(counter)

	# Pastel Pink Striped Awning (#F472B6)
	var awning := MeshInstance3D.new()
	var abox := BoxMesh.new()
	abox.size = Vector3(7.0, 0.45, 2.5)
	awning.mesh = abox
	awning.material_override = _matte_mat(Color("#F472B6"), 0.74)
	awning.position = Vector3(0.0, 3.8, -0.2)
	add_child(awning)

	for s in [-3.1, 3.1]:
		var pole := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.11
		cyl.bottom_radius = 0.12
		cyl.height = 3.8
		pole.mesh = cyl
		pole.material_override = _matte_mat(Color("#FFFBEB"), 0.80)
		pole.position = Vector3(s, 1.9, -0.6)
		add_child(pole)

	# Wooden Menu Order Board (Left of cone)
	_order_board = Label3D.new()
	_order_board.text = "Pesanan Es Krim"
	_order_board.font_size = 46
	_order_board.modulate = Color("#7C2D12")
	_order_board.outline_modulate = Color("#FFFBEB")
	_order_board.outline_size = 10
	_order_board.position = Vector3(-1.95, 2.45, 0.1)
	add_child(_order_board)

	# Payment / Coin Board (Right of cone)
	_paid_board = Label3D.new()
	_paid_board.text = ""
	_paid_board.font_size = 44
	_paid_board.modulate = Color("#047857")
	_paid_board.outline_modulate = Color("#FFFBEB")
	_paid_board.outline_size = 10
	_paid_board.position = Vector3(2.0, 2.45, 0.1)
	add_child(_paid_board)

	# 3D Waffle Cone Stand (Center of counter)
	_cone_root = Node3D.new()
	_cone_root.position = Vector3(0.0, 1.42, 0.2)
	add_child(_cone_root)

	# Si 0 Shopkeeper behind the counter!
	_si0 = Si0MascotScript.new()
	_si0.position = Vector3(1.65, 1.45, -1.15)
	add_child(_si0)


func _on_question_presented(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	var items: Array = payload.get("items", [])
	var mode: String = String(payload.get("order_mode", "total_price"))
	var total_cost: int = int(payload.get("total_cost", 0))
	var customer_paid: int = int(payload.get("customer_paid", total_cost))

	_build_3d_ice_cream_cone(items)

	var lines: Array[String] = ["Pesanan:"]
	for raw_item in items:
		if raw_item is Dictionary:
			lines.append("- %s: %d Koin" % [
				String(raw_item.get("flavor", "Es")),
				int(raw_item.get("price", 0)),
			])
	_order_board.text = "\n".join(lines)

	if mode == "make_change":
		_paid_board.text = "Total: %d Koin\nBayar: %d Koin\nKembalian: ? Koin" % [total_cost, customer_paid]
	else:
		_paid_board.text = "Total Harga:\n? Koin"


func _build_3d_ice_cream_cone(items: Array) -> void:
	for child in _cone_root.get_children():
		child.queue_free()

	# Waffle Cone
	var cone := MeshInstance3D.new()
	var cmesh := CylinderMesh.new()
	cmesh.top_radius = 0.44
	cmesh.bottom_radius = 0.05
	cmesh.height = 1.05
	cone.mesh = cmesh
	cone.material_override = _matte_mat(Color("#D97706"), 0.85)
	cone.position = Vector3(0.0, 0.52, 0.0)
	_cone_root.add_child(cone)

	# Stacked Colorful 3D Scoops matching order flavors
	for i in range(items.size()):
		var it: Dictionary = items[i]
		var scoop_col := Color(String(it.get("color_hex", "#F472B6")))
		var scoop := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.40 - float(i) * 0.03
		sph.height = sph.radius * 1.9
		scoop.mesh = sph
		scoop.material_override = _matte_mat(scoop_col, 0.68)
		scoop.position = Vector3(0.0, 1.16 + float(i) * 0.52, 0.0)
		_cone_root.add_child(scoop)


func _on_answer_selected(answer_val: int) -> void:
	if _is_animating or GameManager == null:
		return
	_is_animating = true
	_shell.set_inputs_locked(true)

	var result: Dictionary = GameManager.submit_answer(answer_val)
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))

	if is_correct:
		# Serve cone with happy bounce!
		var tw := create_tween()
		tw.tween_property(_cone_root, "position:y", 2.05, 0.22).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(_cone_root, "position:y", 1.42, 0.22).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
		if _si0:
			_si0.trigger_360_jump()
		await tw.finished
	else:
		if _si0 and _si0.has_method("trigger_thinking_tilt"):
			_si0.call("trigger_thinking_tilt")
		var tw := create_tween()
		tw.tween_property(_cone_root, "rotation_degrees:z", 10.0, 0.08)
		tw.tween_property(_cone_root, "rotation_degrees:z", -10.0, 0.08)
		tw.tween_property(_cone_root, "rotation_degrees:z", 0.0, 0.08)
		await tw.finished

	_is_animating = false
	if not bool(eval_dict.get("session_finished", false)):
		_shell.set_inputs_locked(false)


func _matte_mat(col: Color, roughness: float = 0.80) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
