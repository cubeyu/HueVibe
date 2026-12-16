//go:build windows

// Windows 系统主题深浅适配（M2 首条真实链路）。
// 读写 HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize 下的
// AppsUseLightTheme / SystemUsesLightTheme（DWORD，1=浅色，0=深色）。
// 不引入额外依赖，经 advapi32 syscall 直连注册表。
package main

import (
	"syscall"
	"unsafe"
)

const (
	hkeyCurrentUser = 0x80000001
	keyReadValue    = 0x20019
	keySetValue     = 0x20006
	regDword        = 4
	personalizeKey  = `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`
)

var (
	advapi32              = syscall.NewLazyDLL("advapi32.dll")
	procRegOpenKeyEx      = advapi32.NewProc("RegOpenKeyExW")
	procRegQueryValueEx   = advapi32.NewProc("RegQueryValueExW")
	procRegSetValueEx     = advapi32.NewProc("RegSetValueExW")
	procRegCloseKey       = advapi32.NewProc("RegCloseKey")
)

func openPersonalize(access uint32) (syscall.Handle, error) {
	path, err := syscall.UTF16PtrFromString(personalizeKey)
	if err != nil {
		return 0, err
	}
	var h syscall.Handle
	r, _, errno := procRegOpenKeyEx.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(path)), 0, uintptr(access), uintptr(unsafe.Pointer(&h)))
	if r != 0 {
		return 0, errno
	}
	return h, nil
}

func queryDword(h syscall.Handle, name string) (uint32, error) {
	n, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return 0, err
	}
	var value uint32
	var size uint32 = 4
	var valueType uint32
	r, _, errno := procRegQueryValueEx.Call(
		uintptr(h), uintptr(unsafe.Pointer(n)), 0,
		uintptr(unsafe.Pointer(&valueType)),
		uintptr(unsafe.Pointer(&value)),
		uintptr(unsafe.Pointer(&size)),
	)
	if r != 0 {
		return 0, errno
	}
	return value, nil
}

func setDword(h syscall.Handle, name string, value uint32) error {
	n, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return err
	}
	r, _, errno := procRegSetValueEx.Call(
		uintptr(h), uintptr(unsafe.Pointer(n)), 0, regDword,
		uintptr(unsafe.Pointer(&value)), 4,
	)
	if r != 0 {
		return errno
	}
	return nil
}

// readTheme 读回当前应用 / 系统主题；true 表示浅色。
func readTheme() (appsLight, systemLight bool, err error) {
	h, err := openPersonalize(keyReadValue)
	if err != nil {
		return false, false, err
	}
	defer procRegCloseKey.Call(uintptr(h))

	apps, err := queryDword(h, "AppsUseLightTheme")
	if err != nil {
		return false, false, err
	}
	sys, err := queryDword(h, "SystemUsesLightTheme")
	if err != nil {
		return false, false, err
	}
	return apps == 1, sys == 1, nil
}

// applyTheme 写入应用 / 系统主题；light=true 浅色，false 深色。
func applyTheme(light bool) error {
	h, err := openPersonalize(keySetValue)
	if err != nil {
		return err
	}
	defer procRegCloseKey.Call(uintptr(h))

	var v uint32
	if light {
		v = 1
	}
	if err := setDword(h, "AppsUseLightTheme", v); err != nil {
		return err
	}
	if err := setDword(h, "SystemUsesLightTheme", v); err != nil {
		return err
	}
	return nil
}
