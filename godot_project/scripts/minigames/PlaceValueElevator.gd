extends "res://scripts/minigames/MiniGameBase.gd"
## District 2: Place Value Elevator (Lift Nilai Tempat)
## Move the wooden tower elevator using hundreds/tens/ones controls or answer choices.

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

var _elevator_cab: Node3D
var _floor_lbl: Label3D
var _target_lbl: Label3D
var _dial_panel: PanelContainer
var _dial_value: int = 0
var _btn_plus_100: Button
var _dial_readout: Label


func _configure_game() -> void:
	minigame_id = "place_value_elevator"
	district_slug = "menara_logika"
	sky_top_color = Color("#A78BFA")
	sky_horizon_color = Color("#FEF3C7")
	ambient_color = Color("#FEF3C7")


func _build_stage() -> void:
	var floor_m := MeshInstance3D.new()
	var fc := CylinderMesh.new()
	fc.top_radius = 6.5
	fc.bottom_radius = 7.0
	fc.height = 0.5
	floor_m.mesh = fc
	floor_m.material_override = matte_mat(Color("#A78BFA"), 0.85)
	floor_m.position = Vector3(0.0, -0.25, 0.0)
	add_child(floor_m)

	# Tower Elevator Shaft Frame (#FEF3C7)
	for s in [-1.15, 1.15]:
		var rail := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(0.24, 5.2, 0.24)
		rail.mesh = rb
		rail.material_override = matte_mat(Color("#FEF3C7"), 0.78)
		rail.position = Vector3(s, 2.6, -0.4)
		add_child(rail)

	# Wooden Elevator Cab carrying Si 0
	_elevator_cab = Node3D.new()
	_elevator_cab.position = Vector3(0.0, 0.55, -0.4)
	add_child(_elevator_cab)

	var cab := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(2.0, 1.45, 1.4)
	cab.mesh = cb
	cab.material_override = matte_mat(Color("#7C3AED"), 0.74)
	_elevator_cab.add_child(cab)

	_floor_lbl = Label3D.new()
	_floor_lbl.text = "Lantai 0"
	_floor_lbl.font_size = 56
	_floor_lbl.modulate = Color("#FEF08A")
	_floor_lbl.position = Vector3(0.0, 0.0, 0.74)
	_elevator_cab.add_child(_floor_lbl)

	_target_lbl = Label3D.new()
	_target_lbl.text = "Target Lift"
	_target_lbl.font_size = 52
	_target_lbl.modulate = Color("#4C1D95")
	_target_lbl.outline_modulate = Color("#FFFBEB")
	_target_lbl.outline_size = 10
	_target_lbl.position = Vector3(0.0, 4.75, -0.4)
	add_child(_target_lbl)

	spawn_si0(Vector3(-3.3, 0.05, 1.0))
	_build_place_value_dial_ui()


func _build_place_value_dial_ui() -> void:
	var ui := CanvasLayer.new()
	ui.layer = 18
	add_child(ui)

	_dial_panel = PanelContainer.new()
	_dial_panel.set_anchors_preset(Control.PRESET_CENTER_RIGHT)
	_dial_panel.offset_left = -265
	_dial_panel.offset_right = -18
	_dial_panel.offset_top = -132
	_dial_panel.offset_bottom = 132
	CozyUI.style_modal_card(_dial_panel, Color("#A78BFA"))
	ui.add_child(_dial_panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	_dial_panel.add_child(v)

	_dial_readout = Label.new()
	_dial_readout.text = "Panel Lift: Lantai 0"
	_dial_readout.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_dial_readout.add_theme_font_size_override("font_size", 16)
	_dial_readout.add_theme_color_override("font_color", Color("#4C1D95"))
	v.add_child(_dial_readout)

	_btn_plus_100 = Button.new()
	_btn_plus_100.text = "+100 (Ratusan)"
	CozyUI.style_button(_btn_plus_100, "accent", Color("#A78BFA"))
	_btn_plus_100.pressed.connect(_adjust_dial.bind(100))
	v.add_child(_btn_plus_100)

	var btn10 := Button.new()
	btn10.text = "+10 (Puluhan)"
	CozyUI.style_button(btn10, "cream", Color("#A78BFA"))
	btn10.pressed.connect(_adjust_dial.bind(10))
	v.add_child(btn10)

	var btn1 := Button.new()
	btn1.text = "+1 (Satuan)"
	CozyUI.style_button(btn1, "cream", Color("#A78BFA"))
	btn1.pressed.connect(_adjust_dial.bind(1))
	v.add_child(btn1)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	v.add_child(row)

	var reset_b := Button.new()
	reset_b.text = "Reset"
	reset_b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	CozyUI.style_button(reset_b, "frosted")
	reset_b.pressed.connect(func() -> void:
		_dial_value = 0
		_sync_dial_visual()
	)
	row.add_child(reset_b)

	var go_b := Button.new()
	go_b.text = "Naik!"
	go_b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	CozyUI.style_button(go_b, "primary", Color("#22C55E"), "play", 15)
	go_b.pressed.connect(func() -> void:
		_on_answer_selected(_dial_value)
	)
	row.add_child(go_b)


func _adjust_dial(delta_v: int) -> void:
	_dial_value = clampi(_dial_value + delta_v, 0, 999)
	if AudioManager:
		AudioManager.play_sfx("pop")
	_sync_dial_visual()


func _sync_dial_visual() -> void:
	if _dial_readout:
		_dial_readout.text = "Panel Lift: Lantai %d" % _dial_value
	if _floor_lbl:
		_floor_lbl.text = "Lantai %d" % _dial_value
	var norm_h: float = clampf(float(_dial_value) / (1000.0 if _btn_plus_100.visible else 100.0), 0.0, 1.0)
	var tw := create_tween()
	tw.tween_property(_elevator_cab, "position:y", 0.75 + norm_h * 3.1, 0.25).set_trans(Tween.TRANS_SINE)


func _render_question(question: Dictionary) -> void:
	var payload: Dictionary = question.get("payload", {})
	var allow_h: bool = bool(payload.get("allow_hundreds", false))
	var h: int = int(payload.get("hundreds", 0))
	var t: int = int(payload.get("tens", 0))
	var o: int = int(payload.get("ones", 0))
	_btn_plus_100.visible = allow_h
	_dial_value = 0
	_sync_dial_visual()

	if allow_h:
		_target_lbl.text = "%d Ratusan + %d Puluhan + %d Satuan" % [h, t, o]
	else:
		_target_lbl.text = "%d Puluhan + %d Satuan" % [t, o]


func _play_correct_animation(answer_val: int, _eval_dict: Dictionary) -> void:
	_dial_value = answer_val
	_sync_dial_visual()
	if _si0:
		_si0.trigger_360_jump()
	await get_tree().create_timer(0.45).timeout
