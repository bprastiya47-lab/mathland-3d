extends Node
## Central Game Flow, Rust GDExtension Bridge, Save/Load, Scene Router, and HUD Hook Manager.
##
## Owns the Rust `MathLandCore` GDExtension object (`rust_core/`), routes all playable
## scenes (`TitleScreen -> HubWorld -> MiniGame -> RewardModal -> MathMart`), enforces
## dual-currency updates, persists JSON saves to `user://save.json` (IndexedDB on Web),
## and emits clean HUD/3D loadout signals.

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
signal loadout_changed(loadout: Dictionary)
signal question_presented(question: Dictionary)
signal answer_evaluated(result: Dictionary)
signal hint_shown(hint_text: String)
signal session_completed(reward_report: Dictionary)
signal shop_action_completed(action: String, response: Dictionary)
signal story_state_updated(story_state: Dictionary)
signal duel_updated(payload: Dictionary)
signal toast_requested(message: String)

const SAVE_PATH: String = "user://save.json"
const LEGACY_SAVE_PATH: String = "user://mathland_save.json"

const SCENE_TITLE: String = "res://scenes/title/TitleScreen.tscn"
const SCENE_HUB: String = "res://scenes/hub/HubWorld.tscn"

## All 17 playable mini-game scenes mapped across the 4 districts.
const PLAYABLE_MINIGAME_SCENES: Dictionary = {
	# District 1: Desa Angka & Operasi (5)
	"math_builder": "res://scenes/minigames/MathBuilder.tscn",
	"bridge_crossing": "res://scenes/minigames/BridgeCrossing.tscn",
	"number_line_frog": "res://scenes/minigames/NumberLineFrog.tscn",
	"number_parking": "res://scenes/minigames/NumberParking.tscn",
	"fair_share_penguins": "res://scenes/minigames/FairSharePenguins.tscn",
	# District 2: Menara Logika & Pola (4)
	"balance_scale": "res://scenes/minigames/BalanceScale.tscn",
	"place_value_elevator": "res://scenes/minigames/PlaceValueElevator.tscn",
	"pattern_train": "res://scenes/minigames/PatternTrain.tscn",
	"vault_decoder": "res://scenes/minigames/VaultDecoder.tscn",
	# District 3: Teluk Geometri & Ukuran (4)
	"shape_submarine": "res://scenes/minigames/ShapeSubmarine.tscn",
	"math_launch": "res://scenes/minigames/MathLaunch.tscn",
	"clock_tower": "res://scenes/minigames/ClockTower.tscn",
	"measurement_garden": "res://scenes/minigames/MeasurementGarden.tscn",
	# District 4: Pasar Dunia Nyata (4)
	"ice_cream_shop": "res://scenes/minigames/IceCreamShop.tscn",
	"fraction_pizzeria": "res://scenes/minigames/FractionPizzeria.tscn",
	"mini_graph_zoo": "res://scenes/minigames/MiniGraphZoo.tscn",
	"jump_pad_math": "res://scenes/minigames/JumpPadMath.tscn",
}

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

var _rust_core: RefCounted = null
var _is_rust_loaded: bool = false
var _cached_snapshot: Dictionary = {}
var _cached_minigames_catalog: Dictionary = {}
var _cached_missions_schema: Dictionary = {}
var _cached_story_script: Dictionary = {}
var active_duel_id: String = ""


func _ready() -> void:
	_init_rust_core()
	load_game()
	_sync_today_missions()
	_push_audio_preferences_from_save()
	_emit_economy_signals()

	if AudioManager:
		AudioManager.audio_settings_changed.connect(_on_audio_settings_changed)
	if DayNightCycle:
		DayNightCycle.phase_changed.connect(_on_day_night_phase_changed)
		_sync_night_context()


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


func get_loadout() -> Dictionary:
	var snap := get_economy_snapshot()
	var loadout: Variant = snap.get("loadout", {})
	return loadout if loadout is Dictionary else {}


func get_minigames_catalog() -> Dictionary:
	if not _cached_minigames_catalog.is_empty():
		return _cached_minigames_catalog
	var raw: String = ""
	if is_rust_core_ready():
		raw = String(_rust_core.call("get_minigames_schema_json"))
	elif FileAccess.file_exists("res://data/minigames_catalog.json"):
		raw = FileAccess.get_file_as_string("res://data/minigames_catalog.json")
	var parsed: Variant = JSON.parse_string(raw)
	if parsed is Dictionary:
		_cached_minigames_catalog = parsed
	return _cached_minigames_catalog


func get_missions_and_badges_schema() -> Dictionary:
	if not _cached_missions_schema.is_empty():
		return _cached_missions_schema
	var raw: String = ""
	if is_rust_core_ready():
		raw = String(_rust_core.call("get_missions_badges_schema_json"))
	elif FileAccess.file_exists("res://data/missions_and_badges.json"):
		raw = FileAccess.get_file_as_string("res://data/missions_and_badges.json")
	var parsed: Variant = JSON.parse_string(raw)
	if parsed is Dictionary:
		_cached_missions_schema = parsed
	return _cached_missions_schema


func get_shop_catalog() -> Array:
	if is_rust_core_ready():
		var raw: String = String(_rust_core.call("get_shop_catalog_json"))
		var parsed: Variant = JSON.parse_string(raw)
		if parsed is Array:
			return parsed
	if FileAccess.file_exists("res://data/mathmart_catalog.json"):
		var f_parsed: Variant = JSON.parse_string(
			FileAccess.get_file_as_string("res://data/mathmart_catalog.json")
		)
		if f_parsed is Dictionary and f_parsed.get("items") is Array:
			return f_parsed["items"]
	return []


func is_minigame_playable(minigame_id: String) -> bool:
	return PLAYABLE_MINIGAME_SCENES.has(minigame_id)


# --- Scene Navigation & Flow ---

func transition_to(new_state: GameState) -> void:
	current_state = new_state
	if new_state == GameState.HUB or new_state == GameState.TITLE:
		current_district_slug = ""
		if AudioManager:
			AudioManager.set_district_layer("")
	state_changed.emit(current_state)


func go_to_title() -> void:
	transition_to(GameState.TITLE)
	get_tree().change_scene_to_file(SCENE_TITLE)


func go_to_hub() -> void:
	transition_to(GameState.HUB)
	get_tree().change_scene_to_file(SCENE_HUB)


func launch_minigame_scene(minigame_id: String, district_slug: String = "") -> bool:
	if not PLAYABLE_MINIGAME_SCENES.has(minigame_id):
		var msg := "Mini-game ini akan hadir di fase berikutnya! Coba 4 mini-game utama dulu ya."
		toast_requested.emit(msg)
		if AudioManager:
			AudioManager.play_sfx("plop")
		return false

	current_minigame_id = minigame_id
	if not district_slug.is_empty():
		enter_district(district_slug)
	transition_to(GameState.MINIGAME)
	var scene_path: String = String(PLAYABLE_MINIGAME_SCENES[minigame_id])
	get_tree().change_scene_to_file(scene_path)
	return true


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


func record_si0_interaction() -> void:
	if is_rust_core_ready():
		_rust_core.call("record_si0_interaction")
		save_game()
		_emit_economy_signals()


## Starts a 5-question session in Rust and emits the first question.
func start_minigame(minigame_id: String, district_slug: String = "desa_angka") -> Dictionary:
	current_minigame_id = minigame_id
	enter_district(district_slug)
	transition_to(GameState.MINIGAME)
	_sync_night_context()

	if not is_rust_core_ready():
		var err_msg := "Rust MathLandCore belum dikompilasi. Jalankan .\\scripts\\build_desktop.ps1."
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

	_sync_night_context()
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
		loadout_changed.emit(get_loadout())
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
		loadout_changed.emit(get_loadout())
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
	else:
		if AudioManager:
			AudioManager.play_sfx("plop")
	shop_action_completed.emit("claim_mission", resp)
	return resp


# --- Persistence (`user://save.json` -> Desktop & Browser IndexedDB) ---

func save_game() -> void:
	if not is_rust_core_ready():
		return
	var json_str: String = String(_rust_core.call("export_save_json"))
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(json_str)
		file.flush()
		file.close()


func load_game() -> void:
	if not is_rust_core_ready():
		return
	var path_to_read := SAVE_PATH
	if not FileAccess.file_exists(path_to_read) and FileAccess.file_exists(LEGACY_SAVE_PATH):
		path_to_read = LEGACY_SAVE_PATH
	if not FileAccess.file_exists(path_to_read):
		return
	var file := FileAccess.open(path_to_read, FileAccess.READ)
	if file:
		var json_str := file.get_as_text()
		file.close()
		if not json_str.is_empty():
			if bool(_rust_core.call("import_save_json", json_str)) and path_to_read == LEGACY_SAVE_PATH:
				save_game()


func speak_tts(text: String) -> void:
	if AudioManager:
		AudioManager.speak_text(text)


# --- Phase 4: Story, Quests, Lore Logs, & Turn-Based Math Duels ---

func get_story_script() -> Dictionary:
	if not _cached_story_script.is_empty():
		return _cached_story_script
	var raw: String = ""
	if is_rust_core_ready():
		raw = String(_rust_core.call("get_story_script_json"))
	elif FileAccess.file_exists("res://data/story_script.json"):
		raw = FileAccess.get_file_as_string("res://data/story_script.json")
	var parsed: Variant = JSON.parse_string(raw)
	if parsed is Dictionary:
		_cached_story_script = parsed
	return _cached_story_script


func get_story_state() -> Dictionary:
	if is_rust_core_ready():
		var raw: String = String(_rust_core.call("get_story_state_json"))
		var parsed: Variant = JSON.parse_string(raw)
		if parsed is Dictionary:
			return parsed
	return {}


func set_dialogue_mode(mode_slug: String) -> void:
	if is_rust_core_ready():
		_rust_core.call("set_dialogue_mode", mode_slug)
		save_game()
		story_state_updated.emit(get_story_state())


func set_archivist_mode(enabled: bool) -> bool:
	if not is_rust_core_ready():
		return false
	var ok: bool = bool(_rust_core.call("set_archivist_mode", enabled))
	if ok:
		save_game()
		story_state_updated.emit(get_story_state())
	return ok


func complete_prologue() -> void:
	if is_rust_core_ready():
		_rust_core.call("complete_prologue")
		save_game()
		story_state_updated.emit(get_story_state())


func record_npc_talk(npc_id: String) -> Dictionary:
	if not is_rust_core_ready():
		return {}
	var raw: String = String(_rust_core.call("record_npc_talk", npc_id))
	save_game()
	var parsed: Variant = JSON.parse_string(raw)
	var st: Dictionary = parsed if parsed is Dictionary else get_story_state()
	story_state_updated.emit(st)
	return st


func unlock_lore_log(lore_id: String) -> bool:
	if not is_rust_core_ready():
		return false
	var newly_unlocked: bool = bool(_rust_core.call("unlock_lore_log", lore_id))
	if newly_unlocked:
		if AudioManager:
			AudioManager.play_sfx("sparkle")
		save_game()
		story_state_updated.emit(get_story_state())
	return newly_unlocked


func make_act4_moral_choice(choice_slug: String) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("make_act4_moral_choice", choice_slug))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	if bool(resp.get("ok", false)):
		if AudioManager:
			AudioManager.play_sfx("chime")
		save_game()
		_emit_economy_signals()
		story_state_updated.emit(get_story_state())
	else:
		if AudioManager:
			AudioManager.play_sfx("plop")
	return resp


func claim_quest_reward(quest_id: String) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("claim_quest_reward", quest_id))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	if bool(resp.get("ok", false)):
		if AudioManager:
			AudioManager.play_sfx("coin")
		save_game()
		_emit_economy_signals()
		story_state_updated.emit(get_story_state())
	else:
		if AudioManager:
			AudioManager.play_sfx("plop")
	return resp


func launch_duel_arena(duel_id: String) -> void:
	active_duel_id = duel_id
	if AudioManager:
		AudioManager.play_sfx("chime")
	get_tree().change_scene_to_file("res://scenes/ui/DuelArena.tscn")


func start_duel(duel_id: String) -> Dictionary:
	active_duel_id = duel_id
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("start_duel", duel_id))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	duel_updated.emit(resp)
	return resp


func submit_duel_answer(answer: int) -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("submit_duel_answer", answer))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	var outcome: Dictionary = resp.get("outcome", {})
	if AudioManager:
		AudioManager.play_sfx(String(outcome.get("sfx_cue", "pop")))
	save_game()
	_emit_economy_signals()
	story_state_updated.emit(get_story_state())
	duel_updated.emit(resp)
	return resp


func trigger_duel_crystal_burst() -> Dictionary:
	if not is_rust_core_ready():
		return {"ok": false}
	var raw: String = String(_rust_core.call("trigger_duel_crystal_burst"))
	var parsed: Variant = JSON.parse_string(raw)
	var resp: Dictionary = parsed if parsed is Dictionary else {"ok": false}
	var outcome: Dictionary = resp.get("outcome", {})
	if AudioManager:
		AudioManager.play_sfx(String(outcome.get("sfx_cue", "fanfare")))
	save_game()
	_emit_economy_signals()
	story_state_updated.emit(get_story_state())
	duel_updated.emit(resp)
	return resp


func request_duel_hint() -> String:
	if not is_rust_core_ready():
		return ""
	var hint: String = String(_rust_core.call("request_duel_hint"))
	if AudioManager:
		AudioManager.play_sfx("pop")
	return hint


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
		"[GameManager] MathLandCore GDExtension not found. Build `rust_core/` with `cargo build`."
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


func _sync_night_context() -> void:
	if is_rust_core_ready() and DayNightCycle:
		_rust_core.call("set_night_context", DayNightCycle.is_night())


func _on_day_night_phase_changed(_new_phase: int, _phase_name: String) -> void:
	_sync_night_context()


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
