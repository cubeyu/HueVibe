//go:build !windows

// 非 Windows 平台占位：主题注册表链路不可用，返回错误而不伪造结果。
package main

import "errors"

var errUnsupportedPlatform = errors.New("system theme switch is only implemented on Windows")

func readTheme() (appsLight, systemLight bool, err error) {
	return false, false, errUnsupportedPlatform
}

func applyTheme(light bool) error {
	return errUnsupportedPlatform
}
