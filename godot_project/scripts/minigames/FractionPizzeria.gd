extends "res://scripts/minigames/MiniGameBase.gd"
## District 4: Fraction Pizzeria (Kebun Pecahan / Pizza)
## Visual 3D sliced wooden pizza displaying numerator topped slices over denominator total slices.

var _pizza_root: Node3D
var _pizza_lbl: Label3D


func _configure_game() -> void:
	minigame_id = "fraction_pizzeria"
	district_slug = "pasar_dunia_nyata"
	sky_top_color = Color("#FB923C")
	sky_horizon_color = Color("#FEF3C7")
	ambient_color = Color("#FFF7ED")


func _build_stage() -> void:
	var table := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(8.5, 0.4, 5.5)
	table.mesh = tb
	table.material_override = matte_mat(Color("#FB923C"), 0.80)
	table.position = Vector3(0.0, -0.2, 0.0)
	add_child(table)

	# Wooden Pizza Tray
	var tray := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 2.05
	tc.bottom_radius = 2.15
	tc.height = 0.16
	tray.mesh = tc
	tray.material_override = matte_mat(Color("#B45309"), 0.82)
	tray.position = Vector3(0.0, 0.08, 0.2)
	add_child(tray)

	_pizza_root = Node3D.new()
	_pizza_root.position = Vector3(0.0, 0.24, 0.2)
	add_child(_pizza_root)

	_pizza_lbl = Label3D.new()
	_pizza_lbl.text = "🍕 Pecahan Pizza"
	_pizza_lbl.font_size = 56
	_pizza_lbl.modulate = Color("#7C2D12")
	_pizza_lbl.outline_modulate = Color("#FFFBEB")
	_pizza_lbl.outline_size = 10
	_pizza_lbl.position = Vector3(0.0, 2.35, -1.3)
	add_child(_pizza_lbl)

	spawn_si0(Vector3(-3.2, 0.05, 0.8))


func _render_question(question: Dictionary) -> void:
	for c in _pizza_root.get_children():
		c.queue_free()

	var payload: Dictionary = question.get("payload", {})
	var num: int = int(payload.get("numerator", 1))
	var den: int = maxi(int(payload.get("denominator", 2)), 1)
	_pizza_lbl.text = "🍕 %d potong bertoping dari %d total potong = ?" % [num, den]

	# Build `den` radial pizza slices; first `num` slices have rich coral topping and lift slightly!
	for i in range(den):
		var angle: float = (float(i) / float(den)) * TAU
		var is_topped: bool = i < num
		var slice_holder := Node3D.new()
		slice_holder.rotation.y = angle
		slice_holder.position.y = 0.22 if is_topped else 0.0
		_pizza_root.add_child(slice_holder)

		var wedge := MeshInstance3D.new()
		var wb := BoxMesh.new()
		var arc_w: float = clampf((TAU * 1.15) / float(den) - 0.12, 0.35, 1.8)
		wb.size = Vector3(arc_w, 0.16, 1.45)
		wedge.mesh = wb
		wedge.material_override = matte_mat(
			Color("#EF4444") if is_topped else Color("#FEF3C7"), 0.72
		)
		wedge.position = Vector3(0.0, 0.0, 0.82)
		slice_holder.add_child(wedge)

		if is_topped:
			# Cute golden cheese/pepperoni disc on topped slice
			var pep := MeshInstance3D.new()
			var pc := CylinderMesh.new()
			pc.top_radius = 0.16
			pc.bottom_radius = 0.16
			pc.height = 0.06
			pep.mesh = pc
			pep.material_override = matte_mat(Color("#FACC15"), 0.55)
			pep.position = Vector3(0.0, 0.11, 0.95)
			slice_holder.add_child(pep)


func _play_correct_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	var tw := create_tween()
	tw.tween_property(_pizza_root, "rotation_degrees:y", _pizza_root.rotation_degrees.y + 360.0, 0.45).set_trans(Tween.TRANS_CUBIC)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished
