extends "res://scripts/minigames/MiniGameBase.gd"
## District 3: Math Launch (Meriam Benteng Balok)
## Aim and fire the friendly wooden confetti cannon at floating fort targets.

var _cannon_pivot: Node3D
var _confetti_ball: MeshInstance3D
var _targets_root: Node3D
var _expr_lbl: Label3D
var _target_nodes: Dictionary = {}


func _configure_game() -> void:
	minigame_id = "math_launch"
	district_slug = "teluk_geometri"
	sky_top_color = Color("#38BDF8")
	sky_horizon_color = Color("#FDE68A")


func _build_stage() -> void:
	var sand := MeshInstance3D.new()
	var sm := PlaneMesh.new()
	sm.size = Vector2(32.0, 24.0)
	sand.mesh = sm
	sand.material_override = matte_mat(Color("#FDE68A"), 0.88)
	add_child(sand)

	# Friendly Wooden Confetti Cannon in foreground
	_cannon_pivot = Node3D.new()
	_cannon_pivot.position = Vector3(0.0, 0.75, 2.8)
	add_child(_cannon_pivot)

	var barrel := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.28
	cyl.bottom_radius = 0.36
	cyl.height = 1.4
	barrel.mesh = cyl
	barrel.rotation_degrees.x = -70.0
	barrel.material_override = matte_mat(Color("#0284C7"), 0.65)
	_cannon_pivot.add_child(barrel)

	_confetti_ball = MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.24
	sph.height = 0.48
	_confetti_ball.mesh = sph
	_confetti_ball.material_override = matte_mat(Color("#FACC15"), 0.4)
	_confetti_ball.visible = false
	add_child(_confetti_ball)

	_expr_lbl = Label3D.new()
	_expr_lbl.text = "3 × 4"
	_expr_lbl.font_size = 64
	_expr_lbl.modulate = Color("#0C4A6E")
	_expr_lbl.outline_modulate = Color("#FFFBEB")
	_expr_lbl.outline_size = 12
	_expr_lbl.position = Vector3(0.0, 3.35, -1.8)
	add_child(_expr_lbl)

	_targets_root = Node3D.new()
	add_child(_targets_root)

	spawn_si0(Vector3(-2.6, 0.1, 2.4))


func _render_question(question: Dictionary) -> void:
	for c in _targets_root.get_children():
		c.queue_free()
	_target_nodes.clear()
	_confetti_ball.visible = false

	var payload: Dictionary = question.get("payload", {})
	_expr_lbl.text = String(payload.get("expression", "?"))

	var targets: Array = payload.get("target_numbers", question.get("choices", []))
	var count: int = targets.size()
	for i in range(count):
		var val: int = int(targets[i])
		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 2.45
		var fort := Node3D.new()
		fort.position = Vector3(x_pos, 1.45, -1.8)
		_targets_root.add_child(fort)
		_target_nodes[val] = fort

		var block := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(1.5, 1.5, 0.65)
		block.mesh = box
		block.material_override = matte_mat(Color("#38BDF8"), 0.70)
		fort.add_child(block)

		var lbl := Label3D.new()
		lbl.text = str(val)
		lbl.font_size = 70
		lbl.modulate = Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.0, 0.36)
		fort.add_child(lbl)

		attach_click_box(fort, Vector3(1.6, 1.6, 0.8), val)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	var target_node: Node3D = _target_nodes.get(answer_val, null)
	var dest: Vector3 = target_node.global_position if target_node else Vector3(0.0, 1.5, -1.8)
	_confetti_ball.global_position = _cannon_pivot.global_position + Vector3(0.0, 0.4, -0.5)
	_confetti_ball.visible = true

	var mid := (_confetti_ball.global_position + dest) * 0.5 + Vector3(0.0, 1.6, 0.0)
	var tw := create_tween()
	tw.tween_property(_confetti_ball, "global_position", mid, 0.18).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(_confetti_ball, "global_position", dest, 0.18).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	await tw.finished

	if target_node:
		var hit_tw := create_tween()
		hit_tw.tween_property(target_node, "scale", Vector3(1.25, 1.25, 1.25), 0.12)
		hit_tw.tween_property(target_node, "scale", Vector3(0.01, 0.01, 0.01), 0.18)
		await hit_tw.finished
	_confetti_ball.visible = false
	if _si0:
		_si0.trigger_360_jump()
