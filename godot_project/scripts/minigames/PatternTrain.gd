extends "res://scripts/minigames/MiniGameBase.gd"
## District 2: Pattern Train (Pabrik Pola & Kereta Warna)
## Fill the missing colored (Grade 1) or numbered (Grade 2-3) train carriage.

var _train_root: Node3D
var _missing_car_mesh: MeshInstance3D
var _missing_car_lbl: Label3D
var _current_options: Array = []


func _configure_game() -> void:
	minigame_id = "pattern_train"
	district_slug = "menara_logika"
	sky_top_color = Color("#A78BFA")
	sky_horizon_color = Color("#FEF3C7")
	ambient_color = Color("#FEF3C7")


func _build_stage() -> void:
	var ground := MeshInstance3D.new()
	var pl := PlaneMesh.new()
	pl.size = Vector2(32.0, 22.0)
	ground.mesh = pl
	ground.material_override = matte_mat(Color("#FEF3C7"), 0.88)
	add_child(ground)

	# Wooden Railroad Track
	var track := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(14.0, 0.14, 1.35)
	track.mesh = tb
	track.material_override = matte_mat(Color("#B45309"), 0.84)
	track.position = Vector3(0.0, 0.07, 0.0)
	add_child(track)

	_train_root = Node3D.new()
	add_child(_train_root)

	spawn_si0(Vector3(-4.6, 0.12, 1.8))


func _render_question(question: Dictionary) -> void:
	for c in _train_root.get_children():
		c.queue_free()
	_train_root.position = Vector3.ZERO
	_missing_car_mesh = null
	_missing_car_lbl = null

	var payload: Dictionary = question.get("payload", {})
	var labels: Array = payload.get("sequence_labels", [])
	var colors: Array = payload.get("sequence_colors", [])
	var missing_idx: int = int(payload.get("missing_index", 0))
	_current_options = payload.get("options", [])

	var count: int = labels.size()
	for i in range(count):
		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 1.75
		var car := Node3D.new()
		car.position = Vector3(x_pos, 0.65, 0.0)
		_train_root.add_child(car)

		var hull := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(1.38, 0.92, 1.05)
		hull.mesh = box
		var col_hex: String = String(colors[i]) if i < colors.size() else "#A78BFA"
		hull.material_override = matte_mat(Color(col_hex), 0.72)
		car.add_child(hull)

		var lbl := Label3D.new()
		lbl.text = String(labels[i])
		lbl.font_size = 56
		lbl.modulate = Color("#0F172A") if i == missing_idx else Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.05, 0.56)
		car.add_child(lbl)

		if i == missing_idx:
			_missing_car_mesh = hull
			_missing_car_lbl = lbl

		# Cute wooden chimney on first locomotive car
		if i == 0:
			var stack := MeshInstance3D.new()
			var sc := CylinderMesh.new()
			sc.top_radius = 0.16
			sc.bottom_radius = 0.12
			sc.height = 0.45
			stack.mesh = sc
			stack.material_override = matte_mat(Color("#7C3AED"), 0.75)
			stack.position = Vector3(-0.35, 0.68, 0.0)
			car.add_child(stack)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	var chosen_lbl := str(answer_val)
	var chosen_col := Color("#4ADE80")
	for raw_opt in _current_options:
		if raw_opt is Dictionary and int(raw_opt.get("answer_id", -1)) == answer_val:
			chosen_lbl = String(raw_opt.get("label", chosen_lbl))
			var hex: Variant = raw_opt.get("color_hex", null)
			if hex is String and not hex.is_empty():
				chosen_col = Color(hex)

	if _missing_car_mesh:
		_missing_car_mesh.material_override = matte_mat(chosen_col, 0.68)
	if _missing_car_lbl:
		_missing_car_lbl.text = chosen_lbl
		_missing_car_lbl.modulate = Color("#FFFBEB")

	var tw := create_tween()
	tw.tween_property(_train_root, "position:x", -1.4, 0.45).set_trans(Tween.TRANS_SINE)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished
