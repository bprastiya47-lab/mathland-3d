extends "res://scripts/minigames/MiniGameBase.gd"
## District 3: Measurement Garden (Penggaris & Tinggi Pohon)
## Measure and compare wooden trees & sunflowers with a 3D ruler (blocks / cm / m).

var _plants_root: Node3D
var _ruler_lbl: Label3D


func _configure_game() -> void:
	minigame_id = "measurement_garden"
	district_slug = "teluk_geometri"
	sky_top_color = Color("#38BDF8")
	sky_horizon_color = Color("#FDE68A")


func _build_stage() -> void:
	var garden := MeshInstance3D.new()
	var gm := PlaneMesh.new()
	gm.size = Vector2(28.0, 22.0)
	garden.mesh = gm
	garden.material_override = matte_mat(Color("#4ADE80"), 0.88)
	add_child(garden)

	# Giant Yellow Wooden Ruler Standing Upright (#FDE68A)
	var ruler := MeshInstance3D.new()
	var rb := BoxMesh.new()
	rb.size = Vector3(0.55, 4.2, 0.18)
	ruler.mesh = rb
	ruler.material_override = matte_mat(Color("#FDE68A"), 0.78)
	ruler.position = Vector3(-1.8, 2.1, -0.5)
	add_child(ruler)

	for i in range(1, 11):
		var tick := MeshInstance3D.new()
		var tb := BoxMesh.new()
		tb.size = Vector3(0.32, 0.05, 0.22)
		tick.mesh = tb
		tick.material_override = matte_mat(Color("#B45309"), 0.75)
		tick.position = Vector3(-1.68, float(i) * 0.38, -0.5)
		add_child(tick)

	_ruler_lbl = Label3D.new()
	_ruler_lbl.text = "Penggaris Taman"
	_ruler_lbl.font_size = 50
	_ruler_lbl.modulate = Color("#0C4A6E")
	_ruler_lbl.outline_modulate = Color("#FFFBEB")
	_ruler_lbl.outline_size = 10
	_ruler_lbl.position = Vector3(1.6, 3.3, -0.5)
	add_child(_ruler_lbl)

	_plants_root = Node3D.new()
	add_child(_plants_root)

	spawn_si0(Vector3(-3.6, 0.1, 1.4))


func _render_question(question: Dictionary) -> void:
	for c in _plants_root.get_children():
		c.queue_free()

	var payload: Dictionary = question.get("payload", {})
	var plant_name: String = String(payload.get("plant_name", "Pohon"))
	var h1: int = int(payload.get("primary_height", 5))
	var h2_v: Variant = payload.get("secondary_height", null)
	var unit: String = String(payload.get("unit_label", "cm"))
	var mode: String = String(payload.get("mode", "read_cm"))

	var max_scale: float = 10.0 if unit == "balok" else (100.0 if h1 <= 100 else 900.0)
	var vis_h1: float = clampf((float(h1) / max_scale) * 3.8, 0.8, 3.8)
	_spawn_tree(Vector3(0.0, 0.0, -0.5), vis_h1, Color("#22C55E"), "%s A\n%d %s" % [plant_name, h1, unit] if mode != "count_blocks" else "%s\n(%d balok)" % [plant_name, h1])

	if h2_v != null:
		var h2: int = int(h2_v)
		var vis_h2: float = clampf((float(h2) / max_scale) * 3.8, 0.6, 3.5)
		_spawn_tree(Vector3(2.1, 0.0, -0.5), vis_h2, Color("#FB923C"), "Tanaman B\n%d %s" % [h2, unit])
		_ruler_lbl.text = "Bandingkan Tinggi:\n%d %s - %d %s = ?" % [h1, unit, h2, unit]
	elif mode == "convert_m_to_cm":
		_ruler_lbl.text = "1 m = 100 cm\nBerapa cm tingginya?"
	else:
		_ruler_lbl.text = "Ukur Tinggi %s\n(Satuan: %s)" % [plant_name, unit]


func _spawn_tree(pos: Vector3, height: float, crown_col: Color, tag: String) -> void:
	var t := Node3D.new()
	t.position = pos
	_plants_root.add_child(t)

	var trunk := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.14
	tc.bottom_radius = 0.18
	tc.height = height
	trunk.mesh = tc
	trunk.material_override = matte_mat(Color("#B45309"), 0.85)
	trunk.position = Vector3(0.0, height * 0.5, 0.0)
	t.add_child(trunk)

	var crown := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.55
	sph.height = 0.95
	crown.mesh = sph
	crown.material_override = matte_mat(crown_col, 0.78)
	crown.position = Vector3(0.0, height, 0.0)
	t.add_child(crown)

	var lbl := Label3D.new()
	lbl.text = tag
	lbl.font_size = 40
	lbl.modulate = Color("#0F172A")
	lbl.outline_modulate = Color("#FFFBEB")
	lbl.outline_size = 8
	lbl.position = Vector3(0.0, height + 0.85, 0.0)
	t.add_child(lbl)
