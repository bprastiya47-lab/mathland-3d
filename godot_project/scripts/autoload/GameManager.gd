extends Node
## Central Game Flow, Rust GDExtension Bridge, Save/Load, and HUD Hook Manager.
##
## Owns the Rust `MathLandCore` GDExtension object (`rust_core/`), routes all
## 17 mini-game sessions, enforces dual-currency updates, persists JSON saves
## to `user://mathland_save.json` (IndexedDB on Web/WASM), and emits clean HUD signals.

enum GameState {
	TITLE,
	GRADE_SELECT,
	HUB,
	MINIGAME,
	REWARD,
	MATHMART,
}

signal state_changed(new_state: GameState)
signal grade_changed(grade: int)
signal currency_changed(stars: int, coins: int)
signal economy_snapshot_updated(snapshot: Dictionary)
signal question_presented(question: Dictionary)
signal answer_evaluated(result: Dictionary)
signal hint_shown(hint_text: String)
signal session_completed(reward_report: Dictionary)
signal shop_action_completed(action: String, response: Dictionary)
signal toast_requested(message: String)

const SAVE_PATH: String = "user://mathland_save.json"

## Official 4-District palette dictionary mirrored for fast GDScript UI styling.
const DISTRICT_PALETTES: Dictionary = {
	"desa_angka": {
		"name": "Desa Angka & Operasi",
		"primary": Color("#4ADE80"),
		"secondary": Color("#B45309"),
	},
	"menara_logika": {
		"name": "Menara Logika & Pola",
		"primary": Color("#A78BFA"),
		"secondary": Color("#FEF3C7"),
	},
	"teluk_geometri": {
		"name": "Teluk Geometri & Ukuran",
		"primary": Color("#38BDF8"),
		"secondary": Color("#FDE68A"),
	},
	"pasar_dunia_nyata": {
		"name": "Pasar Dunia Nyata",
		"primary": Color("#FB923C"),
		"secondary": Color("#F472B6"),
	},
}

var current_state: GameState = GameState.TITLE
var current_district_slug: String = ""
var current_minigame_id: String = ""
var auto_tts_enabled: bool = true

## Instance of the Rust GDExtension class `MathLandCore`.
var _rust_core: RefCounted = null
var _is_rust_loaded: bool = false
var _cached_snapshot: Dictionary = {}
var _cached_districts: Array = []


func _ready() -> void:
	_init_rust_core()
	load_game()
	_sync_today_missions()
	_push_audio_preferences_from_save()
	_emit_economy_signals()

	if AudioManager:
		AudioManager.audio_settings_changed.connect(_on_audio_settings_changed)


func is_rust_core_ready() -> bool:
	return _is_rust_loaded and _rust_core != null


func get_selected_grade() -> int:
	if is_rust_core_ready():
		return int(_rust_core.call("get_grade"))
	return int(_cached_snapshot.get("selected_grade", 1))


func get_stars() -> int:
	if is_rust_core_ready():
		return int(_rust_core.call("get_stars"))
	return int(_cached_snapshot.get("total_stars", 0))


func get_coins() -> int:
	if is_rust_core_ready():
		return int(_rust_core.call("get_coins"))
	return int(_cached_snapshot.get("coins", 0))


func get_economy_snapshot() -> Dictionary:
	if is_rust_core_ready():
		var raw: String = String(_rust_core.call("get_economy_snapshot_json"))
		var parsed: Variant = JSON.parse_string(raw)
		if parsed is Dictionary:
			_cached_snapshot = parsed
	return _cached_snapshot


func get_districts_metadata() -> Array:
	if _cached_districts.is_empty() and is_rust_core_ready():
		var raw: String = String(_rust_core.call("get_districts_json"))
		var parsed: Variant = JSON.parse_string(raw)
		if parsed is Array:
			_cached_districts = parsed
	return _cached_districts


func get_shop_catalog() -> Array:
	if not is_rust_core_ready():
		return []
	var raw: String = String(_rust_core.call("get_shop_catalog_json"))
	var parsed: Variant = JSON.parse_string(raw)
	return parsed if parsed is Array else []


# --- Game Flow Transitions ---

func transition_to(new_state: GameState) -> void:
	current_state = new_state
	if new_state == GameState.HUB or new_state == GameState.TITLE:
		current_district_slug = ""
		if AudioManager:
			AudioManager.set_district_layer("")
	state_changed.emit(current_state)


func select_grade(grade: int) -> bool:
	var clamped: int = clampi(grade, 1, 3)
	if is_rust_core_ready():
		if not bool(_rust_core.call("set_grade", clamped)):
			return false
	_cached_snapshot["selected_grade"] = clamped
	save_game()
	grade_changed.emit(clamped)
	if AudioManager:
		AudioManager.play_sfx("chime")
	return true


func enter_district(district_slug: String) -> void:
	current_district_slug = district_slug
	if AudioManager:
		AudioManager.set_district_layer(district_slug)


## Starts a 5-question session for any of the 17 mini-game IDs (e.g. "bridge_crossing", "math_builder").
func start_minigame(minigame_id: String, district_slug: String = "desa_angka") -> Dictionary:
	current_minigame_id = minigame_id
	enter_district(district_slug)
	transition_to(GameState.MINIGAME)

	if not is_rust_core_ready():
		var err_msg := "Rust MathLandCore belum dikompilasi. Jalankan `cargo build` di rust_core/."
		push_warning(err_msg)
		toast_requested.emit(err_msg)
		return {"ok": false, "error": err_msg}

	var raw: String = String(_rust_core.call("start_session", minigame_id))
	var parsed: Variant = JSON.parse_string(raw)
	if not (parsed is Dictionary) or not bool(parsed.get("ok", false)):
		return parsed if parsed is Dictionary else {"ok": false, "error": "Invalid JSON"}

	var question: Dictionary = parsed.get("question", {})
	question_presented.emit(question)
	_maybe_speak_question(question)
	return parsed


## Submits the child's answer to Rust, plays child-friendly SFX, updates HUD, and saves progress.
func submit_answer(answer: int) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false, "error": "Rust core not loaded"}

	var raw: String = String(_rust_core.call("submit_answer", answer))
	var parsed: Variant = JSON.parse_string(raw)
	if not (parsed is Dictionary):
		return {"ok": false, "error": "Invalid evaluation JSON"}

	var evaluation: Dictionary = parsed.get("evaluation", {})
	var sfx_cue: String = String(evaluation.get("sfx_cue", "pop"))
	if AudioManager:
		AudioManager.play_sfx(sfx_cue)
		if int(parsed.get("coins_earned_this_answer", 0)) > 0:
			AudioManager.play_sfx("coin")

	answer_evaluated.emit(parsed)

	if bool(evaluation.get("should_show_hint", false)):
		var hint: String = String(evaluation.get("hint_text", ""))
		if not hint.is_empty():
			hint_shown.emit(hint)

	_emit_economy_signals()
	save_game()

	if bool(evaluation.get("session_finished", false)):
		var reward_report: Dictionary = parsed.get("session_reward", {})
		transition_to(GameState.REWARD)
		session_completed.emit(reward_report)
	elif parsed.get("next_question") is Dictionary:
		var next_q: Dictionary = parsed["next_question"]
		question_presented.emit(next_q)
		_maybe_speak_question(next_q)

	return parsed


func request_hint() -> String:
	if not is_rust_core_ready():
		return ""
	var hint: String = String(_rust_core.call("request_hint"))
	if not hint.is_empty():
		hint_shown.emit(hint)
		if AudioManager:
			AudioManager.play_sfx("pop")
	return hint


# --- MathMart Shop & Daily Missions ---

func purchase_shop_item(item_id: String) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("purchase_shop_item", item_id))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	if bool(resp.get("ok", false)):
		if AudioManager:
			AudioManager.play_sfx("sparkle")
		_emit_economy_signals()
		save_game()
	else:
		if AudioManager:
			AudioManager.play_sfx("plop")
	shop_action_completed.emit("purchase", resp)
	return resp


func equip_shop_item(item_id: String) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("equip_shop_item", item_id))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	if bool(resp.get("ok", false)):
		if AudioManager:
			AudioManager.play_sfx("pop")
		_emit_economy_signals()
		save_game()
	shop_action_completed.emit("equip", resp)
	return resp


func claim_daily_mission(mission_id: String) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("claim_daily_mission", mission_id))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	if bool(resp.get("ok", false)):
		if AudioManager:
			AudioManager.play_sfx("coin")
		_emit_economy_signals()
		save_game()
	shop_action_completed.emit("claim_mission", resp)
	return resp


# --- Persistence (Desktop user:// & Web IndexedDB) ---

func save_game() -> void:
	if not is_rust_core_ready():
		return
	var json_str: String = String(_rust_core.call("export_save_json"))
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(json_str)
		file.close()


func load_game() -> void:
	if not is_rust_core_ready():
		return
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file:
		var json_str := file.get_as_text()
		file.close()
		if not json_str.is_empty():
			_rust_core.call("import_save_json", json_str)


# --- Accessibility: Grade 1 Auto-TTS ---

func speak_tts(text: String) -> void:
	if text.is_empty():
		return
	if not DisplayServer.has_feature(DisplayServer.FEATURE_TEXT_TO_SPEECH):
		return
	var voices: PackedStringArray = DisplayServer.tts_get_voices_for_language("id")
	if voices.is_empty():
		voices = DisplayServer.tts_get_voices_for_language("en")
	if voices.is_empty():
		return
	DisplayServer.tts_stop()
	DisplayServer.tts_speak(text, voices[0], 65, 1.05, 0.95)


# --- Internal Helpers ---

func _init_rust_core() -> void:
	if ClassDB.class_exists(&"MathLandCore"):
		var obj: Variant = ClassDB.instantiate(&"MathLandCore")
		if obj is RefCounted:
			_rust_core = obj
			_is_rust_loaded = true
			var seed_val: int = int(Time.get_unix_time_from_system()) ^ randi()
			_rust_core.call("init_seed", seed_val)
			print("[GameManager] Rust MathLandCore GDExtension loaded successfully.")
			return

	_is_rust_loaded = false
	push_warning(
		"[GameManager] MathLandCore GDExtension not found. Build `rust_core/` with `cargo build` to enable adaptive questions & economy."
	)


func _sync_today_missions() -> void:
	if not is_rust_core_ready():
		return
	var dt: Dictionary = Time.get_date_dict_from_system()
	var date_iso := "%04d-%02d-%02d" % [
		int(dt.get("year", 2026)),
		int(dt.get("month", 1)),
		int(dt.get("day", 1)),
	]
	if bool(_rust_core.call("sync_daily_date", date_iso)):
		save_game()


func _push_audio_preferences_from_save() -> void:
	var snap := get_economy_snapshot()
	var prefs: Dictionary = snap.get("preferences", {})
	if prefs.is_empty():
		return
	auto_tts_enabled = bool(prefs.get("auto_tts_enabled", true))
	if AudioManager:
		AudioManager.set_bgm_enabled(bool(prefs.get("bgm_enabled", true)))
		AudioManager.set_sfx_enabled(bool(prefs.get("sfx_enabled", true)))
		AudioManager.set_volumes(
			float(prefs.get("bgm_volume", 0.75)),
			float(prefs.get("sfx_volume", 0.90))
		)


func _on_audio_settings_changed(bgm_on: bool, sfx_on: bool) -> void:
	if is_rust_core_ready() and AudioManager:
		_rust_core.call(
			"set_audio_preferences",
			bgm_on,
			sfx_on,
			AudioManager.bgm_volume,
			AudioManager.sfx_volume,
			auto_tts_enabled
		)
		save_game()


func _maybe_speak_question(question: Dictionary) -> void:
	if auto_tts_enabled and bool(question.get("auto_tts", false)):
		speak_tts(String(question.get("tts_text", "")))


func _emit_economy_signals() -> void:
	var snap := get_economy_snapshot()
	currency_changed.emit(get_stars(), get_coins())
	economy_snapshot_updated.emit(snap)
