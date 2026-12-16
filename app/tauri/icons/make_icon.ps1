# 生成 16x16 32bpp 纯色占位 icon.ico（M5 打包阶段替换正式图标）。
$ErrorActionPreference = "Stop"
$size = 16
$bpp = 32
$b = [byte]0x99; $g = [byte]0xD3; $r = [byte]0x34; $a = [byte]0xFF # 强调绿 BGRA

$pixelCount = $size * $size
$pixelBytes = $pixelCount * 4
$maskRowBytes = [math]::Ceiling($size / 32.0) * 4
$maskBytes = $size * $maskRowBytes
$dibHeaderSize = 40
$imageSize = $dibHeaderSize + $pixelBytes + $maskBytes

$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ms)

# ICONDIR
$bw.Write([uint16]0)      # reserved
$bw.Write([uint16]1)      # type icon
$bw.Write([uint16]1)      # count

# ICONDIRENTRY
$bw.Write([byte]$size)    # width
$bw.Write([byte]$size)    # height
$bw.Write([byte]0)        # palette
$bw.Write([byte]0)        # reserved
$bw.Write([uint16]1)     # planes
$bw.Write([uint16]$bpp)  # bit count
$bw.Write([uint32]$imageSize)
$bw.Write([uint32]22)     # image offset

# BITMAPINFOHEADER
$bw.Write([uint32]$dibHeaderSize)
$bw.Write([int32]$size)
$bw.Write([int32]($size * 2)) # height incl. mask
$bw.Write([uint16]1)
$bw.Write([uint16]$bpp)
$bw.Write([uint32]0)      # compression
$bw.Write([uint32]$pixelBytes)
$bw.Write([int32]0)
$bw.Write([int32]0)
$bw.Write([uint32]0)
$bw.Write([uint32]0)

# Pixels (bottom-up rows)
for ($y = $size - 1; $y -ge 0; $y--) {
    for ($x = 0; $x -lt $size; $x++) {
        $bw.Write($b); $bw.Write($g); $bw.Write($r); $bw.Write($a)
    }
}

# AND mask (opaque: zeros)
$mask = New-Object byte[] $maskBytes
$bw.Write($mask)

$bw.Flush()
[System.IO.File]::WriteAllBytes("$PSScriptRoot\icon.ico", $ms.ToArray())
$bw.Dispose(); $ms.Dispose()
Write-Output "icon.ico bytes: $((Get-Item "$PSScriptRoot\icon.ico").Length)"
