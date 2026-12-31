extends "res://scripts/minigames/MiniGameBase.gd"
## District 3: Clock Tower (Taman Jam Raksasa)
## Read the Giant Wooden Clock hands (Grade 1: exact hours, Grade 2: half-hours, Grade 3: 5-min/quarter).

var _hour_hand: Node3D
var _minute_hand: Node3D
var _clock_glow_face: MeshInstance3D


func _configure_game() -> void:
	minigame_id = "clock_tower"
	district_slug = "teluk_geometri"
	sky_top_color = Color("#38BDF8")
	sky_horizon_color = Color("#FDE68A")


func _build_stage() -> void:
	var garden := MeshInstance3D.new()
	var gm := PlaneMesh.new()
	gm.size = Vector2(28.0, 22.0)
	garden.mesh = gm
	garden.material_override = matte_mat(Color("#FDE68A"), 0.88)
	add_child(garden)

	# Giant Wooden Clock Tower Body
	var tower := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(3.8, 4.4, 1.4)
	tower.mesh = tb
	tower.material_override = matte_mat(Color("#0284C7"), 0.78)
	tower.position = Vector3(0.0, 2.2, -0.8)
	add_child(tower)

	# Cream Clock Face (glows softly at night!)
	_clock_glow_face = MeshInstance3D.new()
	var fc := CylinderMesh.new()
	fc.top_radius = 1.65
	fc.bottom_radius = 1.65
	fc.height = 0.16
	_clock_glow_face.mesh = fc
	var fmat := matte_mat(Color("#FFFBEB"), 0.72)
	fmat.emission = Color("#FDE68A")
	_clock_glow_face.material_override = fmat
	_clock_glow_face.rotation_degrees.x = 90.0
	_clock_glow_face.position = Vector3(0.0, 2.45, -0.04)
	_clock_glow_face.add_to_group("giant_clock_glow")
	add_child(_clock_glow_face)

	# 12 Clock Numerals arranged cleanly around the face
	for h in range(1, 13):
		var angle: float = deg_to_rad(90.0 - float(h) * 30.0)
		var lbl := Label3D.new()
		lbl.text = str(h)
		lbl.font_size = 56
		lbl.modulate = Color("#0F172A")
		lbl.position = Vector3(cos(angle) * 1.28, 2.45 + sin(angle) * 1.28, 0.08)
		add_child(lbl)

	# Orange Short Hour Hand
	_hour_hand = Node3D.new()
	_hour_hand.position = Vector3(0.0, 2.45, 0.12)
	add_child(_hour_hand)
	var h_bar := MeshInstance3D.new()
	var hb := BoxMesh.new()
	hb.size = Vector3(0.16, 0.82, 0.08)
	h_bar.mesh = hb
	h_bar.material_override = matte_mat(Color("#FB923C"), 0.55)
	h_bar.position = Vector3(0.0, 0.36, 0.0)
	_hour_hand.add_child(h_bar)

	# Sky-Blue Long Minute Hand
	_minute_hand = Node3D.new()
	_minute_hand.position = Vector3(0.0, 2.45, 0.18)
	add_child(_minute_hand)
	var m_bar := MeshInstance3D.new()
	var mb := BoxMesh.new()
	mb.size = Vector3(0.11, 1.22, 0.08)
	m_bar.mesh = mb
	m_bar.material_override = matte_mat(Color("#0284C7"), 0.55)
	m_bar.position = Vector3(0.0, 0.54, 0.0)
	_minute_hand.add_child(m_bar)

	spawn_si0(Vector3(-3.3, 0.1, 1.2))


func _render_question(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	var target_h: int = int(payload.get("target_hour", 3))
	var target_m: int = int(payload.get("target_minute", 0))

	var min_deg: float = -float(target_m) * 6.0
	var hour_deg: float = -(float(target_h % 12) + float(target_m) / 60.0) * 30.0

	var tw := create_tween().set_parallel(true)
	tw.tween_property(_minute_hand, "rotation_degrees:z", min_deg, 0.45).set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(_hour_hand, "rotation_degrees:z", hour_deg, 0.45).set_trans(Tween.TRANS_CUBIC)
