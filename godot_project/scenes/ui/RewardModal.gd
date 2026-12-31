class_name RewardModal
extends CanvasLayer
## End-of-Session Reward Modal for MathLand 3D.
##
## Displays 1–3 Stars (⭐), Coins earned (+ streak bonus), newly unlocked badges,
## warm growth-mindset message from Si 0, and `Main Lagi` / `Kembali ke Peta` actions.

signal replay_requested
signal return_to_hub_requested

var _stars_lbl: Label
var _headline_lbl: Label
var _coins_detail_lbl: Label
var _badges_lbl: Label


func _ready() -> void:
	layer = 40
	_build_ui()
	visible = false


func show_reward(report: Dictionary) -> void:
	var stars: int = int(report.get("stars_earned", 1))
	var answer_coins: int = int(report.get("answer_coins_earned", 0))
	var streak_bonus: int = int(report.get("streak_bonus_coins", 0))
	var comp_bonus: int = int(report.get("bonus_coins_awarded", 5))
	var total_session_coins: int = int(report.get("total_session_coins", answer_coins + streak_bonus + comp_bonus))
	var total_stars: int = int(report.get("total_stars", 0))
	var total_coins: int = int(report.get("total_coins", 0))
	var new_badges: Array = report.get("newly_unlocked_badges", [])

	_stars_lbl.text = "⭐".repeat(clampi(stars, 0, 3)) + "☆".repeat(maxi(3 - stars, 0))
	if stars == 3:
		_headline_lbl.text = "Luar Biasa! 3 Bintang Sempurna!"
	elif stars == 2:
		_headline_lbl.text = "Hebat Sekali! Kamu Semakin Jago!"
	else:
		_headline_lbl.text = "Keren! Kamu Pantang Menyerah Bersama Si 0!"

	var detail := "+🪙 %d Koin didapat di sesi ini!\n" % total_session_coins
	detail += "(Jawaban benar: +%d · Bonus streak: +%d · Bonus selesai: +%d)\n" % [
		answer_coins, streak_bonus, comp_bonus
	]
	detail += "Total tabunganmu sekarang: ⭐ %d Bintang  |  🪙 %d Koin" % [total_stars, total_coins]
	_coins_detail_lbl.text = detail

	if new_badges.is_empty():
		_badges_lbl.visible = false
	else:
		_badges_lbl.visible = true
		_badges_lbl.text = "🏅 Lencana Baru Terbuka: %s" % ", ".join(PackedStringArray(new_badges))

	visible = true
	if AudioManager:
		AudioManager.play_sfx("fanfare")


func hide_reward() -> void:
	visible = false


func _build_ui() -> void:
	var backdrop := ColorRect.new()
	backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	backdrop.color = Color(0.08, 0.10, 0.22, 0.78)
	add_child(backdrop)

	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -300
	panel.offset_right = 300
	panel.offset_top = -220
	panel.offset_bottom = 220
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#FFFBEB")
	style.border_color = Color("#FACC15")
	style.set_border_width_all(5)
	style.set_corner_radius_all(22)
	style.set_content_margin_all(24)
	panel.add_theme_stylebox_override("panel", style)
	backdrop.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 14)
	panel.add_child(vbox)

	_stars_lbl = Label.new()
	_stars_lbl.text = "⭐⭐⭐"
	_stars_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_stars_lbl.add_theme_font_size_override("font_size", 48)
	vbox.add_child(_stars_lbl)

	_headline_lbl = Label.new()
	_headline_lbl.text = "Hebat Sekali!"
	_headline_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_headline_lbl.add_theme_font_size_override("font_size", 24)
	_headline_lbl.add_theme_color_override("font_color", Color("#7C2D12"))
	vbox.add_child(_headline_lbl)

	_coins_detail_lbl = Label.new()
	_coins_detail_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_coins_detail_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_coins_detail_lbl.add_theme_font_size_override("font_size", 16)
	_coins_detail_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	vbox.add_child(_coins_detail_lbl)

	_badges_lbl = Label.new()
	_badges_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_badges_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_badges_lbl.add_theme_color_override("font_color", Color("#047857"))
	_badges_lbl.visible = false
	vbox.add_child(_badges_lbl)

	var btn_row := HBoxContainer.new()
	btn_row.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_row.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_row)

	var replay_btn := Button.new()
	replay_btn.text = "🔄 Main Lagi"
	replay_btn.custom_minimum_size = Vector2(180, 52)
	replay_btn.pressed.connect(func() -> void:
		hide_reward()
		replay_requested.emit()
	)
	btn_row.add_child(replay_btn)

	var map_btn := Button.new()
	map_btn.text = "🗺️ Kembali ke Peta"
	map_btn.custom_minimum_size = Vector2(200, 52)
	map_btn.pressed.connect(func() -> void:
		hide_reward()
		return_to_hub_requested.emit()
		if GameManager:
			GameManager.go_to_hub()
	)
	btn_row.add_child(map_btn)
