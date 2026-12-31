extends "res://scripts/minigames/MiniGameBase.gd"
## District 2: Vault Decoder (Brankas Kode Angka)
## Crack the friendly wooden treasure vault by deducing the secret code from clues.

var _vault_door: Node3D
var _wheel: MeshInstance3D
var _code_lbl: Label3D
var _clue_board: Label3D


func _configure_game() -> void:
	minigame_id = "vault_decoder"
	district_slug = "menara_logika"
	sky_top_color = Color("#A78BFA")
	sky_horizon_color = Color("#FEF3C7")
	ambient_color = Color("#FEF3C7")


func _build_stage() -> void:
	var floor_m := MeshInstance3D.new()
	var pl := PlaneMesh.new()
	pl.size = Vector2(26.0, 20.0)
	floor_m.mesh = pl
	floor_m.material_override = matte_mat(Color("#EDE9FE"), 0.86)
	add_child(floor_m)

	# Vault Body
	var body := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(2.8, 2.8, 2.2)
	body.mesh = bb
	body.material_override = matte_mat(Color("#7C3AED"), 0.72)
	body.position = Vector3(-1.3, 1.4, -0.5)
	add_child(body)

	# Hinged Vault Door + Gold Dial Wheel
	_vault_door = Node3D.new()
	_vault_door.position = Vector3(-2.6, 1.4, 0.62)
	add_child(_vault_door)

	var door_slab := MeshInstance3D.new()
	var db := BoxMesh.new()
	db.size = Vector3(2.6, 2.5, 0.18)
	door_slab.mesh = db
	door_slab.material_override = matte_mat(Color("#A78BFA"), 0.68)
	door_slab.position = Vector3(1.3, 0.0, 0.0)
	_vault_door.add_child(door_slab)

	_wheel = MeshInstance3D.new()
	var torus := TorusMesh.new()
	torus.inner_radius = 0.32
	torus.outer_radius = 0.52
	_wheel.mesh = torus
	_wheel.rotation_degrees.x = 90.0
	_wheel.material_override = matte_mat(Color("#FACC15"), 0.45)
	_wheel.position = Vector3(1.3, -0.15, 0.18)
	_vault_door.add_child(_wheel)

	_code_lbl = Label3D.new()
	_code_lbl.text = "???"
	_code_lbl.font_size = 64
	_code_lbl.modulate = Color("#FEF08A")
	_code_lbl.position = Vector3(1.3, 0.75, 0.14)
	_vault_door.add_child(_code_lbl)

	# Clue Scroll Board on right
	_clue_board = Label3D.new()
	_clue_board.text = "Petunjuk Kode"
	_clue_board.font_size = 40
	_clue_board.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_clue_board.width = 580.0
	_clue_board.modulate = Color("#4C1D95")
	_clue_board.outline_modulate = Color("#FFFBEB")
	_clue_board.outline_size = 8
	_clue_board.position = Vector3(2.1, 1.8, -0.2)
	add_child(_clue_board)

	spawn_si0(Vector3(2.3, 0.05, 1.6))


func _render_question(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	var clues: Array = payload.get("clues", [])
	var lines: Array[String] = ["🔐 Kode Brankas:"]
	for c in clues:
		lines.append(String(c))
	_clue_board.text = "\n".join(lines)
	_code_lbl.text = "??"
	_vault_door.rotation_degrees.y = 0.0


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	_code_lbl.text = str(answer_val)
	var tw := create_tween()
	tw.tween_property(_wheel, "rotation_degrees:z", _wheel.rotation_degrees.z + 360.0, 0.30)
	tw.tween_property(_vault_door, "rotation_degrees:y", -72.0, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	if _si0:
		_si0.trigger_360_jump()
	await tw.finished
	await get_tree().create_timer(0.20).timeout
