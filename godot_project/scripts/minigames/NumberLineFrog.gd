extends "res://scripts/minigames/MiniGameBase.gd"
## District 1: Number Line Frog (Lompat Katak)
## Wooden toy frog leaps along a 3D lily-pad number line (0-20 / 0-100 / 0-1000).

var _frog: Node3D
var _pads_root: Node3D
var _hop_banner: Label3D
var _pad_positions: Dictionary = {}


func _configure_game() -> void:
	minigame_id = "number_line_frog"
	district_slug = "desa_angka"


func _build_stage() -> void:
	var pond := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(30.0, 22.0)
	pond.mesh = pm
	pond.material_override = matte_mat(Color("#38BDF8"), 0.28)
	pond.position = Vector3(0.0, -0.2, 0.0)
	add_child(pond)

	# Number line wooden track rail
	var rail := MeshInstance3D.new()
	var rb := BoxMesh.new()
	rb.size = Vector3(9.4, 0.14, 0.35)
	rail.mesh = rb
	rail.material_override = matte_mat(Color("#B45309"), 0.85)
	rail.position = Vector3(0.0, 0.0, 0.0)
	add_child(rail)

	_pads_root = Node3D.new()
	add_child(_pads_root)

	# Cute Low-Poly Wooden Frog
	_frog = Node3D.new()
	_frog.position = Vector3(-3.5, 0.35, 0.0)
	add_child(_frog)
	var body := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.42
	sph.height = 0.62
	body.mesh = sph
	body.material_override = matte_mat(Color("#22C55E"), 0.72)
	_frog.add_child(body)
	for s in [-1.0, 1.0]:
		var eye := MeshInstance3D.new()
		var es := SphereMesh.new()
		es.radius = 0.11
		es.height = 0.22
		eye.mesh = es
		eye.material_override = matte_mat(Color("#FFFBEB"), 0.5)
		eye.position = Vector3(0.18 * s, 0.30, 0.22)
		_frog.add_child(eye)

	_hop_banner = Label3D.new()
	_hop_banner.text = "Mulai: 5 | Lompat +3"
	_hop_banner.font_size = 62
	_hop_banner.modulate = Color("#064E3B")
	_hop_banner.outline_modulate = Color("#FFFBEB")
	_hop_banner.outline_size = 12
	_hop_banner.position = Vector3(0.0, 2.35, -1.5)
	add_child(_hop_banner)

	spawn_si0(Vector3(-4.4, 0.25, -1.8))


func _render_question(question: Dictionary) -> void:
	for c in _pads_root.get_children():
		c.queue_free()
	_pad_positions.clear()

	var payload: Dictionary = question.get("payload", {})
	var start_pos: int = int(payload.get("start_pos", 0))
	var delta: int = int(payload.get("delta", 1))
	var choices: Array = question.get("choices", [])

	var sign_str := "+%d" % delta if delta >= 0 else "%d" % delta
	_hop_banner.text = "Batu Awal: %d  ->  Lompat %s" % [start_pos, sign_str]

	# Place starting lily pad on left
	var start_x := -3.8
	_spawn_pad(start_x, start_pos, Color("#FEF3C7"), false)
	_frog.position = Vector3(start_x, 0.42, 0.0)

	# Place candidate destination lily pads sorted left-to-right
	var sorted_choices: Array = choices.duplicate()
	sorted_choices.sort()
	var count: int = sorted_choices.size()
	for i in range(count):
		var val: int = int(sorted_choices[i])
		var x_pos: float = -0.8 + float(i) * (5.2 / float(maxi(count - 1, 1)))
		if count == 1:
			x_pos = 1.6
		_pad_positions[val] = x_pos
		_spawn_pad(x_pos, val, Color("#4ADE80"), true)


func _spawn_pad(x_pos: float, value: int, color: Color, clickable: bool) -> void:
	var pad := Node3D.new()
	pad.position = Vector3(x_pos, 0.12, 0.0)
	_pads_root.add_child(pad)

	var disc := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.78
	cyl.bottom_radius = 0.82
	cyl.height = 0.18
	disc.mesh = cyl
	disc.material_override = matte_mat(color, 0.76)
	pad.add_child(disc)

	var lbl := Label3D.new()
	lbl.text = str(value)
	lbl.font_size = 64
	lbl.modulate = Color("#0F172A")
	lbl.position = Vector3(0.0, 0.14, 0.0)
	lbl.rotation_degrees.x = -90.0
	pad.add_child(lbl)

	if clickable:
		attach_click_box(pad, Vector3(1.5, 0.7, 1.5), value)


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	var target_x: float = float(_pad_positions.get(answer_val, 1.8))
	var tw := create_tween()
	tw.tween_property(_frog, "position", Vector3((_frog.position.x + target_x) * 0.5, 2.0, 0.0), 0.24).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(_frog, "position", Vector3(target_x, 0.42, 0.0), 0.24).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished


func _play_wrong_animation(_answer_val: int, _eval_dict: Dictionary) -> void:
	var tw := create_tween()
	tw.tween_property(_frog, "position:y", 0.95, 0.12)
	tw.tween_property(_frog, "position:y", 0.42, 0.12)
	await tw.finished
