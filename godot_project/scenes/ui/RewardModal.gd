class_name RewardModal
extends CanvasLayer
## End-of-Session Reward Modal for MathLand 3D.
##
## Displays 1-3 crisp SVG Stars, Coins earned (+ streak bonus), newly unlocked badges,
## warm growth-mindset message from Si 0, and `Main Lagi` / `Kembali ke Peta` actions.

signal replay_requested
signal return_to_hub_requested

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

var _backdrop: ColorRect
var _modal_panel: PanelContainer
var _stars_row: HBoxContainer
var _headline_lbl: Label
var _coins_detail_lbl: Label
var _badges_panel: PanelContainer
var _badges_lbl: Label


func _ready() -> void:
	layer = 40
	_build_ui()
	visible = false


func show_reward(report: Dictionary) -> void:
	var stars: int = clampi(int(report.get("stars_earned", 1)), 0, 3)
	var answer_coins: int = int(report.get("answer_coins_earned", 0))
	var streak_bonus: int = int(report.get("streak_bonus_coins", 0))
	var comp_bonus: int = int(report.get("bonus_coins_awarded", 5))
	var total_session_coins: int = int(report.get("total_session_coins", answer_coins + streak_bonus + comp_bonus))
	var total_stars: int = int(report.get("total_stars", 0))
	var total_coins: int = int(report.get("total_coins", 0))
	var new_badges: Array = report.get("newly_unlocked_badges", [])

	for child in _stars_row.get_children():
		child.queue_free()
	for i in range(3):
		var star_rect := TextureRect.new()
		star_rect.texture = CozyUI.get_icon("star" if i < stars else "star_empty", 56)
		star_rect.custom_minimum_size = Vector2(56, 56)
		star_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		star_rect.pivot_offset = Vector2(28, 28)
		star_rect.scale = Vector2(0.2, 0.2) if i < stars else Vector2(0.9, 0.9)
		_stars_row.add_child(star_rect)
		if i < stars:
			var stw := create_tween()
			stw.tween_interval(0.10 + float(i) * 0.14)
			stw.tween_property(star_rect, "scale", Vector2(1.18, 1.18), 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			stw.tween_property(star_rect, "scale", Vector2.ONE, 0.12)

	if stars == 3:
		_headline_lbl.text = "Luar Biasa! 3 Bintang Sempurna!"
	elif stars == 2:
		_headline_lbl.text = "Hebat Sekali! Kamu Semakin Jago!"
	else:
		_headline_lbl.text = "Keren! Kamu Pantang Menyerah Bersama Si 0!"

	var detail := "+%d Koin didapat di sesi ini!\n" % total_session_coins
	detail += "(Jawaban benar: +%d | Bonus streak: +%d | Bonus selesai: +%d)\n" % [
		answer_coins, streak_bonus, comp_bonus
	]
	detail += "Total tabunganmu sekarang: %d Bintang  |  %d Koin" % [total_stars, total_coins]
	_coins_detail_lbl.text = detail

	if new_badges.is_empty():
		_badges_panel.visible = false
	else:
		_badges_panel.visible = true
		_badges_lbl.text = "Lencana Baru Terbuka: %s" % ", ".join(PackedStringArray(new_badges))

	visible = true
	CozyUI.animate_modal_open(_modal_panel, _backdrop)
	if AudioManager:
		AudioManager.play_sfx("fanfare")


func hide_reward() -> void:
	if not visible:
		return
	CozyUI.animate_modal_close(_modal_panel, _backdrop, func() -> void:
		visible = false
	)


func _build_ui() -> void:
	_backdrop = ColorRect.new()
	_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_backdrop.color = Color(0.06, 0.08, 0.18, 0.78)
	add_child(_backdrop)

	_modal_panel = PanelContainer.new()
	CozyUI.configure_responsive_modal(_modal_panel, 0.56, 0.66)
	CozyUI.style_modal_card(_modal_panel, Color("#FACC15"))
	_backdrop.add_child(_modal_panel)

	var vbox := VBoxContainer.new()
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 14)
	_modal_panel.add_child(vbox)

	_stars_row = HBoxContainer.new()
	_stars_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_stars_row.add_theme_constant_override("separation", 12)
	vbox.add_child(_stars_row)

	_headline_lbl = Label.new()
	_headline_lbl.text = "Hebat Sekali!"
	_headline_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_headline_lbl.add_theme_font_size_override("font_size", 24)
	_headline_lbl.add_theme_color_override("font_color", Color("#7C2D12"))
	vbox.add_child(_headline_lbl)

	var summary_card := PanelContainer.new()
	summary_card.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#FEF3C7"), Color("#F59E0B"), 16, 16, 12, 2, 4)
	)
	vbox.add_child(summary_card)

	_coins_detail_lbl = Label.new()
	_coins_detail_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_coins_detail_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_coins_detail_lbl.add_theme_font_size_override("font_size", 15)
	_coins_detail_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	summary_card.add_child(_coins_detail_lbl)

	_badges_panel = PanelContainer.new()
	_badges_panel.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#ECFDF5"), Color("#34D399"), 14, 14, 8, 2, 3)
	)
	_badges_panel.visible = false
	vbox.add_child(_badges_panel)

	_badges_lbl = Label.new()
	_badges_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_badges_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_badges_lbl.add_theme_color_override("font_color", Color("#065F46"))
	_badges_panel.add_child(_badges_lbl)

	var btn_row := HBoxContainer.new()
	btn_row.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_row.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_row)

	var replay_btn := Button.new()
	replay_btn.text = "Main Lagi"
	replay_btn.custom_minimum_size = Vector2(180, 50)
	CozyUI.style_button(replay_btn, "primary", Color("#F59E0B"), "play", 18)
	replay_btn.pressed.connect(func() -> void:
		hide_reward()
		replay_requested.emit()
	)
	btn_row.add_child(replay_btn)

	var map_btn := Button.new()
	map_btn.text = "Kembali ke Peta"
	map_btn.custom_minimum_size = Vector2(204, 50)
	CozyUI.style_button(map_btn, "frosted", Color("#38BDF8"), "home", 18)
	map_btn.pressed.connect(func() -> void:
		hide_reward()
		return_to_hub_requested.emit()
		if GameManager:
			GameManager.go_to_hub()
	)
	btn_row.add_child(map_btn)
