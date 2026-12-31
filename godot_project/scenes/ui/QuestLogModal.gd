class_name QuestLogModal
extends CanvasLayer
## Quest Log Modal with Main Quest & Side Quest tabs and Rust-validated reward claims.

signal closed

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

var _active_tab: String = "main"
var _backdrop: ColorRect
var _modal_panel: PanelContainer
var _main_tab_btn: Button
var _side_tab_btn: Button
var _feedback_lbl: Label
var _list_vbox: VBoxContainer


func _ready() -> void:
	layer = 32
	_build_ui()
	visible = false


func open_quests(tab: String = "main") -> void:
	_active_tab = tab
	visible = true
	if AudioManager:
		AudioManager.play_sfx("pop")
	_refresh()
	CozyUI.animate_modal_open(_modal_panel, _backdrop)


func close_quests() -> void:
	if not visible:
		return
	if AudioManager:
		AudioManager.play_sfx("pop")
	CozyUI.animate_modal_close(_modal_panel, _backdrop, func() -> void:
		visible = false
		closed.emit()
	)


func _refresh() -> void:
	if GameManager == null:
		return
	var is_main: bool = (_active_tab == "main")
	_main_tab_btn.disabled = is_main
	_side_tab_btn.disabled = not is_main
	CozyUI.style_button(_main_tab_btn, "primary" if is_main else "frosted", Color("#22C55E"), "star", 16)
	CozyUI.style_button(_side_tab_btn, "primary" if not is_main else "frosted", Color("#38BDF8"), "quest", 16)

	for c in _list_vbox.get_children():
		c.queue_free()

	var st: Dictionary = GameManager.get_story_state()
	var quests: Array = st.get("quests", [])

	for raw_q in quests:
		if not (raw_q is Dictionary):
			continue
		var q: Dictionary = raw_q
		if String(q.get("quest_type", "main")) != _active_tab:
			continue

		var q_id: String = String(q.get("id", ""))
		var status: String = String(q.get("status", "locked"))
		var progress: int = int(q.get("progress", 0))
		var target: int = maxi(int(q.get("target", 1)), 1)
		var reward: int = int(q.get("reward_coins", 0))
		var claimed: bool = bool(q.get("reward_claimed", false))

		var card := PanelContainer.new()
		var border_col := Color("#4ADE80") if status == "completed" else (Color("#38BDF8") if status == "active" else Color("#CBD5E1"))
		card.add_theme_stylebox_override(
			"panel",
			CozyUI.make_pill_style(
				Color("#FFFFFF") if status != "locked" else Color("#F1F5F9"),
				border_col,
				15, 14, 12, 2, 4
			)
		)
		_list_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		card.add_child(row)

		var status_icon := TextureRect.new()
		var icon_key := "check" if status == "completed" else ("play" if status == "active" else "lock")
		status_icon.texture = CozyUI.get_icon(icon_key, 22)
		status_icon.custom_minimum_size = Vector2(22, 22)
		status_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		row.add_child(status_icon)

		var info := VBoxContainer.new()
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(info)

		var title := Label.new()
		title.text = "%s (%d/%d)" % [String(q.get("title", q_id)), progress, target]
		title.add_theme_font_size_override("font_size", 16)
		title.add_theme_color_override("font_color", Color("#0F172A") if status != "locked" else Color("#64748B"))
		info.add_child(title)

		var desc := Label.new()
		desc.text = String(q.get("description", ""))
		desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc.add_theme_font_size_override("font_size", 13)
		desc.add_theme_color_override("font_color", Color("#475569"))
		info.add_child(desc)

		var bar := ProgressBar.new()
		bar.max_value = float(target)
		bar.value = float(progress)
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(0, 12)
		CozyUI.style_progress_bar(bar, Color("#22C55E") if status == "completed" else Color("#38BDF8"))
		info.add_child(bar)

		var btn := Button.new()
		btn.custom_minimum_size = Vector2(166, 44)
		if claimed:
			btn.text = "Diklaim"
			CozyUI.style_button(btn, "frosted", Color("#94A3B8"), "check", 16)
			btn.disabled = true
		elif status == "completed":
			btn.text = "Klaim +%d Koin" % reward
			CozyUI.style_button(btn, "primary", Color("#F59E0B"), "coin", 16)
			btn.pressed.connect(func() -> void:
				var res := GameManager.claim_quest_reward(q_id)
				if bool(res.get("ok", false)):
					_feedback_lbl.text = "Hore! Hadiah Quest +%d Koin berhasil diklaim!" % reward
					CozyUI.spawn_floating_popup(self, "+%d Koin!" % reward, Color("#F59E0B"), "coin", Vector2(0.5, 0.28))
				_refresh()
			)
		elif status == "active":
			btn.text = "Hadiah %d Koin" % reward
			CozyUI.style_button(btn, "frosted", Color("#94A3B8"), "coin", 16)
			btn.disabled = true
		else:
			btn.text = "Terkunci"
			CozyUI.style_button(btn, "frosted", Color("#94A3B8"), "lock", 16)
			btn.disabled = true
		row.add_child(btn)


func _build_ui() -> void:
	_backdrop = ColorRect.new()
	_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_backdrop.color = Color(0.06, 0.08, 0.16, 0.72)
	add_child(_backdrop)

	_modal_panel = PanelContainer.new()
	CozyUI.configure_responsive_modal(_modal_panel, 0.80, 0.82)
	CozyUI.style_modal_card(_modal_panel, Color("#4ADE80"))
	_backdrop.add_child(_modal_panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	_modal_panel.add_child(v)

	var hdr := HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	hdr.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(hdr)

	var q_icon := TextureRect.new()
	q_icon.texture = CozyUI.get_icon("quest", 26)
	q_icon.custom_minimum_size = Vector2(26, 26)
	q_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hdr.add_child(q_icon)

	var title := Label.new()
	title.text = "Daftar Quest - Kronik Pulau MathLand"
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", Color("#065F46"))
	hdr.add_child(title)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr.add_child(sp)

	var close_btn := Button.new()
	close_btn.text = "Tutup"
	CozyUI.style_button(close_btn, "frosted")
	close_btn.pressed.connect(close_quests)
	hdr.add_child(close_btn)

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 10)
	v.add_child(tabs)

	_main_tab_btn = Button.new()
	_main_tab_btn.text = "Main Quest (Cerita Utama)"
	_main_tab_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_main_tab_btn.pressed.connect(func() -> void:
		_active_tab = "main"
		_refresh()
	)
	tabs.add_child(_main_tab_btn)

	_side_tab_btn = Button.new()
	_side_tab_btn.text = "Side Quest (8 Misi Sampingan)"
	_side_tab_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_side_tab_btn.pressed.connect(func() -> void:
		_active_tab = "side"
		_refresh()
	)
	tabs.add_child(_side_tab_btn)

	var fb_card := PanelContainer.new()
	fb_card.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#ECFDF5"), Color("#34D399"), 12, 12, 6, 1, 2)
	)
	v.add_child(fb_card)

	_feedback_lbl = Label.new()
	_feedback_lbl.text = "Selesaikan Quest untuk mendapat koin tambahan & Catatan Kronik!"
	_feedback_lbl.add_theme_font_size_override("font_size", 14)
	_feedback_lbl.add_theme_color_override("font_color", Color("#065F46"))
	fb_card.add_child(_feedback_lbl)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroll)

	_list_vbox = VBoxContainer.new()
	_list_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vbox.add_theme_constant_override("separation", 8)
	scroll.add_child(_list_vbox)
