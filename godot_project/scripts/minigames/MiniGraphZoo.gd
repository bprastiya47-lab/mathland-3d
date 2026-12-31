extends "res://scripts/minigames/MiniGameBase.gd"
## District 4: Mini Graph Zoo (Diagram Kebun Binatang)
## Count wooden zoo animals and read 3D stacked wooden bar charts.

var _bars_root: Node3D
var _legend_lbl: Label3D


func _configure_game() -> void:
	minigame_id = "mini_graph_zoo"
	district_slug = "pasar_dunia_nyata"
	sky_top_color = Color("#FB923C")
	sky_horizon_color = Color("#FEF3C7")
	ambient_color = Color("#FFF7ED")


func _build_stage() -> void:
	var floor_m := MeshInstance3D.new()
	var pl := PlaneMesh.new()
	pl.size = Vector2(28.0, 22.0)
	floor_m.mesh = pl
	floor_m.material_override = matte_mat(Color("#FEF3C7"), 0.88)
	add_child(floor_m)

	# Chart Wooden Baseboard
	var board := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(8.0, 0.25, 2.2)
	board.mesh = bb
	board.material_override = matte_mat(Color("#B45309"), 0.82)
	board.position = Vector3(0.0, 0.12, -0.6)
	add_child(board)

	_bars_root = Node3D.new()
	add_child(_bars_root)

	_legend_lbl = Label3D.new()
	_legend_lbl.text = "Skala: 1 balok = 1 hewan"
	_legend_lbl.font_size = 48
	_legend_lbl.modulate = Color("#7C2D12")
	_legend_lbl.outline_modulate = Color("#FFFBEB")
	_legend_lbl.outline_size = 10
	_legend_lbl.position = Vector3(0.0, 3.85, -0.8)
	add_child(_legend_lbl)

	spawn_si0(Vector3(-4.2, 0.1, 1.5))


func _render_question(question: Dictionary) -> void:
	for c in _bars_root.get_children():
		c.queue_free()

	var payload: Dictionary = question.get("payload", {})
	var scale_val: int = maxi(int(payload.get("scale", 1)), 1)
	var bars: Array = payload.get("bars", [])
	_legend_lbl.text = "📊 Diagram Kebun Binatang (1 balok = %d hewan)" % scale_val

	var count: int = bars.size()
	for i in range(count):
		var entry: Dictionary = bars[i]
		var animal: String = String(entry.get("animal", "Hewan"))
		var col := Color(String(entry.get("color_hex", "#FB923C")))
		var val: int = int(entry.get("count", 1))
		var blocks: int = maxi(val / scale_val, 1)

		var x_pos: float = (float(i) - float(count - 1) * 0.5) * 1.95
		var col_root := Node3D.new()
		col_root.position = Vector3(x_pos, 0.25, -0.6)
		_bars_root.add_child(col_root)

		var block_h := 0.36
		for b in range(blocks):
			var blk := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(0.95, block_h - 0.04, 0.95)
			blk.mesh = bm
			blk.material_override = matte_mat(col, 0.72)
			blk.position = Vector3(0.0, float(b) * block_h + block_h * 0.5, 0.0)
			col_root.add_child(blk)

		var top_lbl := Label3D.new()
		top_lbl.text = "%d" % val
		top_lbl.font_size = 54
		top_lbl.modulate = Color("#0F172A")
		top_lbl.outline_modulate = Color("#FFFBEB")
		top_lbl.outline_size = 10
		top_lbl.position = Vector3(0.0, float(blocks) * block_h + 0.35, 0.0)
		col_root.add_child(top_lbl)

		var name_lbl := Label3D.new()
		name_lbl.text = animal
		name_lbl.font_size = 44
		name_lbl.modulate = Color("#7C2D12")
		name_lbl.outline_modulate = Color("#FFFBEB")
		name_lbl.outline_size = 8
		name_lbl.position = Vector3(0.0, 0.15, 1.15)
		col_root.add_child(name_lbl)
