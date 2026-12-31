extends "res://scripts/minigames/MiniGameBase.gd"
## District 1: Math Builder (Pabrik Balok Angka)
## Stack/combine wooden number blocks to match the target height & value.

var _base_stack_root: Node3D
var _target_pillar: MeshInstance3D
var _target_lbl: Label3D
var _current_lbl: Label3D
var _crates_root: Node3D
var _target_val: int = 10
var _starting_val: int = 4


func _configure_game() -> void:
	minigame_id = "math_builder"
	district_slug = "desa_angka"


func _build_stage() -> void:
	# Grass & wooden workshop deck (#4ADE80 & #B45309)
	var ground := MeshInstance3D.new()
	var pl := PlaneMesh.new()
	pl.size = Vector2(28.0, 22.0)
	ground.mesh = pl
	ground.material_override = matte_mat(Color("#4ADE80"), 0.88)
	add_child(ground)

	var table := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(6.6, 0.45, 2.4)
	table.mesh = tb
	table.material_override = matte_mat(Color("#B45309"), 0.82)
	table.position = Vector3(0.0, 0.22, -0.4)
	add_child(table)

	# Target Goal Tower (right side of workshop)
	_target_pillar = MeshInstance3D.new()
	var tp_box := BoxMesh.new()
	tp_box.size = Vector3(1.1, 2.2, 1.1)
	_target_pillar.mesh = tp_box
	_target_pillar.material_override = matte_mat(Color("#FEF3C7"), 0.72)
	_target_pillar.position = Vector3(1.75, 1.55, -0.4)
	add_child(_target_pillar)

	_target_lbl = Label3D.new()
	_target_lbl.text = "Target: 10"
	_target_lbl.font_size = 54
	_target_lbl.modulate = Color("#7C2D12")
	_target_lbl.outline_modulate = Color("#FFFBEB")
	_target_lbl.outline_size = 10
	_target_lbl.position = Vector3(1.75, 3.05, -0.4)
	add_child(_target_lbl)

	# Player Stack (left side of workshop)
	_base_stack_root = Node3D.new()
	_base_stack_root.position = Vector3(-1.35, 0.45, -0.4)
	add_child(_base_stack_root)

	_current_lbl = Label3D.new()
	_current_lbl.text = "Ada: 4 + ?"
	_current_lbl.font_size = 52
	_current_lbl.modulate = Color("#065F46")
	_current_lbl.outline_modulate = Color("#FFFBEB")
	_current_lbl.outline_size = 10
	_current_lbl.position = Vector3(-1.35, 3.05, -0.4)
	add_child(_current_lbl)

	_crates_root = Node3D.new()
	add_child(_crates_root)

	spawn_si0(Vector3(-3.8, 0.05, 0.6))


func _render_question(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	_target_val = int(payload.get("target_value", 10))
	_starting_val = int(payload.get("starting_blocks", 4))

	_target_lbl.text = "Target: %d" % _target_val
	_current_lbl.text = "Sudah ada: %d\n+ ?" % _starting_val

	for c in _base_stack_root.get_children():
		c.queue_free()

	var ratio: float = clampf(float(_starting_val) / float(maxi(_target_val, 1)), 0.15, 0.92)
	var base_h: float = 2.2 * ratio
	var base_blk := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.1, base_h, 1.1)
	base_blk.mesh = bm
	base_blk.material_override = matte_mat(Color("#D97706"), 0.76)
	base_blk.position = Vector3(0.0, base_h * 0.5, 0.0)
	_base_stack_root.add_child(base_blk)

	# Spawn clickable 3D block crates in foreground
	for c in _crates_root.get_children():
		c.queue_free()
	var choices: Array = question.get("choices", [])
	for i in range(choices.size()):
		var val: int = int(choices[i])
		var x_pos: float = (float(i) - float(choices.size() - 1) * 0.5) * 1.95
		var crate := Node3D.new()
		crate.position = Vector3(x_pos, 0.55, 2.35)
		_crates_root.add_child(crate)

		var m := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(1.15, 0.85, 0.95)
		m.mesh = box
		m.material_override = matte_mat(Color("#FB923C"), 0.76)
		crate.add_child(m)

		var lbl := Label3D.new()
		lbl.text = "+%d" % val
		lbl.font_size = 58
		lbl.modulate = Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.05, 0.50)
		crate.add_child(lbl)

		attach_click_box(crate, Vector3(1.2, 0.9, 1.0), val)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	# Drop matching top wooden block to level with target tower!
	var ratio_rem: float = clampf(float(answer_val) / float(maxi(_target_val, 1)), 0.15, 0.85)
	var add_h: float = 2.2 * ratio_rem
	var top_blk := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.1, add_h, 1.1)
	top_blk.mesh = bm
	top_blk.material_override = matte_mat(Color("#10B981"), 0.70)
	var final_y: float = 2.2 - (add_h * 0.5)
	top_blk.position = Vector3(0.0, 3.6, 0.0)
	_base_stack_root.add_child(top_blk)

	_current_lbl.text = "%d + %d = %d OK!" % [_starting_val, answer_val, _target_val]
	var tw := create_tween()
	tw.tween_property(top_blk, "position:y", final_y, 0.34).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished
	await get_tree().create_timer(0.25).timeout


func _play_wrong_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	var tw := create_tween()
	tw.tween_property(_crates_root, "position:x", 0.15, 0.08)
	tw.tween_property(_crates_root, "position:x", -0.15, 0.08)
	tw.tween_property(_crates_root, "position:x", 0.0, 0.08)
	await tw.finished
