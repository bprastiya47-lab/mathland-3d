class_name ChronicleBookModal
extends CanvasLayer
## Buku Kronik / Arsip — Act Progress, 4 Harmony Crystals, 12 Lore Logs, & Mode Arsiparis.

signal closed

const ACT_LABELS: Dictionary = {
	"prologue": "Prolog — Hari Ketika Nol Dihapus",
	"act1": "Act I — Harga dari Sebuah Nilai (Desa Angka)",
	"act2": "Act II — Timbangan yang Palsu (Menara Logika)",
	"act3": "Act III — Waktu yang Berhenti di 00:00 (Teluk Geometri)",
	"act4": "Act IV — Ekonomi yang Retak (Pasar Dunia Nyata)",
	"epilogue": "Act V / Epilog — Titik Pusat (Absolute Null)",
	"post_game": "Festival MathLand — Mode Arsiparis Terbuka!",
}

const CRYSTAL_NAMES := [
	"🟢 Kristal Hijau (Desa Angka)",
	"🟣 Kristal Ungu (Menara Logika)",
	"🔵 Kristal Biru (Teluk Geometri)",
	"🟠 Kristal Koral (Pasar Dunia Nyata)",
]

var _act_lbl: Label
var _crystals_lbl: Label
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


func close_book() -> void:
	visible = false
	if AudioManager:
		AudioManager.play_sfx("pop")
	closed.emit()


func _refresh() -> void:
	if GameManager == null:
		return
	var st: Dictionary = GameManager.get_story_state()
	var script_data: Dictionary = GameManager.get_story_script()

	var act_slug: String = String(st.get("current_act", "prologue"))
	_act_lbl.text = "📖 Bab Aktif: %s" % String(ACT_LABELS.get(act_slug, act_slug))

	var crystals: Array = st.get("crystals_unlocked", [false, false, false, false])
	var c_parts: Array[String] = []
	for i in range(mini(crystals.size(), 4)):
		var on: bool = bool(crystals[i])
		c_parts.append(("%s ✓" if on else "🔒 %s") % CRYSTAL_NAMES[i])
	_crystals_lbl.text = "  |  ".join(c_parts)

	var arch_unlocked: bool = bool(st.get("archivist_mode_unlocked", false))
	var arch_enabled: bool = bool(st.get("archivist_mode_enabled", false))
	_archivist_btn.visible = arch_unlocked
	_archivist_btn.text = "⚡ Mode Arsiparis (Tantangan Ekstra): %s" % ("AKTIF" if arch_enabled else "NONAKTIF")

	var alt_end: bool = bool(st.get("alternate_ending_unlocked", false))
	_ending_lbl.text = "🌟 Ending Rahasia Kronik Emas (17/17 3⭐): %s" % ("TERBUKA!" if alt_end else "Terkunci — raih 3⭐ di seluruh 17 mini-game!")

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
		var cs := StyleBoxFlat.new()
		cs.bg_color = Color("#FFFFFF") if is_open else Color("#F1F5F9")
		cs.border_color = Color("#A78BFA") if is_open else Color("#CBD5E1")
		cs.set_border_width_all(2)
		cs.set_corner_radius_all(12)
		cs.set_content_margin_all(12)
		card.add_theme_stylebox_override("panel", cs)
		_logs_vbox.add_child(card)

		var cv := VBoxContainer.new()
		cv.add_theme_constant_override("separation", 4)
		card.add_child(cv)

		var t := Label.new()
		t.text = ("%s (%s)" if is_open else "🔒 %s") % [
			String(entry.get("title", log_id)),
			String(entry.get("source", "")),
		] if is_open else "🔒 Catatan #%02d — Terkunci" % int(entry.get("number", 0))
		t.add_theme_font_size_override("font_size", 16)
		t.add_theme_color_override("font_color", Color("#1E293B") if is_open else Color("#64748B"))
		cv.add_child(t)

		var body := Label.new()
		body.text = String(entry.get("archive_text", "")) if is_open else "Petunjuk: %s" % String(entry.get("unlock_hint", ""))
		body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		body.add_theme_color_override("font_color", Color("#334155") if is_open else Color("#64748B"))
		cv.add_child(body)


func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.08, 0.08, 0.18, 0.75)
	add_child(bg)

	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -460
	panel.offset_right = 460
	panel.offset_top = -300
	panel.offset_bottom = 300
	var st := StyleBoxFlat.new()
	st.bg_color = Color("#FFFBEB")
	st.border_color = Color("#A78BFA")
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
	title.text = "📚 Buku Kronik & Arsip — THE ZERO PARADOX"
	title.add_theme_font_size_override("font_size", 24)
	title.add_theme_color_override("font_color", Color("#4C1D95"))
	hdr.add_child(title)

	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr.add_child(sp)

	var close_btn := Button.new()
	close_btn.text = "✕ Tutup"
	close_btn.pressed.connect(close_book)
	hdr.add_child(close_btn)

	_act_lbl = Label.new()
	_act_lbl.add_theme_font_size_override("font_size", 17)
	_act_lbl.add_theme_color_override("font_color", Color("#1E293B"))
	v.add_child(_act_lbl)

	_crystals_lbl = Label.new()
	_crystals_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_crystals_lbl.add_theme_color_override("font_color", Color("#0F766E"))
	v.add_child(_crystals_lbl)

	_ending_lbl = Label.new()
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
