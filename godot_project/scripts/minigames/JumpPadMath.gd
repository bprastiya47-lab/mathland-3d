extends "res://scripts/minigames/MiniGameBase.gd"
## District 4: Jump Pad Math (Roda Kuis Cepat)
## Playful glowing spring jump pads with joyful bounce physics launching Si 0.

var _pads_root: Node3D
var _expr_lbl: Label3D
var _pad_positions: Dictionary = {}


func _configure_game() -> void:
	minigame_id = "jump_pad_math"
	district_slug = "pasar_dunia_nyata"
	sky_top_color = Color("#FB923C")
	sky_horizon_color = Color("#F472B6")
	ambient_color = Color("#FFF7ED")


func _build_stage() -> void:
	var floor_m := MeshInstance3D.new()
	var fc := CylinderMesh.new()
	fc.top_radius = 7.2
	fc.bottom_radius = 7.8
	fc.height = 0.5
	floor_m.mesh = fc
	floor_m.material_override = matte_mat(Color("#FEF3C7"), 0.86)
	floor_m.position = Vector3(0.0, -0.25, 0.0)
	add_child(floor_m)

	_expr_lbl = Label3D.new()
	_expr_lbl.text = "5 + 5 = ?"
	_expr_lbl.font_size = 74
	_expr_lbl.modulate = Color("#7C2D12")
	_expr_lbl.outline_modulate = Color("#FFFBEB")
	_expr_lbl.outline_size = 14
	_expr_lbl.position = Vector3(0.0, 3.15, -1.6)
	add_child(_expr_lbl)

	_pads_root = Node3D.new()
	add_child(_pads_root)

	spawn_si0(Vector3(0.0, 0.1, 2.3))


func _render_question(question: Dictionary) -> void:
	for c in _pads_root.get_children():
		c.queue_free()
	_pad_positions.clear()

	if _si0:
		_si0.position = Vector3(0.0, 0.1, 2.3)

	var payload: Dictionary = question.get("payload", {})
	_expr_lbl.text = String(payload.get("expression", "?"))

	var pad_colors: Array = payload.get("pad_colors", ["#FB923C", "#F472B6", "#38BDF8", "#4ADE80"])
	var choices: Array = question.get("choices", [])
	var count: int = choices.size()
	for i in range(count):
		var val: int = int(choices[i])
		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 2.25
		var pos := Vector3(x_pos, 0.25, -0.35)
		_pad_positions[val] = pos

		var pad := Node3D.new()
		pad.position = pos
		_pads_root.add_child(pad)

		# Spring Coil Base
		var spring := MeshInstance3D.new()
		var sc := CylinderMesh.new()
		sc.top_radius = 0.35
		sc.bottom_radius = 0.42
		sc.height = 0.35
		spring.mesh = sc
		spring.material_override = matte_mat(Color("#CBD5E1"), 0.5)
		pad.add_child(spring)

		# Colorful Trampoline Disc
		var disc := MeshInstance3D.new()
		var dc := CylinderMesh.new()
		dc.top_radius = 0.85
		dc.bottom_radius = 0.85
		dc.height = 0.18
		disc.mesh = dc
		var hex: String = String(pad_colors[i % pad_colors.size()])
		disc.material_override = matte_mat(Color(hex), 0.65)
		disc.position = Vector3(0.0, 0.24, 0.0)
		pad.add_child(disc)

		var lbl := Label3D.new()
		lbl.text = str(val)
		lbl.font_size = 66
		lbl.modulate = Color("#FFFBEB")
		lbl.position = Vector3(0.0, 0.36, 0.0)
		lbl.rotation_degrees.x = -90.0
		pad.add_child(lbl)

		attach_click_box(pad, Vector3(1.6, 0.8, 1.6), val)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	var pad_pos: Vector3 = _pad_positions.get(answer_val, Vector3(0.0, 0.35, -0.35))
	if _si0:
		var tw := create_tween()
		tw.tween_property(_si0, "position", Vector3(pad_pos.x, 2.2, pad_pos.z), 0.22).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(_si0, "position", Vector3(pad_pos.x, 0.65, pad_pos.z), 0.18).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		tw.tween_callback(func() -> void:
			_si0.trigger_360_jump()
		)
		await tw.finished
		await get_tree().create_timer(0.28).timeout
