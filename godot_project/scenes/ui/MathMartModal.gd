class_name MathMartModal
extends CanvasLayer
## MathMart / Kios Si 0 — Shop, Daily Missions, and Achievement Badges Modal.
##
## Features:
## - Dual Currency header: Stars (read-only progress) & Coins (spendable) with crisp SVG icons.
## - 4 Shop Categories loaded from `mathmart_catalog.json` via Rust (`GameManager.get_shop_catalog()`).
## - Daily Missions (3 active slots) & 10 Achievement Badges from `missions_and_badges.json`.
## - Strict anti-minus validation through `rust_core` (`economy.rs`).
## - Displays generated Parent/Teacher Voucher codes (`ML-STKR-XXXX`) and triggers instant
##   3D cosmetic updates on Si 0 and HubWorld via `GameManager.loadout_changed`.

signal closed

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

const CATEGORY_TABS: Array[Dictionary] = [
	{"key": "si0_accessory", "label": "Aksesori Si 0", "icon": "star"},
	{"key": "district_decoration", "label": "Dekorasi", "icon": "home"},
	{"key": "floating_companion", "label": "Pendamping", "icon": "crystal"},
	{"key": "parent_teacher_voucher", "label": "Voucher", "icon": "shop"},
	{"key": "missions", "label": "Misi Harian", "icon": "quest"},
	{"key": "badges", "label": "Lencana", "icon": "check"},
]

const TIER_LABELS: Dictionary = {
	"quick_win": "Cepat - 1 sesi",
	"short_term_goal": "Menabung - 2 sesi",
	"medium_savings_goal": "Target Sedang - 3 sesi",
	"grand_milestone": "Hadiah Besar! - 5+ sesi",
}

var _active_tab: String = "si0_accessory"
var _backdrop: ColorRect
var _modal_panel: PanelContainer
var _stars_lbl: Label
var _coins_lbl: Label
var _feedback_lbl: Label
var _tab_buttons: Dictionary = {}
var _content_vbox: VBoxContainer


func _ready() -> void:
	layer = 30
	_build_ui()
	if GameManager:
		GameManager.economy_snapshot_updated.connect(_on_economy_updated)
		GameManager.shop_action_completed.connect(_on_shop_action_completed)
	visible = false


func _exit_tree() -> void:
	if GameManager:
		if GameManager.economy_snapshot_updated.is_connected(_on_economy_updated):
			GameManager.economy_snapshot_updated.disconnect(_on_economy_updated)
		if GameManager.shop_action_completed.is_connected(_on_shop_action_completed):
			GameManager.shop_action_completed.disconnect(_on_shop_action_completed)


func open_modal(initial_tab: String = "si0_accessory") -> void:
	_active_tab = initial_tab
	visible = true
	if AudioManager:
		AudioManager.play_sfx("pop")
	if GameManager:
		GameManager.transition_to(GameManager.GameState.MATHMART)
	_refresh_all()
	CozyUI.animate_modal_open(_modal_panel, _backdrop)


func close_modal() -> void:
	if not visible:
		return
	if AudioManager:
		AudioManager.play_sfx("pop")
	CozyUI.animate_modal_close(_modal_panel, _backdrop, func() -> void:
		visible = false
		if GameManager and GameManager.current_state == GameManager.GameState.MATHMART:
			GameManager.transition_to(GameManager.GameState.HUB)
		closed.emit()
	)


func _build_ui() -> void:
	_backdrop = ColorRect.new()
	_backdrop.name = "Backdrop"
	_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_backdrop.color = Color(0.06, 0.08, 0.16, 0.72)
	add_child(_backdrop)

	_modal_panel = PanelContainer.new()
	_modal_panel.name = "ModalPanel"
	CozyUI.configure_responsive_modal(_modal_panel, 0.82, 0.84)
	CozyUI.style_modal_card(_modal_panel, Color("#FB923C"))
	_backdrop.add_child(_modal_panel)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 12)
	_modal_panel.add_child(root_v)

	# Header Row
	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 10)
	header.alignment = BoxContainer.ALIGNMENT_CENTER
	root_v.add_child(header)

	var shop_icon := TextureRect.new()
	shop_icon.texture = CozyUI.get_icon("shop", 28)
	shop_icon.custom_minimum_size = Vector2(28, 28)
	shop_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	header.add_child(shop_icon)

	var title_lbl := Label.new()
	title_lbl.text = "MathMart - Kios Si 0"
	title_lbl.add_theme_font_size_override("font_size", 24)
	title_lbl.add_theme_color_override("font_color", Color("#7C2D12"))
	header.add_child(title_lbl)

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(spacer)

	var star_pill: Dictionary = CozyUI.make_stat_pill("star", "0 Bintang", Color("#FDE047"))
	header.add_child(star_pill["panel"])
	_stars_lbl = star_pill["label"]

	var coin_pill: Dictionary = CozyUI.make_stat_pill("coin", "0 Koin", Color("#FBBF24"))
	header.add_child(coin_pill["panel"])
	_coins_lbl = coin_pill["label"]

	var close_btn := Button.new()
	close_btn.text = "Tutup"
	close_btn.custom_minimum_size = Vector2(92, 40)
	CozyUI.style_button(close_btn, "frosted")
	close_btn.pressed.connect(close_modal)
	header.add_child(close_btn)

	# Tabs Row
	var tabs_row := HBoxContainer.new()
	tabs_row.add_theme_constant_override("separation", 6)
	root_v.add_child(tabs_row)

	for tab in CATEGORY_TABS:
		var key: String = String(tab["key"])
		var btn := Button.new()
		btn.text = String(tab["label"])
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.custom_minimum_size = Vector2(0, 40)
		btn.add_theme_font_size_override("font_size", 13)
		CozyUI.style_button(btn, "frosted", Color("#F59E0B"), String(tab["icon"]), 16)
		btn.pressed.connect(_select_tab.bind(key))
		tabs_row.add_child(btn)
		_tab_buttons[key] = btn

	# Gentle Feedback Banner
	var fb_panel := PanelContainer.new()
	fb_panel.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color("#FEF3C7"), Color("#F59E0B"), 14, 14, 8, 1, 2)
	)
	root_v.add_child(fb_panel)

	_feedback_lbl = Label.new()
	_feedback_lbl.text = "Bintang adalah tanda kemajuanmu dan tidak pernah berkurang. Gunakan Koin di MathMart!"
	_feedback_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_feedback_lbl.add_theme_font_size_override("font_size", 14)
	_feedback_lbl.add_theme_color_override("font_color", Color("#78350F"))
	fb_panel.add_child(_feedback_lbl)

	# Scrollable Content List
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(scroll)

	_content_vbox = VBoxContainer.new()
	_content_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_vbox.add_theme_constant_override("separation", 10)
	scroll.add_child(_content_vbox)


func _select_tab(tab_key: String) -> void:
	_active_tab = tab_key
	if AudioManager:
		AudioManager.play_sfx("pop")
	_refresh_all()


func _refresh_all() -> void:
	if not visible or GameManager == null:
		return

	var snap: Dictionary = GameManager.get_economy_snapshot()
	var stars: int = int(snap.get("total_stars", 0))
	var coins: int = int(snap.get("coins", 0))
	_stars_lbl.text = "%d Bintang" % stars
	_coins_lbl.text = "%d Koin" % coins

	for tab in CATEGORY_TABS:
		var key: String = String(tab["key"])
		var btn: Button = _tab_buttons[key]
		var is_active: bool = (key == _active_tab)
		btn.disabled = is_active
		CozyUI.style_button(
			btn,
			"primary" if is_active else "frosted",
			Color("#F59E0B"),
			String(tab["icon"]),
			16
		)

	for child in _content_vbox.get_children():
		child.queue_free()

	if _active_tab == "missions":
		_populate_missions(snap)
	elif _active_tab == "badges":
		_populate_badges(snap)
	else:
		_populate_shop_category(_active_tab, snap)


func _populate_shop_category(category_key: String, snap: Dictionary) -> void:
	var catalog: Array = GameManager.get_shop_catalog()
	var coins: int = int(snap.get("coins", 0))
	var owned: Array = snap.get("owned_items", [])
	var loadout: Dictionary = snap.get("loadout", {})
	var placed: Array = loadout.get("placed_decorations", [])
	var voucher_inv: Dictionary = snap.get("voucher_inventory", {})
	var voucher_codes: Array = snap.get("voucher_codes", [])

	for raw_item in catalog:
		if not (raw_item is Dictionary):
			continue
		var item: Dictionary = raw_item
		if String(item.get("category", "")) != category_key:
			continue

		var item_id: String = String(item.get("id", ""))
		var price: int = int(item.get("price_coins", 0))
		var is_consumable: bool = bool(item.get("is_consumable", false))
		var is_owned: bool = owned.has(item_id)
		var is_equipped: bool = (
			str(loadout.get("si0_accessory", "")) == item_id
			or str(loadout.get("floating_companion", "")) == item_id
			or placed.has(item_id)
		)

		var card := _make_card_panel()
		_content_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		card.add_child(row)

		var info_v := VBoxContainer.new()
		info_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(info_v)

		var tier_slug: String = String(item.get("savings_tier", "quick_win"))
		var tier_tag: String = String(TIER_LABELS.get(tier_slug, ""))
		var owned_vouchers: int = int(voucher_inv.get(item_id, 0))
		var name_text: String = String(item.get("name", item_id))
		if is_consumable and owned_vouchers > 0:
			name_text += "  (Dimiliki: %dx)" % owned_vouchers

		var title := Label.new()
		title.text = "%s   [%s]" % [name_text, tier_tag]
		title.add_theme_font_size_override("font_size", 16)
		title.add_theme_color_override("font_color", Color("#1E293B"))
		info_v.add_child(title)

		var desc := Label.new()
		desc.text = String(item.get("description", ""))
		desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc.add_theme_font_size_override("font_size", 13)
		desc.add_theme_color_override("font_color", Color("#475569"))
		info_v.add_child(desc)

		# Action button
		var action_btn := Button.new()
		action_btn.custom_minimum_size = Vector2(174, 44)
		if is_owned and not is_consumable:
			action_btn.text = "Terpasang" if is_equipped else "Pasang di 3D"
			CozyUI.style_button(
				action_btn,
				"accent" if is_equipped else "cream",
				Color("#4ADE80"),
				"check" if is_equipped else "play",
				16
			)
			action_btn.pressed.connect(func() -> void:
				GameManager.equip_shop_item(item_id)
			)
		else:
			action_btn.text = "Beli - %d Koin" % price
			CozyUI.style_button(
				action_btn,
				"primary" if coins >= price else "frosted",
				Color("#F59E0B"),
				"coin",
				16
			)
			if coins < price:
				action_btn.tooltip_text = "Kurang %d koin lagi - ayo menabung!" % (price - coins)
			action_btn.pressed.connect(func() -> void:
				GameManager.purchase_shop_item(item_id)
			)
		row.add_child(action_btn)

	# Show redeemed real-world voucher codes for Parent/Teacher verification
	if category_key == "parent_teacher_voucher" and not voucher_codes.is_empty():
		var hdr := Label.new()
		hdr.text = "Kode Voucher Aktif (Tunjukkan ke Orang Tua / Guru):"
		hdr.add_theme_font_size_override("font_size", 15)
		hdr.add_theme_color_override("font_color", Color("#9A3412"))
		_content_vbox.add_child(hdr)

		for rec in voucher_codes:
			if rec is Dictionary:
				var v_card := _make_card_panel(Color("#ECFDF5"), Color("#34D399"))
				_content_vbox.add_child(v_card)
				var v_lbl := Label.new()
				v_lbl.text = "%s - Kode: %s (Tanggal: %s)" % [
					String(rec.get("item_name", "")),
					String(rec.get("code", "")),
					String(rec.get("issued_date", "")),
				]
				v_lbl.add_theme_color_override("font_color", Color("#065F46"))
				v_card.add_child(v_lbl)


func _populate_missions(snap: Dictionary) -> void:
	var missions: Array = snap.get("daily_missions", [])
	for raw_m in missions:
		if not (raw_m is Dictionary):
			continue
		var m: Dictionary = raw_m
		var m_id: String = String(m.get("id", ""))
		var progress: int = int(m.get("progress", 0))
		var target: int = maxi(int(m.get("target", 1)), 1)
		var reward: int = int(m.get("reward_coins", 20))
		var claimed: bool = bool(m.get("claimed", false))

		var card := _make_card_panel()
		_content_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		card.add_child(row)

		var info_v := VBoxContainer.new()
		info_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(info_v)

		var title := Label.new()
		title.text = "%s (%d/%d)" % [String(m.get("title", "")), progress, target]
		title.add_theme_font_size_override("font_size", 16)
		title.add_theme_color_override("font_color", Color("#1E293B"))
		info_v.add_child(title)

		var desc := Label.new()
		desc.text = String(m.get("description", ""))
		desc.add_theme_font_size_override("font_size", 13)
		desc.add_theme_color_override("font_color", Color("#475569"))
		info_v.add_child(desc)

		var bar := ProgressBar.new()
		bar.max_value = float(target)
		bar.value = float(progress)
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(0, 12)
		CozyUI.style_progress_bar(bar, Color("#22C55E") if progress >= target else Color("#38BDF8"))
		info_v.add_child(bar)

		var btn := Button.new()
		btn.custom_minimum_size = Vector2(160, 44)
		if claimed:
			btn.text = "Diklaim"
			CozyUI.style_button(btn, "frosted", Color("#94A3B8"), "check", 16)
			btn.disabled = true
		elif progress >= target:
			btn.text = "Klaim +%d Koin" % reward
			CozyUI.style_button(btn, "primary", Color("#F59E0B"), "coin", 16)
			btn.pressed.connect(func() -> void:
				GameManager.claim_daily_mission(m_id)
			)
		else:
			btn.text = "Hadiah %d Koin" % reward
			CozyUI.style_button(btn, "frosted", Color("#94A3B8"), "coin", 16)
			btn.disabled = true
		row.add_child(btn)


func _populate_badges(snap: Dictionary) -> void:
	var badges: Array = snap.get("badges", [])
	for raw_b in badges:
		if not (raw_b is Dictionary):
			continue
		var b: Dictionary = raw_b
		var unlocked: bool = bool(b.get("unlocked", false))

		var card := _make_card_panel(
			Color("#FEF3C7") if unlocked else Color("#F1F5F9"),
			Color("#F59E0B") if unlocked else Color("#CBD5E1")
		)
		_content_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		card.add_child(row)

		var icon_r := TextureRect.new()
		icon_r.texture = CozyUI.get_icon("check" if unlocked else "lock", 24)
		icon_r.custom_minimum_size = Vector2(24, 24)
		icon_r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		row.add_child(icon_r)

		var info_v := VBoxContainer.new()
		info_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(info_v)

		var title := Label.new()
		title.text = "%s (+%d Koin)" % [
			String(b.get("title", "")),
			int(b.get("bonus_coins", 0)),
		]
		title.add_theme_font_size_override("font_size", 16)
		title.add_theme_color_override("font_color", Color("#1E293B") if unlocked else Color("#64748B"))
		info_v.add_child(title)

		var desc := Label.new()
		desc.text = String(b.get("description", ""))
		desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc.add_theme_font_size_override("font_size", 13)
		desc.add_theme_color_override("font_color", Color("#475569"))
		info_v.add_child(desc)


func _make_card_panel(bg: Color = Color("#FFFFFF"), border: Color = Color("#E2E8F0")) -> PanelContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", CozyUI.make_pill_style(bg, border, 16, 14, 12, 2, 4))
	return card


func _on_economy_updated(_snapshot: Dictionary) -> void:
	if visible:
		_refresh_all()


func _on_shop_action_completed(action: String, response: Dictionary) -> void:
	if not visible:
		return
	if bool(response.get("ok", false)):
		var data: Dictionary = response.get("data", {})
		if action == "purchase":
			var v_code: Variant = data.get("generated_voucher_code", null)
			if v_code is String and not v_code.is_empty():
				_feedback_lbl.text = "Hore! Voucher berhasil ditukar! Kode untuk Orang Tua/Guru: %s" % v_code
			else:
				_feedback_lbl.text = "Berhasil membeli %s! Langsung terpasang di dunia 3D!" % String(
					data.get("item_name", "item")
				)
		elif action == "equip":
			_feedback_lbl.text = "Tampilan 3D Si 0 / Pulau berhasil diperbarui!"
		elif action == "claim_mission":
			var rw: int = int(data.get("reward_coins", 0))
			_feedback_lbl.text = "Misi harian selesai! Kamu mendapat +%d koin!" % rw
			CozyUI.spawn_floating_popup(self, "+%d Koin!" % rw, Color("#F59E0B"), "coin", Vector2(0.5, 0.28))
	else:
		var err: Dictionary = response.get("error", {})
		var code: String = String(err.get("code", ""))
		if code == "insufficient_coins":
			var need: int = int(err.get("required", 0)) - int(err.get("available", 0))
			_feedback_lbl.text = "Koinmu belum cukup (kurang %d Koin lagi). Yuk main & menabung bersama Si 0!" % need
		else:
			_feedback_lbl.text = "Transaksi belum bisa dilakukan saat ini."
	_refresh_all()
