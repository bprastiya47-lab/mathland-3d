extends "res://scripts/minigames/MiniGameBase.gd"
## District 1: Fair Share Penguins (Pembagian Adil)
## Distribute wooden fish evenly among penguins for concrete visual division.

var _penguins_root: Node3D
var _fish_board: Label3D


func _configure_game() -> void:
	minigame_id = "fair_share_penguins"
	district_slug = "desa_angka"


func _build_stage() -> void:
	var water := MeshInstance3D.new()
	var wm := PlaneMesh.new()
	wm.size = Vector2(30.0, 22.0)
	water.mesh = wm
	water.material_override = matte_mat(Color("#38BDF8"), 0.25)
	water.position = Vector3(0.0, -0.2, 0.0)
	add_child(water)

	# Snowy Ice Floe Deck
	var ice := MeshInstance3D.new()
	var ic := CylinderMesh.new()
	ic.top_radius = 5.4
	ic.bottom_radius = 5.8
	ic.height = 0.65
	ice.mesh = ic
	ice.material_override = matte_mat(Color("#F0F9FF"), 0.84)
	add_child(ice)

	_penguins_root = Node3D.new()
	add_child(_penguins_root)

	_fish_board = Label3D.new()
	_fish_board.text = "🐟 12 Ikan ÷ 3 Penguin"
	_fish_board.font_size = 64
	_fish_board.modulate = Color("#0C4A6E")
	_fish_board.outline_modulate = Color("#FFFBEB")
	_fish_board.outline_size = 12
	_fish_board.position = Vector3(0.0, 2.55, -1.6)
	add_child(_fish_board)

	spawn_si0(Vector3(-3.8, 0.35, 1.4))


func _render_question(question: Dictionary) -> void:
	for c in _penguins_root.get_children():
		c.queue_free()

	var payload: Dictionary = question.get("payload", {})
	var total_fish: int = int(payload.get("total_fish", 8))
	var penguin_count: int = int(payload.get("penguin_count", 2))
	_fish_board.text = "🐟 %d Ikan  ÷  🐧 %d Penguin = ?" % [total_fish, penguin_count]

	var shown_penguins: int = mini(penguin_count, 6)
	for i in range(shown_penguins):
		var x_pos: float = (float(i) - float(shown_penguins - 1) * 0.5) * 1.45
		var p := _make_penguin()
		p.position = Vector3(x_pos, 0.35, -0.2)
		_penguins_root.add_child(p)


func _make_penguin() -> Node3D:
	var p := Node3D.new()
	var body := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.30
	cap.height = 0.92
	body.mesh = cap
	body.material_override = matte_mat(Color("#1E293B"), 0.72)
	body.position = Vector3(0.0, 0.46, 0.0)
	p.add_child(body)

	var belly := MeshInstance3D.new()
	var bs := SphereMesh.new()
	bs.radius = 0.23
	bs.height = 0.55
	belly.mesh = bs
	belly.material_override = matte_mat(Color("#FFFBEB"), 0.78)
	belly.position = Vector3(0.0, 0.40, 0.16)
	p.add_child(belly)

	var beak := MeshInstance3D.new()
	var cone := CylinderMesh.new()
	cone.top_radius = 0.01
	cone.bottom_radius = 0.09
	cone.height = 0.20
	beak.mesh = cone
	beak.rotation_degrees.x = 90.0
	beak.material_override = matte_mat(Color("#FB923C"), 0.65)
	beak.position = Vector3(0.0, 0.72, 0.32)
	p.add_child(beak)

	# Wooden fish bowl in front of penguin
	var bowl := MeshInstance3D.new()
	var bc := CylinderMesh.new()
	bc.top_radius = 0.32
	bc.bottom_radius = 0.26
	bc.height = 0.14
	bowl.mesh = bc
	bowl.material_override = matte_mat(Color("#B45309"), 0.80)
	bowl.position = Vector3(0.0, 0.08, 0.72)
	p.add_child(bowl)
	return p


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	# Pop a celebratory fish count badge above every penguin + happy bounce
	for p in _penguins_root.get_children():
		if p is Node3D:
			var badge := Label3D.new()
			badge.text = "🐟 ×%d" % answer_val
			badge.font_size = 44
			badge.modulate = Color("#0284C7")
			badge.outline_modulate = Color("#FFFBEB")
			badge.outline_size = 8
			badge.position = Vector3(0.0, 1.35, 0.0)
			p.add_child(badge)
			var tw := create_tween()
			tw.tween_property(p, "position:y", 0.85, 0.18)
			tw.tween_property(p, "position:y", 0.35, 0.22).set_trans(Tween.TRANS_BOUNCE)
	if _si0:
		_si0.trigger_360_jump()
	await get_tree().create_timer(0.50).timeout
