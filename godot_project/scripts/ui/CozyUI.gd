class_name CozyUI
extends RefCounted
## Cozy Matte Clay / Frosted Pill UI Theme & Inline SVG Icon Factory for MathLand 3D.
##
## Eliminates every Unicode emoji tofu box (`[ ]`) in WebAssembly builds by rasterizing
## crisp vector SVG icons via Godot's built-in ThorVG (`Image.load_svg_from_string`),
## and provides reusable rounded `StyleBoxFlat` pills + tactile hover/press animations.

static var _icon_cache: Dictionary = {}

const SVG_ICONS: Dictionary = {
	"star": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FACC15" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round" d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/></svg>',
	"star_empty": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="none" stroke="#94A3B8" stroke-width="2" stroke-linejoin="round" d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
	"coin": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#FBBF24" stroke="#B45309" stroke-width="1.8"/><circle cx="12" cy="12" r="6" fill="none" stroke="#FEF08A" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="#FEF08A"/></svg>',
	"shop": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FB923C" d="M4 10h16v10H4z"/><path fill="#F472B6" d="M2 10l2-6h16l2 6c0 1.4-1.2 2.2-2.5 2.2S17 11.4 17 10c0 1.4-1.1 2.2-2.5 2.2S12 11.4 12 10c0 1.4-1.1 2.2-2.5 2.2S7 11.4 7 10c0 1.4-1.2 2.2-2.5 2.2S2 11.4 2 10z"/><rect x="9.5" y="13.5" width="5" height="6.5" rx="1" fill="#FEF3C7"/></svg>',
	"book": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#A78BFA" stroke="#EDE9FE" stroke-width="1.4" d="M4 4.5C4 3.7 4.7 3 5.5 3H19v16.5H6c-1.1 0-2 .9-2 2V4.5z"/><path fill="#FEF3C7" d="M6 17h13v3H6a1.5 1.5 0 0 1 0-3z"/></svg>',
	"quest": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="3" fill="#FEF3C7" stroke="#D97706" stroke-width="1.6"/><path stroke="#059669" stroke-width="2" stroke-linecap="round" d="M8.5 8.5h7M8.5 12.5h7M8.5 16.5h4.5"/></svg>',
	"camera": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="3" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1.5"/><path fill="#38BDF8" d="M8 7l1.6-2.5h4.8L16 7z"/><circle cx="12" cy="13.5" r="3.4" fill="#0F172A" stroke="#FEF3C7" stroke-width="1.6"/></svg>',
	"clock": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.8"/><path stroke="#1E293B" stroke-width="2" stroke-linecap="round" d="M12 7v5l3.5 2"/></svg>',
	"music": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#A78BFA" d="M9 17.5a2.5 2.5 0 1 1-2-2.45V6l11-2v9.5a2.5 2.5 0 1 1-2-2.45V7.5L9 8.8v8.7z"/></svg>',
	"sound": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#38BDF8" d="M4 9.5h4.5L14 5v14l-5.5-4.5H4z"/><path fill="none" stroke="#E0F2FE" stroke-width="2" stroke-linecap="round" d="M17.2 8.5a5 5 0 0 1 0 7M19.8 6a8.5 8.5 0 0 1 0 12"/></svg>',
	"grade": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#4ADE80" d="M12 4L2 9l10 5 10-5-10-5z"/><path fill="#22C55E" d="M6 11.5v5c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-5l-6 3-6-3z"/></svg>',
	"home": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FEF3C7" d="M12 3.5L3 11h2.5v9h5v-5.5h3V20h5v-9H21z"/></svg>',
	"hint": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FDE047" stroke="#B45309" stroke-width="1.5" d="M12 3a6.5 6.5 0 0 0-3.5 12v2.5h7V15A6.5 6.5 0 0 0 12 3z"/><rect x="9" y="19" width="6" height="2" rx="1" fill="#94A3B8"/></svg>',
	"crystal": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FACC15" stroke="#FFFBEB" stroke-width="1.5" d="M12 2l6 7.5L12 22 6 9.5z"/></svg>',
	"lock": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="#94A3B8"/><path fill="none" stroke="#CBD5E1" stroke-width="2" d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
	"check": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#22C55E"/><path fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.5 12.2l3 3 6-6.2"/></svg>',
	"play": '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#FFFBEB" d="M7 5.2v13.6c0 1 1.1 1.6 2 1l10.5-6.8c.8-.5.8-1.5 0-2L9 4.2c-.9-.6-2 0-2 1z"/></svg>',
}


static func get_icon(icon_name: String, size_px: int = 20) -> Texture2D:
	var cache_key := "%s_%d" % [icon_name, size_px]
	if _icon_cache.has(cache_key):
		return _icon_cache[cache_key]

	var svg_str: String = String(SVG_ICONS.get(icon_name, SVG_ICONS["star"]))
	var img := Image.new()
	var scale_f: float = float(size_px) / 24.0
	var err: Error = img.load_svg_from_string(svg_str, scale_f)
	if err != OK:
		img = Image.create(size_px, size_px, false, Image.FORMAT_RGBA8)
		img.fill(Color("#FACC15"))
	var tex := ImageTexture.create_from_image(img)
	_icon_cache[cache_key] = tex
	return tex


static func make_pill_style(
	bg_color: Color,
	border_color: Color,
	radius: int = 18,
	pad_x: int = 16,
	pad_y: int = 9,
	border_w: int = 2,
	shadow_px: int = 6
) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg_color
	s.border_color = border_color
	s.set_border_width_all(border_w)
	s.set_corner_radius_all(radius)
	s.content_margin_left = pad_x
	s.content_margin_right = pad_x
	s.content_margin_top = pad_y
	s.content_margin_bottom = pad_y
	s.shadow_color = Color(0.05, 0.06, 0.14, 0.28)
	s.shadow_size = shadow_px
	s.shadow_offset = Vector2(0, 3)
	return s


## Styles a Button as a cozy frosted dark pill, warm amber primary CTA, or district-accent pill.
static func style_button(
	btn: Button,
	variant: String = "frosted",
	accent_color: Color = Color("#F59E0B"),
	icon_name: String = "",
	icon_px: int = 18
) -> void:
	var normal_bg: Color
	var hover_bg: Color
	var press_bg: Color
	var border_col: Color
	var font_col: Color

	match variant:
		"primary":
			normal_bg = Color("#F59E0B")
			hover_bg = Color("#FBBF24")
			press_bg = Color("#D97706")
			border_col = Color("#FEF3C7")
			font_col = Color("#FFFBEB")
		"cream":
			normal_bg = Color("#FFFBEB")
			hover_bg = Color("#FEF3C7")
			press_bg = Color("#FDE68A")
			border_col = Color("#F59E0B")
			font_col = Color("#451A03")
		"accent":
			normal_bg = Color(accent_color.r, accent_color.g, accent_color.b, 0.90)
			hover_bg = accent_color.lightened(0.14)
			press_bg = accent_color.darkened(0.12)
			border_col = Color("#FFFBEB")
			font_col = Color("#0F172A")
		_: # "frosted"
			normal_bg = Color(0.09, 0.11, 0.20, 0.74)
			hover_bg = Color(0.14, 0.17, 0.30, 0.86)
			press_bg = Color(0.07, 0.08, 0.16, 0.92)
			border_col = Color(1.0, 1.0, 1.0, 0.22)
			font_col = Color("#F8FAFC")

	var rad: int = 20 if variant == "primary" else 16
	var px: int = 22 if variant == "primary" else 14
	var py: int = 11 if variant == "primary" else 8

	btn.add_theme_stylebox_override("normal", make_pill_style(normal_bg, border_col, rad, px, py, 2, 6))
	btn.add_theme_stylebox_override("hover", make_pill_style(hover_bg, border_col.lightened(0.15), rad, px, py, 2, 8))
	btn.add_theme_stylebox_override("pressed", make_pill_style(press_bg, border_col, rad, px, py, 2, 2))
	btn.add_theme_stylebox_override("focus", make_pill_style(hover_bg, Color("#FDE047"), rad, px, py, 2, 6))
	btn.add_theme_stylebox_override("disabled", make_pill_style(Color(0.25, 0.28, 0.36, 0.55), Color(1, 1, 1, 0.12), rad, px, py, 1, 2))

	btn.add_theme_color_override("font_color", font_col)
	btn.add_theme_color_override("font_hover_color", font_col)
	btn.add_theme_color_override("font_pressed_color", font_col)
	btn.add_theme_color_override("font_disabled_color", Color(0.8, 0.84, 0.9, 0.65))
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

	if not icon_name.is_empty():
		btn.icon = get_icon(icon_name, icon_px)
		btn.add_theme_constant_override("h_separation", 8)

	attach_tactile_feedback(btn)


## Builds a compact frosted stat pill (e.g., Star or Coin counter) with crisp SVG icon + Label.
static func make_stat_pill(icon_name: String, initial_text: String, text_color: Color = Color("#FFFBEB")) -> Dictionary:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override(
		"panel",
		make_pill_style(Color(0.09, 0.11, 0.20, 0.76), Color(1.0, 1.0, 1.0, 0.22), 18, 12, 7, 2, 5)
	)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	panel.add_child(row)

	var icon_rect := TextureRect.new()
	icon_rect.texture = get_icon(icon_name, 20)
	icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon_rect.custom_minimum_size = Vector2(20, 20)
	row.add_child(icon_rect)

	var lbl := Label.new()
	lbl.text = initial_text
	lbl.add_theme_font_size_override("font_size", 16)
	lbl.add_theme_color_override("font_color", text_color)
	row.add_child(lbl)

	return {"panel": panel, "label": lbl, "icon": icon_rect}


## Styles a cozy rounded warm-cream modal card panel.
static func style_modal_card(panel: PanelContainer, border_color: Color = Color("#F59E0B")) -> void:
	var s := make_pill_style(Color("#FFFBEB"), border_color, 22, 20, 18, 3, 14)
	s.shadow_color = Color(0.04, 0.05, 0.14, 0.42)
	panel.add_theme_stylebox_override("panel", s)


## Adds gentle tactile scale bounce (`1.04` hover / `0.96` press) to any Button.
static func attach_tactile_feedback(btn: Button) -> void:
	if btn.has_meta("_cozy_tactile"):
		return
	btn.set_meta("_cozy_tactile", true)

	btn.resized.connect(func() -> void:
		btn.pivot_offset = btn.size * 0.5
	)
	btn.mouse_entered.connect(func() -> void:
		if btn.disabled:
			return
		btn.pivot_offset = btn.size * 0.5
		var tw := btn.create_tween()
		tw.tween_property(btn, "scale", Vector2(1.04, 1.04), 0.11).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	)
	btn.mouse_exited.connect(func() -> void:
		btn.pivot_offset = btn.size * 0.5
		var tw := btn.create_tween()
		tw.tween_property(btn, "scale", Vector2.ONE, 0.12).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	)
	btn.button_down.connect(func() -> void:
		if btn.disabled:
			return
		btn.pivot_offset = btn.size * 0.5
		var tw := btn.create_tween()
		tw.tween_property(btn, "scale", Vector2(0.96, 0.96), 0.06)
	)
	btn.button_up.connect(func() -> void:
		btn.pivot_offset = btn.size * 0.5
		var tw := btn.create_tween()
		tw.tween_property(btn, "scale", Vector2(1.04, 1.04) if btn.is_hovered() else Vector2.ONE, 0.10)
	)
