class_name MiniGameShell
extends CanvasLayer
## Uniform Mini-Game UI Template for all 17 MathLand 3D mini-games.
##
## Cozy Clay Pill Layout (Zero Unicode emojis):
## - Top-left: `Peta` frosted pill + 5 tactile circular progress dots.
## - Top-center: warm cream question banner + SVG TTS speaker pill (`AudioManager.speak_text`).
## - Top-right: live Dual Currency SVG pills (`Star` / `Coin` / `Grade`) + `Petunjuk Si 0`.
## - Bottom-left: Si 0 hint / scaffolding bubble.
## - Bottom-center: tactile answer choices (plus optional Grade 3 direct input).
## - Hosts `RewardModal.tscn` for end-of-session stars & coins summary.

signal back_to_map_requested
signal answer_selected(answer_value: int)
signal replay_requested

const RewardModalScene = preload("res://scenes/ui/RewardModal.tscn")
const CozyUI = preload("res://scripts/ui/CozyUI.gd")

var _progress_dots_box: HBoxContainer
var _question_lbl: Label
var _grade_lbl: Label
var _stars_lbl: Label
var _coins_lbl: Label
var _si0_bubble_panel: PanelContainer
var _si0_bubble_lbl: Label
var _choices_hbox: HBoxContainer
var _direct_input_row: HBoxContainer
var _direct_input: LineEdit
var _reward_modal: CanvasLayer

var _current_tts_text: String = ""
var _total_questions: int = 5
var _solved_count: int = 0
var _inputs_locked: bool = false


func _ready() -> void:
	layer = 20
	_build_ui()

	_reward_modal = RewardModalScene.instantiate()
	add_child(_reward_modal)
	_reward_modal.replay_requested.connect(func() -> void:
		replay_requested.emit()
	)

	if GameManager:
		GameManager.currency_changed.connect(_on_currency_changed)
		GameManager.question_presented.connect(display_question)
		GameManager.answer_evaluated.connect(_on_answer_evaluated)
		GameManager.hint_shown.connect(show_si0_message)
		GameManager.session_completed.connect(_on_session_completed)
		_on_currency_changed(GameManager.get_stars(), GameManager.get_coins())


func _exit_tree() -> void:
	if GameManager:
		if GameManager.currency_changed.is_connected(_on_currency_changed):
			GameManager.currency_changed.disconnect(_on_currency_changed)
		if GameManager.question_presented.is_connected(display_question):
			GameManager.question_presented.disconnect(display_question)
		if GameManager.answer_evaluated.is_connected(_on_answer_evaluated):
			GameManager.answer_evaluated.disconnect(_on_answer_evaluated)
		if GameManager.hint_shown.is_connected(show_si0_message):
			GameManager.hint_shown.disconnect(show_si0_message)
		if GameManager.session_completed.is_connected(_on_session_completed):
			GameManager.session_completed.disconnect(_on_session_completed)


func set_inputs_locked(locked: bool) -> void:
	_inputs_locked = locked
	for child in _choices_hbox.get_children():
		if child is Button:
			(child as Button).disabled = locked


func display_question(question: Dictionary) -> void:
	_inputs_locked = false
	_total_questions = int(question.get("total_questions", 5))
	var q_idx: int = int(question.get("question_index", 0))
	_solved_count = q_idx
	_update_progress_dots(_solved_count, _total_questions)

	_question_lbl.text = String(question.get("prompt_text", ""))
	_current_tts_text = String(question.get("tts_text", _question_lbl.text))

	# Show warm welcoming Si 0 cue on question 1, keep clean afterwards
	if q_idx == 0:
		show_si0_message("Ayo kerjakan pelan-pelan bersama Si 0! Klik Petunjuk jika butuh bantuan.")
	else:
		_si0_bubble_panel.visible = false

	_rebuild_answer_buttons(question)


func show_si0_message(text: String) -> void:
	if text.is_empty():
		return
	_si0_bubble_lbl.text = "Si 0: %s" % text
	_si0_bubble_panel.visible = true


func _rebuild_answer_buttons(question: Dictionary) -> void:
	for child in _choices_hbox.get_children():
		child.queue_free()

	var payload: Dictionary = question.get("payload", {})
	if payload.get("options") is Array and not (payload["options"] as Array).is_empty():
		for raw_opt in payload["options"]:
			if raw_opt is Dictionary:
				var ans_id: int = int(raw_opt.get("answer_id", 0))
				var label_txt: String = String(raw_opt.get("label", str(ans_id)))
				_add_choice_button(label_txt, ans_id)
	else:
		var choices: Array = question.get("choices", [])
		for c in choices:
			var val: int = int(c)
			_add_choice_button(str(val), val)

	var allow_direct: bool = bool(question.get("allow_direct_input", false))
	_direct_input_row.visible = allow_direct
	if _direct_input:
		_direct_input.text = ""


func _add_choice_button(label_text: String, answer_val: int) -> void:
	var btn := Button.new()
	btn.text = label_text
	btn.custom_minimum_size = Vector2(130, 56)
	btn.add_theme_font_size_override("font_size", 20)
	CozyUI.style_button(btn, "cream", Color("#F59E0B"))
	btn.pressed.connect(func() -> void:
		if not _inputs_locked:
			answer_selected.emit(answer_val)
	)
	_choices_hbox.add_child(btn)


func _on_direct_submit() -> void:
	if _inputs_locked or _direct_input == null:
		return
	var txt := _direct_input.text.strip_edges()
	if txt.is_valid_int():
		answer_selected.emit(int(txt))
		_direct_input.text = ""
	else:
		show_si0_message("Masukkan angka saja ya, misalnya 12!")
		if AudioManager:
			AudioManager.play_sfx("plop")


func _on_answer_evaluated(result: Dictionary) -> void:
	var eval_dict: Dictionary = result.get("evaluation", {})
	var is_correct: bool = bool(eval_dict.get("is_correct", false))
	var msg: String = String(eval_dict.get("mascot_message", ""))

	if is_correct:
		_solved_count += 1
		_update_progress_dots(_solved_count, _total_questions)
		var earned: int = int(result.get("coins_earned_this_answer", 10))
		if earned > 0:
			CozyUI.spawn_floating_popup(self, "+%d Koin!" % earned, Color("#F59E0B"), "coin", Vector2(0.5, 0.30))
		if not msg.is_empty():
			show_si0_message(msg)
	else:
		var hint: Variant = eval_dict.get("hint_text", null)
		if hint is String and not hint.is_empty():
			show_si0_message("%s\nPetunjuk: %s" % [msg, hint])
		elif not msg.is_empty():
			show_si0_message(msg)


func _on_session_completed(report: Dictionary) -> void:
	set_inputs_locked(true)
	_update_progress_dots(_total_questions, _total_questions)
	if _reward_modal:
		_reward_modal.show_reward(report)


func _on_currency_changed(stars: int, coins: int) -> void:
	var grade: int = GameManager.get_selected_grade() if GameManager else 1
	if _grade_lbl:
		_grade_lbl.text = "Kelas %d" % grade
	if _stars_lbl:
		_stars_lbl.text = str(stars)
	if _coins_lbl:
		_coins_lbl.text = str(coins)


func _update_progress_dots(done: int, total: int) -> void:
	if _progress_dots_box == null:
		return
	for child in _progress_dots_box.get_children():
		child.queue_free()
	for i in range(total):
		var dot := Panel.new()
		dot.custom_minimum_size = Vector2(14, 14)
		var filled: bool = (i < done)
		var ds := StyleBoxFlat.new()
		ds.bg_color = Color("#FACC15") if filled else Color(1.0, 1.0, 1.0, 0.20)
		ds.border_color = Color("#FFFBEB") if filled else Color(1.0, 1.0, 1.0, 0.55)
		ds.set_border_width_all(2)
		ds.set_corner_radius_all(8)
		dot.add_theme_stylebox_override("panel", ds)
		_progress_dots_box.add_child(dot)


func _build_ui() -> void:
	# --- Top Bar ---
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 16
	top_bar.offset_top = 12
	top_bar.offset_right = -16
	top_bar.offset_bottom = 92
	top_bar.add_theme_constant_override("separation", 12)
	add_child(top_bar)

	# Top-Left: Peta button + 5-dot visual progress pill
	var left_v := VBoxContainer.new()
	left_v.add_theme_constant_override("separation", 6)
	top_bar.add_child(left_v)

	var back_btn := Button.new()
	back_btn.text = "Peta"
	back_btn.custom_minimum_size = Vector2(106, 38)
	CozyUI.style_button(back_btn, "frosted", Color("#38BDF8"), "home", 16)
	back_btn.pressed.connect(func() -> void:
		if AudioManager:
			AudioManager.play_sfx("pop")
		back_to_map_requested.emit()
		if GameManager:
			GameManager.go_to_hub()
	)
	left_v.add_child(back_btn)

	var dots_pill := PanelContainer.new()
	dots_pill.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color(0.09, 0.11, 0.20, 0.72), Color(1.0, 1.0, 1.0, 0.22), 14, 10, 6, 1, 4)
	)
	left_v.add_child(dots_pill)

	_progress_dots_box = HBoxContainer.new()
	_progress_dots_box.alignment = BoxContainer.ALIGNMENT_CENTER
	_progress_dots_box.add_theme_constant_override("separation", 7)
	dots_pill.add_child(_progress_dots_box)
	_update_progress_dots(0, 5)

	# Top-Center: Question Banner + SVG TTS Speaker Button
	var banner := PanelContainer.new()
	banner.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	banner.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#FFFBEB"), Color("#38BDF8"), 18, 16, 10, 3, 8)
	)
	top_bar.add_child(banner)

	var b_row := HBoxContainer.new()
	b_row.add_theme_constant_override("separation", 10)
	b_row.alignment = BoxContainer.ALIGNMENT_CENTER
	banner.add_child(b_row)

	_question_lbl = Label.new()
	_question_lbl.text = "Memuat soal..."
	_question_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_question_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_question_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_question_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_question_lbl.add_theme_font_size_override("font_size", 19)
	_question_lbl.add_theme_color_override("font_color", Color("#0F172A"))
	b_row.add_child(_question_lbl)

	var tts_btn := Button.new()
	tts_btn.text = ""
	tts_btn.tooltip_text = "Bacakan soal"
	tts_btn.custom_minimum_size = Vector2(46, 46)
	CozyUI.style_button(tts_btn, "accent", Color("#38BDF8"), "sound", 22)
	tts_btn.pressed.connect(func() -> void:
		if AudioManager:
			AudioManager.speak_text(_current_tts_text)
	)
	b_row.add_child(tts_btn)

	# Top-Right: Compact Stat Pills & Hint Button
	var right_v := VBoxContainer.new()
	right_v.add_theme_constant_override("separation", 6)
	top_bar.add_child(right_v)

	var stats_row := HBoxContainer.new()
	stats_row.add_theme_constant_override("separation", 6)
	stats_row.alignment = BoxContainer.ALIGNMENT_END
	right_v.add_child(stats_row)

	var grade_pill: Dictionary = CozyUI.make_stat_pill("grade", "Kelas 1", Color("#86EFAC"))
	stats_row.add_child(grade_pill["panel"])
	_grade_lbl = grade_pill["label"]

	var star_pill: Dictionary = CozyUI.make_stat_pill("star", "0", Color("#FDE047"))
	stats_row.add_child(star_pill["panel"])
	_stars_lbl = star_pill["label"]

	var coin_pill: Dictionary = CozyUI.make_stat_pill("coin", "0", Color("#FBBF24"))
	stats_row.add_child(coin_pill["panel"])
	_coins_lbl = coin_pill["label"]

	var hint_btn := Button.new()
	hint_btn.text = "Petunjuk Si 0"
	hint_btn.custom_minimum_size = Vector2(150, 36)
	CozyUI.style_button(hint_btn, "cream", Color("#F59E0B"), "hint", 16)
	hint_btn.pressed.connect(func() -> void:
		if GameManager:
			GameManager.request_hint()
	)
	right_v.add_child(hint_btn)

	# --- Bottom-Left: Si 0 Hint & Scaffolding Bubble ---
	_si0_bubble_panel = PanelContainer.new()
	_si0_bubble_panel.name = "Si0HintBubble"
	_si0_bubble_panel.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_si0_bubble_panel.offset_left = 18
	_si0_bubble_panel.offset_right = 430
	_si0_bubble_panel.offset_top = -194
	_si0_bubble_panel.offset_bottom = -106
	_si0_bubble_panel.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#FFFBEB"), Color("#F59E0B"), 18, 14, 10, 3, 8)
	)
	add_child(_si0_bubble_panel)

	var b_h := HBoxContainer.new()
	b_h.add_theme_constant_override("separation", 10)
	b_h.alignment = BoxContainer.ALIGNMENT_CENTER
	_si0_bubble_panel.add_child(b_h)

	var hint_icon := TextureRect.new()
	hint_icon.texture = CozyUI.get_icon("hint", 22)
	hint_icon.custom_minimum_size = Vector2(22, 22)
	hint_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	b_h.add_child(hint_icon)

	_si0_bubble_lbl = Label.new()
	_si0_bubble_lbl.text = "Si 0 siap membantumu!"
	_si0_bubble_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_si0_bubble_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_si0_bubble_lbl.add_theme_font_size_override("font_size", 14)
	_si0_bubble_lbl.add_theme_color_override("font_color", Color("#78350F"))
	b_h.add_child(_si0_bubble_lbl)

	# --- Bottom-Center: Answer Choices & Optional Grade 3 Direct Input ---
	var bottom_box := VBoxContainer.new()
	bottom_box.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bottom_box.offset_left = 24
	bottom_box.offset_right = -24
	bottom_box.offset_top = -102
	bottom_box.offset_bottom = -14
	bottom_box.alignment = BoxContainer.ALIGNMENT_END
	bottom_box.add_theme_constant_override("separation", 8)
	add_child(bottom_box)

	_choices_hbox = HBoxContainer.new()
	_choices_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	_choices_hbox.add_theme_constant_override("separation", 14)
	bottom_box.add_child(_choices_hbox)

	_direct_input_row = HBoxContainer.new()
	_direct_input_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_direct_input_row.add_theme_constant_override("separation", 8)
	_direct_input_row.visible = false
	bottom_box.add_child(_direct_input_row)

	_direct_input = LineEdit.new()
	_direct_input.placeholder_text = "Atau ketik jawaban (Kelas 3)..."
	_direct_input.custom_minimum_size = Vector2(240, 42)
	CozyUI.style_line_edit(_direct_input)
	_direct_input.text_submitted.connect(func(_t: String) -> void:
		_on_direct_submit()
	)
	_direct_input_row.add_child(_direct_input)

	var send_btn := Button.new()
	send_btn.text = "Kirim"
	CozyUI.style_button(send_btn, "primary", Color("#22C55E"), "check", 16)
	send_btn.pressed.connect(_on_direct_submit)
	_direct_input_row.add_child(send_btn)
