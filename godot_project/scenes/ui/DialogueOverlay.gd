class_name DialogueOverlay
extends CanvasLayer
## Dual-Layer Story Dialogue Overlay for THE ZERO PARADOX.
##
## Features:
## - Cozy clay speaker badge (Si 0, Si 1, Si 9, Arsiparis, Penjaga Menara, Pedagang Pasar, Absolute Null).
## - `Singkat / Lengkap` mode toggle persisted via Rust (`GameManager.set_dialogue_mode`).
## - SVG TTS speaker button (`AudioManager.speak_text`).
## - `Lanjut` & `Lewati` buttons + optional inline Act IV Moral Choice buttons or Launch Duel CTA.

signal dialogue_finished(dialogue_key: String)
signal moral_choice_selected(choice_slug: String)
signal duel_requested(duel_id: String)

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

var _dialogue_key: String = ""
var _lines: Array = []
var _line_idx: int = 0
var _is_full_mode: bool = false
var _pending_moral_choice: bool = false
var _pending_duel_id: String = ""

var _panel: PanelContainer
var _speaker_lbl: Label
var _body_lbl: Label
var _mode_btn: Button
var _next_btn: Button
var _skip_btn: Button
var _duel_btn: Button
var _moral_row: HBoxContainer


func _ready() -> void:
	layer = 35
	_build_ui()
	visible = false


func play_dialogue(
	dialogue_key: String,
	offer_duel_id: String = "",
	offer_act4_moral: bool = false
) -> void:
	if GameManager == null:
		return
	var script_data: Dictionary = GameManager.get_story_script()
	var dialogues: Dictionary = script_data.get("dialogues", {})
	var raw_lines: Variant = dialogues.get(dialogue_key, [])
	if not (raw_lines is Array) or (raw_lines as Array).is_empty():
		dialogue_finished.emit(dialogue_key)
		return

	var st: Dictionary = GameManager.get_story_state()
	_is_full_mode = (String(st.get("dialogue_mode", "short")) == "full")
	_dialogue_key = dialogue_key
	_lines = raw_lines
	_line_idx = 0
	_pending_duel_id = offer_duel_id
	_pending_moral_choice = offer_act4_moral

	visible = true
	if AudioManager:
		AudioManager.play_sfx("pop")
	_render_current_line()
	CozyUI.animate_modal_open(_panel)


func close_dialogue() -> void:
	if not visible:
		return
	var finished_key := _dialogue_key
	_dialogue_key = ""
	CozyUI.animate_modal_close(_panel, null, func() -> void:
		visible = false
		dialogue_finished.emit(finished_key)
	)


func _render_current_line() -> void:
	if _line_idx >= _lines.size():
		close_dialogue()
		return

	var entry: Dictionary = _lines[_line_idx]
	_speaker_lbl.text = String(entry.get("speaker", "Si 0"))
	var text_str: String = String(
		entry.get("full_text", "") if _is_full_mode else entry.get("short_text", "")
	)
	_body_lbl.text = text_str
	_mode_btn.text = "Mode: %s" % ("Lengkap" if _is_full_mode else "Singkat")

	var is_last: bool = (_line_idx == _lines.size() - 1)
	_moral_row.visible = is_last and _pending_moral_choice
	_duel_btn.visible = is_last and not _pending_duel_id.is_empty() and not _pending_moral_choice
	_next_btn.visible = not _moral_row.visible
	_next_btn.text = "Selesai" if is_last else "Lanjut"


func _on_next_pressed() -> void:
	if AudioManager:
		AudioManager.play_sfx("pop")
	_line_idx += 1
	_render_current_line()


func _on_toggle_mode_pressed() -> void:
	_is_full_mode = not _is_full_mode
	if GameManager:
		GameManager.set_dialogue_mode("full" if _is_full_mode else "short")
	if AudioManager:
		AudioManager.play_sfx("pop")
	_render_current_line()


func _on_moral_picked(choice_slug: String) -> void:
	if GameManager == null:
		return
	var resp: Dictionary = GameManager.make_act4_moral_choice(choice_slug)
	if not bool(resp.get("ok", false)):
		_body_lbl.text = "Koinmu belum cukup 20 Koin untuk memperbaiki air mancur. Kamu bisa memilih 'Simpan Koin Dulu' atau main mini-game dulu!"
		return
	moral_choice_selected.emit(choice_slug)
	var next_key: String = String(resp.get("dialogue_key", "act4_moral_save"))
	play_dialogue(next_key, "market_mirror", false)


func _build_ui() -> void:
	_panel = PanelContainer.new()
	_panel.anchor_left = 0.04
	_panel.anchor_right = 0.96
	_panel.anchor_top = 1.0
	_panel.anchor_bottom = 1.0
	_panel.offset_left = 0
	_panel.offset_right = 0
	_panel.offset_top = -238
	_panel.offset_bottom = -18
	CozyUI.style_modal_card(_panel, Color("#7C3AED"))
	add_child(_panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	_panel.add_child(v)

	# Header: Speaker Badge + Mode Toggle + TTS + Skip
	var hdr := HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	hdr.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(hdr)

	var spk_badge := PanelContainer.new()
	spk_badge.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#EDE9FE"), Color("#7C3AED"), 14, 14, 6, 2, 2)
	)
	hdr.add_child(spk_badge)

	_speaker_lbl = Label.new()
	_speaker_lbl.text = "Si 0"
	_speaker_lbl.add_theme_font_size_override("font_size", 19)
	_speaker_lbl.add_theme_color_override("font_color", Color("#4C1D95"))
	spk_badge.add_child(_speaker_lbl)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr.add_child(sp)

	_mode_btn = Button.new()
	_mode_btn.text = "Mode: Singkat"
	CozyUI.style_button(_mode_btn, "frosted", Color("#A78BFA"), "book", 16)
	_mode_btn.pressed.connect(_on_toggle_mode_pressed)
	hdr.add_child(_mode_btn)

	var tts_btn := Button.new()
	tts_btn.text = "Baca"
	CozyUI.style_button(tts_btn, "accent", Color("#38BDF8"), "sound", 16)
	tts_btn.pressed.connect(func() -> void:
		if AudioManager:
			AudioManager.speak_text(_body_lbl.text)
	)
	hdr.add_child(tts_btn)

	_skip_btn = Button.new()
	_skip_btn.text = "Lewati"
	CozyUI.style_button(_skip_btn, "frosted")
	_skip_btn.pressed.connect(close_dialogue)
	hdr.add_child(_skip_btn)

	# Dialogue Body
	_body_lbl = Label.new()
	_body_lbl.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_body_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body_lbl.add_theme_font_size_override("font_size", 17)
	_body_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	v.add_child(_body_lbl)

	# Bottom Actions Row
	var foot := HBoxContainer.new()
	foot.alignment = BoxContainer.ALIGNMENT_END
	foot.add_theme_constant_override("separation", 12)
	v.add_child(foot)

	_moral_row = HBoxContainer.new()
	_moral_row.visible = false
	_moral_row.add_theme_constant_override("separation", 12)
	foot.add_child(_moral_row)

	var repair_btn := Button.new()
	repair_btn.text = "Perbaiki Air Mancur (-20 Koin)"
	repair_btn.custom_minimum_size = Vector2(256, 44)
	CozyUI.style_button(repair_btn, "accent", Color("#38BDF8"), "coin", 16)
	repair_btn.pressed.connect(_on_moral_picked.bind("repair_fountain"))
	_moral_row.add_child(repair_btn)

	var save_btn := Button.new()
	save_btn.text = "Simpan Koin Dulu"
	save_btn.custom_minimum_size = Vector2(200, 44)
	CozyUI.style_button(save_btn, "cream", Color("#F59E0B"), "coin", 16)
	save_btn.pressed.connect(_on_moral_picked.bind("save_for_goal"))
	_moral_row.add_child(save_btn)

	_duel_btn = Button.new()
	_duel_btn.text = "Mulai Duel Harmoni!"
	_duel_btn.custom_minimum_size = Vector2(220, 46)
	_duel_btn.visible = false
	CozyUI.style_button(_duel_btn, "primary", Color("#F59E0B"), "crystal", 18)
	_duel_btn.pressed.connect(func() -> void:
		var target_duel := _pending_duel_id
		close_dialogue()
		duel_requested.emit(target_duel)
		if GameManager and not target_duel.is_empty():
			GameManager.launch_duel_arena(target_duel)
	)
	foot.add_child(_duel_btn)

	_next_btn = Button.new()
	_next_btn.text = "Lanjut"
	_next_btn.custom_minimum_size = Vector2(140, 46)
	CozyUI.style_button(_next_btn, "primary", Color("#7C3AED"), "play", 16)
	_next_btn.pressed.connect(_on_next_pressed)
	foot.add_child(_next_btn)
