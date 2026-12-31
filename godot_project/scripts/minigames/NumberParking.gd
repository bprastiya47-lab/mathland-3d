extends "res://scripts/minigames/MiniGameBase.gd"
## District 1: Number Parking (Parkir Pintar)
## Wooden toy car drives smoothly into the numbered parking bay matching the operation.

var _car: Node3D
var _car_lbl: Label3D
var _slots_root: Node3D
var _slot_x: Dictionary = {}


func _configure_game() -> void:
	minigame_id = "number_parking"
	district_slug = "desa_angka"


func _build_stage() -> void:
	var grass := MeshInstance3D.new()
	var gm := PlaneMesh.new()
	gm.size = Vector2(30.0, 24.0)
	grass.mesh = gm
	grass.material_override = matte_mat(Color("#4ADE80"), 0.88)
	add_child(grass)

	var lot := MeshInstance3D.new()
	var lb := BoxMesh.new()
	lb.size = Vector3(9.5, 0.12, 6.2)
	lot.mesh = lb
	lot.material_override = matte_mat(Color("#E2E8F0"), 0.90)
	lot.position = Vector3(0.0, 0.06, 0.2)
	add_child(lot)

	_slots_root = Node3D.new()
	add_child(_slots_root)

	# Wooden Toy Car
	_car = Node3D.new()
	_car.position = Vector3(0.0, 0.42, 2.3)
	add_child(_car)
	var hull := MeshInstance3D.new()
	var hb := BoxMesh.new()
	hb.size = Vector3(1.25, 0.52, 1.85)
	hull.mesh = hb
	hull.material_override = matte_mat(Color("#FB923C"), 0.72)
	_car.add_child(hull)

	var cabin := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(1.0, 0.45, 0.95)
	cabin.mesh = cb
	cabin.material_override = matte_mat(Color("#FEF3C7"), 0.72)
	cabin.position = Vector3(0.0, 0.42, -0.05)
	_car.add_child(cabin)

	_car_lbl = Label3D.new()
	_car_lbl.text = "5 + 4"
	_car_lbl.font_size = 54
	_car_lbl.modulate = Color("#7C2D12")
	_car_lbl.outline_modulate = Color("#FFFBEB")
	_car_lbl.outline_size = 10
	_car_lbl.position = Vector3(0.0, 1.05, 0.0)
	_car_lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	_car.add_child(_car_lbl)

	spawn_si0(Vector3(-4.2, 0.12, 2.1))


func _render_question(question: Dictionary) -> void:
	for c in _slots_root.get_children():
		c.queue_free()
	_slot_x.clear()
	_car.position = Vector3(0.0, 0.42, 2.3)

	var payload: Dictionary = question.get("payload", {})
	_car_lbl.text = String(payload.get("car_label", "?"))

	var slots: Array = payload.get("slot_numbers", question.get("choices", []))
	var count: int = slots.size()
	for i in range(count):
		var val: int = int(slots[i])
		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 2.25
		_slot_x[val] = x_pos

		var bay := Node3D.new()
		bay.position = Vector3(x_pos, 0.15, -1.35)
		_slots_root.add_child(bay)

		var pad := MeshInstance3D.new()
		var pb := BoxMesh.new()
		pb.size = Vector3(1.65, 0.12, 2.2)
		pad.mesh = pb
		pad.material_override = matte_mat(Color("#B45309"), 0.80)
		bay.add_child(pad)

		var lbl := Label3D.new()
		lbl.text = str(val)
		lbl.font_size = 74
		lbl.modulate = Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.12, 0.0)
		lbl.rotation_degrees.x = -90.0
		bay.add_child(lbl)

		attach_click_box(bay, Vector3(1.7, 0.7, 2.2), val)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	var target_x: float = float(_slot_x.get(answer_val, 0.0))
	var tw := create_tween()
	tw.tween_property(_car, "position", Vector3(target_x, 0.42, -1.2), 0.48).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished


func _play_wrong_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	var tw := create_tween()
	tw.tween_property(_car, "position:z", 1.85, 0.12)
	tw.tween_property(_car, "position:z", 2.3, 0.14)
	await tw.finished
