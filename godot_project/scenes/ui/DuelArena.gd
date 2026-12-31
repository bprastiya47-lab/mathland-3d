extends Node3D
## Non-Violent Turn-Based 3D Math Duel Arena for **THE ZERO PARADOX**.
##
## Frames Si 0 vs. the Act opponent (`Si 1`, `Timbangan Bayangan`, `Si 9`, `Cermin Pasar`,
## or 3-phase `Absolute Null`) with a 0-100% Harmony Bar, 3-streak `Ledakan Kristal` special
## move, Si 0 scaffolding hint, SVG TTS button, and post-victory Crystal unlock + Dialogue.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const DialogueScene = preload("res://scenes/ui/DialogueOverlay.tscn")
const CozyUI = preload("res://scripts/ui/CozyUI.gd")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _si0: Node3D
var _opponent_root: Node3D
var _dialogue: CanvasLayer
var _hud: CanvasLayer
var _prev_harmony: int = 0

var _opponent_lbl: Label
var _phase_lbl: Label
var _harmony_bar: ProgressBar
var _harmony_pct_lbl: Label
var _streak_lbl: Label
var _question_lbl: Label
var _feedback_lbl: Label
var _choices_hbox: HBoxContainer
var _burst_btn: Button
var _return_btn: Button

var _current_tts: String = ""
var _duel_finished: bool = false
var _alt_ending_ready: bool = false
var _elapsed: float = 0.0


func _ready() -> void:
	_setup_sky()
	_build_3d_arena()
	_build_duel_hud()

	_dialogue = DialogueScene.instantiate()
	add_child(_dialogue)
	_dialogue.dialogue_finished.connect(_on_post_duel_dialogue_finished)

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)

	if camera:
		var target_pos: Vector3 = camera.position
		camera.position = target_pos + Vector3(0.0, 1.4, 2.2)
		var cam_tw := create_tween()
		cam_tw.tween_property(camera, "position", target_pos, 0.65).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

	var duel_id: String = "si1_rival"
	if GameManager and not GameManager.active_duel_id.is_empty():
		duel_id = GameManager.active_duel_id

	if GameManager:
		var resp: Dictionary = GameManager.start_duel(duel_id)
		if bool(resp.get("ok", false)):
			var duel_data: Dictionary = resp.get("duel", {})
			_setup_opponent_visual(duel_id, Color(String(duel_data.get("accent_color_hex", "#4ADE80"))))
			_render_duel_state(duel_data)


func _process(delta: float) -> void:
	_elapsed += delta
	if _opponent_root:
		_opponent_root.position.y = 1.05 + sin(_elapsed * 2.1) * 0.16
		_opponent_root.rotation.y = sin(_elapsed * 0.9) * 0.25


func _setup_sky() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#312E81")
	sky_mat.sky_horizon_color = Color("#A78BFA")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution = 0.65
	env.ambient_light_color = Color("#E0E7FF")
	env.ambient_light_energy = 0.85
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.98
	env.glow_enabled = true
	env.glow_intensity = 0.45
	env.glow_hdr_threshold = 1.05
	world_env.environment = env


func _build_3d_arena() -> void:
	# Circular Harmony Arena Stage
	var stage := MeshInstance3D.new()
	var sc := CylinderMesh.new()
	sc.top_radius = 6.2
	sc.bottom_radius = 6.8
	sc.height = 0.6
	stage.mesh = sc
	stage.material_override = _matte_mat(Color("#E9D8B4"), 0.85)
	stage.position = Vector3(0.0, -0.3, 0.0)
	add_child(stage)

	# Glowing Harmony Ring
	var ring := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 4.9
	t.outer_radius = 5.2
	ring.mesh = t
	var rmat := _matte_mat(Color("#FACC15"), 0.4)
	rmat.emission_enabled = true
	rmat.emission = Color("#FACC15")
	rmat.emission_energy_multiplier = 1.25
	ring.material_override = rmat
	ring.position = Vector3(0.0, 0.05, 0.0)
	add_child(ring)

	# Si 0 on Left Pedestal
	_si0 = Si0MascotScript.new()
	_si0.position = Vector3(-2.6, 0.12, 0.8)
	_si0.rotation_degrees.y = 32.0
	add_child(_si0)

	# Opponent Holder on Right Pedestal
	_opponent_root = Node3D.new()
	_opponent_root.position = Vector3(2.5, 1.05, -0.4)
	add_child(_opponent_root)


func _setup_opponent_visual(duel_id: String, accent: Color) -> void:
	for c in _opponent_root.get_children():
		c.queue_free()

	match duel_id:
		"si1_rival":
			var body := MeshInstance3D.new()
			var b := CapsuleMesh.new()
			b.radius = 0.42
			b.height = 2.1
			body.mesh = b
			body.material_override = _matte_mat(accent, 0.72)
			_opponent_root.add_child(body)
		"shadow_scale":
			var beam := MeshInstance3D.new()
			var b := BoxMesh.new()
			b.size = Vector3(2.6, 0.25, 0.4)
			beam.mesh = b
			beam.material_override = _matte_mat(accent, 0.68)
			_opponent_root.add_child(beam)
		"si9_council":
			var top := MeshInstance3D.new()
			var t := TorusMesh.new()
			t.inner_radius = 0.35
			t.outer_radius = 0.72
			top.mesh = t
			top.rotation_degrees.x = 90.0
			top.position.y = 0.45
			top.material_override = _matte_mat(accent, 0.68)
			_opponent_root.add_child(top)
			var stem := MeshInstance3D.new()
			var c := CylinderMesh.new()
			c.top_radius = 0.22
			c.bottom_radius = 0.22
			c.height = 1.6
			stem.mesh = c
			stem.position = Vector3(0.45, -0.2, 0.0)
			stem.material_override = _matte_mat(accent, 0.68)
			_opponent_root.add_child(stem)
		"market_mirror":
			var frame := MeshInstance3D.new()
			var b := BoxMesh.new()
			b.size = Vector3(1.5, 2.1, 0.24)
			frame.mesh = b
			frame.material_override = _matte_mat(accent, 0.42)
			_opponent_root.add_child(frame)
		_:
			# Absolute Null: Radiant multi-ring vortex
			for i in range(3):
				var orb := MeshInstance3D.new()
				var tr := TorusMesh.new()
				tr.inner_radius = 0.65 + float(i) * 0.28
				tr.outer_radius = 0.80 + float(i) * 0.28
				orb.mesh = tr
				orb.rotation_degrees = Vector3(float(i) * 45.0, float(i) * 60.0, 0.0)
				var m := _matte_mat(accent if i == 0 else Color("#A78BFA"), 0.35)
				m.emission_enabled = true
				m.emission = accent
				m.emission_energy_multiplier = 1.35
				orb.material_override = m
				_opponent_root.add_child(orb)


func _build_duel_hud() -> void:
	_hud = CanvasLayer.new()
	_hud.layer = 20
	add_child(_hud)
	var hud := _hud

	# Top Bar: Back + Opponent Name + Harmony Bar + Streak
	var top := PanelContainer.new()
	top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top.offset_left = 18
	top.offset_right = -18
	top.offset_top = 12
	top.offset_bottom = 114
	CozyUI.style_modal_card(top, Color("#FACC15"))
	hud.add_child(top)

	var tv := VBoxContainer.new()
	tv.add_theme_constant_override("separation", 8)
	top.add_child(tv)

	var row1 := HBoxContainer.new()
	row1.add_theme_constant_override("separation", 12)
	row1.alignment = BoxContainer.ALIGNMENT_CENTER
	tv.add_child(row1)

	var back_btn := Button.new()
	back_btn.text = "Peta"
	CozyUI.style_button(back_btn, "frosted", Color("#38BDF8"), "home", 16)
	back_btn.pressed.connect(func() -> void:
		if GameManager:
			GameManager.go_to_hub()
	)
	row1.add_child(back_btn)

	var opp_icon := TextureRect.new()
	opp_icon.texture = CozyUI.get_icon("crystal", 22)
	opp_icon.custom_minimum_size = Vector2(22, 22)
	opp_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	row1.add_child(opp_icon)

	_opponent_lbl = Label.new()
	_opponent_lbl.text = "Duel Harmoni"
	_opponent_lbl.add_theme_font_size_override("font_size", 19)
	_opponent_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	row1.add_child(_opponent_lbl)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row1.add_child(sp)

	_phase_lbl = Label.new()
	_phase_lbl.text = "Fase 1/1"
	_phase_lbl.add_theme_font_size_override("font_size", 15)
	_phase_lbl.add_theme_color_override("font_color", Color("#6D28D9"))
	row1.add_child(_phase_lbl)

	_streak_lbl = Label.new()
	_streak_lbl.text = "Streak: 0/3"
	_streak_lbl.add_theme_font_size_override("font_size", 15)
	_streak_lbl.add_theme_color_override("font_color", Color("#EA580C"))
	row1.add_child(_streak_lbl)

	var row2 := HBoxContainer.new()
	row2.add_theme_constant_override("separation", 10)
	row2.alignment = BoxContainer.ALIGNMENT_CENTER
	tv.add_child(row2)

	var h_title := Label.new()
	h_title.text = "Harmoni:"
	h_title.add_theme_font_size_override("font_size", 15)
	h_title.add_theme_color_override("font_color", Color("#047857"))
	row2.add_child(h_title)

	_harmony_bar = ProgressBar.new()
	_harmony_bar.max_value = 100.0
	_harmony_bar.value = 0.0
	_harmony_bar.show_percentage = false
	_harmony_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_harmony_bar.custom_minimum_size = Vector2(0, 22)
	CozyUI.style_progress_bar(_harmony_bar, Color("#22C55E"), Color("#E2E8F0"))
	row2.add_child(_harmony_bar)

	_harmony_pct_lbl = Label.new()
	_harmony_pct_lbl.text = "0%"
	_harmony_pct_lbl.add_theme_font_size_override("font_size", 15)
	_harmony_pct_lbl.add_theme_color_override("font_color", Color("#047857"))
	row2.add_child(_harmony_pct_lbl)

	# Bottom Combat Action Deck
	var bot := PanelContainer.new()
	bot.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bot.offset_left = 18
	bot.offset_right = -18
	bot.offset_top = -228
	bot.offset_bottom = -14
	CozyUI.style_modal_card(bot, Color("#A78BFA"))
	hud.add_child(bot)

	var bv := VBoxContainer.new()
	bv.add_theme_constant_override("separation", 8)
	bot.add_child(bv)

	var q_row := HBoxContainer.new()
	q_row.add_theme_constant_override("separation", 10)
	q_row.alignment = BoxContainer.ALIGNMENT_CENTER
	bv.add_child(q_row)

	_question_lbl = Label.new()
	_question_lbl.text = "Memuat tantangan Duel..."
	_question_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_question_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_question_lbl.add_theme_font_size_override("font_size", 18)
	_question_lbl.add_theme_color_override("font_color", Color("#0F172A"))
	q_row.add_child(_question_lbl)

	var tts_btn := Button.new()
	tts_btn.text = ""
	tts_btn.tooltip_text = "Bacakan soal"
	tts_btn.custom_minimum_size = Vector2(46, 44)
	CozyUI.style_button(tts_btn, "accent", Color("#38BDF8"), "sound", 20)
	tts_btn.pressed.connect(func() -> void:
		if AudioManager:
			AudioManager.speak_text(_current_tts)
	)
	q_row.add_child(tts_btn)

	_feedback_lbl = Label.new()
	_feedback_lbl.text = "Si 0: Jawab soal dengan tenang untuk mengisi Harmoni 100%!"
	_feedback_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_feedback_lbl.add_theme_font_size_override("font_size", 14)
	_feedback_lbl.add_theme_color_override("font_color", Color("#7C2D12"))
	bv.add_child(_feedback_lbl)

	_choices_hbox = HBoxContainer.new()
	_choices_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	_choices_hbox.add_theme_constant_override("separation", 12)
	bv.add_child(_choices_hbox)

	var actions := HBoxContainer.new()
	actions.alignment = BoxContainer.ALIGNMENT_CENTER
	actions.add_theme_constant_override("separation", 14)
	bv.add_child(actions)

	var hint_btn := Button.new()
	hint_btn.text = "Petunjuk Si 0"
	CozyUI.style_button(hint_btn, "cream", Color("#F59E0B"), "hint", 16)
	hint_btn.pressed.connect(func() -> void:
		if GameManager:
			var h := GameManager.request_duel_hint()
			if not h.is_empty():
				_feedback_lbl.text = "Petunjuk Si 0: %s" % h
			if _si0 and _si0.has_method("trigger_thinking_tilt"):
				_si0.call("trigger_thinking_tilt")
	)
	actions.add_child(hint_btn)

	_burst_btn = Button.new()
	_burst_btn.text = "Ledakan Kristal (Perlu 3 Streak)"
	_burst_btn.disabled = true
	CozyUI.style_button(_burst_btn, "frosted", Color("#FACC15"), "crystal", 16)
	_burst_btn.pressed.connect(_on_crystal_burst_pressed)
	actions.add_child(_burst_btn)

	_return_btn = Button.new()
	_return_btn.text = "Kembali ke Hub Pulau"
	_return_btn.visible = false
	CozyUI.style_button(_return_btn, "primary", Color("#22C55E"), "home", 16)
	_return_btn.pressed.connect(func() -> void:
		if GameManager:
			GameManager.go_to_hub()
	)
	actions.add_child(_return_btn)


func _render_duel_state(duel_data: Dictionary) -> void:
	_opponent_lbl.text = "%s - %s" % [
		String(duel_data.get("opponent_name", "")),
		String(duel_data.get("opponent_title", "")),
	]
	_update_bars(
		int(duel_data.get("harmony_percent", 0)),
		int(duel_data.get("current_phase", 1)),
		int(duel_data.get("total_phases", 1)),
		int(duel_data.get("streak", 0)),
		bool(duel_data.get("crystal_burst_ready", false))
	)
	var q: Dictionary = duel_data.get("current_question", {})
	_render_question(q)


func _render_question(q: Dictionary) -> void:
	_question_lbl.text = String(q.get("prompt_text", ""))
	_current_tts = String(q.get("tts_text", _question_lbl.text))

	for c in _choices_hbox.get_children():
		c.queue_free()

	var payload: Dictionary = q.get("payload", {})
	if payload.get("options") is Array and not (payload["options"] as Array).is_empty():
		for raw_o in payload["options"]:
			if raw_o is Dictionary:
				_add_choice_btn(String(raw_o.get("label", "")), int(raw_o.get("answer_id", 0)))
	else:
		for v in q.get("choices", []):
			_add_choice_btn(str(int(v)), int(v))


func _add_choice_btn(label_txt: String, ans_val: int) -> void:
	var btn := Button.new()
	btn.text = label_txt
	btn.custom_minimum_size = Vector2(126, 48)
	btn.add_theme_font_size_override("font_size", 19)
	CozyUI.style_button(btn, "cream", Color("#F59E0B"))
	btn.pressed.connect(_on_answer_pressed.bind(ans_val))
	_choices_hbox.add_child(btn)


func _on_answer_pressed(ans_val: int) -> void:
	if _duel_finished or GameManager == null:
		return
	var resp: Dictionary = GameManager.submit_duel_answer(ans_val)
	_handle_duel_response(resp)


func _on_crystal_burst_pressed() -> void:
	if _duel_finished or GameManager == null:
		return
	var resp: Dictionary = GameManager.trigger_duel_crystal_burst()
	if bool(resp.get("ok", false)) and _hud:
		CozyUI.spawn_floating_popup(_hud, "LEDAKAN KRISTAL!", Color("#FACC15"), "crystal", Vector2(0.5, 0.28))
	_handle_duel_response(resp)


func _handle_duel_response(resp: Dictionary) -> void:
	if not bool(resp.get("ok", false)):
		return
	var out: Dictionary = resp.get("outcome", {})
	var new_harmony: int = int(out.get("harmony_percent", 0))
	var delta_h: int = new_harmony - _prev_harmony
	_prev_harmony = new_harmony
	_update_bars(
		new_harmony,
		int(out.get("current_phase", 1)),
		int(out.get("total_phases", 1)),
		int(out.get("streak", 0)),
		bool(out.get("crystal_burst_ready", false))
	)
	_feedback_lbl.text = String(out.get("feedback_message", ""))
	var hint: Variant = out.get("hint_text", null)
	if hint is String and not hint.is_empty():
		_feedback_lbl.text += "\nPetunjuk: %s" % hint

	if bool(out.get("is_correct", false)):
		if _si0:
			_si0.trigger_360_jump()
		if _opponent_root:
			var o_tw := create_tween()
			o_tw.tween_property(_opponent_root, "scale", Vector3(1.18, 0.86, 1.18), 0.12)
			o_tw.tween_property(_opponent_root, "scale", Vector3.ONE, 0.18).set_trans(Tween.TRANS_ELASTIC)
		if delta_h > 0 and _hud:
			CozyUI.spawn_floating_popup(_hud, "+%d%% Harmoni!" % delta_h, Color("#22C55E"), "crystal", Vector2(0.5, 0.34))
	else:
		if _si0 and _si0.has_method("trigger_thinking_tilt"):
			_si0.call("trigger_thinking_tilt")
		var w_tw := create_tween()
		w_tw.tween_property(_choices_hbox, "position:x", _choices_hbox.position.x + 8.0, 0.06)
		w_tw.tween_property(_choices_hbox, "position:x", _choices_hbox.position.x - 8.0, 0.06)
		w_tw.tween_property(_choices_hbox, "position:x", 0.0, 0.06)

	if bool(out.get("victory", false)):
		_duel_finished = true
		_alt_ending_ready = bool(resp.get("alternate_ending_unlocked", false)) and GameManager.active_duel_id == "absolute_null"
		for c in _choices_hbox.get_children():
			c.queue_free()
		_burst_btn.disabled = true
		_return_btn.visible = true
		var dlg_key: Variant = out.get("post_duel_dialogue_key", null)
		if dlg_key is String and not dlg_key.is_empty() and _dialogue:
			_dialogue.call("play_dialogue", dlg_key)
	elif out.get("next_question") is Dictionary:
		_render_question(out["next_question"])


func _on_post_duel_dialogue_finished(key: String) -> void:
	if key == "epilogue_victory" and _alt_ending_ready and _dialogue:
		_alt_ending_ready = false
		_dialogue.call("play_dialogue", "epilogue_alternate_ending")


func _update_bars(harmony: int, phase: int, total_phases: int, streak: int, burst_ready: bool) -> void:
	var b_tw := create_tween()
	b_tw.tween_property(_harmony_bar, "value", float(harmony), 0.28).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_harmony_pct_lbl.text = "%d%%" % harmony
	_phase_lbl.text = "Fase %d/%d" % [phase, total_phases]
	_streak_lbl.text = "Streak: %d/3" % mini(streak, 3)
	_burst_btn.disabled = not burst_ready
	_burst_btn.text = "LEDAKAN KRISTAL SIAP!" if burst_ready else "Ledakan Kristal (%d/3)" % mini(streak, 3)
	CozyUI.style_button(_burst_btn, "primary" if burst_ready else "frosted", Color("#F59E0B"), "crystal", 16)


func _matte_mat(col: Color, roughness: float = 0.78) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = roughness
	return m
