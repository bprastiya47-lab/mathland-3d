class_name QuestLogModal
extends CanvasLayer
## Quest Log Modal with Main Quest & Side Quest tabs and Rust-validated reward claims.

signal closed

var _active_tab: String = "main"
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


func close_quests() -> void:
	visible = false
	if AudioManager:
		AudioManager.play_sfx("pop")
	closed.emit()


func _refresh() -> void:
	if GameManager == null:
		return
	_main_tab_btn.disabled = (_active_tab == "main")
	_side_tab_btn.disabled = (_active_tab == "side")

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
		var cs := StyleBoxFlat.new()
		cs.bg_color = Color("#FFFFFF") if status != "locked" else Color("#F1F5F9")
		cs.border_color = Color("#4ADE80") if status == "completed" else (Color("#38BDF8") if status == "active" else Color("#CBD5E1"))
		cs.set_border_width_all(2)
		cs.set_corner_radius_all(12)
		cs.set_content_margin_all(12)
		card.add_theme_stylebox_override("panel", cs)
		_list_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		card.add_child(row)

		var info := VBoxContainer.new()
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(info)

		var badge := "✓" if status == "completed" else ("▶" if status == "active" else "🔒")
		var title := Label.new()
		title.text = "%s %s (%d/%d)" % [badge, String(q.get("title", q_id)), progress, target]
		title.add_theme_font_size_override("font_size", 17)
		title.add_theme_color_override("font_color", Color("#0F172A") if status != "locked" else Color("#64748B"))
		info.add_child(title)

		var desc := Label.new()
		desc.text = String(q.get("description", ""))
		desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc.add_theme_color_override("font_color", Color("#475569"))
		info.add_child(desc)

		var bar := ProgressBar.new()
		bar.max_value = float(target)
		bar.value = float(progress)
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(0, 10)
		info.add_child(bar)

		var btn := Button.new()
		btn.custom_minimum_size = Vector2(160, 44)
		if claimed:
			btn.text = "✓ Diklaim"
			btn.disabled = true
		elif status == "completed":
			btn.text = "Klaim +🪙 %d" % reward
			btn.pressed.connect(func() -> void:
				var res := GameManager.claim_quest_reward(q_id)
				if bool(res.get("ok", false)):
					_feedback_lbl.text = "Hore! Hadiah Quest +%d koin berhasil diklaim!" % reward
				_refresh()
			)
		elif status == "active":
			btn.text = "Hadiah 🪙 %d" % reward
			btn.disabled = true
		else:
			btn.text = "Terkunci"
			btn.disabled = true
		row.add_child(btn)


func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.08, 0.08, 0.18, 0.72)
	add_child(bg)

	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -440
	panel.offset_right = 440
	panel.offset_top = -280
	panel.offset_bottom = 280
	var st := StyleBoxFlat.new()
	st.bg_color = Color("#FFFBEB")
	st.border_color = Color("#4ADE80")
	st.set_border_width_all(4)
	st.set_corner_radius_all(20)
	st.set_content_margin_all(18)
	panel.add_theme_stylebox_override("panel", st)
	bg.add_child(panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	panel.add_child(v)

	var hdr := HBoxContainer.new()
	v.add_child(hdr)

	var title := Label.new()
	title.text = "📜 Daftar Quest — Kronik Pulau MathLand"
	title.add_theme_font_size_override("font_size", 24)
	title.add_theme_color_override("font_color", Color("#065F46"))
	hdr.add_child(title)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr.add_child(sp)

	var close_btn := Button.new()
	close_btn.text = "✕ Tutup"
	close_btn.pressed.connect(close_quests)
	hdr.add_child(close_btn)

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 10)
	v.add_child(tabs)

	_main_tab_btn = Button.new()
	_main_tab_btn.text = "⭐ Main Quest (Cerita Utama)"
	_main_tab_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_main_tab_btn.pressed.connect(func() -> void:
		_active_tab = "main"
		_refresh()
	)
	tabs.add_child(_main_tab_btn)

	_side_tab_btn = Button.new()
	_side_tab_btn.text = "🧭 Side Quest (8 Misi Sampingan)"
	_side_tab_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_side_tab_btn.pressed.connect(func() -> void:
		_active_tab = "side"
		_refresh()
	)
	tabs.add_child(_side_tab_btn)

	_feedback_lbl = Label.new()
	_feedback_lbl.text = "Selesaikan Quest untuk mendapat koin tambahan & Catatan Kronik!"
	_feedback_lbl.add_theme_color_override("font_color", Color("#334155"))
	v.add_child(_feedback_lbl)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroll)

	_list_vbox = VBoxContainer.new()
	_list_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vbox.add_theme_constant_override("separation", 8)
	scroll.add_child(_list_vbox)
