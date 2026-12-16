package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestPersistRoundtripWhitelistOnly(t *testing.T) {
	tmp := t.TempDir()
	cfg := filepath.Join(tmp, "config.json")

	seed := map[string]any{
		"language":           "en",
		"eyecareTemperature": 58,
		"unknownKey":         "should-be-dropped",
		"anotherUnknown":     42,
	}
	b, _ := json.Marshal(seed)
	if err := os.MkdirAll(filepath.Dir(cfg), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(cfg, b, 0o644); err != nil {
		t.Fatal(err)
	}

	a := &adapter{settings: defaultSettings(), configPath: cfg}
	a.loadPersisted()

	if got := a.settings["language"]; got != "en" {
		t.Fatalf("白名单字段未回填: language=%v", got)
	}
	if got := a.settings["eyecareTemperature"]; got != float64(58) {
		t.Fatalf("白名单数值未回填: eyecareTemperature=%v", got)
	}
	if _, ok := a.settings["unknownKey"]; ok {
		t.Fatal("未知键不应进入模型")
	}

	a.settings["language"] = "zh"
	if err := a.persist(); err != nil {
		t.Fatalf("persist 失败: %v", err)
	}

	onDisk, err := os.ReadFile(cfg)
	if err != nil {
		t.Fatal(err)
	}
	var disk map[string]any
	if err := json.Unmarshal(onDisk, &disk); err != nil {
		t.Fatal(err)
	}
	if disk["language"] != "zh" {
		t.Fatalf("落盘 language 不符: %v", disk["language"])
	}
	if _, ok := disk["unknownKey"]; ok {
		t.Fatal("落盘文件不得包含未知键")
	}

	b2 := &adapter{settings: defaultSettings(), configPath: cfg}
	b2.loadPersisted()
	if b2.settings["language"] != "zh" {
		t.Fatalf("重载后未读到已存 language: %v", b2.settings["language"])
	}
}
