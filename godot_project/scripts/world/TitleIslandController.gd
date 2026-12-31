extends Node3D
## Cozy Matte Clay / Wooden-Toy Live Playable Title Screen for MathLand 3D.
##
## Features:
## - Stylized animated water shader with gentle waves & shoreline foam.
## - Handcrafted procedural 3D props (Clock Tower synced to real time, Windmill, MathMart
##   Kiosk, Pattern Train with glowing night windows, bobbing submarine, multi-tier clay
##   trees, drifting soft clouds, clickable number blocks, and upgraded Si 0 mascot).
## - Crisp SVG-icon frosted pill HUD (ZERO broken Unicode emojis) & tactile amber MULAI button.

const Si0MascotScript = preload("res://scripts/mascot/Si0Mascot.gd")
const CozyUI = preload("res://scripts/ui/CozyUI.gd")
const CozyProps = preload("res://scripts/world/CozyProps3D.gd")

@onready var camera: Camera3D = $Camera3D
@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment

var _si0: Node3D
var _train_pivot: Node3D
var _windmill_blades: Node3D
var _submarine: Node3D
var _clock_hour_hand: Node3D
var _clock_minute_hand: Node3D
var _clouds: Array[Node3D] = []

var _camera_base_pos: Vector3 = Vector3(0.0, 5.2, 12.2)
var _camera_look_target: Vector3 = Vector3(0.0, 1.35, 0.0)
var _parallax_offset: Vector2 = Vector2.ZERO
var _zoomed_into_hub: bool = false
var _elapsed: float = 0.0

var _title_overlay: Control
var _grade_panel: PanelContainer
var _stars_label: Label
var _coins_label: Label
var _time_btn: Button
var _bgm_btn: Button
var _sfx_btn: Button


func _ready() -> void:
	_setup_sky_environment()
	_build_live_island_world()
	_build_hud_overlay()

	if DayNightCycle:
		DayNightCycle.register_scene_environment(sun_light, world_env)
		DayNightCycle.clock_updated.connect(_on_clock_updated)
		DayNightCycle.phase_changed.connect(_on_phase_changed)
		_on_clock_updated(
			DayNightCycle.current_hour,
			DayNightCycle.current_minute,
			DayNightCycle.current_second,
			0.5
		)
		_update_time_button_text()

	if GameManager:
		GameManager.currency_changed.connect(_on_currency_changed)
		_on_currency_changed(GameManager.get_stars(), GameManager.get_coins())


func _exit_tree() -> void:
	if DayNightCycle:
		if DayNightCycle.clock_updated.is_connected(_on_clock_updated):
			DayNightCycle.clock_updated.disconnect(_on_clock_updated)
		if DayNightCycle.phase_changed.is_connected(_on_phase_changed):
			DayNightCycle.phase_changed.disconnect(_on_phase_changed)
	if GameManager:
		if GameManager.currency_changed.is_connected(_on_currency_changed):
			GameManager.currency_changed.disconnect(_on_currency_changed)


func _process(delta: float) -> void:
	_elapsed += delta

	if _train_pivot:
		_train_pivot.rotation.y += delta * 0.38

	if _windmill_blades:
		_windmill_blades.rotation.z -= delta * 1.35

	if _submarine:
		_submarine.position.y = -0.04 + sin(_elapsed * 2.1) * 0.13
		_submarine.rotation.z = sin(_elapsed * 1.4) * 0.07

	# Gently drift clouds across sky
	for i in range(_clouds.size()):
		var cl := _clouds[i]
		cl.position.x += delta * (0.24 + float(i) * 0.07)
		if cl.position.x > 11.0:
			cl.position.x = -11.0

	if not _zoomed_into_hub and camera:
		var viewport_size := get_viewport().get_visible_rect().size
		if viewport_size.x > 0.0 and viewport_size.y > 0.0:
			var mouse_norm := (get_viewport().get_mouse_position() / viewport_size) * 2.0 - Vector2.ONE
			_parallax_offset = _parallax_offset.lerp(mouse_norm.clamp(Vector2(-1, -1), Vector2(1, 1)), delta * 2.8)
			camera.position = _camera_base_pos + Vector3(_parallax_offset.x * 0.62, -_parallax_offset.y * 0.32, 0.0)
			camera.look_at(_camera_look_target, Vector3.UP)


func _setup_sky_environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#4AA3E8")
	sky_mat.sky_horizon_color = Color("#C9ECFD")
	var sky := Sky.new()
	sky.sky_material = sky_mat

	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	world_env.environment = env


func _build_live_island_world() -> void:
	# Stylized Animated Ocean with shoreline foam
	add_child(CozyProps.build_stylized_ocean(110.0, 6.2))

	# Warm sandy beach base + beveled grassy wooden-toy island mound
	var sand_mound := CozyProps.build_rounded_island_mound(6.35, Color("#EED79B"), Color("#C9A26B"))
	sand_mound.position = Vector3(0.0, -0.32, 0.0)
	add_child(sand_mound)

	var grass_mound := CozyProps.build_rounded_island_mound(5.45, Color("#56C478"), Color("#A66A36"))
	grass_mound.position = Vector3(0.0, 0.02, 0.0)
	add_child(grass_mound)

	# 1. Clock Tower (Menara Logika)
	var clk := CozyProps.build_clock_tower(Vector3(-2.75, 0.44, -2.05), Color("#A78BFA"))
	add_child(clk["root"])
	_clock_hour_hand = clk["hour_hand"]
	_clock_minute_hand = clk["minute_hand"]

	# 2. Wooden Windmill (Desa Angka)
	var mill := CozyProps.build_windmill(Vector3(2.95, 0.44, -1.85))
	add_child(mill["root"])
	_windmill_blades = mill["blades"]

	# 3. Cozy MathMart Kiosk (Pasar Dunia Nyata)
	add_child(CozyProps.build_mathmart_kiosk(Vector3(-2.95, 0.44, 1.95), 0.78))

	# 4. Orbiting Wooden Pattern Train with warm glowing windows
	_build_pattern_train()

	# 5. Bobbing Yellow Submarine (Teluk Geometri)
	_build_submarine(Vector3(4.85, 0.0, 4.15))

	# 6. Clickable Wooden Number Blocks (bounce + pop SFX)
	_spawn_clickable_number_block(Vector3(-1.35, 0.78, 2.75), Color("#FB923C"), "1")
	_spawn_clickable_number_block(Vector3(1.45, 0.78, 2.65), Color("#A78BFA"), "2")
	_spawn_clickable_number_block(Vector3(2.25, 0.78, 1.95), Color("#38BDF8"), "3")

	# 7. Multi-tier Rounded Clay Trees & Drifting Soft Clouds (clickable -> sparkle burst)
	_spawn_clickable_tree(Vector3(-4.15, 0.42, -0.35), 1.05, Color("#34B767"))
	_spawn_clickable_tree(Vector3(4.15, 0.42, 0.35), 0.95, Color("#4ADE80"))
	_spawn_clickable_tree(Vector3(0.45, 0.42, -3.55), 0.88, Color("#22C55E"))

	_spawn_clickable_cloud(Vector3(-4.5, 4.9, -4.0), 1.15)
	_spawn_clickable_cloud(Vector3(2.8, 5.4, -4.8), 1.0)
	_spawn_clickable_cloud(Vector3(-0.6, 5.8, -6.2), 1.25)

	# 8. Night atmosphere (moon + warm fireflies)
	_build_night_elements()

	# 9. Upgraded High-Segment Si 0 Mascot front and center
	_si0 = Si0MascotScript.new()
	_si0.name = "Si0Mascot"
	_si0.position = Vector3(0.0, 0.46, 2.20)
	add_child(_si0)


func _build_pattern_train() -> void:
	_train_pivot = Node3D.new()
	_train_pivot.position = Vector3(0.0, 0.54, 0.0)
	add_child(_train_pivot)

	var colors := [Color("#FB923C"), Color("#A78BFA"), Color("#38BDF8")]
	for i in range(3):
		var car := Node3D.new()
		var angle: float = float(i) * 0.25
		car.position = Vector3(cos(angle) * 4.35, 0.20, sin(angle) * 4.35)
		car.rotation.y = -angle

		var hull := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.58, 0.44, 0.84)
		hull.mesh = box
		hull.material_override = CozyProps.clay_mat(colors[i], 0.78)
		car.add_child(hull)

		var roof := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(0.64, 0.09, 0.90)
		roof.mesh = rb
		roof.material_override = CozyProps.clay_mat(Color("#FFFBEB"), 0.78)
		roof.position.y = 0.25
		car.add_child(roof)

		var win := MeshInstance3D.new()
		var w_box := BoxMesh.new()
		w_box.size = Vector3(0.61, 0.16, 0.36)
		win.mesh = w_box
		win.material_override = CozyProps.clay_mat(Color("#FEF08A"), 0.30, Color("#FDE047"), 0.5)
		win.position.y = 0.06
		win.add_to_group("night_glow_windows")
		car.add_child(win)
		_train_pivot.add_child(car)


func _build_submarine(pos: Vector3) -> void:
	_submarine = Node3D.new()
	_submarine.position = pos
	add_child(_submarine)

	var hull := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.40
	cap.height = 1.48
	hull.mesh = cap
	hull.rotation_degrees.z = 90.0
	hull.material_override = CozyProps.clay_mat(Color("#FACC15"), 0.68)
	_submarine.add_child(hull)

	var tower := MeshInstance3D.new()
	var tc := CylinderMesh.new()
	tc.top_radius = 0.18
	tc.bottom_radius = 0.24
	tc.height = 0.46
	tower.mesh = tc
	tower.position.y = 0.38
	tower.material_override = CozyProps.clay_mat(Color("#FB923C"), 0.74)
	_submarine.add_child(tower)

	var glass := MeshInstance3D.new()
	var gs := SphereMesh.new()
	gs.radius = 0.17
	gs.height = 0.34
	glass.mesh = gs
	glass.position = Vector3(-0.32, 0.05, 0.30)
	glass.material_override = CozyProps.clay_mat(Color("#BAE6FD"), 0.22, Color("#7DD3FC"), 0.4)
	glass.add_to_group("night_glow_windows")
	_submarine.add_child(glass)


func _spawn_clickable_number_block(pos: Vector3, color: Color, digit: String) -> void:
	var holder := Node3D.new()
	holder.position = pos
	add_child(holder)

	var mesh_inst := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(0.62, 0.62, 0.62)
	mesh_inst.mesh = box
	mesh_inst.material_override = CozyProps.clay_mat(color, 0.78)
	holder.add_child(mesh_inst)

	var lbl := Label3D.new()
	lbl.text = digit
	lbl.font_size = 56
	lbl.modulate = Color("#FFFBEB")
	lbl.position = Vector3(0.0, 0.0, 0.33)
	mesh_inst.add_child(lbl)

	var area := _attach_click_sphere(holder, 0.50)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("pop")
			var tw := create_tween()
			tw.tween_property(mesh_inst, "scale", Vector3(1.22, 0.76, 1.22), 0.08)
			tw.tween_property(mesh_inst, "position:y", 0.42, 0.14).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(mesh_inst, "scale", Vector3(0.88, 1.18, 0.88), 0.12)
			tw.tween_property(mesh_inst, "position:y", 0.0, 0.16).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(mesh_inst, "scale", Vector3.ONE, 0.16)
	)


func _spawn_clickable_tree(pos: Vector3, scale_f: float, leaf_col: Color) -> void:
	var tree_node := CozyProps.build_clay_tree(pos, scale_f, leaf_col)
	add_child(tree_node)
	var area := _attach_click_sphere(tree_node, 0.90)
	area.position = Vector3(0.0, 1.15, 0.0)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("sparkle")
			var tw := create_tween()
			tw.tween_property(tree_node, "scale", Vector3.ONE * scale_f * 1.12, 0.10)
			tw.tween_property(tree_node, "scale", Vector3.ONE * scale_f, 0.18).set_trans(Tween.TRANS_ELASTIC)
			_spawn_burst_particles(tree_node.global_position + Vector3(0.0, 1.4, 0.0), Color("#86EFAC"))
	)


func _spawn_clickable_cloud(pos: Vector3, scale_f: float) -> void:
	var cloud := CozyProps.build_clay_cloud(pos, scale_f)
	add_child(cloud)
	_clouds.append(cloud)
	var area := _attach_click_sphere(cloud, 1.05)
	area.input_event.connect(func(_cam: Node, ev: InputEvent, _p: Vector3, _n: Vector3, _s: int) -> void:
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if AudioManager:
				AudioManager.play_sfx("pop")
			_spawn_burst_particles(cloud.global_position, Color("#BAE6FD"))
	)


func _build_night_elements() -> void:
	var moon := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.95
	sph.height = 1.9
	moon.mesh = sph
	moon.material_override = CozyProps.clay_mat(Color("#FEF9C3"), 0.5, Color("#FEF08A"), 1.4)
	moon.position = Vector3(-6.8, 8.4, -12.5)
	moon.add_to_group("sky_moon")
	add_child(moon)

	var fireflies := CPUParticles3D.new()
	fireflies.position = Vector3(0.0, 1.85, 0.0)
	fireflies.amount = 26
	fireflies.lifetime = 3.6
	fireflies.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	fireflies.emission_box_extents = Vector3(5.2, 1.6, 5.2)
	fireflies.gravity = Vector3(0.0, 0.07, 0.0)
	var f_mesh := SphereMesh.new()
	f_mesh.radius = 0.045
	f_mesh.height = 0.09
	f_mesh.material = CozyProps.clay_mat(Color("#FDE047"), 0.3, Color("#FDE047"), 2.0)
	fireflies.mesh = f_mesh
	fireflies.add_to_group("night_fireflies")
	add_child(fireflies)


func _build_hud_overlay() -> void:
	var canvas := CanvasLayer.new()
	canvas.name = "HUD"
	add_child(canvas)

	# Top Bar: Frosted Rounded Pills with crisp SVG icons (ZERO emoji tofu boxes!)
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 20
	top_bar.offset_top = 16
	top_bar.offset_right = -20
	top_bar.offset_bottom = 62
	top_bar.add_theme_constant_override("separation", 10)
	canvas.add_child(top_bar)

	var star_pill := CozyUI.make_stat_pill("star", "0", Color("#FDE047"))
	_stars_label = star_pill["label"]
	top_bar.add_child(star_pill["panel"])

	var coin_pill := CozyUI.make_stat_pill("coin", "0", Color("#FBBF24"))
	_coins_label = coin_pill["label"]
	top_bar.add_child(coin_pill["panel"])

	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(spacer)

	_time_btn = Button.new()
	_time_btn.text = "Real-Time"
	CozyUI.style_button(_time_btn, "frosted", Color("#F59E0B"), "clock", 18)
	_time_btn.pressed.connect(_on_cycle_demo_time_pressed)
	top_bar.add_child(_time_btn)

	_bgm_btn = Button.new()
	_bgm_btn.text = "BGM: ON"
	CozyUI.style_button(_bgm_btn, "frosted", Color("#A78BFA"), "music", 18)
	_bgm_btn.pressed.connect(func() -> void:
		if AudioManager:
			var on := AudioManager.toggle_bgm()
			_bgm_btn.text = "BGM: %s" % ("ON" if on else "OFF")
	)
	top_bar.add_child(_bgm_btn)

	_sfx_btn = Button.new()
	_sfx_btn.text = "SFX: ON"
	CozyUI.style_button(_sfx_btn, "frosted", Color("#38BDF8"), "sound", 18)
	_sfx_btn.pressed.connect(func() -> void:
		if AudioManager:
			var on := AudioManager.toggle_sfx()
			_sfx_btn.text = "SFX: %s" % ("ON" if on else "OFF")
	)
	top_bar.add_child(_sfx_btn)

	# Bottom-Center Polished Title & Prominent Tactile MULAI CTA
	_title_overlay = VBoxContainer.new()
	_title_overlay.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_title_overlay.offset_left = -280
	_title_overlay.offset_right = 280
	_title_overlay.offset_top = -205
	_title_overlay.offset_bottom = -32
	_title_overlay.alignment = BoxContainer.ALIGNMENT_CENTER
	_title_overlay.add_theme_constant_override("separation", 12)
	canvas.add_child(_title_overlay)

	var title_lbl := Label.new()
	title_lbl.text = "MATHLAND 3D"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 52)
	title_lbl.add_theme_color_override("font_color", Color("#FFFBEB"))
	title_lbl.add_theme_color_override("font_shadow_color", Color(0.06, 0.08, 0.18, 0.65))
	title_lbl.add_theme_constant_override("shadow_offset_x", 0)
	title_lbl.add_theme_constant_override("shadow_offset_y", 5)
	title_lbl.add_theme_constant_override("outline_size", 6)
	title_lbl.add_theme_color_override("font_outline_color", Color("#1E293B"))
	_title_overlay.add_child(title_lbl)

	var sub_pill := PanelContainer.new()
	sub_pill.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	sub_pill.add_theme_stylebox_override(
		"panel",
		CozyUI.make_pill_style(Color(0.09, 0.11, 0.22, 0.62), Color(1, 1, 1, 0.18), 16, 18, 6, 1, 4)
	)
	_title_overlay.add_child(sub_pill)

	var sub_lbl := Label.new()
	sub_lbl.text = "Klik Si 0, balok angka, pohon, atau awan! Siap berpetualang?"
	sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_lbl.add_theme_font_size_override("font_size", 15)
	sub_lbl.add_theme_color_override("font_color", Color("#F1F5F9"))
	sub_pill.add_child(sub_lbl)

	var start_btn := Button.new()
	start_btn.text = "MULAI PETUALANGAN"
	start_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	start_btn.custom_minimum_size = Vector2(280, 62)
	start_btn.add_theme_font_size_override("font_size", 22)
	CozyUI.style_button(start_btn, "primary", Color("#F59E0B"), "play", 22)
	start_btn.pressed.connect(_on_mulai_pressed)
	_title_overlay.add_child(start_btn)

	# Cozy Rounded Grade Selection Card
	_grade_panel = PanelContainer.new()
	_grade_panel.visible = false
	_grade_panel.set_anchors_preset(Control.PRESET_CENTER)
	_grade_panel.offset_left = -260
	_grade_panel.offset_right = 260
	_grade_panel.offset_top = -120
	_grade_panel.offset_bottom = 120
	CozyUI.style_modal_card(_grade_panel, Color("#F59E0B"))
	canvas.add_child(_grade_panel)

	var grade_box := VBoxContainer.new()
	grade_box.alignment = BoxContainer.ALIGNMENT_CENTER
	grade_box.add_theme_constant_override("separation", 14)
	_grade_panel.add_child(grade_box)

	var g_title := Label.new()
	g_title.text = "Pilih Kelasmu (SD Kelas 1 - 3)"
	g_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	g_title.add_theme_font_size_override("font_size", 24)
	g_title.add_theme_color_override("font_color", Color("#451A03"))
	grade_box.add_child(g_title)

	var g_sub := Label.new()
	g_sub.text = "Tingkat soal dan bantuan Si 0 akan menyesuaikan kelasmu!"
	g_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	g_sub.add_theme_color_override("font_color", Color("#78350F"))
	grade_box.add_child(g_sub)

	var g_row := HBoxContainer.new()
	g_row.alignment = BoxContainer.ALIGNMENT_CENTER
	g_row.add_theme_constant_override("separation", 12)
	grade_box.add_child(g_row)

	var grade_colors := [Color("#4ADE80"), Color("#38BDF8"), Color("#A78BFA")]
	for grade_num in [1, 2, 3]:
		var btn := Button.new()
		btn.text = "Kelas %d" % grade_num
		btn.custom_minimum_size = Vector2(138, 56)
		btn.add_theme_font_size_override("font_size", 19)
		CozyUI.style_button(btn, "accent", grade_colors[grade_num - 1], "grade", 20)
		btn.pressed.connect(_on_grade_selected.bind(grade_num))
		g_row.add_child(btn)


func _on_mulai_pressed() -> void:
	if _zoomed_into_hub:
		return
	_zoomed_into_hub = true
	_title_overlay.visible = false

	if AudioManager:
		AudioManager.play_sfx("chime")
	if _si0:
		_si0.trigger_360_jump()

	var tw := create_tween()
	tw.tween_property(
		camera, "position", Vector3(0.0, 3.6, 6.8), 1.05
	).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	tw.tween_callback(func() -> void:
		if GameManager:
			GameManager.transition_to(GameManager.GameState.GRADE_SELECT)
		_grade_panel.visible = true
	)


func _on_grade_selected(grade: int) -> void:
	if GameManager:
		GameManager.select_grade(grade)
		GameManager.go_to_hub()


func _on_cycle_demo_time_pressed() -> void:
	if DayNightCycle:
		DayNightCycle.cycle_demo_phase()
		_update_time_button_text()
	if AudioManager:
		AudioManager.play_sfx("pop")


func _on_clock_updated(hour: int, minute: int, _second: int, _progress: float) -> void:
	if _clock_minute_hand:
		_clock_minute_hand.rotation.z = -TAU * (float(minute) / 60.0)
	if _clock_hour_hand:
		var h12: float = float(hour % 12) + float(minute) / 60.0
		_clock_hour_hand.rotation.z = -TAU * (h12 / 12.0)
	_update_time_button_text()


func _on_phase_changed(_phase: int, _name: String) -> void:
	_update_time_button_text()


func _update_time_button_text() -> void:
	if _time_btn == null or DayNightCycle == null:
		return
	var mode := "Demo" if DayNightCycle.demo_override_enabled else "Real"
	_time_btn.text = "%s %s (%s)" % [
		DayNightCycle.get_phase_name(),
		DayNightCycle.get_formatted_time(),
		mode,
	]


func _on_currency_changed(stars: int, coins: int) -> void:
	if _stars_label:
		_stars_label.text = str(stars)
	if _coins_label:
		_coins_label.text = str(coins)


func _attach_click_sphere(parent: Node3D, radius: float) -> Area3D:
	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var sph := SphereShape3D.new()
	sph.radius = radius
	col.shape = sph
	area.add_child(col)
	parent.add_child(area)
	return area


func _spawn_burst_particles(world_pos: Vector3, color: Color) -> void:
	var burst := CPUParticles3D.new()
	burst.global_position = world_pos
	burst.one_shot = true
	burst.explosiveness = 0.9
	burst.amount = 10
	burst.lifetime = 0.55
	burst.spread = 110.0
	burst.initial_velocity_min = 1.6
	burst.initial_velocity_max = 3.2
	var m := SphereMesh.new()
	m.radius = 0.06
	m.height = 0.12
	m.material = CozyProps.clay_mat(color, 0.5)
	burst.mesh = m
	add_child(burst)
	burst.emitting = true
	get_tree().create_timer(0.8).timeout.connect(burst.queue_free)
