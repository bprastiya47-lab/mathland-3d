class_name ChronicleBookModal
extends CanvasLayer
## Buku Kronik / Arsip — Act Progress, 4 Harmony Crystals, 12 Lore Logs, & Mode Arsiparis.

signal closed

const CozyUI = preload("res://scripts/ui/CozyUI.gd")

const ACT_LABELS: Dictionary = {
	"prologue": "Prolog - Hari Ketika Nol Dihapus",
	"act1": "Act I - Harga dari Sebuah Nilai (Desa Angka)",
	"act2": "Act II - Timbangan yang Palsu (Menara Logika)",
	"act3": "Act III - Waktu yang Berhenti di 00:00 (Teluk Geometri)",
	"act4": "Act IV - Ekonomi yang Retak (Pasar Dunia Nyata)",
	"epilogue": "Act V / Epilog - Titik Pusat (Absolute Null)",
	"post_game": "Festival MathLand - Mode Arsiparis Terbuka!",
}

const CRYSTAL_SPECS: Array[Dictionary] = [
	{"label": "Kristal Hijau (Desa Angka)", "color": Color("#4ADE80")},
	{"label": "Kristal Ungu (Menara Logika)", "color": Color("#A78BFA")},
	{"label": "Kristal Biru (Teluk Geometri)", "color": Color("#38BDF8")},
	{"label": "Kristal Koral (Pasar)", "color": Color("#FB923C")},
]

var _backdrop: ColorRect
var _modal_panel: PanelContainer
var _act_lbl: Label
var _crystals_row: HBoxContainer
var _archivist_btn: Button
var _ending_lbl: Label
var _logs_vbox: VBoxContainer


func _ready() -> void:
	layer = 32
	_build_ui()
	visible = false


func open_book() -> void:
	visible = true
	if AudioManager:
		AudioManager.play_sfx("pop")
	_refresh()
	CozyUI.animate_modal_open(_modal_panel, _backdrop)


func close_book() -> void:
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
	var st: Dictionary = GameManager.get_story_state()
	var script_data: Dictionary = GameManager.get_story_script()

	var act_slug: String = String(st.get("current_act", "prologue"))
	_act_lbl.text = "Bab Aktif: %s" % String(ACT_LABELS.get(act_slug, act_slug))

	for c in _crystals_row.get_children():
		c.queue_free()

	var crystals: Array = st.get("crystals_unlocked", [false, false, false, false])
	for i in range(mini(crystals.size(), 4)):
		var on: bool = bool(crystals[i])
		var spec: Dictionary = CRYSTAL_SPECS[i]
		var col: Color = spec["color"]

		var pill := PanelContainer.new()
		pill.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pill.add_theme_stylebox_override(
			"panel",
			CozyUI.make_pill_style(
				Color(col.r, col.g, col.b, 0.25) if on else Color("#F1F5F9"),
				col if on else Color("#CBD5E1"),
				14, 10, 7, 2, 2
			)
		)
		_crystals_row.add_child(pill)

		var pr := HBoxContainer.new()
		pr.add_theme_constant_override("separation", 6)
		pr.alignment = BoxContainer.ALIGNMENT_CENTER
		pill.add_child(pr)

		var ic := TextureRect.new()
		ic.texture = CozyUI.get_icon("crystal" if on else "lock", 16)
		ic.custom_minimum_size = Vector2(16, 16)
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		pr.add_child(ic)

		var lbl := Label.new()
		lbl.text = String(spec["label"])
		lbl.add_theme_font_size_override("font_size", 12)
		lbl.add_theme_color_override("font_color", Color("#0F172A") if on else Color("#64748B"))
		pr.add_child(lbl)

	var arch_unlocked: bool = bool(st.get("archivist_mode_unlocked", false))
	var arch_enabled: bool = bool(st.get("archivist_mode_enabled", false))
	_archivist_btn.visible = arch_unlocked
	_archivist_btn.text = "Mode Arsiparis (Tantangan Ekstra): %s" % ("AKTIF" if arch_enabled else "NONAKTIF")
	CozyUI.style_button(_archivist_btn, "primary" if arch_enabled else "frosted", Color("#7C3AED"), "crystal", 16)

	var alt_end: bool = bool(st.get("alternate_ending_unlocked", false))
	_ending_lbl.text = "Ending Rahasia Kronik Emas (17/17 3 Bintang): %s" % (
		"TERBUKA!" if alt_end else "Terkunci - raih 3 Bintang di seluruh 17 mini-game!"
	)

	var unlocked_ids: Array = st.get("lore_logs_unlocked", [])
	var lore_logs: Array = script_data.get("lore_logs", [])

	for c in _logs_vbox.get_children():
		c.queue_free()

	for raw_log in lore_logs:
		if not (raw_log is Dictionary):
			continue
		var entry: Dictionary = raw_log
		var log_id: String = String(entry.get("id", ""))
		var is_open: bool = unlocked_ids.has(log_id)

		var card := PanelContainer.new()
		card.add_theme_stylebox_override(
			"panel",
			CozyUI.make_pill_style(
				Color("#FFFFFF") if is_open else Color("#F1F5F9"),
				Color("#A78BFA") if is_open else Color("#CBD5E1"),
				14, 14, 10, 2, 3
			)
		)
		_logs_vbox.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		card.add_child(row)

		var ic := TextureRect.new()
		ic.texture = CozyUI.get_icon("book" if is_open else "lock", 20)
		ic.custom_minimum_size = Vector2(20, 20)
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		row.add_child(ic)

		var cv := VBoxContainer.new()
		cv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cv.add_theme_constant_override("separation", 4)
		row.add_child(cv)

		var t := Label.new()
		t.text = ("%s (%s)" % [
			String(entry.get("title", log_id)),
			String(entry.get("source", "")),
		]) if is_open else ("Catatan #%02d - Terkunci" % int(entry.get("number", 0)))
		t.add_theme_font_size_override("font_size", 15)
		t.add_theme_color_override("font_color", Color("#1E293B") if is_open else Color("#64748B"))
		cv.add_child(t)

		var body := Label.new()
		body.text = String(entry.get("archive_text", "")) if is_open else ("Petunjuk: %s" % String(entry.get("unlock_hint", "")))
		body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		body.add_theme_font_size_override("font_size", 13)
		body.add_theme_color_override("font_color", Color("#334155") if is_open else Color("#64748B"))
		cv.add_child(body)


func _build_ui() -> void:
	_backdrop = ColorRect.new()
	_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	_backdrop.color = Color(0.06, 0.08, 0.16, 0.74)
	add_child(_backdrop)

	_modal_panel = PanelContainer.new()
	CozyUI.configure_responsive_modal(_modal_panel, 0.82, 0.84)
	CozyUI.style_modal_card(_modal_panel, Color("#A78BFA"))
	_backdrop.add_child(_modal_panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	_modal_panel.add_child(v)

	var hdr := HBoxContainer.new()
	hdr.add_theme_constant_override("separation", 10)
	hdr.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_child(hdr)

	var b_icon := TextureRect.new()
	b_icon.texture = CozyUI.get_icon("book", 26)
	b_icon.custom_minimum_size = Vector2(26, 26)
	b_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hdr.add_child(b_icon)

	var title := Label.new()
	title.text = "Buku Kronik & Arsip - THE ZERO PARADOX"
	title.add_theme_font_size_override("font_size", 22)
	title.add_theme_color_override("font_color", Color("#4C1D95"))
	hdr.add_child(title)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr.add_child(sp)

	var close_btn := Button.new()
	close_btn.text = "Tutup"
	CozyUI.style_button(close_btn, "frosted")
	close_btn.pressed.connect(close_book)
	hdr.add_child(close_btn)

	_act_lbl = Label.new()
	_act_lbl.add_theme_font_size_override("font_size", 16)
	_act_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	v.add_child(_act_lbl)

	_crystals_row = HBoxContainer.new()
	_crystals_row.add_theme_constant_override("separation", 8)
	v.add_child(_crystals_row)

	_ending_lbl = Label.new()
	_ending_lbl.add_theme_font_size_override("font_size", 13)
	_ending_lbl.add_theme_color_override("font_color", Color("#B45309"))
	v.add_child(_ending_lbl)

	_archivist_btn = Button.new()
	_archivist_btn.visible = false
	_archivist_btn.pressed.connect(func() -> void:
		if GameManager:
			var cur: bool = bool(GameManager.get_story_state().get("archivist_mode_enabled", false))
			GameManager.set_archivist_mode(not cur)
			_refresh()
	)
	v.add_child(_archivist_btn)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroll)

	_logs_vbox = VBoxContainer.new()
	_logs_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_logs_vbox.add_theme_constant_override("separation", 8)
	scroll.add_child(_logs_vbox)
